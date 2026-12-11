/**
 * Email Domain Validator
 * 
 * This service validates email domains using hardcoded lists and API calls
 * following the business logic:
 * 1. Check if email exists in database (no validation needed)
 * 2. If new email, check against good/bad domain lists
 * 3. Only call API if domain is not in either list
 */

import emailDomains from "@/app/data/emailDomains.json";
import { serverLogger } from "@/lib/serverLogger";

export interface EmailValidationResult {
  isValid: boolean;
  isDisposable: boolean;
  isDeliverable: boolean;
  qualityScore: number;
  error?: string;
  reason?: string;
  validationMethod?: "database" | "good_domain" | "bad_domain" | "api";
}

/**
 * Check if email domain is in the good domains list
 */
function isGoodDomain(domain: string): boolean {
  const normalizedDomain = domain.toLowerCase().trim();
  return emailDomains.goodDomains.includes(normalizedDomain);
}

/**
 * Check if email domain is in the bad domains list
 */
function isBadDomain(domain: string): boolean {
  const normalizedDomain = domain.toLowerCase().trim();
  return emailDomains.badDomains.includes(normalizedDomain);
}

/**
 * Validates email domain using hardcoded lists first, then API if needed
 * 
 * @param email - The email address to validate
 * @param emailExistsInDB - Whether the email already exists in database
 * @returns EmailValidationResult with validation details
 */
export async function validateEmailDomain(
  email: string,
  emailExistsInDB: boolean
): Promise<EmailValidationResult> {
  const startTime = Date.now();
  const normalizedEmail = email.trim().toLowerCase();
  const emailDomain = normalizedEmail.split("@")[1];

  if (!emailDomain) {
    console.error(`[Email Validation] ❌ Invalid email format - no domain found`);
    await serverLogger.error("Email validation failed - invalid format", new Error("No domain in email"), {
      email: normalizedEmail,
      validationMethod: "format_check",
    });
    return {
      isValid: false,
      isDisposable: false,
      isDeliverable: false,
      qualityScore: 0,
      reason: "Invalid email format",
      validationMethod: "api",
    };
  }

  const domainLower = emailDomain.toLowerCase();

  // STEP 1: If email exists in database, allow immediately (no validation)
  if (emailExistsInDB) {
    const duration = Date.now() - startTime;
    await serverLogger.info("Email validation - existing user", {
      email: normalizedEmail,
      domain: domainLower,
      validationMethod: "database",
      duration: `${duration}ms`,
      result: "allowed",
    });
    return {
      isValid: true,
      isDisposable: false,
      isDeliverable: true,
      qualityScore: 1.0,
      validationMethod: "database",
    };
  }

  // STEP 2: Check against bad domains list (block immediately)
  if (isBadDomain(domainLower)) {
    const duration = Date.now() - startTime;
    await serverLogger.securityEvent("Email validation - blocked bad domain", {
      email: normalizedEmail,
      domain: domainLower,
      validationMethod: "bad_domain",
      duration: `${duration}ms`,
      result: "blocked",
      reason: "Domain in bad domains list",
    });
    return {
      isValid: false,
      isDisposable: true,
      isDeliverable: false,
      qualityScore: 0,
      reason: "Temporary or disposable email addresses are not allowed. Please use a permanent email address.",
      validationMethod: "bad_domain",
    };
  }
  // STEP 3: Check against good domains list (allow immediately, no API call)
  if (isGoodDomain(domainLower)) {
    const duration = Date.now() - startTime;
    await serverLogger.info("Email validation - allowed good domain", {
      email: normalizedEmail,
      domain: domainLower,
      validationMethod: "good_domain",
      duration: `${duration}ms`,
      result: "allowed",
    });
    return {
      isValid: true,
      isDisposable: false,
      isDeliverable: true,
      qualityScore: 1.0,
      validationMethod: "good_domain",
    };
  }
  // STEP 4: Domain not in either list - call API for validation
  const apiStartTime = Date.now();
  const result = await validateEmailWithAPI(normalizedEmail);
  const apiDuration = Date.now() - apiStartTime;
  const totalDuration = Date.now() - startTime;
  
  return result;
}

/**
 * Validates email using Abstract Email Reputation API
 * Only called when domain is not in good/bad lists
 */
async function validateEmailWithAPI(
  email: string
): Promise<EmailValidationResult> {
  const rapidApiKey = process.env.RAPIDAPI_KEY;
  const rapidApiHost = process.env.RAPIDAPI_EMAIL_VALIDATION_HOST || "mailcheck.p.rapidapi.com";
  const apiStartTime = Date.now();

  if (!rapidApiKey) {
    // If API key is not configured, block unknown domains (fail closed)
    console.error(`[Email Validation API] ❌ ERROR: RapidAPI key not configured`);
    console.error(`[Email Validation API] Blocking email due to missing configuration`);
    await serverLogger.error("Email validation API - key not configured", new Error("RapidAPI key missing"), {
      email: email,
      validationMethod: "api",
    });
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Unable to verify this email address. Please use a trusted email provider like Gmail, Outlook, or Yahoo.",
        validationMethod: "api",
      };
  }

  try {
    // Extract domain from email for mailcheck API
    const emailDomain = email.split("@")[1];
    if (!emailDomain) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Invalid email format",
        validationMethod: "api",
      };
    }

    // Mailcheck API uses domain parameter
    const apiUrl = `https://${rapidApiHost}/?domain=${encodeURIComponent(emailDomain)}`;

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": rapidApiKey,
        "X-RapidAPI-Host": rapidApiHost,
      },
    });

    const responseTime = Date.now() - apiStartTime;
    if (!response.ok) {
      // If API call fails, block unknown domains (fail closed)
      const errorText = await response.text();
      console.error(`[Email Validation API] ❌ API Error: ${response.status} ${response.statusText}`);
      console.error(`[Email Validation API] Response body: ${errorText.substring(0, 500)}`);
      console.error(`[Email Validation API] Host: ${rapidApiHost}`);
      
      await serverLogger.error("Email validation API - request failed", new Error(`API returned ${response.status}: ${errorText}`), {
        email: email,
        domain: emailDomain,
        status: response.status,
        statusText: response.statusText,
        host: rapidApiHost,
        errorResponse: errorText.substring(0, 500),
        responseTime: `${responseTime}ms`,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
      });
      return {
        isValid: false,
        isDisposable: true,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Unable to verify this email address at the moment. Please use a trusted email provider like Gmail, Outlook, or Yahoo, or try again later.",
        validationMethod: "api",
      };
    }

    const data: any = await response.json();
    const apiResponseTime = Date.now() - apiStartTime;
    
    // Handle Mailcheck API response format
    // Response structure: {valid, block, disposable, domain, text, reason, risk, mx_host, mx_ip, mx_info, ...}
    const isValid = data.valid === true;
    const shouldBlock = data.block === true;
    const isDisposableValue = data.disposable === true;
    const riskScore = data.risk || 0;
    const blockReason = data.text || data.reason || "";
    
    // Log full API response to server logs (structured)
    await serverLogger.info("Email validation API - Mailcheck response received", {
      email: email,
      emailDomain: emailDomain,
      apiDomain: data.domain,
      responseTime: `${apiResponseTime}ms`,
      validationMethod: "api",
      apiProvider: "RapidAPI-Mailcheck",
      // Extract key fields for quick reference
      valid: isValid,
      block: shouldBlock,
      isDisposable: isDisposableValue,
      risk: riskScore,
      blockReason: blockReason,
      mxHost: data.mx_host,
      mxIp: data.mx_ip,
      // Full API response for detailed analysis
      fullApiResponse: data,
    });

    // Check if email is valid (Mailcheck API format)
    if (!isValid) {
      await serverLogger.securityEvent("Email validation API - invalid email", {
        email: email,
        domain: emailDomain,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
        fullApiResponse: data,
      });
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: "This email address or domain is not valid. Please check your email address and try again, or use a trusted email provider like Gmail, Outlook, or Yahoo.",
        validationMethod: "api",
      };
    }

    // Block if API says to block (Mailcheck API format)
    if (shouldBlock) {
      await serverLogger.securityEvent("Email validation API - blocked by API", {
        email: email,
        domain: emailDomain,
        blockReason: blockReason,
        risk: riskScore,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
        fullApiResponse: data,
      });
      // Make block reason more user-friendly
      let userFriendlyReason = blockReason;
      if (blockReason && blockReason.toLowerCase().includes("disposable")) {
        userFriendlyReason = "Temporary or disposable email addresses are not allowed. Please use a permanent email.";
      } else if (blockReason && blockReason.toLowerCase().includes("temporary")) {
        userFriendlyReason = "Temporary email addresses are not allowed. Please use a permanent email address like Gmail, Outlook, or Yahoo.";
      } else if (blockReason) {
        userFriendlyReason = blockReason + " Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
      } else {
        userFriendlyReason = "This email address is not allowed. Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
      }
      
      return {
        isValid: false,
        isDisposable: isDisposableValue,
        isDeliverable: false,
        qualityScore: riskScore > 0 ? (100 - riskScore) / 100 : 0,
        reason: userFriendlyReason,
        validationMethod: "api",
      };
    }

    // Block disposable/temporary emails (Mailcheck API format)
    
    if (isDisposableValue) {
      await serverLogger.securityEvent("Email validation API - disposable email", {
        email: email,
        domain: emailDomain,
        isDisposable: true,
        risk: riskScore,
        blockReason: blockReason,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
        fullApiResponse: data,
      });
      // Make disposable email message more user-friendly
      let userFriendlyReason = "Temporary or disposable email addresses are not allowed. Please use a permanent email address.";
      if (blockReason && !blockReason.toLowerCase().includes("disposable") && !blockReason.toLowerCase().includes("temporary")) {
        userFriendlyReason = blockReason + " Please use a permanent email address like Gmail, Outlook, or Yahoo.";
      }
      
      return {
        isValid: false,
        isDisposable: true,
        isDeliverable: false,
        qualityScore: riskScore > 0 ? (100 - riskScore) / 100 : 0,
        reason: userFriendlyReason,
        validationMethod: "api",
      };
    }

    // Block high-risk domains (Mailcheck API format - risk score > 70)
    if (riskScore > 70) {
      await serverLogger.securityEvent("Email validation API - high risk domain", {
        email: email,
        domain: emailDomain,
        risk: riskScore,
        blockReason: blockReason,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
        fullApiResponse: data,
      });
      // Make high-risk domain message more user-friendly
      let userFriendlyReason = "This email address is from a high-risk domain and cannot be used. Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
      if (blockReason && blockReason.trim()) {
        userFriendlyReason = blockReason + " Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
      }
      
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: (100 - riskScore) / 100,
        reason: userFriendlyReason,
        validationMethod: "api",
      };
    }

    // Block emails without valid MX records (Mailcheck API format)
    if (!data.mx_host && !data.mx_ip) {
      await serverLogger.securityEvent("Email validation API - no MX records", {
        email: email,
        domain: emailDomain,
        risk: riskScore,
        validationMethod: "api",
        apiProvider: "RapidAPI-Mailcheck",
        fullApiResponse: data,
      });
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: riskScore > 0 ? (100 - riskScore) / 100 : 0,
        reason: "This email address does not have a valid mail server. Please check your email address or use a trusted email provider like Gmail, Outlook, or Yahoo.",
        validationMethod: "api",
      };
    }

    // Email is valid according to Mailcheck API
    const apiTotalTime = Date.now() - apiStartTime;
    const finalQualityScore = riskScore > 0 ? (100 - riskScore) / 100 : 1.0;
    const finalIsDeliverable = !!(data.mx_host || data.mx_ip);
    
    await serverLogger.info("Email validation API - email allowed", {
      email: email,
      domain: emailDomain,
      qualityScore: finalQualityScore,
      risk: riskScore,
      isDeliverable: finalIsDeliverable,
      mxHost: data.mx_host,
      mxIp: data.mx_ip,
      responseTime: `${apiTotalTime}ms`,
      validationMethod: "api",
      apiProvider: "RapidAPI-Mailcheck",
      // Full API response for detailed analysis
      fullApiResponse: data,
    });
    return {
      isValid: true,
      isDisposable: false,
      isDeliverable: finalIsDeliverable,
      qualityScore: finalQualityScore,
      validationMethod: "api",
    };
  } catch (error: any) {
    // If there's an error, fail closed (block the email)
    const totalTime = Date.now() - apiStartTime;
    console.error(`[Email Validation API] ❌ EXCEPTION - Error during API validation (${totalTime}ms)`);
    console.error(`[Email Validation API] Error:`, error.message);
    console.error(`[Email Validation API] Stack:`, error.stack);
    await serverLogger.error("Email validation API - exception", error, {
      email: email,
      responseTime: `${totalTime}ms`,
      validationMethod: "api",
    });
    return {
      isValid: false,
      isDisposable: true,
      isDeliverable: false,
      qualityScore: 0,
      reason: "Email verification service temporarily unavailable. Please use a trusted email provider.",
      validationMethod: "api",
    };
  }
}


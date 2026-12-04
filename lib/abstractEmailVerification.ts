/**
 * Abstract Email Reputation API Service
 * 
 * This service provides email validation using Abstract Email Reputation API to:
 * - Block temporary/disposable email providers
 * - Block known spam or risky emails
 * - Detect and block custom alias emails
 * - Verify email reputation and trustworthiness
 */

// Trusted email providers - only these free email providers are allowed
// All other free email providers will be blocked automatically
const TRUSTED_FREE_EMAIL_PROVIDERS = [
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "rocketmail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "protonmail.com",
  "proton.me",
  "aol.com",
  "zoho.com",
  "mail.com",
  "gmx.com",
  "gmx.de",
  "web.de",
  "mail.ru",
  "yandex.com",
  "yandex.ru",
  "qq.com",
];

interface AbstractEmailReputationResponse {
  email: string;
  is_disposable_email: boolean;
  is_role_email: boolean;
  is_catchall_email: boolean;
  is_free_email: boolean;
  is_custom_domain: boolean;
  is_company_domain: boolean;
  is_education_domain: boolean;
  is_government_domain: boolean;
  is_military_domain: boolean;
  is_organization_domain: boolean;
  is_isp_domain: boolean;
  domain_age_days?: number;
  domain_created_date?: string;
  domain_expiry_date?: string;
  domain_registrar?: string;
  is_domain_valid: boolean;
  is_mx_found: boolean;
  mx_records?: string[];
  is_smtp_valid: boolean;
  smtp_response?: string;
  is_deliverable: boolean;
  is_spam: boolean;
  is_suspicious: boolean;
  is_blacklisted: boolean;
  blacklist_reasons?: string[];
  reputation_score?: number;
  quality_score?: number;
  risk_score?: number;
  trust_score?: number;
  abuse_score?: number;
  fraud_score?: number;
  spam_score?: number;
  phishing_score?: number;
  malware_score?: number;
  suspicious_score?: number;
  is_valid_format: boolean;
  autocorrect?: string;
  suggestions?: string[];
}

export interface EmailValidationResult {
  isValid: boolean;
  isDisposable: boolean;
  isDeliverable: boolean;
  qualityScore: number;
  error?: string;
  reason?: string;
}

/**
 * Validates an email address using Abstract Email Reputation API
 * 
 * @param email - The email address to validate
 * @returns EmailValidationResult with validation details
 */
export async function verifyEmailWithAbstract(
  email: string
): Promise<EmailValidationResult> {
  const apiKey = process.env.ABSTRACT_EMAIL_VERIFICATION_API_KEY;

  if (!apiKey) {
    // If API key is not configured, FAIL CLOSED - block all signups
    console.error(
      "ABSTRACT_EMAIL_VERIFICATION_API_KEY is not configured. Email validation is REQUIRED. Blocking signup."
    );
    return {
      isValid: false,
      isDisposable: false,
      isDeliverable: false,
      qualityScore: 0,
      reason: "Email validation service is not configured. Please contact support.",
    };
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    
    // Extract domain from email
    const emailDomain = normalizedEmail.split("@")[1];
    
    if (!emailDomain) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Invalid email format",
      };
    }

    const apiUrl = `https://emailreputation.abstractapi.com/v1/?api_key=${apiKey}&email=${encodeURIComponent(normalizedEmail)}`;

    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      // If API call fails, we need to be more cautious
      console.error(
        `Abstract Email Reputation API error: ${response.status} ${response.statusText}`
      );
      
      // FAIL CLOSED: If API fails, block the email unless it's from a trusted provider
      // Only allow trusted free email providers when API is down
      const domainLower = emailDomain.toLowerCase();
      const isTrustedProvider = TRUSTED_FREE_EMAIL_PROVIDERS.includes(domainLower);
      
      // If API fails, we'll use basic heuristics as fallback
      // Block if domain looks suspicious (very short, random characters, etc.)
      const suspiciousPatterns = [
        /^\d+\./, // Starts with numbers
        /^[a-z]{1,3}\d+/, // Very short domain with numbers
        /temp|disposable|throwaway|fake|trash|spam/i, // Contains suspicious keywords
      ];
      
      const isSuspiciousDomain = suspiciousPatterns.some(pattern => pattern.test(domainLower));
      
      if (isSuspiciousDomain) {
        return {
          isValid: false,
          isDisposable: true,
          isDeliverable: false,
          qualityScore: 0,
          reason: "Temporary or disposable email addresses are not allowed. Please use a permanent email address.",
        };
      }
      
      if (!isTrustedProvider) {
        console.error(`[Email Validation] API failed and email is not from trusted provider: ${normalizedEmail}`);
        return {
          isValid: false,
          isDisposable: true,
          isDeliverable: false,
          qualityScore: 0,
          reason: "Email verification service is temporarily unavailable. Please use a trusted email provider (Gmail, Outlook, Yahoo, iCloud) or try again later.",
        };
      }
      
      // Only allow trusted providers when API is down
      return {
        isValid: true,
        isDisposable: false,
        isDeliverable: true,
        qualityScore: 1.0,
        error: "Email verification service temporarily unavailable - allowed trusted provider",
      };
    }

    const data: any = await response.json();
    
    // Log only minimal safe metadata to avoid leaking sensitive info
    console.info("[Email Validation] Abstract API response received", {
      emailDomain,
      qualityScore: data?.quality_score,
      riskScore: data?.risk_score,
    });

    // Check if email format is valid (handle both boolean and object formats)
    const isValidFormat =
      typeof data.is_valid_format === "boolean"
        ? data.is_valid_format
        : data.is_valid_format?.value ?? true;
    
    if (!isValidFormat) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Invalid email format",
      };
    }

    // Block disposable/temporary emails (handle both boolean and object formats)
    const isDisposable =
      typeof data.is_disposable_email === "boolean"
        ? data.is_disposable_email
        : data.is_disposable_email?.value ?? false;
    
    if (isDisposable) {
      return {
        isValid: false,
        isDisposable: true,
        isDeliverable: false,
        qualityScore: 0,
        reason: "Temporary or disposable email addresses are not allowed. Please use a permanent email address.",
      };
    }

    // STRICT: Block ALL free email providers that are NOT in trusted list
    // Even if API doesn't mark it as free, check domain against trusted list
    const isFreeEmail = data.is_free_email === true;
    const isTrustedFreeProvider = TRUSTED_FREE_EMAIL_PROVIDERS.includes(emailDomain.toLowerCase());
    
    // Block if API says it's free email AND not trusted
    if (isFreeEmail && !isTrustedFreeProvider) {
      return {
        isValid: false,
        isDisposable: true,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "This email provider is not allowed. Please use a trusted email provider (e.g., Gmail, Outlook, Yahoo, iCloud).",
      };
    }
    
    // ADDITIONAL CHECK: If domain is NOT in trusted list AND NOT a company/education/government domain, block it
    // This catches domains like virgilian.com that might not be marked as free but are suspicious
    const isCompanyDomain = data.is_company_domain === true;
    const isEducationDomain = data.is_education_domain === true;
    const isGovernmentDomain = data.is_government_domain === true;
    const isOrganizationDomain = data.is_organization_domain === true;
    const isCustomDomain = data.is_custom_domain === true;
    
    // If it's not a trusted provider AND not a legitimate organization domain, block it
    if (!isTrustedFreeProvider && !isCompanyDomain && !isEducationDomain && !isGovernmentDomain && !isOrganizationDomain) {
      // Allow custom domains only if they have good reputation
      if (isCustomDomain) {
        const qualityScore = data.quality_score || 0;
        const riskScore = data.risk_score || 0;
        
        // Block custom domains with low quality or high risk
        if (qualityScore < 0.8 || riskScore > 20) {
          return {
            isValid: false,
            isDisposable: false,
            isDeliverable: false,
            qualityScore: qualityScore,
            reason: "This email address is from an untrusted domain. Please use a trusted email provider (e.g., Gmail, Outlook, Yahoo, iCloud) or a company email address.",
          };
        }
      } else {
        // Not a custom domain, not trusted, not organization - BLOCK IT
        return {
          isValid: false,
          isDisposable: true,
          isDeliverable: false,
          qualityScore: data.quality_score || 0,
          reason: "This email provider is not allowed. Please use a trusted email provider (e.g., Gmail, Outlook, Yahoo, iCloud) or a company email address.",
        };
      }
    }

    // STRICT: Block domains less than 180 days old (more aggressive)
    if (data.domain_age_days !== undefined && data.domain_age_days !== null && data.domain_age_days < 180) {
      // Exception: Allow if it's a trusted provider or legitimate organization
      if (!isTrustedFreeProvider && !isCompanyDomain && !isEducationDomain && !isGovernmentDomain) {
        return {
          isValid: false,
          isDisposable: false,
          isDeliverable: false,
          qualityScore: data.quality_score || 0,
          reason: "This email address is from a newly created domain and cannot be used. Please use a permanent email address from a trusted provider.",
        };
      }
    }

    // Block spam emails
    if (data.is_spam === true) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "This email address has been flagged as spam. Please use a different email address.",
      };
    }

    // Block suspicious emails
    if (data.is_suspicious === true) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "This email address appears to be suspicious. Please use a different email address.",
      };
    }

    // Block blacklisted emails
    if (data.is_blacklisted === true) {
      const reasons = data.blacklist_reasons?.length
        ? ` Reasons: ${data.blacklist_reasons.join(", ")}`
        : "";
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: 0,
        reason: `This email address has been blacklisted.${reasons}`,
      };
    }

    // STRICT: Use combined risk indicators with lower thresholds
    // Calculate a composite risk score from multiple indicators
    let riskIndicators = 0;
    let maxRiskScore = 0;
    
    // Risk score (0-100, higher is worse) - LOWER THRESHOLD
    if (data.risk_score !== undefined && data.risk_score !== null) {
      maxRiskScore = Math.max(maxRiskScore, data.risk_score);
      if (data.risk_score > 20) riskIndicators++; // Lowered from 30
    }
    
    // Quality score (0-1, lower is worse) - HIGHER THRESHOLD
    const qualityScore = data.quality_score !== undefined && data.quality_score !== null ? data.quality_score : 1.0;
    if (qualityScore < 0.8) riskIndicators++; // Raised from 0.7
    
    // Abuse score (0-100, higher is worse) - LOWER THRESHOLD
    if (data.abuse_score !== undefined && data.abuse_score !== null && data.abuse_score > 20) {
      riskIndicators++; // Lowered from 30
    }
    
    // Fraud score (0-100, higher is worse) - LOWER THRESHOLD
    if (data.fraud_score !== undefined && data.fraud_score !== null && data.fraud_score > 20) {
      riskIndicators++; // Lowered from 30
    }
    
    // Spam score (0-100, higher is worse) - LOWER THRESHOLD
    if (data.spam_score !== undefined && data.spam_score !== null && data.spam_score > 20) {
      riskIndicators++; // Lowered from 30
    }
    
    // Suspicious score (0-100, higher is worse) - LOWER THRESHOLD
    if (data.suspicious_score !== undefined && data.suspicious_score !== null && data.suspicious_score > 20) {
      riskIndicators++; // Lowered from 30
    }
    
    // STRICT: Block if ANY risk indicator OR risk score > 25 (much stricter)
    if (riskIndicators >= 1 || maxRiskScore > 25) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: qualityScore,
        reason: "This email address has been flagged as high-risk and cannot be used. Please use a different email address from a trusted provider.",
      };
    }
    
    // STRICT: Block if quality score is below 0.8 (much stricter)
    if (qualityScore < 0.8) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: qualityScore,
        reason: "This email address appears to be invalid or high-risk. Please use a different email address from a trusted provider.",
      };
    }

    // Block emails without valid MX records (not deliverable)
    const isMxFound =
      typeof data.is_mx_found === "boolean"
        ? data.is_mx_found
        : data.is_mx_found?.value ?? true;
    
    if (!isMxFound) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "This email address does not have a valid mail server. Please use a different email address.",
      };
    }

    // Block emails that are not deliverable
    if (data.is_deliverable === false) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "This email address is not deliverable. Please use a different email address.",
      };
    }

    // Optional: Block catchall emails (can accept any email address)
    // Uncomment the following block if you want to block catchall emails
    /*
    const isCatchall =
      typeof data.is_catchall_email === "boolean"
        ? data.is_catchall_email
        : data.is_catchall_email?.value ?? false;
    
    if (isCatchall) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "Catchall email addresses are not allowed. Please use a specific email address.",
      };
    }
    */

    // Optional: Block role-based emails (e.g., info@, support@, admin@)
    // Uncomment the following block if you want to block role-based emails
    /*
    const isRoleEmail =
      typeof data.is_role_email === "boolean"
        ? data.is_role_email
        : data.is_role_email?.value ?? false;
    
    if (isRoleEmail) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: data.quality_score || 0,
        reason: "Role-based email addresses (e.g., info@, support@) are not allowed. Please use a personal email address.",
      };
    }
    */

    // Final automatic check: Verify domain characteristics
    // Block if domain is not valid or doesn't have proper MX records
    if (data.is_domain_valid === false) {
      return {
        isValid: false,
        isDisposable: false,
        isDeliverable: false,
        qualityScore: qualityScore,
        reason: "This email address has an invalid domain. Please use a valid email address.",
      };
    }

    // Email is valid and deliverable
    const isDeliverable =
      data.is_deliverable !== false && isMxFound;
    
    return {
      isValid: true,
      isDisposable: false,
      isDeliverable: isDeliverable,
      qualityScore: data.quality_score || 1.0,
    };
  } catch (error: any) {
    // If there's an error, log it but don't block signup (fail open)
    console.error("Error verifying email with Abstract API:", error);
    return {
      isValid: true,
      isDisposable: false,
      isDeliverable: true,
      qualityScore: 1.0,
      error: error.message || "Email verification service temporarily unavailable",
    };
  }
}

/**
 * Validates an email and throws an error if invalid
 * This is a convenience function for use in API routes
 * 
 * @param email - The email address to validate
 * @throws Error if email is invalid
 */
export async function validateEmailOrThrow(email: string): Promise<void> {
  const result = await verifyEmailWithAbstract(email);

  if (!result.isValid) {
    throw new Error(result.reason || "Invalid email address");
  }
}


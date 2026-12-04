import Joi from "joi";
import { NextRequest, NextResponse } from "next/server";

/**
 * Security-focused validation utilities using Joi
 * Protects against SQL injection, command injection, XSS, and malformed payloads
 */

// Common sanitization patterns
// Note: We allow common English words like "create", "update", "delete" in prompts.
// Detect SQL injection using context-aware patterns (queries, DDL/DML phrases, comments, stacked statements),
// instead of matching on a single keyword anywhere in the string.
const SQL_INJECTION_PATTERNS: RegExp[] = [
  // SQL comments / block comments (very common in injection payloads)
  /--/,
  /\/\*/,
  /\*\//,

  // Stacked statements: `; SELECT ...`, `; DROP TABLE ...`
  /;\s*(select|insert|update|delete|drop|create|alter|exec|execute|union)\b/i,

  // Common query shapes
  /\bselect\b[\s\S]{0,200}?\bfrom\b/i,
  /\bunion\b\s+\bselect\b/i,
  /\binsert\b\s+\binto\b/i,
  /\bupdate\b\s+\S+\s+\bset\b/i,
  /\bdelete\b\s+\bfrom\b/i,

  // Common DDL shapes
  /\bdrop\b\s+\b(table|database|schema)\b/i,
  /\bcreate\b\s+\b(table|database|schema)\b/i,
  /\balter\b\s+\btable\b/i,

  // Exec patterns (including MSSQL xp_ procs)
  /\b(exec|execute)\b\s+(xp_\w+|\w+)/i,

  // Tautologies often used in SQLi
  /(['"])\s*or\s+\d+\s*=\s*\d+/i,
  /(['"])\s*or\s*['"][^'"]+['"]\s*=\s*['"][^'"]+['"]/i,

  // System schemas often targeted during SQLi
  /\b(information_schema|pg_catalog|pg_sleep|xp_cmdshell)\b/i,
];
const COMMAND_INJECTION_PATTERN = /[;&|`$(){}[\]]/g;
const XSS_PATTERN =
  /<script|javascript:|onerror=|onload=|onclick=|eval\(|expression\(/gi;
const MALICIOUS_PATTERN = /\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e%5c/gi;

/**
 * Custom Joi extension to sanitize strings and prevent injection attacks
 */
const sanitizeString = (value: string): string => {
  if (typeof value !== "string") return value;

  // Remove null bytes
  let sanitized = value.replace(/\0/g, "");

  // Remove control characters except newlines and tabs
  sanitized = sanitized.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");

  // Trim whitespace
  sanitized = sanitized.trim();

  return sanitized;
};

const hasRequiredPasswordClasses = (value: string): boolean => {
  const hasLower = /[a-z]/.test(value);
  const hasUpper = /[A-Z]/.test(value);
  const hasNumber = /[0-9]/.test(value);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(value);
  return [hasLower, hasUpper, hasNumber, hasSpecial].filter(Boolean).length >= 3;
};

/**
 * Custom validation to check for injection patterns
 */
const injectionValidator = (value: string, helpers: any) => {
  if (typeof value !== "string") return value;

  const looksLikeSqlInjection = SQL_INJECTION_PATTERNS.some((pattern) =>
    pattern.test(value)
  );
  if (looksLikeSqlInjection) {
    return helpers.error("string.injection.sql");
  }

  const commandMatch = value.match(COMMAND_INJECTION_PATTERN);
  if (commandMatch && value.length > 100) {
    // Allow some special chars in short strings
    // Check if it looks like command injection
    const suspiciousPatterns = [
      /rm\s+-rf|cat\s+\/etc|wget\s+http|curl\s+http|nc\s+-l|python\s+-c|perl\s+-e|bash\s+-c/i,
      /\$\{.*\}|\$\(.*\)|`.*`/,
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(value)) {
        return helpers.error("string.injection.command");
      }
    }
  }

  const xssMatch = value.match(XSS_PATTERN);
  if (xssMatch) {
    return helpers.error("string.injection.xss");
  }

  const maliciousMatch = value.match(MALICIOUS_PATTERN);
  if (maliciousMatch) {
    return helpers.error("string.injection.path");
  }

  return value;
};

// Extend Joi with custom messages
const customJoi = Joi.extend((joi) => {
  return {
    type: "string",
    base: joi.string(),
    messages: {
      "string.injection.sql":
        "{{#label}} contains potentially dangerous SQL patterns",
      "string.injection.command":
        "{{#label}} contains potentially dangerous command patterns",
      "string.injection.xss":
        "{{#label}} contains potentially dangerous script patterns",
      "string.injection.path":
        "{{#label}} contains potentially dangerous path traversal patterns",
    },
    rules: {
      sanitize: {
        method() {
          return this.custom((value, helpers) => {
            return sanitizeString(value);
          });
        },
      },
      noInjection: {
        method() {
          return this.custom((value, helpers) => {
            return injectionValidator(value, helpers);
          });
        },
      },
    },
  };
});

// Common validation schemas
export const commonSchemas = {
  // Email validation with sanitization
  email: customJoi
    .string()
    .email({ tlds: { allow: false } })
    .lowercase()
    .trim()
    .max(255)
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.email": "{{#label}} must be a valid email address",
      "string.max": "{{#label}} must not exceed 255 characters",
      "any.required": "{{#label}} is required",
    }),

  // Password validation
  password: customJoi
    .string()
    .min(8)
    .max(128)
    .custom((value, helpers) => {
      if (!hasRequiredPasswordClasses(value)) {
        return helpers.error("string.passwordComplexity");
      }
      return value;
    })
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.min": "{{#label}} must be at least 8 characters long",
      "string.max": "{{#label}} must not exceed 128 characters",
      "string.passwordComplexity":
        "{{#label}} must include at least 3 of: lowercase letters, uppercase letters, numbers, and special characters",
      "any.required": "{{#label}} is required",
    }),

  // Password for login (lenient - just validate it's a reasonable string)
  // We don't enforce complexity here since we're just comparing to hash
  passwordLogin: customJoi
    .string()
    .min(1)
    .max(128)
    .sanitize()
    .required()
    .messages({
      "string.min": "{{#label}} is required",
      "string.max": "{{#label}} must not exceed 128 characters",
      "any.required": "{{#label}} is required",
    }),

  // Optional password (for updates)
  passwordOptional: customJoi
    .string()
    .min(8)
    .max(128)
    .custom((value, helpers) => {
      if (!hasRequiredPasswordClasses(value)) {
        return helpers.error("string.passwordComplexity");
      }
      return value;
    })
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional()
    .messages({
      "string.passwordComplexity":
        "{{#label}} must include at least 3 of: lowercase letters, uppercase letters, numbers, and special characters",
    }),

  // Name fields
  firstName: customJoi
    .string()
    .trim()
    .min(1)
    .max(100)
    .sanitize()
    .noInjection()
    .pattern(/^[a-zA-Z\s'-]+$/)
    .required()
    .messages({
      "string.pattern.base":
        "{{#label}} can only contain letters, spaces, hyphens, and apostrophes",
      "string.max": "{{#label}} must not exceed 100 characters",
    }),

  lastName: customJoi
    .string()
    .trim()
    .min(1)
    .max(100)
    .sanitize()
    .noInjection()
    .pattern(/^[a-zA-Z\s'-]+$/)
    .required()
    .messages({
      "string.pattern.base":
        "{{#label}} can only contain letters, spaces, hyphens, and apostrophes",
      "string.max": "{{#label}} must not exceed 100 characters",
    }),

  // Phone number
  phone: customJoi
    .string()
    .trim()
    .max(20)
    .pattern(/^[\d\s\-\+\(\)]+$/)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional()
    .messages({
      "string.pattern.base": "{{#label}} must be a valid phone number",
      "string.max": "{{#label}} must not exceed 20 characters",
    }),

  // Message/Text content
  message: customJoi
    .string()
    .trim()
    .min(1)
    .max(10000)
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.max": "{{#label}} must not exceed 10000 characters",
    }),

  // Email / contact subject line
  subject: customJoi
    .string()
    .trim()
    .max(200)
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.empty": "{{#label}} is required",
      "any.required": "{{#label}} is required",
      "string.max": "{{#label}} must not exceed 200 characters",
    }),

  // Optional message
  messageOptional: customJoi
    .string()
    .trim()
    .max(10000)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  // ObjectId validation
  objectId: customJoi
    .string()
    .trim()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "{{#label}} must be a valid MongoDB ObjectId",
    }),

  // Optional ObjectId
  objectIdOptional: customJoi
    .string()
    .trim()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .allow("", null)
    .optional(),

  // Verification token
  verificationToken: customJoi
    .string()
    .trim()
    .min(20)
    .max(2048)
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.min": "{{#label}} is too short",
      "string.max": "{{#label}} is too long",
    }),

  // UTM parameters
  utmSource: customJoi
    .string()
    .trim()
    .max(100)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  utmMedium: customJoi
    .string()
    .trim()
    .max(100)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  utmCampaign: customJoi
    .string()
    .trim()
    .max(100)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  utmTerm: customJoi
    .string()
    .trim()
    .max(100)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  utmContent: customJoi
    .string()
    .trim()
    .max(100)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),

  // Device type (accept "pc" from legacy clients and normalize to "desktop")
  deviceType: customJoi
    .string()
    .trim()
    .custom((value, helpers) => {
      if (value === "pc") return "desktop";
      return value;
    })
    .valid("desktop", "mobile", "tablet", "unknown")
    .default("unknown")
    .optional(),

  // ISO date string
  isoDate: customJoi.string().isoDate().required().messages({
    "string.isoDate": "{{#label}} must be a valid ISO date string",
  }),

  // Optional ISO date string
  isoDateOptional: customJoi.string().isoDate().allow("", null).optional(),

  // Positive integer
  positiveInteger: customJoi.number().integer().positive().required(),

  // Non-negative integer
  nonNegativeInteger: customJoi.number().integer().min(0).required(),

  // Boolean
  boolean: customJoi.boolean().required(),

  // Optional boolean
  booleanOptional: customJoi.boolean().optional(),

  // Generic safe string (for prompts, queries, etc.)
  safeString: (min: number = 1, max: number = 5000) =>
    customJoi
      .string()
      .trim()
      .min(min)
      .max(max)
      .sanitize()
      .noInjection()
      .required(),

  // Optional safe string
  safeStringOptional: (max: number = 5000) =>
    customJoi
      .string()
      .trim()
      .max(max)
      .sanitize()
      .noInjection()
      .allow("", null)
      .optional(),

  // URL validation
  url: customJoi
    .string()
    .uri({ scheme: ["http", "https"] })
    .trim()
    .max(2048)
    .sanitize()
    .noInjection()
    .required()
    .messages({
      "string.uri": "{{#label}} must be a valid URL",
      "string.uriCustomScheme": "{{#label}} must use http or https scheme",
    }),

  // Optional URL
  urlOptional: customJoi
    .string()
    .uri({ scheme: ["http", "https"] })
    .trim()
    .max(2048)
    .sanitize()
    .noInjection()
    .allow("", null)
    .optional(),
};

/**
 * Validate request body against a Joi schema
 * Returns validated and sanitized data or throws validation error
 */
export async function validateRequest<T = any>(
  schema: Joi.ObjectSchema<T>,
  data: unknown
): Promise<T> {
  const { error, value } = schema.validate(data, {
    abortEarly: false, // Return all errors, not just the first one
    stripUnknown: true, // Remove unknown fields
    convert: true, // Convert types where possible
  });

  if (error) {
    const errorMessages = error.details
      .map((detail) => detail.message)
      .join(", ");
    throw new ValidationError(errorMessages, error.details);
  }

  return value;
}

/**
 * Custom validation error class
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public details: Joi.ValidationErrorItem[]
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

/**
 * Format validation errors into a user-friendly message
 */
function formatValidationError(error: ValidationError): string {
  if (error.details.length === 0) {
    return "Please check your input and try again.";
  }

  // Format all error messages consistently
  const messages = error.details.map((detail) => {
    let message = detail.message;
    if (message && message.length > 0) {
      // Capitalize first letter for consistency
      message = message.charAt(0).toUpperCase() + message.slice(1);
      // Add period if the message doesn't end with punctuation
      if (!message.endsWith('.') && !message.endsWith('!') && !message.endsWith('?')) {
        message += '.';
      }
    }
    return message;
  });

  // Join multiple errors with spaces
  return messages.join(' ');
}

/**
 * Validation middleware wrapper for Next.js API routes
 * Usage: export const POST = withValidation(schema, handler);
 */
export function withValidation<T = any>(
  schema: Joi.ObjectSchema<T>,
  handler: (request: NextRequest, validatedData: T) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      // Only validate POST, PUT, PATCH requests with body
      const method = request.method;
      let body: unknown = null;

      if (["POST", "PUT", "PATCH"].includes(method)) {
        try {
          body = await request.json();
        } catch (parseError) {
          return NextResponse.json(
            { error: "Invalid JSON in request body" },
            { status: 400 }
          );
        }

        // Validate the request body
        const validatedData = await validateRequest(schema, body);

        // Pass validated data to handler
        return handler(request, validatedData);
      } else {
        // For GET, DELETE, etc., validate query params if schema provided
        // Otherwise just call handler
        const url = new URL(request.url);
        const queryParams: Record<string, string> = {};
        url.searchParams.forEach((value, key) => {
          queryParams[key] = value;
        });

        if (Object.keys(queryParams).length > 0) {
          try {
            const validatedData = await validateRequest(schema, queryParams);
            return handler(request, validatedData);
          } catch (error) {
            if (error instanceof ValidationError) {
              return NextResponse.json(
                {
                  error: formatValidationError(error),
                  details: error.details.map((d) => ({
                    field: d.path.join("."),
                    message: d.message,
                  })),
                },
                { status: 400 }
              );
            }
            throw error;
          }
        } else {
          return handler(request, {} as T);
        }
      }
    } catch (error) {
      if (error instanceof ValidationError) {
        return NextResponse.json(
          {
            error: formatValidationError(error),
            details: error.details.map((d) => ({
              field: d.path.join("."),
              message: d.message,
            })),
          },
          { status: 400 }
        );
      }

      // Re-throw unexpected errors
      throw error;
    }
  };
}

/**
 * Validate query parameters
 */
export async function validateQuery<T = any>(
  schema: Joi.ObjectSchema<T>,
  queryParams: Record<string, string | string[] | undefined>
): Promise<T> {
  // Convert query params to a flat object
  // For arrays, check if the schema expects an array - if so, keep the array, otherwise take first value
  const params: Record<string, any> = {};
  for (const [key, value] of Object.entries(queryParams)) {
    if (Array.isArray(value)) {
      // Check if schema expects an array for this key by trying to validate it
      // First, try to get the field schema from Joi's internal structure
      const schemaDesc = schema.describe();
      const fieldDesc = (schemaDesc as any).keys?.[key];
      const isArrayField = fieldDesc?.type === 'array' || (fieldDesc?.flags?.presence === 'required' && fieldDesc?.items);
      
      if (isArrayField) {
        // Schema expects an array, keep it
        params[key] = value;
      } else {
        // Schema expects a single value, take first
        params[key] = value[0];
      }
    } else {
      params[key] = value;
    }
  }

  return validateRequest(schema, params);
}

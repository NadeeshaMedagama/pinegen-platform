import Joi from "joi";
import { commonSchemas } from "./validation";

// Re-export commonSchemas for convenience
export { commonSchemas };

/**
 * Validation schemas for all API routes
 * Organized by route category
 */

// ==================== Authentication Schemas ====================

export const loginSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.passwordLogin, // Use lenient password validation for login
});

export const registerSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
  anonId: commonSchemas.safeStringOptional(100),
  utmSource: commonSchemas.utmSource,
  utmMedium: commonSchemas.utmMedium,
  utmCampaign: commonSchemas.utmCampaign,
  utmTerm: commonSchemas.utmTerm,
  utmContent: commonSchemas.utmContent,
  // Also accept snake_case variants
  utm_source: commonSchemas.utmSource,
  utm_medium: commonSchemas.utmMedium,
  utm_campaign: commonSchemas.utmCampaign,
  utm_term: commonSchemas.utmTerm,
  utm_content: commonSchemas.utmContent,
  returnUrl: commonSchemas.safeStringOptional(200),
});

export const forgotPasswordSchema = Joi.object({
  email: commonSchemas.email,
});

export const resetPasswordSchema = Joi.object({
  email: commonSchemas.email,
  token: commonSchemas.verificationToken,
  password: commonSchemas.password,
});

export const setPasswordSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
});

export const verifyOtpSchema = Joi.object({
  email: commonSchemas.email,
  otp: Joi.string().trim().length(6).pattern(/^\d+$/).required().messages({
    "string.length": "OTP must be exactly 6 digits",
    "string.pattern.base": "OTP must contain only digits",
  }),
});

export const sendVerificationSchema = Joi.object({
  email: commonSchemas.email,
});

export const resendVerificationSchema = Joi.object({
  email: commonSchemas.email,
});

export const verifySchema = Joi.object({
  token: commonSchemas.verificationToken,
});

export const checkEmailSchema = Joi.object({
  email: commonSchemas.email,
});

export const checkStatusSchema = Joi.object({
  email: commonSchemas.email.optional(),
});

export const deleteAccountSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
});

// ==================== Contact Form Schema ====================

export const contactSchema = Joi.object({
  firstName: commonSchemas.firstName,
  lastName: commonSchemas.lastName.optional().allow(""),
  email: commonSchemas.email,
  phone: commonSchemas.phone.optional(),
  subject: commonSchemas.subject,
  message: commonSchemas.message,
});

// ==================== AI Generation Schema ====================

export const aiGenerateSchema = Joi.object({
  email: commonSchemas.email,
  promptInput: commonSchemas.safeStringOptional(50000),
  generatedCode: commonSchemas.safeStringOptional(50000),
  finalizeUsage: Joi.boolean().optional(),
  deviceType: commonSchemas.deviceType,
  promptedAt: commonSchemas.isoDateOptional,
  repliedAt: commonSchemas.isoDateOptional,
  // Values must match DatabasePromptType: "Generate" | "Explain" | "Other"
  responseType: Joi.string()
    .valid("Generate", "Explain", "Other")
    .optional(),
  explanation: commonSchemas.safeStringOptional(10000),
});

// ==================== Threads Schema ====================

export const threadPutSchema = Joi.object({
  threadId: commonSchemas.objectId,
  query: commonSchemas.safeString(1, 5000),
  code: commonSchemas.safeStringOptional(50000),
  image_url: commonSchemas.urlOptional,
  explanation: commonSchemas.safeStringOptional(10000),
  type: Joi.string()
    .valid("user", "assistant", "system")
    .optional()
    .default("user"),
  timestamp: commonSchemas.isoDateOptional,
});

export const threadPostSchema = Joi.object({
  email: commonSchemas.email,
  name: commonSchemas.safeString(1, 200),
});

export const threadDeleteSchema = Joi.object({
  threadId: commonSchemas.objectId,
});

export const threadRenameSchema = Joi.object({
  threadId: commonSchemas.objectId,
  name: commonSchemas.safeString(1, 200),
});

// ==================== Support Chat Schemas ====================

export const supportChatPostSchema = Joi.object({
  text: commonSchemas.message.optional(), // Support chat uses 'text' field
  message: commonSchemas.message.optional(), // Also accept 'message' for compatibility
  email: commonSchemas.email.optional(),
  anonId: commonSchemas.safeStringOptional(100),
  userId: commonSchemas.objectIdOptional,
  userType: Joi.string()
    .valid("verified", "anonymous")
    .optional()
    .default("anonymous"),
  from: Joi.string()
    .valid("user", "admin", "system")
    .optional()
    .default("user"),
})
  .or("text", "message")
  .messages({
    "object.missing": "Either text or message field is required",
  });

export const supportChatMarkReadSchema = Joi.object({
  threadId: commonSchemas.objectId,
  email: commonSchemas.email.optional(),
  anonId: commonSchemas.safeStringOptional(100),
});

export const supportChatAdminSendSchema = Joi.object({
  threadId: commonSchemas.objectId,
  message: commonSchemas.message,
});

// ==================== Prompts Schema ====================

export const promptSaveSchema = Joi.object({
  email: commonSchemas.email,
  prompt: commonSchemas.safeString(1, 5000),
  name: commonSchemas.safeString(1, 200).optional(),
});

export const promptLastSchema = Joi.object({
  email: commonSchemas.email,
});

// ==================== Tracking Schema ====================

export const trackSchema = Joi.object({
  click: commonSchemas.booleanOptional,
  promptInput: commonSchemas.safeStringOptional(5000),
  deviceType: commonSchemas.deviceType,
});

// ==================== Payment Schemas ====================

export const createPaymentIntentSchema = Joi.object({
  package: Joi.string().valid("hobby", "pro", "business").required(),
  billingType: Joi.string().valid("monthly", "yearly").required(),
  email: commonSchemas.email.optional(),
});

export const createSubscriptionSchema = Joi.object({
  package: Joi.string().valid("hobby", "pro", "business").required(),
  billingType: Joi.string().valid("monthly", "yearly").required(),
  email: commonSchemas.email,
});

export const paymentSuccessSchema = Joi.object({
  paymentIntentId: commonSchemas.safeString(1, 200),
  email: commonSchemas.email.optional(),
});


// ==================== Notification Schema ====================

export const notificationSchema = Joi.object({
  email: commonSchemas.email,
  type: Joi.string()
    .valid(
      "quota_reset",
      "payment_success",
      "payment_failed",
      "subscription_expired",
      "other"
    )
    .required(),
  message: commonSchemas.message,
  metadata: Joi.object().optional(),
});

// ==================== Referral Schema ====================

export const referralMeSchema = Joi.object({
  email: commonSchemas.email.optional(),
});

// ==================== Email Tracking Schemas ====================

export const emailTrackingPixelSchema = Joi.object({
  messageId: commonSchemas.objectId,
});

export const emailTrackingClickSchema = Joi.object({
  messageId: commonSchemas.objectId,
  url: commonSchemas.url,
});

export const emailUnsubscribeSchema = Joi.object({
  messageId: commonSchemas.objectId.optional(),
  email: commonSchemas.email.optional(),
  token: commonSchemas.safeStringOptional(200),
});

// ==================== General Click Schema ====================

export const generalClickSchema = Joi.object({
  clickType: commonSchemas.safeString(1, 100),
  metadata: Joi.object().optional(),
});

// ==================== Copy Feedback Schema ====================

export const copyFeedbackSchema = Joi.object({
  email: commonSchemas.email.optional(),
  feedback: commonSchemas.message,
  context: commonSchemas.safeStringOptional(500),
});

// ==================== Status Schemas ====================

export const statusCheckSchema = Joi.object({
  service: commonSchemas.safeString(1, 100).optional(),
});

export const statusHistorySchema = Joi.object({
  days: commonSchemas.positiveInteger.max(90).optional(),
});

// ==================== Query Parameter Schemas ====================

export const paginationSchema = Joi.object({
  page: commonSchemas.positiveInteger.max(1000).optional().default(1),
  limit: commonSchemas.positiveInteger.max(100).optional().default(10),
  sortBy: commonSchemas.safeStringOptional(50),
  sortOrder: Joi.string().valid("asc", "desc").optional().default("desc"),
});

export const dateRangeSchema = Joi.object({
  startDate: commonSchemas.isoDateOptional,
  endDate: commonSchemas.isoDateOptional,
});

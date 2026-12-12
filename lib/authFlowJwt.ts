import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";

const AUTH_FLOW_TOKEN_TTL_SECONDS = 45 * 60;

export type AuthFlowTokenPurpose = "email_verification" | "password_reset" | "analytics_track";

type BaseClaims = {
  purpose: AuthFlowTokenPurpose;
  email: string;
};

type EmailVerificationClaims = BaseClaims & {
  purpose: "email_verification";
  userId: string;
};

type PasswordResetClaims = BaseClaims & {
  purpose: "password_reset";
  otp: string;
};

type AnalyticsTrackClaims = BaseClaims & {
  purpose: "analytics_track";
  jti: string; // Used to ensure the token is single-use
};

export type AuthFlowClaims = EmailVerificationClaims | PasswordResetClaims | AnalyticsTrackClaims;

function getAuthFlowJwtSecret(): string {
  const secret = process.env.AUTH_FLOW_JWT_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error(
      "Missing or weak AUTH_FLOW_JWT_SECRET/JWT_SECRET. Set a secret with at least 32 characters.",
    );
  }
  return secret;
}

export function signAuthFlowToken(claims: AuthFlowClaims): string {
  return jwt.sign(claims, getAuthFlowJwtSecret(), {
    algorithm: "HS256",
    expiresIn: AUTH_FLOW_TOKEN_TTL_SECONDS,
    issuer: "pinegen-auth",
    audience: "pinegen-users",
  });
}

export type VerifyResult =
  | { valid: true; claims: AuthFlowClaims }
  | { valid: false; code: "expired" | "invalid"; message: string };

export function verifyAuthFlowToken(
  token: string,
  expectedPurpose: AuthFlowTokenPurpose,
): VerifyResult {
  try {
    const decoded = jwt.verify(token, getAuthFlowJwtSecret(), {
      algorithms: ["HS256"],
      issuer: "pinegen-auth",
      audience: "pinegen-users",
    }) as AuthFlowClaims;

    if (!decoded?.purpose || decoded.purpose !== expectedPurpose) {
      return {
        valid: false,
        code: "invalid",
        message: "Token purpose mismatch",
      };
    }

    if (!decoded?.email || typeof decoded.email !== "string") {
      return {
        valid: false,
        code: "invalid",
        message: "Token email claim missing",
      };
    }

    if (
      expectedPurpose === "email_verification" &&
      (!("userId" in decoded) || !decoded.userId)
    ) {
      return {
        valid: false,
        code: "invalid",
        message: "Token userId claim missing",
      };
    }

    return { valid: true, claims: decoded };
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      return {
        valid: false,
        code: "expired",
        message: "Token has expired",
      };
    }

    if (error instanceof JsonWebTokenError) {
      return {
        valid: false,
        code: "invalid",
        message: "Token is invalid",
      };
    }

    return {
      valid: false,
      code: "invalid",
      message: "Token verification failed",
    };
  }
}

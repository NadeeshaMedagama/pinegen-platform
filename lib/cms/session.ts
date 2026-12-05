import jwt from "jsonwebtoken";
import path from "path";
import dotenv from "dotenv";
import {
  permissionsForCmsRole,
  normalizeCmsRole,
  type CmsPermission,
  type CmsRole,
} from "@/lib/cms/rbac";

const COOKIE_NAME = "cms_editor_session";
const TOKEN_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const CMS_PREVIEW_TOKEN_MAX_AGE_SEC = 60 * 60 * 6; // 6 hours

export { COOKIE_NAME, TOKEN_MAX_AGE_SEC, CMS_PREVIEW_TOKEN_MAX_AGE_SEC };

export type CmsSession = {
  userId: string;
  email: string;
  role: CmsRole;
  permissions: CmsPermission[];
  isBootstrapAdmin?: boolean;
};

let envLoaded = false;

function loadCmsEnvFallback(): void {
  if (envLoaded) return;
  envLoaded = true;

  const candidates = [
    path.join(process.cwd(), ".env.local"),
    path.join(process.cwd(), ".env"),
    path.join(process.cwd(), "..", "..", ".env.local"),
    path.join(process.cwd(), "..", "..", ".env"),
  ];

  for (const candidate of candidates) {
    dotenv.config({ path: candidate, override: false });
  }
}

export function getCmsSessionSecret(): string {
  loadCmsEnvFallback();
  const s = process.env.CMS_SESSION_SECRET?.trim();
  if (!s) {
    throw new Error("CMS_SESSION_SECRET is required for the CMS editor.");
  }
  return s;
}

export function getCmsAdminCredentials(): { email: string; password: string } {
  loadCmsEnvFallback();
  const email = process.env.CMS_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.CMS_ADMIN_PASSWORD?.trim();
  if (!email || !password) {
    throw new Error(
      "CMS_ADMIN_EMAIL and CMS_ADMIN_PASSWORD must be set for the CMS admin.",
    );
  }
  return { email, password };
}

/** @deprecated Use CMS_ADMIN_EMAIL/CMS_ADMIN_PASSWORD + managed cms_users. */
export function getCmsEditorCredentials(): { email: string; password: string } {
  throw new Error(
    "Shared CMS_EDITOR_EMAIL/CMS_EDITOR_PASSWORD login has been disabled. Use CMS_ADMIN_EMAIL/CMS_ADMIN_PASSWORD or a managed CMS user.",
  );
}

export function buildCmsSession(params: {
  userId: string;
  email: string;
  role: CmsRole;
  isBootstrapAdmin?: boolean;
}): CmsSession {
  const role = normalizeCmsRole(params.role);
  return {
    userId: params.userId,
    email: params.email.trim().toLowerCase(),
    role,
    permissions: permissionsForCmsRole(role),
    isBootstrapAdmin: params.isBootstrapAdmin,
  };
}

export function signCmsSessionToken(session: CmsSession): string {
  return jwt.sign(
    {
      sub: session.email,
      uid: session.userId,
      role: session.role,
      permissions: session.permissions,
      bootstrap: session.isBootstrapAdmin === true,
      typ: "cms_editor",
    },
    getCmsSessionSecret(),
    {
      expiresIn: TOKEN_MAX_AGE_SEC,
    },
  );
}

export function signCmsPreviewToken(session: CmsSession): string {
  return jwt.sign(
    {
      sub: session.email,
      uid: session.userId,
      typ: "cms_preview",
    },
    getCmsSessionSecret(),
    {
      expiresIn: CMS_PREVIEW_TOKEN_MAX_AGE_SEC,
    },
  );
}

export function verifyCmsPreviewToken(
  token: string | undefined | null,
): Pick<CmsSession, "userId" | "email"> | null {
  if (!token?.trim()) return null;
  try {
    let secret: string;
    try {
      secret = getCmsSessionSecret();
    } catch {
      return null;
    }
    const payload = jwt.verify(token.trim(), secret, {
      algorithms: ["HS256"],
    }) as {
      sub?: string;
      uid?: string;
      typ?: string;
    };
    if (payload.typ !== "cms_preview" || !payload.sub || !payload.uid) {
      return null;
    }
    return {
      userId: payload.uid,
      email: payload.sub.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function verifyCmsSession(
  token: string | undefined | null,
): CmsSession | null {
  if (!token?.trim()) return null;
  try {
    let secret: string;
    try {
      secret = getCmsSessionSecret();
    } catch {
      return null;
    }
    const payload = jwt.verify(token.trim(), secret, {
      algorithms: ["HS256"],
    }) as {
      sub?: string;
      uid?: string;
      role?: string;
      permissions?: string[];
      bootstrap?: boolean;
      typ?: string;
    };
    if (payload.typ !== "cms_editor" || !payload.sub) return null;
    const role = normalizeCmsRole(payload.role);
    return {
      userId: payload.uid || payload.sub,
      email: payload.sub.trim().toLowerCase(),
      role,
      permissions: permissionsForCmsRole(role),
      isBootstrapAdmin: payload.bootstrap === true,
    };
  } catch {
    return null;
  }
}

export function verifyCmsSessionToken(
  token: string | undefined | null,
): string | null {
  return verifyCmsSession(token)?.email ?? null;
}

import { NextResponse } from "next/server";
import { guardCmsLogin } from "@/lib/cms/cms-api-guard";
import { clearCmsRateLimit, getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import {
  buildCmsSession,
  COOKIE_NAME,
  TOKEN_MAX_AGE_SEC,
  getCmsAdminCredentials,
  signCmsSessionToken,
} from "@/lib/cms/session";
import { verifyCmsPassword } from "@/lib/cms/password-hash";
import { CmsUserRepository } from "@/lib/cms/repository/CmsUserRepository";
import { safeEqualString } from "@/lib/cms/verify-editor-password";

export async function POST(req: Request) {
  const blocked = guardCmsLogin(req);
  if (blocked) return blocked;

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const admin = getCmsAdminCredentials();
    let session = null;

    if (
      safeEqualString(email, admin.email) &&
      safeEqualString(password, admin.password)
    ) {
      session = buildCmsSession({
        userId: "env-admin",
        email: admin.email,
        role: "admin",
        isBootstrapAdmin: true,
      });
    } else {
      const repo = new CmsUserRepository();
      const user = await repo.findByEmail(email);
      if (
        user?.status === "active" &&
        verifyCmsPassword(password, user.passwordHash)
      ) {
        session = buildCmsSession({
          userId: user.id,
          email: user.email,
          role: user.role,
        });
        await repo.markLogin(user.id);
      }
    }

    if (!session) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ip = getCmsClientIp(req);
    clearCmsRateLimit("login", ip);

    const token = signCmsSessionToken(session);
    const res = NextResponse.json({
      ok: true,
      user: {
        email: session.email,
        role: session.role,
        permissions: session.permissions,
      },
    });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: TOKEN_MAX_AGE_SEC,
    });
    return res;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Login failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

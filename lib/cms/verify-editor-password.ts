import { timingSafeEqual } from "crypto";
import { getCmsAdminCredentials, type CmsSession } from "@/lib/cms/session";
import { CmsUserRepository } from "@/lib/cms/repository/CmsUserRepository";
import { verifyCmsPassword } from "@/lib/cms/password-hash";

export function safeEqualString(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Verify the current CMS user's password for sensitive mutations. */
export async function verifyCmsSensitivePassword(
  session: CmsSession,
  password: string,
): Promise<boolean> {
  if (session.isBootstrapAdmin) {
    const expected = getCmsAdminCredentials();
    return safeEqualString(session.email, expected.email) &&
      safeEqualString(password, expected.password);
  }

  const user = await new CmsUserRepository().findByEmail(session.email);
  if (!user || user.status !== "active") return false;
  return verifyCmsPassword(password, user.passwordHash);
}

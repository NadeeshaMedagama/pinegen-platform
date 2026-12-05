import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import { CmsUserRepository } from "@/lib/cms/repository/CmsUserRepository";
import { normalizeCmsRole } from "@/lib/cms/rbac";

const createUserSchema = z
  .object({
    email: z.string().email().max(320),
    password: z.string().min(12).max(512),
    role: z.enum(["admin", "publisher", "editor"]).default("editor"),
  })
  .strict();

function publicUser(user: Awaited<ReturnType<CmsUserRepository["createUser"]>>) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    createdBy: user.createdBy,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function GET(req: Request) {
  const auth = await requireCmsPermission(req, "settings:manage", "read");
  if (auth instanceof NextResponse) return auth;

  try {
    const users = await new CmsUserRepository().listUsers();
    return NextResponse.json({ users: users.map(publicUser) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not load CMS users";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "settings:manage", "write");
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const repo = new CmsUserRepository();
    const user = await repo.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      role: normalizeCmsRole(parsed.data.role),
      createdBy: auth.email,
    });

    logCmsAudit("cms.settings.user.create", {
      createdUser: user.email,
      role: user.role,
      createdBy: auth.email,
      ip: getCmsClientIp(req),
    });

    return NextResponse.json({ ok: true, user: publicUser(user) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not create CMS user";
    const status = msg.toLowerCase().includes("duplicate") ? 409 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}


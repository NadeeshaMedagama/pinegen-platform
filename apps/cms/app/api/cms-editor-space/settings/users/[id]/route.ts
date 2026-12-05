import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guardCmsContentMutation,
  requireCmsPermission,
} from "@/lib/cms/cms-api-guard";
import { logCmsAudit } from "@/lib/cms/cms-audit-log";
import { getCmsClientIp } from "@/lib/cms/cms-rate-limit";
import {
  CmsUserRepository,
  type CmsUserStatus,
} from "@/lib/cms/repository/CmsUserRepository";
import { isCmsSelfAdminLockout, normalizeCmsRole } from "@/lib/cms/rbac";

const updateUserSchema = z
  .object({
    role: z.enum(["admin", "publisher", "editor"]).optional(),
    status: z.enum(["active", "disabled"]).optional(),
    password: z.string().min(12).max(512).optional(),
  })
  .strict()
  .refine((value) => value.role || value.status || value.password, {
    message: "At least one field must be updated.",
  });

function publicUser(user: Awaited<ReturnType<CmsUserRepository["updateUser"]>>) {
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

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const writeGuard = guardCmsContentMutation(req);
  if (writeGuard) return writeGuard;

  const auth = await requireCmsPermission(req, "settings:manage", "write");
  if (auth instanceof NextResponse) return auth;

  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const patch = parsed.data;
    const nextRole = patch.role ? normalizeCmsRole(patch.role) : undefined;
    if (
      isCmsSelfAdminLockout({
        actorUserId: auth.userId,
        targetUserId: id,
        nextRole,
        nextStatus: patch.status as CmsUserStatus | undefined,
      })
    ) {
      return NextResponse.json(
        {
          error:
            "You cannot disable or demote your own CMS admin account while signed in.",
        },
        { status: 400 },
      );
    }
    const user = await new CmsUserRepository().updateUser(id, {
      role: nextRole,
      status: patch.status as CmsUserStatus | undefined,
      password: patch.password,
    });

    logCmsAudit("cms.settings.user.update", {
      updatedUser: user.email,
      role: patch.role,
      status: patch.status,
      passwordReset: Boolean(patch.password),
      updatedBy: auth.email,
      ip: getCmsClientIp(req),
    });

    return NextResponse.json({ ok: true, user: publicUser(user) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not update CMS user";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}


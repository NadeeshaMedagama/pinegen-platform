export type CmsRole = "admin" | "publisher" | "editor";

export type CmsPermission =
  | "content:read"
  | "content:draft"
  | "content:publish"
  | "history:delete"
  | "settings:manage";

const ROLE_PERMISSIONS: Record<CmsRole, readonly CmsPermission[]> = {
  admin: [
    "content:read",
    "content:draft",
    "content:publish",
    "history:delete",
    "settings:manage",
  ],
  publisher: ["content:read", "content:draft", "content:publish"],
  editor: ["content:read", "content:draft"],
};

export function normalizeCmsRole(value: unknown): CmsRole {
  return value === "admin" || value === "publisher" || value === "editor"
    ? value
    : "editor";
}

export function permissionsForCmsRole(role: CmsRole): CmsPermission[] {
  return [...ROLE_PERMISSIONS[role]];
}

export function cmsRoleHasPermission(
  role: CmsRole,
  permission: CmsPermission,
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isCmsSelfAdminLockout(params: {
  actorUserId: string;
  targetUserId: string;
  nextRole?: CmsRole;
  nextStatus?: "active" | "disabled";
}): boolean {
  if (params.actorUserId !== params.targetUserId) return false;
  if (params.nextStatus === "disabled") return true;
  return params.nextRole !== undefined && params.nextRole !== "admin";
}


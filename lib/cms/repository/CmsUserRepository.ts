import { getSupabaseCmsClient } from "@/lib/supabase/cms-client";
import { hashCmsPassword } from "@/lib/cms/password-hash";
import { normalizeCmsRole, type CmsRole } from "@/lib/cms/rbac";

export type CmsUserStatus = "active" | "disabled";

export type CmsUserRecord = {
  id: string;
  email: string;
  passwordHash: string;
  role: CmsRole;
  status: CmsUserStatus;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
};

function mapUser(row: Record<string, unknown>): CmsUserRecord {
  return {
    id: String(row.id),
    email: String(row.email ?? ""),
    passwordHash: String(row.password_hash ?? ""),
    role: normalizeCmsRole(row.role),
    status: row.status === "disabled" ? "disabled" : "active",
    createdBy:
      typeof row.created_by === "string" ? row.created_by : null,
    createdAt:
      typeof row.created_at === "string" ? row.created_at : null,
    updatedAt:
      typeof row.updated_at === "string" ? row.updated_at : null,
    lastLoginAt:
      typeof row.last_login_at === "string" ? row.last_login_at : null,
  };
}

export class CmsUserRepository {
  async findByEmail(email: string): Promise<CmsUserRecord | null> {
    const db = getSupabaseCmsClient();
    const normalized = email.trim().toLowerCase();
    const { data, error } = await db
      .from("cms_users")
      .select(
        "id,email,password_hash,role,status,created_by,created_at,updated_at,last_login_at",
      )
      .eq("email", normalized)
      .maybeSingle();

    if (error) {
      console.error("[CmsUserRepository] findByEmail failed", {
        email: normalized,
        error,
      });
      return null;
    }
    return data ? mapUser(data as Record<string, unknown>) : null;
  }

  async listUsers(): Promise<CmsUserRecord[]> {
    const db = getSupabaseCmsClient();
    const { data, error } = await db
      .from("cms_users")
      .select(
        "id,email,password_hash,role,status,created_by,created_at,updated_at,last_login_at",
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`[CmsUserRepository] listUsers failed: ${error.message}`);
    }
    return ((data ?? []) as Record<string, unknown>[]).map(mapUser);
  }

  async createUser(params: {
    email: string;
    password: string;
    role: CmsRole;
    createdBy: string;
  }): Promise<CmsUserRecord> {
    const db = getSupabaseCmsClient();
    const now = new Date().toISOString();
    const row = {
      email: params.email.trim().toLowerCase(),
      password_hash: hashCmsPassword(params.password),
      role: params.role,
      status: "active",
      created_by: params.createdBy,
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await db
      .from("cms_users")
      .insert(row)
      .select(
        "id,email,password_hash,role,status,created_by,created_at,updated_at,last_login_at",
      )
      .single();

    if (error) {
      throw new Error(`[CmsUserRepository] createUser failed: ${error.message}`);
    }
    return mapUser(data as Record<string, unknown>);
  }

  async updateUser(
    id: string,
    patch: {
      role?: CmsRole;
      status?: CmsUserStatus;
      password?: string;
    },
  ): Promise<CmsUserRecord> {
    const db = getSupabaseCmsClient();
    const update: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.role) update.role = patch.role;
    if (patch.status) update.status = patch.status;
    if (patch.password) update.password_hash = hashCmsPassword(patch.password);

    const { data, error } = await db
      .from("cms_users")
      .update(update)
      .eq("id", id)
      .select(
        "id,email,password_hash,role,status,created_by,created_at,updated_at,last_login_at",
      )
      .single();

    if (error) {
      throw new Error(`[CmsUserRepository] updateUser failed: ${error.message}`);
    }
    return mapUser(data as Record<string, unknown>);
  }

  async markLogin(id: string): Promise<void> {
    const db = getSupabaseCmsClient();
    await db
      .from("cms_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", id);
  }
}


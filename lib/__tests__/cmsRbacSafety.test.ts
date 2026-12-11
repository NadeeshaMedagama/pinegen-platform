import {
  buildCmsSession,
  signCmsPreviewToken,
  signCmsSessionToken,
  verifyCmsPreviewToken,
  verifyCmsSession,
} from "../cms/session";
import { cmsPreviewRowMatchesOwner } from "../cms/resolve-cms-preview";
import {
  cmsRoleHasPermission,
  isCmsSelfAdminLockout,
  permissionsForCmsRole,
} from "../cms/rbac";
import {
  hashCmsPassword,
  verifyCmsPassword,
} from "../cms/password-hash";
import { cmsPageLockKey } from "../cms/repository/CmsLockRepository";

describe("CMS RBAC safety", () => {
  const previousSecret = process.env.CMS_SESSION_SECRET;

  beforeAll(() => {
    process.env.CMS_SESSION_SECRET = "test-secret-for-cms-rbac";
  });

  afterAll(() => {
    process.env.CMS_SESSION_SECRET = previousSecret;
  });

  it("gives settings access only to admins", () => {
    expect(cmsRoleHasPermission("admin", "settings:manage")).toBe(true);
    expect(cmsRoleHasPermission("publisher", "settings:manage")).toBe(false);
    expect(cmsRoleHasPermission("editor", "settings:manage")).toBe(false);
  });

  it("allows editors to draft but not publish", () => {
    expect(permissionsForCmsRole("editor")).toContain("content:draft");
    expect(permissionsForCmsRole("editor")).not.toContain("content:publish");
    expect(permissionsForCmsRole("publisher")).toContain("content:publish");
  });

  it("hashes CMS user passwords and rejects wrong passwords", () => {
    const hash = hashCmsPassword("long-enough-password");
    expect(hash).toMatch(/^scrypt\$/);
    expect(verifyCmsPassword("long-enough-password", hash)).toBe(true);
    expect(verifyCmsPassword("wrong-password", hash)).toBe(false);
  });

  it("stores role and permissions in CMS sessions", () => {
    const session = buildCmsSession({
      userId: "user-1",
      email: "Editor@Example.com",
      role: "publisher",
    });
    const token = signCmsSessionToken(session);
    const verified = verifyCmsSession(token);

    expect(verified).toEqual(
      expect.objectContaining({
        userId: "user-1",
        email: "editor@example.com",
        role: "publisher",
      }),
    );
    expect(verified?.permissions).toContain("content:publish");
  });

  it("binds CMS preview tokens and rows to the editor user", () => {
    const session = buildCmsSession({
      userId: "editor-1",
      email: "Editor@Example.com",
      role: "editor",
    });
    const token = signCmsPreviewToken(session);
    const verified = verifyCmsPreviewToken(token);

    expect(verified).toEqual({
      userId: "editor-1",
      email: "editor@example.com",
    });
    expect(
      cmsPreviewRowMatchesOwner(
        { draftOwnerId: "editor-1" },
        verified?.userId ?? null,
      ),
    ).toBe(true);
    expect(
      cmsPreviewRowMatchesOwner(
        { draftOwnerId: "other-editor" },
        verified?.userId ?? null,
      ),
    ).toBe(false);
  });

  it("uses stable page lock keys", () => {
    expect(cmsPageLockKey("faq", "AU")).toBe("page:faq:au");
  });

  it("prevents admins from disabling or demoting their own managed account", () => {
    expect(
      isCmsSelfAdminLockout({
        actorUserId: "admin-1",
        targetUserId: "admin-1",
        nextStatus: "disabled",
      }),
    ).toBe(true);
    expect(
      isCmsSelfAdminLockout({
        actorUserId: "admin-1",
        targetUserId: "admin-1",
        nextRole: "editor",
      }),
    ).toBe(true);
    expect(
      isCmsSelfAdminLockout({
        actorUserId: "admin-1",
        targetUserId: "admin-2",
        nextRole: "editor",
      }),
    ).toBe(false);
  });
});


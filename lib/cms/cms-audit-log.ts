import { serverLogger } from "@/lib/serverLogger";

type CmsAuditEvent =
  | "cms.history.delete"
  | "cms.draft.save"
  | "cms.content.publish"
  | "cms.settings.user.create"
  | "cms.settings.user.update"
  | "cms.lock.acquire"
  | "cms.lock.release";

export function logCmsAudit(
  event: CmsAuditEvent,
  details: Record<string, unknown>,
): void {
  serverLogger.info(`[CMS Audit] ${event}`, {
    event,
    ...details,
    timestamp: new Date().toISOString(),
  });
}

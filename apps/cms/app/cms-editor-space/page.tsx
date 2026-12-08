import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  cmsEditorSurfaceLabel,
  isHostedProductionCmsHost,
} from "@/lib/cms/environment";
import { cmsProductionOriginFromEnv } from "@/lib/cms/production-host";
import {
  defaultCmsPreviewSiteTarget,
  resolveCmsPreviewSiteOrigins,
} from "@/lib/cms/preview-site-targets";
import {
  COOKIE_NAME,
  signCmsPreviewToken,
  verifyCmsSession,
} from "@/lib/cms/session";
import { CmsUserRepository } from "@/lib/cms/repository/CmsUserRepository";
import CmsEditorDashboard from "./CmsEditorDashboard";

export default async function CmsEditorSpacePage() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const session = verifyCmsSession(token);
  if (!session) {
    redirect("/cms-editor-space/login");
  }
  if (!session.isBootstrapAdmin) {
    const user = await new CmsUserRepository().findByEmail(session.email);
    if (!user || user.status !== "active" || user.role !== session.role) {
      redirect("/cms-editor-space/login");
    }
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const previewSiteOrigins = resolveCmsPreviewSiteOrigins();
  const defaultPreviewSite = defaultCmsPreviewSiteTarget();
  const environmentLabel = cmsEditorSurfaceLabel(host || previewSiteOrigins.qa);
  const readOnly = !isHostedProductionCmsHost(host || previewSiteOrigins.qa);
  const productionCmsOrigin = cmsProductionOriginFromEnv();
  return (
    <CmsEditorDashboard
      previewSiteOrigins={previewSiteOrigins}
      defaultPreviewSite={defaultPreviewSite}
      environmentLabel={environmentLabel}
      productionCmsOrigin={productionCmsOrigin}
      readOnly={readOnly}
      currentUser={{
        userId: session.userId,
        email: session.email,
        role: session.role,
        permissions: session.permissions,
        previewToken: signCmsPreviewToken(session),
      }}
    />
  );
}

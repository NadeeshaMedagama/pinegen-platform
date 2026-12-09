import type { Metadata } from "next";
import { cmsProductionOriginFromEnv } from "@/lib/cms/production-host";
import { CmsEditorShell } from "./CmsEditorShell";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "CMS Admin | PineGen",
};

export default function CmsEditorSpaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cmsOrigin = cmsProductionOriginFromEnv();

  return <CmsEditorShell cmsOrigin={cmsOrigin}>{children}</CmsEditorShell>;
}

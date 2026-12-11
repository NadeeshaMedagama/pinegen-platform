"use client";

import { CmsThemeProvider, CmsThemeToggle } from "./CmsThemeProvider";
import {
  cmsShellBgClass,
  cmsShellHeaderClass,
  cmsShellLogoClass,
  cmsTextMutedXs,
  cmsTextPrimary,
} from "./cms-ui-classes";

export function CmsEditorShell({
  cmsOrigin,
  children,
}: {
  cmsOrigin: string | null;
  children: React.ReactNode;
}) {
  return (
    <CmsThemeProvider>
      <div className={cmsShellBgClass}>
        <header className={cmsShellHeaderClass}>
          <div className="flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-6 xl:px-8">
            <div className="flex items-center gap-2">
              <span className={cmsShellLogoClass} aria-hidden>
                PG
              </span>
              <div>
                <p className={`text-sm font-semibold ${cmsTextPrimary}`}>
                  PineGen CMS
                </p>
                <p className={cmsTextMutedXs}>
                  Content console{cmsOrigin ? ` (${cmsOrigin})` : ""}
                </p>
              </div>
            </div>
            <CmsThemeToggle />
          </div>
        </header>
        <div className="w-full px-4 pb-16 pt-6 sm:px-6 xl:px-8">{children}</div>
      </div>
    </CmsThemeProvider>
  );
}

"use client";

import React, { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  cmsCardClass,
  cmsCollapsibleBtnClass,
  cmsCollapsibleIconClass,
  cmsTextMutedXs,
  cmsTextPrimary,
} from "./cms-ui-classes";

export function CmsCollapsibleSection({
  title,
  description,
  defaultOpen = false,
  actions,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section className={cmsCardClass}>
      <div className={`flex items-start gap-2 p-5 ${open ? "pb-0" : ""}`}>
        <button
          type="button"
          className={cmsCollapsibleBtnClass}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
        >
          <ChevronDown
            className={`${cmsCollapsibleIconClass} ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <h2 className={`text-base font-semibold ${cmsTextPrimary}`}>
              {title}
            </h2>
            {description ? (
              <p className={`mt-1 ${cmsTextMutedXs}`}>{description}</p>
            ) : null}
          </div>
          <span className={`shrink-0 text-xs font-semibold ${cmsTextMutedXs}`}>
            {open ? "Collapse" : "Expand"}
          </span>
        </button>
        {actions ? (
          <div className="shrink-0 pt-0.5" onClick={(e) => e.stopPropagation()}>
            {actions}
          </div>
        ) : null}
      </div>
      {open ? (
        <div id={panelId} className="p-5 pt-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}

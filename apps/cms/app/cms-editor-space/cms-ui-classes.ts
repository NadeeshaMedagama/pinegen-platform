/** Shared CMS editor classes - palette & tokens: cms-theme-colors.css */

export const cmsInputClass =
  "mt-1 w-full rounded-md border border-[var(--cms-border)] bg-[var(--cms-input-bg)] px-3 py-2 text-sm text-[var(--cms-text)] outline-none placeholder:text-[var(--cms-text-muted)]/70 focus:border-[var(--cms-accent)] focus:ring-1 focus:ring-[var(--cms-accent)]/25";

export const cmsLabelClass = "block text-sm font-medium text-[var(--cms-text)]";

export const cmsSeoInputClass =
  "mt-1 w-full rounded-md border border-[var(--cms-border)] bg-[var(--cms-input-bg)] px-2 py-1.5 text-xs text-[var(--cms-text)] outline-none placeholder:text-[var(--cms-text-muted)]/70 focus:border-[var(--cms-accent)] focus:ring-1 focus:ring-[var(--cms-accent)]/25";

export const cmsSeoLabelClass =
  "block text-[11px] font-medium text-[var(--cms-text-muted)]";

export const cmsCardClass =
  "rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface)]";

export const cmsBtnSecondary =
  "rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] px-3 py-2 text-sm font-medium text-[var(--cms-text)] hover:bg-[var(--cms-hover)] disabled:opacity-50";

export const cmsBtnSecondaryMuted =
  "rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] px-3 py-2 text-sm font-medium text-[var(--cms-text-muted)] hover:bg-[var(--cms-hover)]";

export const cmsBtnIcon =
  "inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] text-[var(--cms-text)] hover:bg-[var(--cms-hover)] focus:outline-none focus:ring-1 focus:ring-[var(--cms-accent)]/30";

export const cmsBtnPrimary =
  "rounded-md bg-[var(--cms-accent)] px-4 py-2 text-sm font-semibold text-[var(--cms-primary-fg)] hover:bg-[var(--cms-accent-soft)] disabled:opacity-50";

export const cmsHeadingLg = "text-lg font-semibold text-[var(--cms-text)]";

export const cmsHeadingSm = "text-sm font-semibold text-[var(--cms-text)]";

export const cmsTextMuted = "text-sm text-[var(--cms-text-muted)]";

export const cmsTextMutedXs = "text-xs text-[var(--cms-text-muted)]";

export const cmsTextPrimary = "text-[var(--cms-text)]";

export const cmsTextSecondary = "text-sm text-[var(--cms-text-muted)]";

export const cmsStatusInfo =
  "border border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text)]";

export function cmsStatusBoxClass(tone: "info" | "ok" | "err"): string {
  const base = cmsStatusInfo;
  if (tone === "ok") {
    return base;
  }
  if (tone === "err") {
    return `${base} text-[var(--cms-danger)]`;
  }
  return base;
}

export const cmsTabListBorder =
  "flex flex-wrap gap-1 border-b border-[var(--cms-border)]";

export function cmsTabClass(active: boolean): string {
  const base =
    "relative rounded-t-md px-4 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-1 focus-visible:ring-[var(--cms-accent)]/30";
  if (active) {
    return `${base} border border-b-0 border-[var(--cms-border-strong)] bg-[var(--cms-surface)] text-[var(--cms-text)]`;
  }
  return `${base} border border-transparent text-[var(--cms-text-muted)] hover:bg-[var(--cms-hover)] hover:text-[var(--cms-text)]`;
}

export function cmsPillSelectClass(active: boolean): string {
  if (active) {
    return "rounded-md border border-[var(--cms-accent)] bg-[var(--cms-accent)] text-[var(--cms-primary-fg)]";
  }
  return "rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] text-[var(--cms-text-muted)] hover:border-[var(--cms-accent-soft)] hover:bg-[var(--cms-hover)] hover:text-[var(--cms-text)]";
}

export const cmsSectionPanelClass =
  "rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-panel)]/35 p-5 dark:bg-[var(--cms-surface)]";

export const cmsAlertWarningClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text)]";

export const cmsAlertLockClass = cmsAlertWarningClass;

export const cmsAlertInfoClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text)]";

export const cmsChangedFieldsClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-panel)]/25 text-[var(--cms-text)] dark:bg-[var(--cms-surface)]";

export const cmsChangedFieldBadgeClass =
  "rounded-full border border-[var(--cms-border-strong)] bg-[var(--cms-input-bg)] px-2.5 py-1 text-xs font-medium text-[var(--cms-text)]";

export const cmsEnvBadgeClass =
  "inline-flex items-center gap-2 rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-panel)]/30 px-3 py-1 text-xs font-medium uppercase tracking-wide text-[var(--cms-text-muted)] dark:bg-[var(--cms-surface)]";

export const cmsEnvBadgeValueClass =
  "rounded bg-[var(--cms-input-bg)] px-2 py-0.5 text-[var(--cms-text)]";

export const cmsPreviewBannerClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-input-bg)] text-[var(--cms-text)]";

export const cmsPreviewSiteActiveClass =
  "rounded-md border border-[var(--cms-accent)] bg-[var(--cms-accent)] text-[var(--cms-primary-fg)]";

export const cmsPreviewSiteInactiveClass =
  "rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] text-[var(--cms-text-muted)] hover:border-[var(--cms-accent-soft)] hover:bg-[var(--cms-hover)] hover:text-[var(--cms-text)]";

export const cmsLinkClass =
  "text-sm font-medium text-[var(--cms-accent)] underline-offset-2 hover:text-[var(--cms-accent-soft)] hover:underline dark:hover:text-[var(--cms-text)]";

export const cmsModalClass =
  "max-h-[90dvh] overflow-y-auto rounded-lg border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] p-6 shadow-lg dark:shadow-none";

export const cmsActionRestoreClass =
  "rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] px-3 py-1.5 text-sm font-medium text-[var(--cms-text)] hover:bg-[var(--cms-hover)]";

export const cmsActionDeleteClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface)] px-3 py-1.5 text-sm font-medium text-[var(--cms-danger)] hover:bg-[var(--cms-hover)]";

export const cmsInputChangedClass =
  "border-[var(--cms-accent)] bg-[var(--cms-panel)]/20 dark:bg-[var(--cms-input-bg)]";

export const cmsNestedPanelClass =
  "rounded-md border border-[var(--cms-border)] bg-[var(--cms-panel)]/20 p-4 dark:bg-[var(--cms-input-bg)]";

export const cmsShellBgClass =
  "min-h-dvh bg-[var(--cms-bg)] text-[var(--cms-text)] antialiased";

export const cmsShellHeaderClass =
  "border-b border-[var(--cms-border)] bg-[var(--cms-surface)]";

export const cmsShellLogoClass =
  "flex h-9 w-9 items-center justify-center rounded-md border border-[var(--cms-border-strong)] bg-[var(--cms-accent)] text-sm font-semibold text-[var(--cms-primary-fg)]";

export const cmsTabBadgeClass =
  "ml-2 inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[var(--cms-panel)]/50 px-1.5 text-xs font-bold text-[var(--cms-accent)] dark:bg-[var(--cms-accent)] dark:text-[var(--cms-primary-fg)]";

export const cmsHistoryProtectedClass =
  "ml-2 rounded-full bg-[var(--cms-panel)]/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--cms-text-muted)] dark:bg-[var(--cms-input-bg)]";

export const cmsShowPasswordBtnClass =
  "absolute inset-y-0 right-2 my-auto rounded px-2 text-xs font-semibold text-[var(--cms-text-muted)] hover:bg-[var(--cms-hover)] hover:text-[var(--cms-text)]";

export const cmsCopyBtnClass =
  "absolute inset-y-0 right-14 my-auto rounded px-2 text-xs font-semibold text-[var(--cms-text-muted)] hover:bg-[var(--cms-hover)] hover:text-[var(--cms-text)] disabled:cursor-not-allowed disabled:opacity-40";

export const cmsIframeWrapClass =
  "overflow-hidden rounded-md border border-[var(--cms-border)] bg-[var(--cms-input-bg)]";

export const cmsDividerClass = "divide-y divide-[var(--cms-border)]";

export const cmsPanelDividerClass = "border-b border-[var(--cms-border)]";

export const cmsTableHeadClass =
  "sticky top-0 z-20 border-b border-[var(--cms-border)] bg-[var(--cms-panel)]/30 text-xs uppercase tracking-wide text-[var(--cms-text-muted)] dark:bg-[var(--cms-input-bg)]";

export const cmsTableHeadStickyClass =
  "sticky left-0 z-30 bg-[var(--cms-panel)]/30 dark:bg-[var(--cms-input-bg)]";

export const cmsTableRowBorderClass =
  "border-b border-[var(--cms-border)] align-top";

export const cmsTablePathCellClass =
  "sticky left-0 z-10 border-r border-[var(--cms-border)] bg-[var(--cms-surface)] px-3 py-2 font-mono text-xs text-[var(--cms-text)]";

export const cmsCategoryCountActiveClass =
  "shrink-0 rounded-full bg-[var(--cms-accent)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--cms-primary-fg)]";

export const cmsCategoryCountInactiveClass =
  "shrink-0 rounded-full bg-[var(--cms-panel)]/40 px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--cms-text-muted)] dark:bg-[var(--cms-input-bg)]";

export const cmsCodeInlineClass =
  "rounded bg-[var(--cms-panel)]/35 px-1 text-xs text-[var(--cms-text)] dark:bg-[var(--cms-input-bg)]";

export const cmsRemoveLinkClass =
  "text-xs text-[var(--cms-danger)] hover:underline";

export const cmsBtnDanger =
  "rounded-md bg-[var(--cms-danger)] px-4 py-2 text-sm font-semibold text-[var(--cms-primary-fg)] hover:opacity-90 disabled:opacity-50 dark:text-[var(--cms-text)]";

export const cmsCollapsibleBtnClass =
  "-m-1 flex min-w-0 flex-1 items-start gap-2 rounded-md p-1 text-left hover:bg-[var(--cms-hover)]";

export const cmsCollapsibleIconClass =
  "mt-0.5 h-5 w-5 shrink-0 text-[var(--cms-text-muted)] transition-transform duration-200";

export const cmsFaqItemBtnClass =
  "flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left hover:bg-[var(--cms-hover)]";

export const cmsFaqChevronClass =
  "h-4 w-4 shrink-0 text-[var(--cms-text-muted)] transition-transform duration-200";

export const cmsEmptyStateClass =
  "rounded-lg border border-dashed border-[var(--cms-border-strong)] px-4 py-6 text-center text-[var(--cms-text-muted)]";

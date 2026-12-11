"use client";

import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useLayoutEffect,
} from "react";
import { createPortal } from "react-dom";
import { useRouter, usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import {
  US,
  GB,
  AU,
  SG,
  AE,
  TR,
  CA,
  SA,
  ZA,
  PH,
  TH,
  PL,
  NL,
  FR,
} from "country-flag-icons/react/3x2";
import {
  SWITCHER_REGIONS,
  appendRegionOverrideQuery,
  areClientCookiesEnabled,
  getCountrySwitcherUrl,
  getSwitcherDisplayRegion,
  persistManualRegionSelection,
} from "@/app/lib/regionUtils";
import { isTrialPathname } from "@/lib/trial-route";
import { regions } from "@/config/regions";
import type { RegionCode } from "@/config/regions";
import {
  EXCLUSIVE_PANEL_IDS,
  useExclusivePanel,
} from "@/app/lib/ExclusivePanelContext";

const P = EXCLUSIVE_PANEL_IDS;
const PANEL_ANIM_MS = 220;
const DROPDOWN_MAX_WIDTH = 720;
const LG_BREAKPOINT_PX = 1024;

/** Match Tailwind `lg:` - only one CountrySwitcher instance should own the portal */
function useIsLgViewport() {
  const [isLg, setIsLg] = useState<boolean | null>(null);

  useLayoutEffect(() => {
    const mq = window.matchMedia(`(min-width: ${LG_BREAKPOINT_PX}px)`);
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return isLg;
}

const REGION_FLAGS: Partial<
  Record<
    RegionCode,
    React.ComponentType<{ className?: string; title?: string }>
  >
> = {
  us: US,
  uk: GB,
  au: AU,
  sg: SG,
  ar: AE,
  tr: TR,
  ca: CA,
  sa: SA,
  ae: AE,
  za: ZA,
  ph: PH,
  th: TH,
  pl: PL,
  nl: NL,
  fr: FR,
};

function RegionFlag({
  regionCode,
  compact = false,
}: {
  regionCode: RegionCode;
  compact?: boolean;
}) {
  const flagClass = compact
    ? "h-[14px] w-[21px] shrink-0 self-center rounded-[2px] object-cover"
    : "h-[18px] w-[27px] shrink-0 self-center rounded-[2px] object-cover shadow-sm";

  const globeSize = compact ? "h-3.5 w-3.5 self-center" : "h-4 w-4 self-center";

  if (regionCode === "global") {
    return (
      <Globe
        className={`shrink-0 text-white/90 ${globeSize}`}
        strokeWidth={1.75}
        aria-hidden
      />
    );
  }

  const Flag = REGION_FLAGS[regionCode];
  if (!Flag) {
    return (
      <span className="shrink-0 self-center text-base leading-none" aria-hidden>
        {regions[regionCode].flag}
      </span>
    );
  }

  return (
    <Flag className={flagClass} title={regions[regionCode].name} aria-hidden />
  );
}

function usePanelAnimation(open: boolean) {
  const [render, setRender] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setRender(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const t = window.setTimeout(() => setRender(false), PANEL_ANIM_MS);
    return () => window.clearTimeout(t);
  }, [open]);

  return { render, visible };
}

function useDropdownPosition(
  anchorRef: React.RefObject<HTMLButtonElement | null>,
  open: boolean,
  isMobile: boolean,
) {
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const update = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    
    // Skip if the element is hidden (e.g. from display: none on a parent layout)
    if (rect.width === 0 && rect.height === 0) {
      setPos(null);
      return;
    }
    
    const margin = 12;
    const top = rect.bottom + 8;
    const width = isMobile
      ? window.innerWidth - margin * 2
      : Math.min(DROPDOWN_MAX_WIDTH, window.innerWidth - margin * 2);
    const left = isMobile ? margin : Math.max(margin, rect.right - width);
    setPos({ top, left, width });
  }, [anchorRef, isMobile]);

  useLayoutEffect(() => {
    if (!open) return;
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open, update]);

  return pos;
}

function RegionTrigger({
  id,
  isOpen,
  isMobile,
  onClick,
  buttonRef,
  currentRegion,
}: {
  id: string;
  isOpen: boolean;
  isMobile: boolean;
  onClick: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  currentRegion: RegionCode;
}) {
  const h = isMobile ? "h-9" : "h-10";
  const w = isMobile ? "w-[52px]" : "w-[56px]";

  const Flag = currentRegion !== "global" ? REGION_FLAGS[currentRegion] : null;

  return (
    <button
      ref={buttonRef}
      id={id}
      type="button"
      onClick={onClick}
      aria-label="Select region"
      aria-expanded={isOpen}
      aria-haspopup="listbox"
      className={`relative inline-flex ${h} ${w} shrink-0 items-center justify-center gap-0.5 text-white`}
    >
      {isOpen ? (
        <span
          className="pointer-events-none absolute inset-0 rounded-lg border border-white/10 bg-[#2D2C2C]"
          aria-hidden
        />
      ) : null}
      {Flag ? (
        <Flag
          className={`relative z-[1] ${isMobile ? "h-3.5 w-4" : "h-4 w-5"} rounded-[2px] object-cover shadow-sm`}
        />
      ) : (
        <Globe
          className={`relative z-[1] ${isMobile ? "h-[18px] w-[18px]" : "h-5 w-5"}`}
          strokeWidth={1.75}
        />
      )}
      <span className="relative z-[1] flex h-4 w-4 items-center justify-center">
        {isOpen ? (
          <FiChevronUp className="h-3.5 w-3.5 text-white/80" />
        ) : (
          <FiChevronDown className="h-3.5 w-3.5 text-white/80" />
        )}
      </span>
    </button>
  );
}

/** Responsive grid of regions - 2 columns on mobile, 3 on tablet, 4 on desktop */
function RegionGrid({
  currentRegion,
  onSelect,
  compact = false,
}: {
  currentRegion: RegionCode;
  onSelect: (code: RegionCode) => void;
  compact?: boolean;
}) {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-px bg-[#D2D1D1]/20"
      role="listbox"
      aria-label="Select region"
    >
      {SWITCHER_REGIONS.map((regionCode) => {
        const config = regions[regionCode];
        const isActive = regionCode === currentRegion;

        return (
          <button
            key={regionCode}
            type="button"
            role="option"
            aria-selected={isActive}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(regionCode);
            }}
            className={`relative flex items-center gap-2.5 text-left transition-colors duration-150 ${
              compact ? "min-h-[64px] px-2.5 py-2.5" : "min-h-[72px] px-3.5 py-3"
            } ${isActive ? "bg-[#1B2F5C]" : "bg-[#2D2C2C] hover:bg-[#333333]"}`}
          >
            <RegionFlag regionCode={regionCode} compact={compact} />
            <div className="min-w-0 flex-1">
              <div
                className={`font-semibold leading-snug text-white truncate ${
                  compact ? "text-[13px]" : "text-[14px]"
                }`}
                title={config.name}
              >
                {config.name}
              </div>
              <div
                className={`mt-0.5 leading-snug text-[#D2D1D1]/80 truncate ${
                  compact ? "text-[11px]" : "text-[12px]"
                }`}
                title={config.switcherSubtitle}
              >
                {config.switcherSubtitle}
              </div>
            </div>
            {isActive && (
              <div className="absolute top-2 right-2 w-2 h-2 bg-yellow-400 rounded-full" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function RegionDropdownPortal({
  open,
  isMobile,
  anchorRef,
  panelRef,
  currentRegion,
  onSelect,
  onClose,
}: {
  open: boolean;
  isMobile: boolean;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
  currentRegion: RegionCode;
  onSelect: (code: RegionCode) => void;
  onClose: () => void;
}) {
  const [portalReady, setPortalReady] = useState(false);
  const { render, visible } = usePanelAnimation(open);
  const position = useDropdownPosition(anchorRef, open, isMobile);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        panelRef.current?.contains(target) ||
        anchorRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    }

    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open, onClose, anchorRef, panelRef]);

  if (!portalReady || !render || !position) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-[100050]"
      aria-hidden={!visible}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label="Select your region"
        className="pointer-events-auto max-h-[min(540px,calc(100vh-80px))] overflow-y-auto rounded-[10px] border border-[#D2D1D1]/20 bg-[#2D2C2C] shadow-2xl transition-opacity duration-[220ms] ease-out"
        style={{
          position: "fixed",
          top: position.top,
          left: position.left,
          width: position.width,
          opacity: visible ? 1 : 0,
          pointerEvents: visible ? "auto" : "none",
        }}
      >
        <RegionGrid
          currentRegion={currentRegion}
          onSelect={onSelect}
          compact={isMobile}
        />
      </div>
    </div>,
    document.body,
  );
}

interface CountrySwitcherProps {
  isMobile?: boolean;
}

export default function CountrySwitcher({
  isMobile = false,
}: CountrySwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { activePanelId, openPanel, closePanel } = useExclusivePanel();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isLgViewport = useIsLgViewport();

  const panelId = P.HEADER_LANGUAGE;
  const isOpen = activePanelId === panelId;
  const [currentRegion, setCurrentRegion] = useState<RegionCode>(() =>
    getSwitcherDisplayRegion(pathname),
  );
  const [preferenceWarning, setPreferenceWarning] = useState<string | null>(
    null,
  );

  useEffect(() => {
    setCurrentRegion(getSwitcherDisplayRegion(pathname));
  }, [pathname]);

  /** Header mounts mobile + desktop switchers; only the visible one may portal */
  const isActiveInstance =
    isLgViewport !== null && (isMobile ? !isLgViewport : isLgViewport);
  const dropdownIsMobile = isLgViewport === null ? isMobile : !isLgViewport;

  const closeDropdown = useCallback(() => {
    closePanel(panelId);
  }, [closePanel, panelId]);

  useEffect(() => {
    if (isOpen) closeDropdown();
    // Close when crossing lg so we never leave a stale portal open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLgViewport]);

  function toggleDropdown() {
    if (isOpen) closeDropdown();
    else openPanel(panelId);
  }

  async function handleRegionChange(regionCode: RegionCode) {
    const search = typeof window !== "undefined" ? window.location.search : "";
    const cookiesEnabled = areClientCookiesEnabled();
    const onTrial = isTrialPathname(pathname);
    const preferenceSaved = await persistManualRegionSelection(regionCode);

    if (onTrial) {
      setCurrentRegion(regionCode);
    }

    let newUrl = getCountrySwitcherUrl(regionCode, pathname, search);
    if (!cookiesEnabled || !preferenceSaved) {
      newUrl = appendRegionOverrideQuery(newUrl, regionCode);
    }

    if (!preferenceSaved && cookiesEnabled) {
      setPreferenceWarning(
        "Region saved for this visit; preference may not persist after reload.",
      );
    } else {
      setPreferenceWarning(null);
    }

    closeDropdown();
    if (onTrial) {
      router.refresh();
      return;
    }
    router.push(newUrl);
  }

  return (
    <>
      {preferenceWarning ? (
        <span className="sr-only" role="status" aria-live="polite">
          {preferenceWarning}
        </span>
      ) : null}
      <RegionTrigger
        id={
          isMobile
            ? "region-selector-button-mobile"
            : "region-selector-button-desktop"
        }
        isOpen={isOpen}
        isMobile={isMobile}
        onClick={toggleDropdown}
        buttonRef={triggerRef}
        currentRegion={currentRegion}
      />

      {isActiveInstance && (
        <RegionDropdownPortal
          open={isOpen}
          isMobile={dropdownIsMobile}
          anchorRef={triggerRef}
          panelRef={panelRef}
          currentRegion={currentRegion}
          onSelect={handleRegionChange}
          onClose={closeDropdown}
        />
      )}
    </>
  );
}

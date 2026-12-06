"use client";

import React, {
  useMemo,
  CSSProperties,
  useRef,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Listbox } from "@headlessui/react";
import {
  FiCode,
  FiTool,
  FiBookOpen,
  FiHelpCircle,
  FiMessageCircle,
  FiCheck,
  FiChevronDown,
} from "react-icons/fi";

// Single source of truth lives in promptTypes.ts - import for local use
// and re-export so consumers can import PromptType from this component file.
import type { PromptType } from "../app/utils/promptTypes";
import { DEFAULT_PROMPT_TYPE } from "../app/utils/promptTypes";
export type { PromptType };
export { DEFAULT_PROMPT_TYPE };

export interface PromptTypeOption {
  id: PromptType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  accentColor: string;
  badgeBackground: string;
  badgeTextColor: string;
  hoverBackground: string;
  ringColor: string;
}

export const PROMPT_TYPE_OPTIONS: Record<PromptType, PromptTypeOption> = {
  code: {
    id: "code",
    label: "Code",
    description: "Generate code from a prompt.",
    icon: FiCode,
    accentColor: "#FF3FD1",
    badgeBackground: "rgba(255, 63, 209, 0.15)",
    badgeTextColor: "#FFE6F8",
    hoverBackground: "rgba(255, 63, 209, 0.1)",
    ringColor: "rgba(255, 63, 209, 0.65)",
  },
  fix: {
    id: "fix",
    label: "Fix",
    description: "Paste code; get fixes/patches.",
    icon: FiTool,
    accentColor: "#FFB74D",
    badgeBackground: "rgba(255, 183, 77, 0.15)",
    badgeTextColor: "#FFF4E0",
    hoverBackground: "rgba(255, 183, 77, 0.1)",
    ringColor: "rgba(255, 183, 77, 0.65)",
  },
  explain: {
    id: "explain",
    label: "Explain",
    description: "Explain code or output.",
    icon: FiBookOpen,
    accentColor: "#B05CFF",
    badgeBackground: "rgba(176, 92, 255, 0.15)",
    badgeTextColor: "#F3E8FF",
    hoverBackground: "rgba(176, 92, 255, 0.1)",
    ringColor: "rgba(176, 92, 255, 0.65)",
  },
  ask: {
    id: "ask",
    label: "Ask",
    description: "Ask factual or how-to questions.",
    icon: FiHelpCircle,
    accentColor: "#1AC97E",
    badgeBackground: "rgba(26, 201, 126, 0.15)",
    badgeTextColor: "#E6FFF4",
    hoverBackground: "rgba(26, 201, 126, 0.1)",
    ringColor: "rgba(26, 201, 126, 0.65)",
  },
  chat: {
    id: "chat",
    label: "Chat",
    description: "General conversation or follow-ups.",
    icon: FiMessageCircle,
    accentColor: "#66C6FF",
    badgeBackground: "rgba(102, 198, 255, 0.15)",
    badgeTextColor: "#EAF6FF",
    hoverBackground: "rgba(102, 198, 255, 0.1)",
    ringColor: "rgba(102, 198, 255, 0.65)",
  },
};

type MenuPlacement = "up" | "down" | "auto";

export interface PromptTypeSelectorProps {
  value: PromptType;
  onChange: (value: PromptType) => void;
  isMobile: boolean;
  id?: string;
  disabled?: boolean;
  menuPlacement?: MenuPlacement;
  compact?: boolean;
}

export function PromptTypeSelector({
  value,
  onChange,
  isMobile,
  id,
  disabled,
  menuPlacement = "auto",
  compact = false,
}: PromptTypeSelectorProps) {
  const activeOption = useMemo(() => PROMPT_TYPE_OPTIONS[value], [value]);
  const resolvedPlacement: MenuPlacement =
    menuPlacement === "auto" ? (isMobile ? "up" : "down") : menuPlacement;

  const ringStyle: CSSProperties | undefined = activeOption
    ? ({ "--tw-ring-color": activeOption.ringColor } as CSSProperties)
    : undefined;

  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Listbox value={value} onChange={onChange} disabled={disabled}>
      {({ open }) => {
        // Update state and position in useEffect to avoid setState during render
        useEffect(() => {
          setIsOpen(open);
        }, [open]);

        useEffect(() => {
          const updatePosition = () => {
            if (buttonRef.current && open) {
              const rect = buttonRef.current.getBoundingClientRect();
              setDropdownPosition({
                top: resolvedPlacement === "up" ? rect.top : rect.bottom,
                left: rect.left,
                width: rect.width,
              });
            } else {
              setDropdownPosition(null);
            }
          };

          if (open) {
            updatePosition();
            window.addEventListener("scroll", updatePosition, true);
            window.addEventListener("resize", updatePosition);
          }

          return () => {
            window.removeEventListener("scroll", updatePosition, true);
            window.removeEventListener("resize", updatePosition);
          };
        }, [open, resolvedPlacement]);

        return (
          <div>
            <div className="relative">
              <Listbox.Button
                ref={buttonRef}
                id={id}
                className={[
                  "group relative flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-medium text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent mr-3",
                  isMobile
                    ? "h-7 w-7 justify-center px-0"
                    : compact
                      ? "min-h-[40px] pr-3 pl-2"
                      : "min-h-[44px] pr-4 pl-3",
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-label="Select prompt type"
                style={ringStyle}
              >
                <span
                  className="flex items-center justify-center rounded-full text-base transition-colors"
                  style={
                    activeOption
                      ? {
                          backgroundColor: activeOption.badgeBackground,
                          color: activeOption.badgeTextColor,
                          width: "2.25rem",
                          height: "2.25rem",
                          minWidth: "2.25rem",
                          minHeight: "2.25rem",
                        }
                      : undefined
                  }
                >
                  {activeOption?.icon ? (
                    <activeOption.icon aria-hidden className="h-4 w-4" />
                  ) : null}
                </span>
                {!isMobile && (
                  <span
                    className={[
                      "flex-1 text-left text-sm font-semibold transition-colors",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={
                      activeOption
                        ? {
                            color: activeOption.accentColor,
                          }
                        : undefined
                    }
                  >
                    {activeOption?.label ?? "Select"}
                  </span>
                )}
                {!isMobile && (
                  <FiChevronDown
                    aria-hidden
                    className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                    style={{ color: "#8E8EA0" }}
                  />
                )}
              </Listbox.Button>
            </div>

            {/* Portal dropdown for better z-index handling */}
            {typeof window !== "undefined" &&
              dropdownPosition &&
              open &&
              createPortal(
                <div
                  className={`fixed z-[99999] w-56 rounded-2xl border border-white/10 bg-[#1C1C1F]/95 p-2 backdrop-blur-md transition-all duration-100 ${
                    open ? "opacity-100 scale-100" : "opacity-0 scale-95"
                  }`}
                  style={{
                    top:
                      resolvedPlacement === "up"
                        ? `${dropdownPosition.top - 8}px`
                        : `${dropdownPosition.top + 8}px`,
                    left: `${dropdownPosition.left}px`,
                    transform:
                      resolvedPlacement === "up"
                        ? "translateY(-100%)"
                        : "translateY(0)",
                  }}
                >
                  <Listbox.Options static className="focus:outline-none">
                    {(
                      Object.values(PROMPT_TYPE_OPTIONS) as PromptTypeOption[]
                    ).map((option) => (
                      <Listbox.Option key={option.id} value={option.id}>
                        {({ selected, active }) => (
                          <div
                            className="relative flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white outline-none transition-colors hover:bg-white/5"
                            style={{
                              backgroundColor: active
                                ? option.hoverBackground
                                : "transparent",
                            }}
                          >
                            <span
                              className="flex items-center justify-center rounded-full text-base transition-colors"
                              style={{
                                backgroundColor: option.badgeBackground,
                                color: option.badgeTextColor,
                                width: "2rem",
                                height: "2rem",
                                minWidth: "2rem",
                                minHeight: "2rem",
                              }}
                            >
                              <option.icon aria-hidden className="h-4 w-4" />
                            </span>
                            <span className="flex flex-col text-left">
                              <span
                                className="text-sm font-semibold"
                                style={{ color: option.accentColor }}
                              >
                                {option.label}
                              </span>
                              <span className="text-xs text-white/60">
                                {option.description}
                              </span>
                            </span>
                            {selected && (
                              <FiCheck
                                aria-hidden
                                className="ml-auto h-4 w-4 text-white"
                                style={{ color: option.accentColor }}
                              />
                            )}
                          </div>
                        )}
                      </Listbox.Option>
                    ))}
                  </Listbox.Options>
                </div>,
                document.body,
              )}

            {/* Fallback for SSR or when portal fails */}
            {!dropdownPosition && (
              <Listbox.Options
                className={[
                  "absolute z-[99999] w-56 rounded-2xl border border-white/10 bg-[#1C1C1F]/95 p-2 backdrop-blur-md focus:outline-none",
                  resolvedPlacement === "up"
                    ? "bottom-full mb-3 origin-bottom"
                    : "top-full mt-3 origin-top",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {(Object.values(PROMPT_TYPE_OPTIONS) as PromptTypeOption[]).map(
                  (option) => (
                    <Listbox.Option key={option.id} value={option.id}>
                      {({ selected, active }) => (
                        <div
                          className="relative flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-white outline-none transition-colors hover:bg-white/5"
                          style={{
                            backgroundColor: active
                              ? option.hoverBackground
                              : "transparent",
                          }}
                        >
                          <span
                            className="flex items-center justify-center rounded-full text-base transition-colors"
                            style={{
                              backgroundColor: option.badgeBackground,
                              color: option.badgeTextColor,
                              width: "2rem",
                              height: "2rem",
                              minWidth: "2rem",
                              minHeight: "2rem",
                            }}
                          >
                            <option.icon aria-hidden className="h-4 w-4" />
                          </span>
                          <span className="flex flex-col text-left">
                            <span
                              className="text-sm font-semibold"
                              style={{ color: option.accentColor }}
                            >
                              {option.label}
                            </span>
                            <span className="text-xs text-white/60">
                              {option.description}
                            </span>
                          </span>
                          {selected && (
                            <FiCheck
                              aria-hidden
                              className="ml-auto h-4 w-4 text-white"
                              style={{ color: option.accentColor }}
                            />
                          )}
                        </div>
                      )}
                    </Listbox.Option>
                  ),
                )}
              </Listbox.Options>
            )}
          </div>
        );
      }}
    </Listbox>
  );
}

export function getPromptTypeOption(type: PromptType) {
  return PROMPT_TYPE_OPTIONS[type];
}

"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { FiMic, FiArrowUp } from "react-icons/fi";
import { CircleAlert, Paperclip, X } from "lucide-react";

import { getPromptCharLimit, MAX_TEXTAREA_HEIGHT } from "../../utils/constants";
import { BuyExtraCreditsModal } from "../modals/BuyExtraCreditsModal";
import { useRegisterFeedbackInputArea } from "../feedback/FeedbackInputAnchorContext";
import { getPremiumCreditStatus } from "../../utils/creditHelpers";
import { useChatStore } from "../../stores/chatStore";
import {
  validateImageFile,
  fileToBase64DataUri,
  extractImagesFromClipboard,
} from "../../utils/imageUtils";

interface CreditLimitMessage {
  type: "warning" | "error";
  message: string;
}

interface GenerationStatus {
  stage: string;
  phase: string | null;
  message: string;
  isCompiling: boolean;
  isRegenerating: boolean;
}

interface ChatInputProps {
  // Input state
  input: string;
  setInput: (input: string) => void;
  showMultiRowInput: boolean;
  showMultiRowInputRef: React.MutableRefObject<boolean>;
  textareaHeight: number;
  chatSingleRowTextareaHeight: number | "auto";
  setChatSingleRowTextareaHeight: (height: number | "auto") => void;
  setShowMultiRowInput: (show: boolean) => void;
  setTextareaHeight: (height: number) => void;

  // Refs
  chatInputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  chatMultiRowTextareaRef: React.RefObject<HTMLTextAreaElement>;
  inputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  multiRowInputTextareaRef: React.RefObject<HTMLTextAreaElement>;
  savedCursorPositionRef: React.MutableRefObject<number | null>;
  savedSelectionStartRef: React.MutableRefObject<number | null>;
  savedSelectionEndRef: React.MutableRefObject<number | null>;
  shouldRestoreCursorRef: React.MutableRefObject<boolean>;

  // Error and limit states
  limitError: string | null;
  creditLimitMessage: CreditLimitMessage | null;
  packageType: string;
  baseAICodeGenLimit: number;
  extraAICodeGenerations: number;
  numberOfAICodeGenerations: number;
  aiCodeGenLimitReached: boolean;
  setShowGenerationLimitModal: (show: boolean) => void;
  setShowExtraCreditsInPricing: (show: boolean) => void;
  setShowPricingModal: (show: boolean) => void;

  // Form handlers
  handleSubmit: (e: React.FormEvent, promptOverride?: string) => void;
  isRequestInProgress: () => boolean;
  checkInputRows: (text: string) => void;

  // Voice recording
  isRecording: boolean;
  speechSupported: boolean;
  toggleVoiceRecording: () => void;
  voiceError: string | null;

  // UI state
  isMobile: boolean;
  isIOS: boolean;
  isServerBusy: boolean;
  sendButtonState: "idle" | "generating" | "compiling";
  generationStatus: GenerationStatus;
  canShowStopButton: boolean;
  handleStopStream: () => void;

  // Payment props
  userEmail?: string;
  pricing?: {
    proMonthly: number;
    businessMonthly: number;
  };
}





const ChatInputComponent: React.FC<ChatInputProps> = ({
  input,
  setInput,
  showMultiRowInputRef,
  textareaHeight,
  chatSingleRowTextareaHeight,
  setChatSingleRowTextareaHeight,
  chatInputTextareaRef,
  chatMultiRowTextareaRef,
  inputTextareaRef,
  multiRowInputTextareaRef,
  savedCursorPositionRef,
  savedSelectionStartRef,
  savedSelectionEndRef,
  shouldRestoreCursorRef,
  limitError,
  packageType,
  baseAICodeGenLimit,
  extraAICodeGenerations,
  numberOfAICodeGenerations,
  aiCodeGenLimitReached,
  setShowGenerationLimitModal,
  handleSubmit,
  checkInputRows,
  isRecording,
  speechSupported,
  toggleVoiceRecording,
  voiceError,
  isMobile,
  isIOS,
  isServerBusy,
  sendButtonState,
  generationStatus,
  handleStopStream,
  userEmail,
  pricing = { proMonthly: 29, businessMonthly: 99 },
}) => {
  const router = useRouter();
  const { getLocalizedRoute } = useLocalizedRoute();
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);
  const inputAreaRef = useRegisterFeedbackInputArea<HTMLElement>();

  const normalizedPlan = (packageType || "hobby").trim().toLowerCase();
  const isPro =
    ["pro", "business", "enterprise", "test"].includes(normalizedPlan) ||
    normalizedPlan.includes("pro");

  const premiumStatus = getPremiumCreditStatus(
    packageType,
    baseAICodeGenLimit,
    extraAICodeGenerations,
    numberOfAICodeGenerations,
  );

  const totalCredits = premiumStatus.totalCredits;
  const usedCredits = premiumStatus.usedCredits;
  const effectiveAiCodeGenLimitReached =
    premiumStatus.isHobbyOrFree &&
    (aiCodeGenLimitReached || (totalCredits > 0 && usedCredits >= totalCredits));

  const charLimit = getPromptCharLimit(packageType);

  const {
    attachedImages,
    addAttachedImage,
    removeAttachedImage,
    sidebarCollapsed,
    setSidebarCollapsed,
    sidebarOpen,
    setSidebarOpen,
  } = useChatStore();

  const handleCollapseSidebarOnInput = useCallback(() => {
    if (!sidebarCollapsed) {
      setSidebarCollapsed(true);
    }
    if (sidebarOpen) {
      setSidebarOpen(false);
    }
  }, [sidebarCollapsed, setSidebarCollapsed, sidebarOpen, setSidebarOpen]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleImageFiles = async (files: FileList | File[]) => {
    setImageError(null);
    setIsProcessingImage(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const validation = validateImageFile(file);
        if (!validation.valid) {
          setImageError(validation.error || "Invalid image");
          setTimeout(() => setImageError(null), 4000);
          continue;
        }
        const dataUri = await fileToBase64DataUri(file);
        addAttachedImage(dataUri);
      }
    } catch (err) {
      console.error("Failed to process image:", err);
      setImageError("Failed to process image. Please try again.");
      setTimeout(() => setImageError(null), 4000);
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const images = extractImagesFromClipboard(e);
    if (images.length > 0) {
      e.preventDefault();
      await handleImageFiles(images);
    }
  };

  useEffect(() => {
    if (!limitError) return;
    const lower = limitError.toLowerCase();
    if (
      lower.includes("generation limit") ||
      lower.includes("monthly ai code generation limit") ||
      lower.includes("extra code generations")
    ) {
      if (!premiumStatus.isPaidPlan) {
        setShowGenerationLimitModal(true);
      }
    }
  }, [limitError, setShowGenerationLimitModal, premiumStatus.isPaidPlan]);

  useEffect(() => {
    if (!input.trim()) return;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const rafId = requestAnimationFrame(() => {
      checkInputRows(input);
      timeoutId = setTimeout(() => {
        if (!showMultiRowInputRef.current && chatInputTextareaRef.current) {
          const prevHeight = chatInputTextareaRef.current.style.height;
          chatInputTextareaRef.current.style.height = "auto";
          const newHeight = Math.max(
            56,
            Math.min(chatInputTextareaRef.current.scrollHeight, 180),
          );
          chatInputTextareaRef.current.style.height = prevHeight;
          const targetHeight = newHeight === 0 ? "auto" : newHeight;
          setChatSingleRowTextareaHeight(targetHeight);
        }
      }, 0);
    });
    return () => {
      cancelAnimationFrame(rafId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [
    input,
    checkInputRows,
    setChatSingleRowTextareaHeight,
    showMultiRowInputRef,
    chatInputTextareaRef,
  ]);

  const isGenerating =
    generationStatus.stage !== "idle" ||
    sendButtonState === "generating" ||
    sendButtonState === "compiling";

  const blurInputForMobile = useCallback(() => {
    if (isIOS || isMobile) {
      chatInputTextareaRef.current?.blur();
      chatMultiRowTextareaRef.current?.blur();
      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLElement
      ) {
        document.activeElement.blur();
      }
    }
  }, [isIOS, isMobile, chatInputTextareaRef, chatMultiRowTextareaRef]);

  return (
    <footer
      ref={inputAreaRef}
      className={`bg-[#13161c] border-t border-[#1f242d] text-white px-3 py-2.5 flex-shrink-0 relative z-40 ${isIOS ? "ios-footer" : "android-footer"
        }`}
    >
      {/* Subscription Expired Alert */}
      <AnimatePresence mode="wait">
        {limitError &&
          (() => {
            const errorLower = limitError.toLowerCase();
            if (
              errorLower.includes("subscription has expired") ||
              errorLower.includes("renew your plan")
            ) {
              return (
                <motion.div
                  key="sub-expired-alert"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute bottom-full left-0 right-0 p-2 z-50"
                >
                  <div className="rounded-xl border border-[#3d7bff]/50 bg-[#1a1f29] p-3 text-left shadow-xl">
                    <div className="flex items-center gap-2 mb-1.5">
                      <CircleAlert size={16} className="text-[#f87171]" />
                      <span className="text-xs font-semibold text-white">
                        Subscription Expired
                      </span>
                    </div>
                    <p className="text-[#c9cdd4] text-[11.5px] leading-relaxed mb-2.5">
                      {limitError}
                    </p>
                    <button
                      type="button"
                      onClick={() => router.push(getLocalizedRoute("/pricing"))}
                      className="rounded-lg bg-[#3d7bff] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#326ee8]"
                    >
                      Renew Plan
                    </button>
                  </div>
                </motion.div>
              );
            }
            return null;
          })()}
      </AnimatePresence>




      {/* Character Limit Indicator when near limit */}
      {
        input.length > charLimit * 0.8 && (
          <div className="flex justify-end mb-1">
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${input.length > charLimit
                ? "text-red-400 bg-red-900/20"
                : "text-yellow-400 bg-yellow-900/20"
                }`}
            >
              {input.length.toLocaleString()}/{charLimit.toLocaleString()}
            </span>
          </div>
        )
      }

      <form
        onSubmit={(e) => {
          blurInputForMobile();
          handleSubmit(e);
        }}
        className="w-full"
      >
        <div
          className={`bg-[#161619] rounded-2xl p-3 border transition-all shadow-sm ${isDragging
            ? "border-[#3b82f6] bg-[#1a1a1e] ring-2 ring-[#3b82f6]/40"
            : "border-[#3b82f6] ring-2 ring-[#3b82f6]/25"
            }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={async (e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              await handleImageFiles(e.dataTransfer.files);
            }
          }}
          onClick={(e) => {
            handleCollapseSidebarOnInput();
            if (
              effectiveAiCodeGenLimitReached &&
              e.target !== chatInputTextareaRef.current &&
              e.target !== chatMultiRowTextareaRef.current
            ) {
              setShowGenerationLimitModal(true);
            }
          }}
        >
          {/* Attached Images Preview Strip */}
          {(attachedImages.length > 0 || isProcessingImage) && (
            <div className="flex flex-wrap items-center gap-1.5 pb-2">
              {attachedImages.map((img, idx) => (
                <div
                  key={idx}
                  className="relative group rounded-lg overflow-hidden border border-[#2a303c] bg-black/60 flex-shrink-0"
                >
                  <img
                    src={img}
                    alt={`Attached screenshot ${idx + 1}`}
                    className="h-12 w-12 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAttachedImage(idx);
                    }}
                    className="absolute top-0.5 right-0.5 bg-black/80 hover:bg-red-600 text-white rounded-full p-0.5 opacity-90 transition-colors"
                    aria-label="Remove image"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              {isProcessingImage && (
                <div className="h-12 w-12 rounded-lg border border-dashed border-[#343b4a] flex items-center justify-center bg-black/30 text-[#8e8ea0]">
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                </div>
              )}
            </div>
          )}

          {/* Image Error Alert */}
          {imageError && (
            <div className="flex items-center gap-1.5 text-[11px] text-red-400 px-2 py-1 bg-red-950/40 border border-red-800/40 rounded-lg mb-2 text-left">
              <CircleAlert className="w-3 h-3 flex-shrink-0" />
              <span>{imageError}</span>
            </div>
          )}

          {/* Textarea */}
          <textarea
            id="prompt-input"
            ref={chatInputTextareaRef}
            rows={2}
            value={input}
            onPaste={handlePaste}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              if (!target.value.trim()) {
                setChatSingleRowTextareaHeight("auto");
                return;
              }
              const prev = target.style.height;
              target.style.height = "auto";
              const newHeight = Math.max(
                56,
                Math.min(target.scrollHeight, 180),
              );
              target.style.height = prev;
              setChatSingleRowTextareaHeight(newHeight);
            }}
            onChange={(e) => {
              const textarea = e.target as HTMLTextAreaElement;
              const newValue = textarea.value;
              setInput(newValue);
            }}
            onClick={() => {
              handleCollapseSidebarOnInput();
              if (effectiveAiCodeGenLimitReached) {
                setShowGenerationLimitModal(true);
              }
            }}
            onFocus={() => {
              handleCollapseSidebarOnInput();
              if (effectiveAiCodeGenLimitReached) {
                setShowGenerationLimitModal(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (
                  input.trim() &&
                  sendButtonState === "idle" &&
                  !effectiveAiCodeGenLimitReached
                ) {
                  blurInputForMobile();
                  handleSubmit(e);
                }
              }
            }}
            placeholder={
              isGenerating
                ? "Type your next message while it works..."
                : "Change anything in plain English..."
            }
            disabled={
              isServerBusy ||
              effectiveAiCodeGenLimitReached ||
              Boolean(
                limitError &&
                limitError.toLowerCase().includes("code generation limit"),
              ) ||
              Boolean(
                limitError && limitError.toLowerCase().includes("thread limit"),
              )
            }
            className="w-full bg-transparent outline-none border-none text-white placeholder-zinc-500 text-[16px] md:text-[13px] leading-[1.5] appearance-none resize-none overflow-y-auto whitespace-pre-wrap text-left min-h-[56px] max-h-44"
            style={{
              height:
                chatSingleRowTextareaHeight === "auto"
                  ? "56px"
                  : `${Math.max(56, Math.min(Number(chatSingleRowTextareaHeight) || 56, 180))}px`,
            }}
          />

          {/* Bottom Controls Bar */}
          <div className="flex items-center justify-between pt-2">
            {/* Left: Attach + Premium Model */}
            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleImageFiles(e.target.files);
                  }
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={
                  isServerBusy ||
                  effectiveAiCodeGenLimitReached ||
                  isProcessingImage
                }
                className="w-7 h-7 rounded-[7px] bg-[#1d212a] hover:bg-[#252a35] border border-[#2a303c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors disabled:opacity-50"
                title="Attach chart image or screenshot"
                aria-label="Attach chart image or screenshot"
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>

              {/* Premium indicator matching reference image */}
              <div
                className="h-7 px-2.5 rounded-lg bg-[#202532] border border-[#2c3344] text-[#cbd5e1] text-xs font-medium inline-flex items-center gap-1.5 select-none"
                title="Premium model"
              >
                <span className="text-[#f59e0b] text-xs">⚡</span>
                <span>Premium</span>
              </div>
            </div>

            {/* Right: Mic + Stop / Send */}
            <div className="flex items-center gap-1.5">
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  disabled={isServerBusy}
                  className={`w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${isRecording
                    ? "bg-red-500 border-red-500 text-white animate-pulse"
                    : "bg-[#1d212a] hover:bg-[#252a35] border-[#2a303c] text-[#9ca3af] hover:text-white"
                    }`}
                  title={
                    isRecording
                      ? "Stop voice recording"
                      : "Start voice recording"
                  }
                  aria-label={
                    isRecording
                      ? "Stop voice recording"
                      : "Start voice recording"
                  }
                >
                  <FiMic className="w-3.5 h-3.5" />
                </button>
              )}

              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStopStream}
                  className="w-8 h-8 rounded-lg bg-[#222733] hover:bg-[#2c3242] border border-[#2e3442] text-white flex items-center justify-center transition-colors"
                  title="Stop generation"
                  aria-label="Stop generation"
                >
                  <span className="w-2.5 h-2.5 bg-white rounded-[1.5px]" />
                </button>
              ) : (
                <button
                  id="generate-btn"
                  type="submit"
                  onClick={blurInputForMobile}
                  onTouchEnd={blurInputForMobile}
                  disabled={
                    isServerBusy ||
                    input.length > charLimit ||
                    effectiveAiCodeGenLimitReached
                  }
                  className="w-8 h-8 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center transition-colors shadow-sm disabled:opacity-50"
                  title="Send message"
                  aria-label="Send message"
                >
                  <FiArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </form>

      {
        voiceError && (
          <div className="mt-1.5 px-2.5 py-1 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-[11px] text-center">
            {voiceError}
          </div>
        )
      }

      {
        showBuyCreditsModal && (
          <BuyExtraCreditsModal
            showModal={showBuyCreditsModal}
            setShowModal={setShowBuyCreditsModal}
            packageType={packageType}
            pricing={pricing}
            onBuyNow={async (credits, amount) => {
              const response = await fetch("/api/auth/checkout-session", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  type: "extra-generations",
                  email: userEmail,
                  amount,
                  generations: credits,
                  package: packageType,
                  origin:
                    typeof window !== "undefined" ? window.location.origin : "",
                  autoRenewal: false,
                }),
              });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || !data?.url) {
                throw new Error(
                  typeof data?.error === "string"
                    ? data.error
                    : "Failed to start Stripe checkout.",
                );
              }
              window.location.assign(data.url as string);
            }}
          />
        )
      }
    </footer >
  );
};

export const ChatInput = React.memo(ChatInputComponent);

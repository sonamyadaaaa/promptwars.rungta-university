"use client";

import { Mic, Loader2, AlertCircle } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/**
 * MicButton (Visual-only walking skeleton)
 * Doc 01 §7 & S04: 72px circle standard, 120px circle on Home ("hero").
 * States: idle | listening | processing | error
 */
export default function MicButton({
  state = "idle",
  size = "hero",
  label,
  onClick,
  className = "",
}) {
  const { t } = useTranslation();

  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isError = state === "error";

  const circleDimensions =
    size === "hero"
      ? "h-[7.5rem] w-[7.5rem]" // 120px
      : "h-[4.5rem] w-[4.5rem]"; // 72px

  const stateClasses = isError
    ? "bg-danger-bg text-danger border-4 border-danger"
    : isListening
    ? "bg-primary-dark text-white border-4 border-focus sahayak-mic-pulse"
    : isProcessing
    ? "bg-primary-light text-primary-dark border-2 border-primary"
    : "bg-primary text-white border-4 border-primary-dark hover:bg-primary-dark";

  const buttonLabel = label || t("s04_mic_label");

  return (
    <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        aria-label={buttonLabel}
        aria-pressed={isListening}
        className={`sahayak-pressable flex flex-col items-center justify-center rounded-pill shadow-card ${circleDimensions} ${stateClasses}`}
      >
        {isProcessing ? (
          <Loader2 className="h-10 w-10 animate-spin" strokeWidth={2} aria-hidden="true" />
        ) : isError ? (
          <AlertCircle className="h-10 w-10" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Mic className={size === "hero" ? "h-12 w-12" : "h-8 w-8"} strokeWidth={2} aria-hidden="true" />
        )}
        {size === "hero" ? (
          <span className="mt-1 text-[1.25rem] font-bold leading-tight">
            {buttonLabel}
          </span>
        ) : null}
      </button>
    </div>
  );
}

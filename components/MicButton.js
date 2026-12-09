"use client";

import { Mic, Loader2, AlertCircle, Volume2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/**
 * MicButton — The Village Helper Tactile Mic
 * Doc 01 §7 & S04: 72px standard, 128px hero circle on Home surrounded by a Haldi Marigold craft halo.
 * States: idle | listening (gentle ring pulse) | speaking (steady glowing ring) | processing | error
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
  const isSpeaking = state === "speaking";
  const isProcessing = state === "processing";
  const isError = state === "error";

  const circleDimensions =
    size === "hero"
      ? "h-[8rem] w-[8rem]" // 128px hero control
      : "h-[4.5rem] w-[4.5rem]"; // 72px standard control

  const stateClasses = isError
    ? "bg-danger-bg text-danger border-4 border-danger shadow-card"
    : isListening
    ? "bg-primary-dark text-white border-4 border-accent sahayak-mic-pulse"
    : isSpeaking
    ? "bg-primary text-white border-4 border-accent sahayak-mic-speaking"
    : isProcessing
    ? "bg-primary-light text-primary-dark border-4 border-primary shadow-card"
    : "bg-primary text-white border-4 border-b-[6px] border-primary-dark shadow-hero hover:bg-primary-dark";

  const buttonLabel = label || t("s04_mic_label");

  return (
    <div className={`relative inline-flex flex-col items-center justify-center ${className}`}>
      {size === "hero" ? (
        <div
          className={`relative flex items-center justify-center rounded-pill p-2.5 transition-colors ${
            isError
              ? "bg-danger-bg/60 ring-2 ring-danger"
              : isListening || isSpeaking
              ? "bg-accent/25 ring-4 ring-accent"
              : "bg-accent/15 ring-2 ring-accent/70"
          }`}
        >
          {/* Minimal Dhokra dot ring around hero mic */}
          <svg
            aria-hidden="true"
            viewBox="0 0 160 160"
            className="pointer-events-none absolute inset-0 h-full w-full text-accent"
            fill="none"
          >
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 80 + 75 * Math.cos(rad);
              const cy = 80 + 75 * Math.sin(rad);
              return (
                <circle
                  key={deg}
                  cx={cx.toFixed(1)}
                  cy={cy.toFixed(1)}
                  r="2.2"
                  fill="currentColor"
                />
              );
            })}
          </svg>

          <button
            type="button"
            onClick={onClick}
            aria-label={buttonLabel}
            aria-pressed={isListening}
            className={`sahayak-pressable relative z-10 flex flex-col items-center justify-center rounded-pill ${circleDimensions} ${stateClasses}`}
          >
            {isProcessing ? (
              <Loader2 className="h-11 w-11 animate-spin" strokeWidth={2.5} aria-hidden="true" />
            ) : isError ? (
              <AlertCircle className="h-11 w-11" strokeWidth={2.5} aria-hidden="true" />
            ) : isSpeaking ? (
              <Volume2 className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Mic className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
            )}
            <span className="mt-1 font-heading text-[1.25rem] font-bold leading-tight">
              {buttonLabel}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onClick}
          aria-label={buttonLabel}
          aria-pressed={isListening}
          className={`sahayak-pressable flex flex-col items-center justify-center rounded-pill ${circleDimensions} ${stateClasses}`}
        >
          {isProcessing ? (
            <Loader2 className="h-8 w-8 animate-spin" strokeWidth={2.5} aria-hidden="true" />
          ) : isError ? (
            <AlertCircle className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          ) : isSpeaking ? (
            <Volume2 className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Mic className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}

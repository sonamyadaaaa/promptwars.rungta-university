"use client";

import { useState } from "react";
import { Volume2, Pause, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { speakText, stopSpeaking, unlockSpeechAudio } from "@/lib/speech";

/**
 * SpeakButton
 * Doc 01 §7, R-ACC-02, FR-014, FR-017:
 * >=56px touch target, accessible label, visual + browser speech synthesis on user tap,
 * steady Haldi ring glow while playing.
 */
export default function SpeakButton({
  label,
  text = null,
  slow = false,
  size = "md",
  className = "",
  onToggle,
}) {
  const { lang, t } = useTranslation();
  const [status, setStatus] = useState("idle"); // idle | playing | loading

  const handleClick = (e) => {
    e.stopPropagation();
    unlockSpeechAudio();

    if (status === "playing") {
      stopSpeaking();
      setStatus("idle");
      if (onToggle) onToggle("idle");
      return;
    }

    const spokenText = text || label;
    if (spokenText) {
      speakText(spokenText, {
        lang,
        slow,
        gestureUnlocked: true,
        onEnd: () => setStatus("idle"),
        onError: () => setStatus("idle"),
      });
    }

    setStatus("playing");
    if (onToggle) onToggle("playing");
  };

  const isPlaying = status === "playing";
  const isLoading = status === "loading";

  const sizeClass =
    size === "sm"
      ? "min-h-[3.5rem] min-w-[3.5rem] px-3.5 py-2"
      : "min-h-[3.5rem] min-w-[3.5rem] px-4 py-2";

  const ariaLabel = label ? `${t("btn_listen")}: ${label}` : t("btn_listen");

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      aria-pressed={isPlaying}
      title={isPlaying ? t("btn_listening_visual") : t("btn_listen")}
      className={`sahayak-pressable inline-flex items-center justify-center gap-2 rounded-pill border-2 font-semibold transition-colors ${sizeClass} ${
        isPlaying
          ? "border-accent bg-primary text-white ring-2 ring-accent"
          : "border-primary bg-primary-light text-primary-dark hover:bg-primary hover:text-white"
      } ${className}`}
    >
      {isLoading ? (
        <Loader2 className="h-6 w-6 shrink-0 animate-spin" strokeWidth={2.5} aria-hidden="true" />
      ) : isPlaying ? (
        <Pause className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Volume2 className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      )}
      <span className="text-[1.125rem] leading-tight">
        {isPlaying ? t("btn_listening_visual") : t("btn_listen")}
      </span>
    </button>
  );
}

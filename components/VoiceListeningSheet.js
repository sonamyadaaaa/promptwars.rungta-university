"use client";

import { Mic, Loader2, Square, VolumeX } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import BigButton from "./BigButton";

/**
 * S06. Voice listening overlay (Bottom Sheet)
 * Doc 01 S06, FR-011, FR-013:
 * 50% height bottom sheet with the tactile Haldi Marigold pulsing ring, live partial transcript,
 * status text, Chhattisgarhi Hindi-speech notice, and large Sindoor Stop button.
 */
export default function VoiceListeningSheet({
  open,
  status = "listening", // listening | processing | no_speech
  partialText = "",
  fallbackNoticeKey = null,
  onStop,
  onClose,
}) {
  const { t } = useTranslation();

  if (!open) return null;

  const statusText =
    status === "processing"
      ? t("s06_processing")
      : status === "no_speech"
      ? t("s06_no_speech")
      : t("s06_listening");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45"
      onClick={status === "no_speech" ? onClose : onStop}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={statusText}
        onClick={(e) => e.stopPropagation()}
        className="flex min-h-[50vh] w-full max-w-[720px] flex-col items-center justify-between gap-5 rounded-t-[20px] border-t-4 border-primary bg-surface p-6 text-center shadow-modal"
      >
        {fallbackNoticeKey ? (
          <p className="w-full rounded-card border-2 border-warning bg-warning-bg px-4 py-2 text-[1rem] font-semibold text-ink safe-wrap">
            {t(fallbackNoticeKey)}
          </p>
        ) : null}

        <div className="flex flex-col items-center gap-4">
          <div
            className={`flex h-32 w-32 items-center justify-center rounded-pill border-4 ${
              status === "no_speech"
                ? "border-warning bg-warning-bg text-warning"
                : status === "processing"
                ? "border-primary bg-primary-light text-primary-dark"
                : "border-accent bg-primary text-white sahayak-mic-pulse"
            }`}
          >
            {status === "processing" ? (
              <Loader2 className="h-12 w-12 animate-spin" strokeWidth={2.5} aria-hidden="true" />
            ) : status === "no_speech" ? (
              <VolumeX className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <Mic className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
            )}
          </div>

          <p
            aria-live="polite"
            className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
          >
            {statusText}
          </p>

          {partialText ? (
            <p className="rounded-card border-2 border-border-strong bg-canvas px-4 py-2.5 text-[1.25rem] leading-[2.0625rem] text-ink safe-wrap">
              {partialText}
            </p>
          ) : null}
        </div>

        <div className="w-full">
          {status === "no_speech" ? (
            <BigButton variant="secondary" onClick={onClose}>
              {t("btn_close")}
            </BigButton>
          ) : (
            <BigButton variant="danger" icon={Square} onClick={onStop}>
              {t("s06_stop_btn")}
            </BigButton>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { MessageCircle, ChevronDown, Check } from "lucide-react";
import { LANGUAGE_METADATA, useTranslation } from "@/lib/i18n";
import Dialog from "./Dialog";
import SpeakButton from "./SpeakButton";

/**
 * LanguageChip
 * Doc 01 §4.3 & FR-003, R-VOICE-05:
 * Always reachable in TopBar. Opens all 12 supported Indian language options
 * (Hindi default, Chhattisgarhi Beta, English, Tamil, Kannada, Bengali, Marathi, Telugu, Gujarati, Malayalam, Odia, Punjabi).
 */
export default function LanguageChip() {
  const { lang, setLanguage, t } = useTranslation();
  const [open, setOpen] = useState(false);

  const activeMeta =
    LANGUAGE_METADATA.find((item) => item.code === lang) || LANGUAGE_METADATA[0];
  const currentLabel = activeMeta.beta
    ? `${t(activeMeta.labelKey)} (${t("lang_beta_badge")})`
    : t(activeMeta.labelKey);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${t("lang_label")}: ${currentLabel}`}
        className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-pill border-2 border-primary bg-primary-light px-3.5 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary hover:text-white"
      >
        <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        <span className="safe-wrap">{currentLabel}</span>
        <ChevronDown className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("lang_switch_title")}
        description={t("lang_switch_subtitle")}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LANGUAGE_METADATA.map((opt) => {
            const active = lang === opt.code;
            const label = t(opt.labelKey);
            return (
              <div
                key={opt.code}
                className={`rounded-button border-2 p-2 ${
                  active
                    ? "border-primary bg-primary-light"
                    : "border-border bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage(opt.code);
                      setOpen(false);
                    }}
                    className="sahayak-pressable flex min-h-[3.5rem] flex-1 items-center justify-between gap-2 rounded-button px-3 py-2 text-left text-[1.25rem] font-semibold text-ink"
                  >
                    <span className="flex flex-wrap items-center gap-2 safe-wrap">
                      <span>{label}</span>
                      {opt.beta ? (
                        <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[0.95rem] font-bold text-warning">
                          {t("lang_beta_badge")}
                        </span>
                      ) : null}
                    </span>
                    {active ? (
                      <Check
                        className="h-6 w-6 shrink-0 text-primary-dark"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                  <SpeakButton size="sm" label={label} />
                </div>
                {opt.beta ? (
                  <p className="px-3 pb-1 text-[1rem] leading-[1.625rem] text-ink-muted safe-wrap">
                    {t("lang_cg_note")}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Dialog>
    </>
  );
}

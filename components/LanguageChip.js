"use client";

import { useState } from "react";
import { MessageCircle, ChevronDown, Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import Dialog from "./Dialog";
import SpeakButton from "./SpeakButton";

/**
 * LanguageChip
 * Doc 01 §4.3 & FR-003, R-VOICE-05:
 * Always reachable in TopBar. Opens 3-option list (Hindi default, Chhattisgarhi Beta, English).
 */
export default function LanguageChip() {
  const { lang, setLanguage, t } = useTranslation();
  const [open, setOpen] = useState(false);

  const currentLabel =
    lang === "en"
      ? t("lang_name_en")
      : lang === "cg"
      ? `${t("lang_name_cg")} (${t("lang_beta_badge")})`
      : t("lang_name_hi");

  const options = [
    { code: "hi", label: t("lang_name_hi"), beta: false, note: "" },
    {
      code: "cg",
      label: t("lang_name_cg"),
      beta: true,
      note: t("lang_cg_note"),
    },
    { code: "en", label: t("lang_name_en"), beta: false, note: "" },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${t("lang_label")}: ${currentLabel}`}
        className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-pill border-2 border-primary bg-primary-light px-3 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary hover:text-white"
      >
        <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="safe-wrap">{currentLabel}</span>
        <ChevronDown className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("lang_switch_title")}
        description={t("lang_switch_subtitle")}
      >
        <div className="flex flex-col gap-3">
          {options.map((opt) => {
            const active = lang === opt.code;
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
                    className="sahayak-pressable flex min-h-[4.5rem] flex-1 items-center justify-between gap-2 rounded-button px-3 py-2 text-left text-[1.375rem] font-semibold text-ink"
                  >
                    <span className="flex flex-wrap items-center gap-2 safe-wrap">
                      <span>{opt.label}</span>
                      {opt.beta ? (
                        <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[1rem] font-bold text-ink">
                          {t("lang_beta_badge")}
                        </span>
                      ) : null}
                    </span>
                    {active ? (
                      <Check
                        className="h-7 w-7 shrink-0 text-primary-dark"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                  <SpeakButton size="sm" label={opt.label} />
                </div>
                {opt.note ? (
                  <p className="px-3 pb-1 text-[1rem] leading-[1.5rem] text-ink-muted safe-wrap">
                    {opt.note}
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

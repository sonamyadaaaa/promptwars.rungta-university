"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Volume2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import ScreenStates from "@/components/ScreenStates";

/**
 * S01. Welcome and language
 * Doc 01 S01, R-VOICE-05, FR-001, FR-002:
 * First screen for new users. Unlocks audio on first tap, lets user pick Hindi/CG(Beta)/English,
 * and proceeds to Consent (S02). Skips to Home if already onboarded with saved language.
 */
export default function WelcomePage() {
  const router = useRouter();
  const { lang, setLanguage, hasSavedLanguage, hydrated, t } = useTranslation();
  const {
    hydrated: sessionHydrated,
    onboardingComplete,
    unlockAudio,
    audioUnlocked,
  } = useSession();

  const [selectedLang, setSelectedLang] = useState(null);
  const [status] = useState("ready");

  useEffect(() => {
    if (hydrated && sessionHydrated && hasSavedLanguage && onboardingComplete) {
      router.replace("/");
    }
  }, [hydrated, sessionHydrated, hasSavedLanguage, onboardingComplete, router]);

  useEffect(() => {
    if (hydrated && hasSavedLanguage && !selectedLang) {
      setSelectedLang(lang);
    }
  }, [hydrated, hasSavedLanguage, lang, selectedLang]);

  const handleSelectLanguage = (code) => {
    unlockAudio();
    setSelectedLang(code);
    setLanguage(code);
  };

  const handleContinue = () => {
    unlockAudio();
    if (!selectedLang) {
      setLanguage(lang);
    }
    router.push("/consent");
  };

  const languageOptions = [
    { code: "hi", label: t("lang_name_hi"), beta: false },
    { code: "cg", label: t("lang_name_cg"), beta: true },
    { code: "en", label: t("lang_name_en"), beta: false },
  ];

  return (
    <div
      className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6"
      onClick={unlockAudio}
    >
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        {/* Top Logo + Name */}
        <header className="flex flex-col items-center gap-2 text-center">
          <div
            role="img"
            aria-label={t("s01_illustration_label")}
            className="flex h-24 w-24 items-center justify-center rounded-pill border-4 border-primary bg-primary-light text-primary-dark shadow-card"
          >
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="24" cy="20" r="8" />
              <path d="M10 46c0-8 6-14 14-14s14 6 14 14" />
              <rect x="40" y="16" width="14" height="24" rx="3" />
              <path d="M45 35h4" />
            </svg>
          </div>
          <h1 className="text-[2rem] leading-[2.5rem] font-bold text-primary-dark safe-wrap">
            {t("app_name")}
          </h1>
          <p className="text-[1.125rem] leading-[1.625rem] text-ink-muted safe-wrap">
            {t("app_tagline")}
          </p>
        </header>

        <ScreenStates status={status}>
          {/* Middle Greeting */}
          <section className="rounded-card border-2 border-border bg-surface p-5 text-center shadow-card">
            <h2 className="text-[1.75rem] leading-[2.25rem] font-bold text-ink safe-wrap">
              {t("s01_greeting")}
            </h2>
            <p className="mt-2 text-[1.25rem] leading-[1.875rem] text-ink-muted safe-wrap">
              {t("s01_subtitle")}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <SpeakButton label={t("s01_greeting")} />
              {!audioUnlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[1rem] text-ink-muted safe-wrap">
                  <Volume2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t("s01_audio_unlock_hint")}</span>
                </span>
              ) : null}
            </div>
          </section>

          {/* Language Buttons (72px each + SpeakButton) */}
          <section aria-label={t("lang_switch_title")} className="flex flex-col gap-3">
            {languageOptions.map((opt) => {
              const isSelected = selectedLang === opt.code;
              return (
                <div
                  key={opt.code}
                  className={`flex flex-wrap items-center gap-2 rounded-button border-2 p-2 shadow-card transition-colors ${
                    isSelected
                      ? "border-primary bg-primary-light"
                      : "border-border bg-surface"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage(opt.code)}
                    aria-pressed={isSelected}
                    className="sahayak-pressable flex min-h-[4.5rem] flex-1 items-center justify-between gap-3 rounded-button px-4 py-2 text-left text-[1.375rem] leading-[1.75rem] font-semibold text-ink"
                  >
                    <span className="flex flex-wrap items-center gap-2 safe-wrap">
                      <span>{opt.label}</span>
                      {opt.beta ? (
                        <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[1rem] font-bold text-ink">
                          {t("lang_beta_badge")}
                        </span>
                      ) : null}
                    </span>
                    {isSelected ? (
                      <Check
                        className="h-7 w-7 shrink-0 text-primary-dark"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                  <SpeakButton size="sm" label={opt.label} />
                </div>
              );
            })}

            {selectedLang === "cg" ? (
              <p className="rounded-card border border-warning bg-warning-bg px-4 py-2 text-[1.125rem] text-ink safe-wrap">
                {t("lang_cg_note")}
              </p>
            ) : null}
          </section>

          {/* Bottom Continue Button */}
          <div className="pt-2">
            <BigButton
              variant="primary"
              icon={ArrowRight}
              disabled={!selectedLang}
              disabledReason={t("s01_subtitle")}
              onClick={handleContinue}
            >
              {t("btn_continue")}
            </BigButton>
          </div>
        </ScreenStates>
      </main>
    </div>
  );
}

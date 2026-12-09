"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Volume2 } from "lucide-react";
import { LANGUAGE_METADATA, useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import ScreenStates from "@/components/ScreenStates";
import {
  DhokraDivider,
  VillageEldersIllustration,
} from "@/components/CraftMotifs";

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

  const languageOptions = LANGUAGE_METADATA.map((item) => ({
    code: item.code,
    label: t(item.labelKey),
    beta: item.beta,
  }));

  return (
    <div
      className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6"
      onClick={unlockAudio}
    >
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        {/* One orchestrated welcome entrance: craft frame, elders illustration, and title settle in */}
        <header className="sahayak-welcome-enter flex flex-col items-center gap-3 text-center">
          <div
            role="img"
            aria-label={t("s01_illustration_label")}
            className="w-full overflow-hidden rounded-card border-2 border-border bg-surface shadow-card"
          >
            <div className="h-2.5 w-full bg-primary" aria-hidden="true" />
            <div className="h-1.5 w-full bg-accent" aria-hidden="true" />
            <div className="flex flex-col items-center gap-3 px-6 py-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-pill border-4 border-accent bg-primary text-white shadow-hero">
                <Volume2 className="h-10 w-10" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <VillageEldersIllustration className="h-32 w-48" />
            </div>
          </div>
          <h1 className="font-heading text-[2rem] leading-[3rem] font-bold text-primary-dark safe-wrap">
            {t("app_name")}
          </h1>
          <p className="text-[1.125rem] leading-[1.875rem] text-ink-muted safe-wrap">
            {t("app_tagline")}
          </p>
        </header>

        <ScreenStates status={status}>
          {/* Middle Greeting */}
          <section className="rounded-card border-2 border-border bg-surface p-5 text-center shadow-card">
            <h2 className="font-heading text-[1.75rem] leading-[2.8125rem] font-bold text-ink safe-wrap">
              {t("s01_greeting")}
            </h2>
            <p className="mt-2 text-[1.25rem] leading-[2.0625rem] text-ink-muted safe-wrap">
              {t("s01_subtitle")}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <SpeakButton label={t("s01_greeting")} />
              {!audioUnlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[1rem] text-ink-muted safe-wrap">
                  <Volume2 className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>{t("s01_audio_unlock_hint")}</span>
                </span>
              ) : null}
            </div>
          </section>

          <DhokraDivider />

          {/* Language Buttons (72px each + SpeakButton) */}
          <section aria-label={t("lang_switch_title")} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      className="sahayak-pressable flex min-h-[4.5rem] flex-1 items-center justify-between gap-2 rounded-button px-3 py-2 text-left text-[1.25rem] leading-[1.875rem] font-semibold text-ink"
                    >
                      <span className="flex flex-wrap items-center gap-2 safe-wrap">
                        <span>{opt.label}</span>
                        {opt.beta ? (
                          <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[0.95rem] font-bold text-warning">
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
            </div>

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
              icon={Check}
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

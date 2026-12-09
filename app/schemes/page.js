"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Check,
  HelpCircle,
  SkipForward,
  Tractor,
  HardHat,
  Home,
  UserCheck,
  Briefcase,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { isSpeechAudioUnlocked, speakText } from "@/lib/speech";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import ProgressDots from "@/components/ProgressDots";
import ScreenStates from "@/components/ScreenStates";
import SpeakButton from "@/components/SpeakButton";
import Stepper from "@/components/Stepper";

const SchemeResultsView = dynamic(
  () => import("@/components/SchemeResultsView")
);

const INITIAL_PROFILE = {
  age: 60,
  gender: "unknown",
  income_band: "unknown",
  occupation: "unknown",
  state: "unknown",
  category: "unknown",
};

/**
 * S09 (Eligibility Interview) & S10 (Scheme Results)
 * Doc 01 S09 & S10, FR-050 to FR-058:
 * - One question per screen (6 steps), progress "X / 6", read aloud automatically if audio unlocked
 * - Number stepper for age; big buttons for gender, income, occupation, state, category
 * - "I don't know" and "Skip" on every question (sets field to "unknown")
 * - Calls POST /api/eligibility and renders S10 results or empty state
 */
export default function SchemesPage() {
  const { lang, t } = useTranslation();

  const [stepIndex, setStepIndex] = useState(0);
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [phase, setPhase] = useState("interview"); // interview | loading | results | error
  const [resultsData, setResultsData] = useState(null);

  const questions = [
    {
      field: "age",
      type: "stepper",
      title: t("s09_q_age"),
    },
    {
      field: "gender",
      type: "choices",
      title: t("s09_q_gender"),
      options: [
        { value: "female", label: t("s09_gender_female") },
        { value: "male", label: t("s09_gender_male") },
        { value: "other", label: t("s09_gender_other") },
      ],
    },
    {
      field: "income_band",
      type: "choices",
      title: t("s09_q_income"),
      options: [
        { value: "below_1_lakh", label: t("s09_income_below_1") },
        { value: "1_to_2_lakh", label: t("s09_income_1_to_2") },
        { value: "2_to_5_lakh", label: t("s09_income_2_to_5") },
        { value: "above_5_lakh", label: t("s09_income_above_5") },
      ],
    },
    {
      field: "occupation",
      type: "choices",
      title: t("s09_q_occupation"),
      options: [
        { value: "farmer", label: t("s09_occ_farmer"), icon: Tractor },
        { value: "worker", label: t("s09_occ_worker"), icon: HardHat },
        { value: "homemaker", label: t("s09_occ_homemaker"), icon: Home },
        { value: "elderly", label: t("s09_occ_elderly"), icon: UserCheck },
        { value: "other", label: t("s09_occ_other"), icon: Briefcase },
      ],
    },
    {
      field: "state",
      type: "choices",
      title: t("s09_q_state"),
      options: [
        { value: "Chhattisgarh", label: t("s09_state_cg") },
        { value: "Tamil Nadu", label: t("s09_state_tn") },
        { value: "Karnataka", label: t("s09_state_ka") },
        { value: "West Bengal", label: t("s09_state_wb") },
        { value: "Maharashtra", label: t("s09_state_mh") },
        { value: "other_state", label: t("s09_state_other") },
      ],
    },
    {
      field: "category",
      type: "choices",
      title: t("s09_q_category"),
      options: [
        { value: "SC", label: t("s09_cat_sc") },
        { value: "ST", label: t("s09_cat_st") },
        { value: "OBC", label: t("s09_cat_obc") },
        { value: "general", label: t("s09_cat_general") },
        { value: "BPL", label: t("s09_cat_bpl") },
      ],
    },
  ];

  const currentQuestion = questions[stepIndex];
  const totalSteps = questions.length;

  useEffect(() => {
    if (phase === "interview" && isSpeechAudioUnlocked() && currentQuestion) {
      speakText(currentQuestion.title, { lang, gestureUnlocked: true });
    }
  }, [phase, stepIndex, lang, currentQuestion]);

  const submitProfile = async (finalProfile) => {
    setPhase("loading");
    try {
      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: lang,
          profile: finalProfile,
        }),
      });
      if (!res.ok) {
        setPhase("error");
        return;
      }
      const json = await res.json();
      setResultsData(json);
      setPhase("results");
    } catch {
      setPhase("error");
    }
  };

  const advanceWithProfile = (nextProfile) => {
    setProfile(nextProfile);
    if (stepIndex + 1 >= totalSteps) {
      submitProfile(nextProfile);
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handleChoice = (value) => {
    advanceWithProfile({
      ...profile,
      [currentQuestion.field]: value,
    });
  };

  const handleUnknownOrSkip = () => {
    advanceWithProfile({
      ...profile,
      [currentQuestion.field]: "unknown",
    });
  };

  const handlePreviousQuestion = () => {
    if (phase === "results" || phase === "error") {
      setPhase("interview");
      return;
    }
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  };

  const progressText = `${t("s09_progress_prefix")} ${stepIndex + 1} / ${totalSteps}`;

  return (
    <AppShell
      title={phase === "results" ? t("s10_title") : t("s09_title")}
      showBack={true}
      backHref={phase === "interview" && stepIndex === 0 ? "/" : null}
      showHelp={true}
      showBottomNav={true}
    >
      {phase === "loading" ? (
        <ScreenStates status="loading" />
      ) : phase === "error" ? (
        <ScreenStates
          status="error"
          onRetry={() => submitProfile(profile)}
        />
      ) : phase === "results" ? (
        <SchemeResultsView
          data={resultsData}
          onEditAnswers={() => setPhase("interview")}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <ProgressDots
            current={stepIndex + 1}
            total={totalSteps}
            label={progressText}
          />

          {/* Question Card */}
          <section className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="flex-1 font-heading text-[1.75rem] leading-[2.8125rem] font-bold text-ink safe-wrap">
                {currentQuestion.title}
              </h2>
              <SpeakButton size="sm" label={currentQuestion.title} text={currentQuestion.title} />
            </div>

            {currentQuestion.type === "stepper" ? (
              <div className="flex flex-col gap-5 pt-2">
                <Stepper
                  value={typeof profile.age === "number" ? profile.age : 60}
                  min={0}
                  max={120}
                  onChange={(nextAge) =>
                    setProfile((prev) => ({ ...prev, age: nextAge }))
                  }
                  decreaseLabel={t("s09_age_minus")}
                  increaseLabel={t("s09_age_plus")}
                  unitLabel={t("s09_age_unit")}
                />
                <BigButton
                  variant="primary"
                  icon={Check}
                  onClick={() =>
                    handleChoice(
                      typeof profile.age === "number" ? profile.age : 60
                    )
                  }
                >
                  {t("s09_next_btn")}
                </BigButton>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {currentQuestion.options.map((opt) => {
                  const selected = profile[currentQuestion.field] === opt.value;
                  return (
                    <BigButton
                      key={opt.value}
                      variant={selected ? "primary" : "secondary"}
                      icon={opt.icon || null}
                      onClick={() => handleChoice(opt.value)}
                    >
                      {opt.label}
                    </BigButton>
                  );
                })}
              </div>
            )}
          </section>

          {/* Unknown + Skip on every question (FR-050) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BigButton
              variant="secondary"
              icon={HelpCircle}
              onClick={handleUnknownOrSkip}
            >
              {t("s09_unknown_btn")}
            </BigButton>
            <BigButton
              variant="secondary"
              icon={SkipForward}
              onClick={handleUnknownOrSkip}
            >
              {t("s09_skip_btn")}
            </BigButton>
          </div>

          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={handlePreviousQuestion}
              className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-button px-4 py-2 text-[1.125rem] font-semibold text-primary-dark underline"
            >
              <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("nav_back")}</span>
            </button>
          ) : null}
        </div>
      )}
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  FileText,
  HelpCircle,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  PENSION_FORM_TEMPLATE,
  validateAllFormAnswers,
} from "@/lib/forms/pension-template";
import { validateByRuleId } from "@/lib/forms/validators";
import { isSpeechAudioUnlocked, speakText } from "@/lib/speech";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import ProgressDots from "@/components/ProgressDots";
import ScreenStates from "@/components/ScreenStates";
import SpeakButton from "@/components/SpeakButton";
import StatusCard from "@/components/StatusCard";

const ReadyToGoSheet = dynamic(
  () => import("@/components/ReadyToGoSheet")
);

/**
 * S11 (Form Assistant) & S14 (Ready-to-Go Printable Sheet)
 * Doc 01 S11 & S14, FR-060 to FR-065, VAL-01 to VAL-11:
 * - One field per screen with "What is this?" explanation
 * - Client + Server validation; Aadhaar & bank credentials immediately masked
 * - Review screen with edit buttons & mandatory confirmation tick
 * - Never submits externally
 */
export default function FormHelpPage() {
  const { lang, t } = useTranslation();

  const fields = PENSION_FORM_TEMPLATE.fields;
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [currentInput, setCurrentInput] = useState("");
  const [fieldErrorKey, setFieldErrorKey] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const [mode, setMode] = useState("question"); // question | review | loading | sheet | error
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [sheetData, setSheetData] = useState(null);

  const currentField = fields[stepIndex];

  useEffect(() => {
    if (mode === "question" && currentField && isSpeechAudioUnlocked()) {
      speakText(t(currentField.labelKey), { lang, gestureUnlocked: true });
    }
  }, [mode, stepIndex, currentField, lang, t]);

  const jumpToField = (index) => {
    const f = fields[index];
    setStepIndex(index);
    setCurrentInput(answers[f.name] || "");
    setFieldErrorKey(null);
    setShowHelp(false);
    setMode("question");
  };

  const handleNextField = (e) => {
    e.preventDefault();
    const res = validateByRuleId(currentField.validatorId, currentInput);
    if (!res.ok) {
      setFieldErrorKey(res.errorKey);
      return;
    }

    // Store masked value in state (Aadhaar & Bank Account masked immediately, Hard Rule 3)
    const nextAnswers = {
      ...answers,
      [currentField.name]: res.maskedValue,
    };
    setAnswers(nextAnswers);
    setFieldErrorKey(null);
    setShowHelp(false);

    if (stepIndex + 1 >= fields.length) {
      setMode("review");
    } else {
      const nextIdx = stepIndex + 1;
      setStepIndex(nextIdx);
      setCurrentInput(nextAnswers[fields[nextIdx].name] || "");
    }
  };

  const handleGenerateSheet = async () => {
    if (!reviewConfirmed) return;
    const localValid = validateAllFormAnswers(answers);
    if (!localValid.ok) {
      setMode("error");
      return;
    }

    setMode("loading");
    try {
      const res = await fetch("/api/form-assist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          template_id: PENSION_FORM_TEMPLATE.id,
          action: "finalize_sheet",
          answers: localValid.maskedAnswers,
          confirmed: true,
        }),
      });
      if (!res.ok) {
        setMode("error");
        return;
      }
      const json = await res.json();
      setSheetData(json.sheet_data);
      setMode("sheet");
    } catch {
      setMode("error");
    }
  };

  const progressLabel = `${t("s11_progress_prefix")} ${stepIndex + 1} / ${fields.length}`;

  return (
    <AppShell
      title={mode === "sheet" ? t("s14_title") : t("s11_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      {mode === "loading" ? (
        <ScreenStates status="loading" />
      ) : mode === "error" ? (
        <ScreenStates status="error" onRetry={() => setMode("review")} />
      ) : mode === "sheet" && sheetData ? (
        <ReadyToGoSheet
          sheetData={sheetData}
          onEdit={() => setMode("review")}
        />
      ) : mode === "review" ? (
        <div className="flex flex-col gap-5">
          <StatusCard
            variant="info"
            title={t("s11_review_title")}
            description={t("s11_never_submit_note")}
            speakable
          />

          <ul className="flex flex-col gap-3">
            {fields.map((field, idx) => (
              <li
                key={field.name}
                className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[1rem] font-semibold text-ink-muted safe-wrap">
                    {t(field.labelKey)}
                  </p>
                  <p className="mt-1 text-[1.25rem] font-bold text-ink safe-wrap">
                    {answers[field.name] || "—"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => jumpToField(idx)}
                  className="sahayak-pressable inline-flex min-h-[3.5rem] items-center gap-1.5 rounded-button border-2 border-primary bg-surface px-4 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light"
                >
                  <Edit3 className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>{t("s11_edit_btn")}</span>
                </button>
              </li>
            ))}
          </ul>

          <label className="flex min-h-[3.5rem] cursor-pointer items-center gap-3 rounded-card border-2 border-primary bg-primary-light p-3">
            <input
              type="checkbox"
              checked={reviewConfirmed}
              onChange={(e) => setReviewConfirmed(e.target.checked)}
              className="h-8 w-8 shrink-0 accent-primary"
            />
            <span className="text-[1.25rem] font-semibold text-ink safe-wrap">
              {t("s11_confirm_checkbox")}
            </span>
          </label>

          <BigButton
            variant="primary"
            icon={FileText}
            disabled={!reviewConfirmed}
            disabledReason={t("s11_confirm_required")}
            onClick={handleGenerateSheet}
          >
            {t("s11_make_sheet_btn")}
          </BigButton>
        </div>
      ) : (
        <form onSubmit={handleNextField} className="flex flex-col gap-5">
          <ProgressDots
            current={stepIndex + 1}
            total={fields.length}
            label={progressLabel}
          />

          <section className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <label
                htmlFor={`form-field-${currentField.name}`}
                className="flex-1 font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
              >
                {t(currentField.labelKey)}
              </label>
              <SpeakButton
                size="sm"
                label={t(currentField.labelKey)}
                text={t(currentField.labelKey)}
              />
            </div>

            {currentField.sensitiveNoteKey ? (
              <p className="rounded-card border border-warning bg-warning-bg px-3 py-2 text-[1rem] font-semibold text-ink safe-wrap">
                {t(currentField.sensitiveNoteKey)}
              </p>
            ) : null}

            <input
              id={`form-field-${currentField.name}`}
              type="text"
              inputMode={
                currentField.inputType === "numeric" ? "numeric" : "text"
              }
              value={currentInput}
              onChange={(e) => {
                setCurrentInput(e.target.value);
                if (fieldErrorKey) setFieldErrorKey(null);
              }}
              placeholder={currentField.placeholder || ""}
              className="min-h-[4rem] w-full rounded-tile border-2 border-border-strong bg-surface px-4 py-2 text-[1.375rem] text-ink"
            />

            {fieldErrorKey ? (
              <p
                role="alert"
                className="rounded-card border-2 border-danger bg-danger-bg px-3 py-2 text-[1.125rem] font-semibold text-danger safe-wrap"
              >
                {t(fieldErrorKey)}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => setShowHelp((prev) => !prev)}
              aria-expanded={showHelp}
              className="inline-flex min-h-[3.5rem] w-fit items-center gap-2 rounded-pill border-2 border-primary bg-primary-light px-4 py-2 text-[1.125rem] font-semibold text-primary-dark"
            >
              <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("s11_what_is_this")}</span>
            </button>

            {showHelp ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-primary bg-primary-light/60 p-3">
                <p className="flex-1 text-[1.125rem] text-ink safe-wrap">
                  {t(currentField.helpKey)}
                </p>
                <SpeakButton
                  size="sm"
                  label={t(currentField.helpKey)}
                  text={t(currentField.helpKey)}
                />
              </div>
            ) : null}

            <BigButton type="submit" variant="primary" icon={CheckCircle2}>
              {t("s09_next_btn")}
            </BigButton>
          </section>

          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => jumpToField(stepIndex - 1)}
              className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-button px-4 py-2 text-[1.125rem] font-semibold text-primary-dark underline"
            >
              <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("nav_back")}</span>
            </button>
          ) : null}

          <p className="text-center text-[1rem] text-ink-muted safe-wrap">
            {t("s11_never_submit_note")}
          </p>
        </form>
      )}
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  ExternalLink,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { buildPortalGuideResponse } from "@/lib/guides/portal-guides";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import StatusCard from "@/components/StatusCard";

const TASKS = [
  { id: "pension", labelKey: "s13_task_pension" },
  { id: "ration", labelKey: "s13_task_ration" },
  { id: "health_card", labelKey: "s13_task_health" },
  { id: "bank_account", labelKey: "s13_task_bank" },
];

/**
 * S13. Portal Guide
 * Doc 01 S13, FR-080, FR-081:
 * - Big task buttons (pension, ration, health card, bank account)
 * - 3-8 numbered steps with 40px circles & SpeakButton, plus step-by-step mode
 * - Plain-text URL, copy button, open website button, and allow-list domain warning
 */
export default function PortalGuidePage() {
  const { t } = useTranslation();

  const [selectedTask, setSelectedTask] = useState("pension");
  const [guide, setGuide] = useState(() => buildPortalGuideResponse("pension"));
  const [stepByStep, setStepByStep] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setActiveStepIdx(0);
    setCopied(false);

    async function load() {
      try {
        const res = await fetch(
          `/api/portal-guide?task=${encodeURIComponent(selectedTask)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (!cancelled) setGuide(json);
          return;
        }
      } catch {
        // Offline / fallback to local official-links config
      }
      if (!cancelled) {
        setGuide(buildPortalGuideResponse(selectedTask));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedTask]);

  const handleCopyUrl = async () => {
    if (!guide?.url) return;
    try {
      await navigator.clipboard.writeText(guide.url);
    } catch {
      // Ignore clipboard errors in non-HTTPS environments
    }
    setCopied(true);
  };

  const steps = guide?.steps || [];

  return (
    <AppShell
      title={t("s13_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <div className="flex flex-col gap-5">
        <section aria-label={t("s13_pick_task")}>
          <h2 className="mb-3 font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-ink safe-wrap">
            {t("s13_pick_task")}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {TASKS.map((task) => (
              <BigButton
                key={task.id}
                variant={selectedTask === task.id ? "primary" : "secondary"}
                onClick={() => setSelectedTask(task.id)}
              >
                {t(task.labelKey)}
              </BigButton>
            ))}
          </div>
        </section>

        {guide ? (
          <>
            {/* Mode switch: all steps vs one step at a time */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStepByStep(false)}
                className={`min-h-[3.5rem] rounded-pill border-2 px-4 py-2 text-[1.125rem] font-semibold ${
                  !stepByStep
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-ink"
                }`}
              >
                {t("s13_step_mode_all")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStepByStep(true);
                  setActiveStepIdx(0);
                }}
                className={`min-h-[3.5rem] rounded-pill border-2 px-4 py-2 text-[1.125rem] font-semibold ${
                  stepByStep
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-ink"
                }`}
              >
                {t("s13_step_mode_one")}
              </button>
            </div>

            {/* Numbered Step List (40px circles + text + SpeakButton) */}
            <ol className="flex flex-col gap-3">
              {(stepByStep ? [steps[activeStepIdx]] : steps).map(
                (stepKey, idx) => {
                  const displayNumber = stepByStep ? activeStepIdx + 1 : idx + 1;
                  return (
                    <li
                      key={`${stepKey}-${displayNumber}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-primary text-[1.25rem] font-bold text-white">
                          {displayNumber}
                        </span>
                        <p className="text-[1.25rem] leading-[1.875rem] font-medium text-ink safe-wrap">
                          {t(stepKey)}
                        </p>
                      </div>
                      <SpeakButton
                        size="sm"
                        label={t(stepKey)}
                        text={t(stepKey)}
                      />
                    </li>
                  );
                }
              )}
            </ol>

            {stepByStep && activeStepIdx + 1 < steps.length ? (
              <BigButton
                variant="primary"
                icon={CheckCircle2}
                onClick={() => setActiveStepIdx((prev) => prev + 1)}
              >
                {t("s13_next_step_btn")}
              </BigButton>
            ) : null}

            {/* Domain Allow-List Warning or Confirmation (FR-081) */}
            {guide.is_official_domain ? (
              <div className="flex items-center gap-2 rounded-card border-2 border-success bg-success-bg p-3 text-[1.125rem] font-semibold text-success safe-wrap">
                <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span>{t("s13_domain_ok")}</span>
              </div>
            ) : (
              <StatusCard
                variant="warning"
                title={t("s13_domain_warn_title")}
                description={t("s13_domain_warn_body")}
                speakable
              >
                <p className="mt-1 inline-flex items-center gap-1.5 text-[1rem] font-bold text-danger">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{guide.domain}</span>
                </p>
              </StatusCard>
            )}

            {/* Plain-text URL + Copy + Open */}
            <section className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card">
              <p className="text-[1rem] font-semibold text-ink-muted safe-wrap">
                {t("s13_official_url_label")}
              </p>
              <p className="rounded-card border border-border bg-canvas px-3 py-2 text-[1.125rem] font-bold text-ink safe-wrap">
                {guide.url}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <BigButton
                  variant="secondary"
                  icon={Copy}
                  onClick={handleCopyUrl}
                >
                  {copied ? t("s13_copied_msg") : t("s13_copy_url_btn")}
                </BigButton>
                <BigButton
                  variant="primary"
                  icon={ExternalLink}
                  href={guide.url}
                  external
                >
                  {t("s13_open_portal_btn")}
                </BigButton>
              </div>
              <p className="text-[1rem] text-ink-muted safe-wrap">
                {t("s13_change_note")} ({t("s10_verified_label")}{" "}
                {guide.last_checked_at})
              </p>
            </section>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

"use client";

import { useState } from "react";
import { Home, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import AppShell from "./AppShell";
import BigButton from "./BigButton";
import StatusCard from "./StatusCard";
import ScreenStates from "./ScreenStates";

/**
 * StubScreen
 * Walking-skeleton placeholder for routes implemented in Week 2+ (Doc 05).
 * Includes interactive state preview (loading, empty, error, low_confidence) per Rule 7.
 */
export default function StubScreen({ titleKey, isPapers = false }) {
  const { t } = useTranslation();
  const { guestMode } = useSession();
  const [demoState, setDemoState] = useState("ready");

  const stateOptions = [
    { id: "ready", label: t("state_mode_normal") },
    { id: "loading", label: t("state_mode_loading") },
    { id: "empty", label: t("state_mode_empty") },
    { id: "error", label: t("state_mode_error") },
    { id: "low_confidence", label: t("state_mode_low_confidence") },
  ];

  return (
    <AppShell
      title={t(titleKey)}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <div className="flex flex-col gap-5">
        <ScreenStates status={demoState} onRetry={() => setDemoState("ready")}>
          {isPapers && guestMode ? (
            <StatusCard
              variant="warning"
              title={t("stub_papers_guest_title")}
              description={t("stub_papers_guest_body")}
              speakable
            >
              <div className="mt-4">
                <BigButton
                  variant="primary"
                  icon={ShieldCheck}
                  href="/consent"
                >
                  {t("stub_give_consent_btn")}
                </BigButton>
              </div>
            </StatusCard>
          ) : (
            <StatusCard
              variant="info"
              title={t("stub_phase_title")}
              description={t("stub_phase_body")}
              speakable
            >
              <div className="mt-4">
                <BigButton variant="primary" icon={Home} href="/">
                  {t("stub_back_home")}
                </BigButton>
              </div>
            </StatusCard>
          )}
        </ScreenStates>

        <section
          aria-label={t("state_preview_controls_label")}
          className="rounded-card border border-border bg-surface p-4"
        >
          <p className="mb-2 text-[1rem] font-semibold text-ink-muted safe-wrap">
            {t("state_preview_controls_label")}
          </p>
          <div className="flex flex-wrap gap-2">
            {stateOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDemoState(opt.id)}
                className={`min-h-[3.5rem] rounded-pill border-2 px-4 py-2 text-[1rem] font-semibold ${
                  demoState === opt.id
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mic, Keyboard, ShieldAlert } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import StatusCard from "@/components/StatusCard";
import ScreenStates from "@/components/ScreenStates";

/**
 * S03. Permissions primer
 * Doc 01 S03, FR-007:
 * Shown the first time the user taps Mic, before any browser permission prompt.
 * Offers "Allow" and "Type instead" fallback plus how-to-enable steps if denied.
 */
export default function PermissionsPrimerPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { markMicPrimerSeen } = useSession();
  const [denied, setDenied] = useState(false);

  const handleAllow = async () => {
    markMicPrimerSeen();
    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === "function"
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        router.push("/ask");
      } catch {
        setDenied(true);
      }
    } else {
      router.push("/ask");
    }
  };

  return (
    <AppShell
      title={t("s03_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <ScreenStates status="ready">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col items-center gap-4 rounded-card border-2 border-border bg-surface p-6 text-center shadow-card">
            <div className="flex h-24 w-24 items-center justify-center rounded-pill border-4 border-accent bg-primary text-white shadow-hero">
              <Mic className="h-12 w-12" strokeWidth={2.5} aria-hidden="true" />
            </div>

            <h2 className="font-heading text-[1.75rem] leading-[2.8125rem] font-bold text-ink safe-wrap">
              {t("s03_heading")}
            </h2>
            <p className="text-[1.25rem] leading-[2.0625rem] text-ink-muted safe-wrap">
              {t("s03_body")}
            </p>
            <SpeakButton label={t("s03_heading")} />
          </section>

          {denied ? (
            <StatusCard
              variant="warning"
              title={t("s03_denied_title")}
              description={t("s03_denied_steps_title")}
              speakable
            >
              <ol className="mt-3 flex flex-col gap-2 text-[1.125rem] leading-[1.625rem] text-ink">
                <li className="safe-wrap">{t("s03_denied_step_1")}</li>
                <li className="safe-wrap">{t("s03_denied_step_2")}</li>
                <li className="safe-wrap">{t("s03_denied_step_3")}</li>
              </ol>
            </StatusCard>
          ) : null}

          <div className="flex flex-col gap-3">
            <BigButton variant="primary" icon={Mic} onClick={handleAllow}>
              {t("s03_allow_btn")}
            </BigButton>

            <BigButton variant="secondary" icon={Keyboard} href="/ask">
              {t("s03_type_instead_btn")}
            </BigButton>

            {!denied ? (
              <button
                type="button"
                onClick={() => setDenied(true)}
                className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-button px-4 py-2 text-[1.125rem] font-medium text-ink-muted underline"
              >
                <ShieldAlert className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t("s03_simulate_denied")}</span>
              </button>
            ) : null}
          </div>
        </div>
      </ScreenStates>
    </AppShell>
  );
}

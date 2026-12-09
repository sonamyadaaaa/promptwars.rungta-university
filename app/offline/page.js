"use client";

import { Phone, RefreshCw, FileCheck2 } from "lucide-react";
import helplinesConfig from "@/config/helplines.json";
import { MOCK_SAVED_OFFLINE_ITEMS } from "@/data/mock-skeleton";
import { useTranslation } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import StatusCard from "@/components/StatusCard";
import SpeakButton from "@/components/SpeakButton";
import ScreenStates from "@/components/ScreenStates";

/**
 * S19. Offline page
 * Doc 01 S19, FR-084, R-ACC-04:
 * Shows "इंटरनेट नहीं है", helpline numbers from config, saved mock checklists/sheets,
 * queued request note, and "फिर से कोशिश करें" retry button.
 */
export default function OfflinePage() {
  const { t } = useTranslation();

  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <AppShell
      title={t("s19_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <ScreenStates status="ready">
        <div className="flex flex-col gap-6">
          <StatusCard
            variant="warning"
            title={t("s19_status_title")}
            description={t("s19_status_body")}
            speakable
          >
            <p className="mt-2 text-[1.125rem] leading-[1.625rem] text-ink-muted safe-wrap">
              {t("s19_queue_note")}
            </p>
          </StatusCard>

          {/* Helplines always work offline via tel: */}
          <section aria-labelledby="offline-helplines" className="flex flex-col gap-3">
            <h2
              id="offline-helplines"
              className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s16_helplines_heading")}
            </h2>
            {helplinesConfig.helplines.map((line) => (
              <BigButton
                key={line.id}
                variant={line.id === "emergency" ? "danger" : "primary"}
                icon={Phone}
                href={line.tel}
              >
                {`${line.number} — ${t(line.titleKey).replace(/^[^—]+—\s*/, "")}`}
              </BigButton>
            ))}
          </section>

          {/* Mock saved checklists & Ready-to-Go sheets */}
          <section aria-labelledby="offline-saved-heading" className="flex flex-col gap-3">
            <h2
              id="offline-saved-heading"
              className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s19_saved_heading")}
            </h2>
            {MOCK_SAVED_OFFLINE_ITEMS.map((item) => (
              <article
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-tile border-2 border-border bg-surface p-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <FileCheck2
                    className="mt-1 h-7 w-7 shrink-0 text-primary-dark"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3 className="text-[1.25rem] leading-[1.75rem] font-semibold text-ink safe-wrap">
                      {t(item.titleKey)}
                    </h3>
                    <p className="mt-1 text-[1.125rem] leading-[1.625rem] text-ink-muted safe-wrap">
                      {t(item.subtitleKey)}
                    </p>
                  </div>
                </div>
                <SpeakButton size="sm" label={t(item.titleKey)} />
              </article>
            ))}
          </section>

          <BigButton variant="secondary" icon={RefreshCw} onClick={handleRetry}>
            {t("s19_retry_btn")}
          </BigButton>
        </div>
      </ScreenStates>
    </AppShell>
  );
}

"use client";

import { Loader2, RefreshCw, Phone, Inbox } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import BigButton from "./BigButton";
import StatusCard from "./StatusCard";

/**
 * ScreenStates
 * Hard Rule 7 & Doc 01 §8:
 * Reusable loading, empty, error, and low-confidence UI states for every screen.
 */
export default function ScreenStates({
  status = "ready", // ready | loading | empty | error | low_confidence
  onRetry,
  children,
}) {
  const { t } = useTranslation();

  if (status === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-4 rounded-card border-2 border-border bg-surface p-8 text-center shadow-card"
      >
        <Loader2
          className="h-10 w-10 animate-spin text-primary"
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="text-[1.25rem] leading-[1.875rem] font-semibold text-ink">
          {t("state_loading")}
        </p>
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-card border-2 border-border bg-surface p-6 text-center shadow-card">
        <Inbox className="h-10 w-10 text-ink-muted" strokeWidth={2} aria-hidden="true" />
        <h2 className="text-[1.5rem] leading-[2rem] font-semibold text-ink safe-wrap">
          {t("state_empty_title")}
        </h2>
        <p className="text-[1.25rem] leading-[1.875rem] text-ink-muted safe-wrap">
          {t("state_empty_body")}
        </p>
        {onRetry ? (
          <BigButton variant="secondary" icon={RefreshCw} onClick={onRetry}>
            {t("btn_retry")}
          </BigButton>
        ) : null}
      </div>
    );
  }

  if (status === "error") {
    return (
      <StatusCard
        variant="danger"
        title={t("state_error_title")}
        description={t("state_error_body")}
        speakable
      >
        <div className="mt-4 flex flex-col gap-3">
          {onRetry ? (
            <BigButton variant="primary" icon={RefreshCw} onClick={onRetry}>
              {t("btn_retry")}
            </BigButton>
          ) : null}
          <BigButton variant="secondary" icon={Phone} href="/help">
            {t("nav_help")}
          </BigButton>
        </div>
      </StatusCard>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {status === "low_confidence" ? (
        <StatusCard
          variant="warning"
          title={t("state_low_confidence_title")}
          description={t("state_low_confidence_body")}
          speakable
        >
          <div className="mt-3">
            <BigButton variant="secondary" icon={Phone} href="/help">
              {t("nav_help")}
            </BigButton>
          </div>
        </StatusCard>
      ) : null}
      {children}
    </div>
  );
}

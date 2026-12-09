"use client";

import { RefreshCw, Phone } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import BigButton from "./BigButton";
import StatusCard from "./StatusCard";
import { DhokraDivider, EmptyCraftIllustration } from "./CraftMotifs";

/**
 * ScreenStates
 * Hard Rule 7 & Doc 01 §8:
 * Skeleton cards for loading, friendly craft illustration for empty,
 * clear fix-it guidance for error, and low-confidence handoff.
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
        className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-6 shadow-card"
      >
        <p className="text-[1.25rem] leading-[2.0625rem] font-semibold text-ink safe-wrap">
          {t("state_loading")}
        </p>
        <div aria-hidden="true" className="flex flex-col gap-3">
          <div className="h-6 w-2/3 rounded-tile bg-primary-light motion-safe:animate-pulse" />
          <div className="h-16 w-full rounded-tile bg-canvas motion-safe:animate-pulse" />
          <div className="h-16 w-full rounded-tile bg-canvas motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-card border-2 border-border bg-surface p-6 text-center shadow-card">
        <EmptyCraftIllustration className="h-24 w-32" />
        <h2 className="font-heading text-[1.5rem] leading-[2.4375rem] font-semibold text-ink safe-wrap">
          {t("state_empty_title")}
        </h2>
        <p className="text-[1.25rem] leading-[2.0625rem] text-ink-muted safe-wrap">
          {t("state_empty_body")}
        </p>
        <DhokraDivider className="w-full" />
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

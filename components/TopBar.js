"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Contrast, Phone } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useContrast } from "@/lib/state/contrast";
import LanguageChip from "./LanguageChip";

/**
 * TopBar
 * Doc 01 §4.2:
 * Back button (left), screen title, High-Contrast Mode toggle, Help shortcut, LanguageChip (right).
 */
export default function TopBar({
  title,
  showBack = true,
  backHref = null,
  showHelp = true,
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const { highContrast, toggleContrast } = useContrast();

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b-[3px] border-b-accent border-t-4 border-t-primary bg-surface px-4 py-2.5 shadow-card">
      <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-button border-2 border-border-strong bg-surface px-3.5 py-2 text-[1.125rem] font-semibold text-ink hover:bg-canvas"
            >
              <ArrowLeft className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span>{t("nav_back")}</span>
            </button>
          ) : null}
          {title ? (
            <h1 className="font-heading text-[1.625rem] leading-[2.25rem] font-bold text-ink safe-wrap">
              {title}
            </h1>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleContrast}
            aria-pressed={highContrast}
            aria-label={
              highContrast ? t("a11y_high_contrast_on") : t("a11y_high_contrast")
            }
            title={
              highContrast ? t("a11y_high_contrast_on") : t("a11y_high_contrast")
            }
            className={`sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center justify-center rounded-pill border-2 px-3 py-2 transition-colors ${
              highContrast
                ? "border-primary bg-primary text-white"
                : "border-border-strong bg-surface text-ink hover:bg-canvas"
            }`}
          >
            <Contrast className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          </button>

          {showHelp ? (
            <Link
              href="/help"
              className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-pill border-2 border-border-strong bg-surface px-3.5 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light"
            >
              <Phone className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span className="safe-wrap">{t("nav_help_shortcut")}</span>
            </Link>
          ) : null}

          <LanguageChip />
        </div>
      </div>
    </header>
  );
}

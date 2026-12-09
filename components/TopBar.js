"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import LanguageChip from "./LanguageChip";

/**
 * TopBar
 * Doc 01 §4.2:
 * Back button (left, labelled "पीछे" / "Back"), screen title, Help shortcut, LanguageChip (right).
 */
export default function TopBar({
  title,
  showBack = true,
  backHref = null,
  showHelp = true,
}) {
  const router = useRouter();
  const { t } = useTranslation();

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
    <header className="no-print sticky top-0 z-30 border-b-2 border-border bg-surface px-4 py-2.5 shadow-card">
      <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-button border-2 border-border bg-surface px-3 py-2 text-[1.125rem] font-semibold text-ink hover:bg-canvas"
            >
              <ArrowLeft className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t("nav_back")}</span>
            </button>
          ) : null}
          {title ? (
            <h1 className="text-[1.5rem] leading-[2rem] font-bold text-ink safe-wrap">
              {title}
            </h1>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showHelp ? (
            <Link
              href="/help"
              className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center gap-1.5 rounded-pill border-2 border-border bg-surface px-3 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light"
            >
              <Phone className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="safe-wrap">{t("nav_help_shortcut")}</span>
            </Link>
          ) : null}
          <LanguageChip />
        </div>
      </div>
    </header>
  );
}

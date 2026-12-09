"use client";

import { useState } from "react";
import Link from "next/link";
import { Gauge, ThumbsUp, ThumbsDown, Sparkles, ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import SpeakButton from "./SpeakButton";

const ACTION_ROUTES = {
  schemes: { href: "/schemes", labelKey: "s05_action_schemes" },
  scan: { href: "/scan", labelKey: "s05_action_scan" },
  help: { href: "/help", labelKey: "s05_action_help" },
  form_help: { href: "/form-help", labelKey: "s05_action_form_help" },
  fraud_check: { href: "/fraud-check", labelKey: "s05_action_fraud_check" },
};

/**
 * ChatBubble
 * Doc 01 S05 & §7, FR-014, FR-023, FR-024, FR-026:
 * - User bubble: right-aligned, primary-light, 22px text
 * - Sahayak bubble: left-aligned, white surface + border, 22px text, SpeakButton, slow toggle,
 *   "Made by AI" badge, optional suggested actions, and Chhattisgarhi feedback buttons.
 */
export default function ChatBubble({
  role = "assistant",
  text,
  madeByAi = false,
  suggestedActions = [],
  showFeedback = false,
}) {
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  const [vote, setVote] = useState(null);

  const isUser = role === "user";

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <article
        className={`max-w-[85%] rounded-card border-2 p-4 shadow-card safe-wrap ${
          isUser
            ? "border-primary bg-primary-light text-ink"
            : "border-border bg-surface text-ink"
        }`}
      >
        {!isUser && madeByAi ? (
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-pill border border-border bg-canvas px-3 py-0.5 text-[0.875rem] font-semibold text-ink-muted">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("s05_made_by_ai")}</span>
          </div>
        ) : null}

        <p className="text-[1.375rem] leading-[2rem] font-medium text-ink safe-wrap">
          {text}
        </p>

        {!isUser ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
            <SpeakButton size="sm" label={text} text={text} slow={slow} />

            <button
              type="button"
              onClick={() => setSlow((prev) => !prev)}
              aria-pressed={slow}
              className={`sahayak-pressable inline-flex min-h-[3.5rem] items-center gap-1.5 rounded-pill border-2 px-3 py-2 text-[1rem] font-semibold ${
                slow
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-ink hover:bg-canvas"
              }`}
            >
              <Gauge className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t("s05_slow_toggle")}</span>
            </button>
          </div>
        ) : null}

        {!isUser && Array.isArray(suggestedActions) && suggestedActions.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestedActions.map((actionKey) => {
              const target = ACTION_ROUTES[actionKey];
              if (!target) return null;
              return (
                <Link
                  key={actionKey}
                  href={target.href}
                  className="sahayak-pressable inline-flex min-h-[3.5rem] items-center gap-1.5 rounded-button border-2 border-primary bg-primary-light px-4 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary hover:text-white"
                >
                  <span>{t(target.labelKey)}</span>
                  <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        ) : null}

        {!isUser && showFeedback ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2">
            <span className="text-[1rem] text-ink-muted safe-wrap">
              {vote ? t("s05_feedback_thanks") : t("s05_feedback_prompt")}
            </span>
            <button
              type="button"
              aria-label="Thumbs up"
              aria-pressed={vote === "up"}
              onClick={() => setVote("up")}
              className={`inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center justify-center rounded-pill border-2 ${
                vote === "up"
                  ? "border-success bg-success-bg text-success"
                  : "border-border bg-surface text-ink"
              }`}
            >
              <ThumbsUp className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Thumbs down"
              aria-pressed={vote === "down"}
              onClick={() => setVote("down")}
              className={`inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center justify-center rounded-pill border-2 ${
                vote === "down"
                  ? "border-warning bg-warning-bg text-warning"
                  : "border-border bg-surface text-ink"
              }`}
            >
              <ThumbsDown className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </article>
    </div>
  );
}

"use client";

import Link from "next/link";
import SpeakButton from "./SpeakButton";

const TONE_STYLES = {
  paddy: {
    cardAccent: "border-t-4 border-t-primary",
    iconBox: "border-primary/30 bg-primary-light text-primary-dark",
  },
  haldi: {
    cardAccent: "border-t-4 border-t-accent",
    iconBox: "border-warning/35 bg-warning-bg text-warning",
  },
  sindoor: {
    cardAccent: "border-t-4 border-t-danger",
    iconBox: "border-danger/35 bg-danger-bg text-danger",
  },
};

/**
 * Tile
 * Doc 01 §3.5, §7 & S04:
 * Lower-elevation 12px rounded tile with category tone accent so features are distinct
 * and never steal focus from the Hero Tactile Mic.
 * >=120px tall, 32px icon (2.5px stroke), plain label, optional badge, plus non-nested SpeakButton.
 */
export default function Tile({
  href,
  icon: Icon,
  label,
  badge = "",
  tone = "paddy",
  className = "",
}) {
  const toneStyle = TONE_STYLES[tone] || TONE_STYLES.paddy;

  return (
    <div
      className={`relative flex min-h-[8.25rem] flex-col justify-between rounded-tile border-2 border-border bg-surface p-3.5 transition-colors hover:border-primary ${toneStyle.cardAccent} ${className}`}
    >
      <Link
        href={href}
        className="sahayak-pressable flex flex-1 flex-col items-start gap-2.5 rounded-tile p-1 text-left focus-visible:outline-none"
      >
        <div className="flex w-full items-start justify-between gap-2">
          {Icon ? (
            <span
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-tile border ${toneStyle.iconBox}`}
            >
              <Icon className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
            </span>
          ) : null}
          {badge ? (
            <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[0.95rem] font-bold text-warning safe-wrap">
              {badge}
            </span>
          ) : null}
        </div>
        <span className="mt-1 text-[1.25rem] leading-[1.875rem] font-semibold text-ink safe-wrap">
          {label}
        </span>
      </Link>

      <div className="mt-2 flex justify-end border-t border-border/70 pt-2">
        <SpeakButton size="sm" label={label} />
      </div>
    </div>
  );
}

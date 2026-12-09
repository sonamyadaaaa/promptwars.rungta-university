"use client";

import Link from "next/link";
import SpeakButton from "./SpeakButton";

/**
 * Tile
 * Doc 01 §3.5, §7 & S04:
 * >=120px tall, 32px outline icon, label, optional badge, plus non-nested SpeakButton.
 */
export default function Tile({
  href,
  icon: Icon,
  label,
  badge = "",
  className = "",
}) {
  return (
    <div
      className={`relative flex min-h-[7.5rem] flex-col justify-between rounded-card border-2 border-border bg-surface p-3 shadow-card transition-colors hover:border-primary ${className}`}
    >
      <Link
        href={href}
        className="sahayak-pressable flex flex-1 flex-col items-start gap-2 rounded-card p-1 text-left focus-visible:outline-none"
      >
        <div className="flex w-full items-start justify-between gap-2">
          {Icon ? (
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-card bg-primary-light text-primary-dark">
              <Icon className="h-8 w-8" strokeWidth={2} aria-hidden="true" />
            </span>
          ) : null}
          {badge ? (
            <span className="rounded-pill border border-warning bg-warning-bg px-2.5 py-0.5 text-[0.875rem] font-semibold text-ink safe-wrap">
              {badge}
            </span>
          ) : null}
        </div>
        <span className="mt-1 text-[1.25rem] leading-[1.625rem] font-semibold text-ink safe-wrap">
          {label}
        </span>
      </Link>

      <div className="mt-2 flex justify-end border-t border-border/60 pt-2">
        <SpeakButton size="sm" label={label} />
      </div>
    </div>
  );
}

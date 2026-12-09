"use client";

import { Minus, Plus } from "lucide-react";

/**
 * Stepper (Number stepper)
 * Doc 01 §7 & S09, VAL-01:
 * - Minus and Plus buttons >= 64px (4rem), 2.5px-stroke icons, crisp font-heading value (32px).
 */
export default function Stepper({
  value,
  min = 0,
  max = 120,
  onChange,
  decreaseLabel,
  increaseLabel,
  unitLabel = "",
}) {
  const numericValue = typeof value === "number" ? value : 60;

  const handleDecrement = () => {
    const next = Math.max(min, numericValue - 1);
    onChange(next);
  };

  const handleIncrement = () => {
    const next = Math.min(max, numericValue + 1);
    onChange(next);
  };

  return (
    <div className="flex items-center justify-center gap-4">
      <button
        type="button"
        onClick={handleDecrement}
        disabled={numericValue <= min}
        aria-label={decreaseLabel}
        className="sahayak-pressable flex h-16 w-16 shrink-0 items-center justify-center rounded-button border-2 border-primary bg-surface text-primary-dark shadow-card hover:bg-primary-light disabled:border-border disabled:bg-canvas disabled:text-ink-muted"
      >
        <Minus className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
      </button>

      <div className="flex min-w-[6.5rem] flex-col items-center justify-center rounded-card border-2 border-border-strong bg-canvas px-4 py-2 text-center">
        <span
          aria-live="polite"
          className="font-heading text-[2rem] leading-[2.75rem] font-bold text-ink"
        >
          {typeof value === "number" ? value : "—"}
        </span>
        {unitLabel ? (
          <span className="text-[1rem] leading-[1.625rem] text-ink-muted">{unitLabel}</span>
        ) : null}
      </div>

      <button
        type="button"
        onClick={handleIncrement}
        disabled={numericValue >= max}
        aria-label={increaseLabel}
        className="sahayak-pressable flex h-16 w-16 shrink-0 items-center justify-center rounded-button border-2 border-primary bg-surface text-primary-dark shadow-card hover:bg-primary-light disabled:border-border disabled:bg-canvas disabled:text-ink-muted"
      >
        <Plus className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
      </button>
    </div>
  );
}

"use client";

/**
 * ProgressDots
 * Doc 01 §7 & S09:
 * Text "2 / 6" paired with step dots using size/shape/border (never colour alone).
 */
export default function ProgressDots({ current, total, label }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-[1.25rem] font-bold text-primary-dark safe-wrap">
        {label}
      </p>
      <div
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={label}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {Array.from({ length: total }).map((_, idx) => {
          const stepNum = idx + 1;
          const isCurrent = stepNum === current;
          const isCompleted = stepNum < current;
          return (
            <span
              key={stepNum}
              aria-hidden="true"
              className={`inline-flex items-center justify-center rounded-pill border-2 transition-all ${
                isCurrent
                  ? "h-5 w-8 border-primary-dark bg-primary"
                  : isCompleted
                  ? "h-4 w-4 border-success bg-success"
                  : "h-4 w-4 border-border bg-surface"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

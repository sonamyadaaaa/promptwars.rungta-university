"use client";

import { CheckCircle2, AlertTriangle, ShieldAlert, Info } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import SpeakButton from "./SpeakButton";

const VARIANT_CONFIG = {
  safe: {
    container: "bg-success-bg border-success text-ink",
    badge: "bg-success text-white",
    icon: CheckCircle2,
    wordKey: "status_safe",
  },
  warning: {
    container: "bg-warning-bg border-warning text-ink",
    badge: "bg-warning text-white",
    icon: AlertTriangle,
    wordKey: "status_warning",
  },
  danger: {
    container: "bg-danger-bg border-danger text-ink",
    badge: "bg-danger text-white",
    icon: ShieldAlert,
    wordKey: "status_danger",
  },
  info: {
    container: "bg-primary-light border-primary text-ink",
    badge: "bg-primary text-white",
    icon: Info,
    wordKey: "status_info",
  },
};

/**
 * StatusCard
 * Doc 01 §3.1 & §7, R-ACC-03: Status never by colour alone (colour + 2.5px icon + clear word).
 */
export default function StatusCard({
  variant = "info",
  statusWord,
  title,
  description,
  speakable = false,
  children,
  className = "",
}) {
  const { t } = useTranslation();
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const Icon = cfg.icon;
  const word = statusWord || t(cfg.wordKey);

  return (
    <section
      aria-live="polite"
      className={`safe-wrap rounded-card border-2 p-4 sm:p-5 shadow-card ${cfg.container} ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-2 rounded-pill px-3.5 py-1.5 text-[1.125rem] font-bold ${cfg.badge}`}
        >
          <Icon className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>{word}</span>
        </span>
        {speakable ? <SpeakButton size="sm" label={title || word} /> : null}
      </div>

      {title ? (
        <h2 className="mt-3 font-heading text-[1.5rem] leading-[2.4375rem] font-semibold text-ink safe-wrap">
          {title}
        </h2>
      ) : null}

      {description ? (
        <p className="mt-2 text-[1.25rem] leading-[2.0625rem] text-ink safe-wrap">
          {description}
        </p>
      ) : null}

      {children ? <div className="mt-3">{children}</div> : null}
    </section>
  );
}

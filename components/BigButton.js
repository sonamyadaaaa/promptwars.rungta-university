"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";

/**
 * BigButton
 * Doc 01 §7, R-ACC-01:
 * - primary: >=72px (4.5rem) tall, 16px radius, Paddy Green with tactile bottom lip, 2.5px-stroke icon
 * - secondary: >=56px (3.5rem) tall, crisp 2px Paddy Green border on surface
 * - danger: >=72px (4.5rem) tall, Sindoor Crimson red
 */
export default function BigButton({
  children,
  variant = "primary",
  icon: Icon = null,
  href = null,
  external = false,
  disabled = false,
  disabledReason = "",
  loading = false,
  type = "button",
  onClick,
  className = "",
  ariaLabel,
  ...rest
}) {
  const variantClasses = {
    primary:
      "min-h-[4.5rem] bg-primary text-white border-2 border-primary-dark border-b-4 hover:bg-primary-dark active:bg-primary-dark shadow-card",
    secondary:
      "min-h-[3.5rem] bg-surface text-primary-dark border-2 border-primary hover:bg-primary-light",
    danger:
      "min-h-[4.5rem] bg-danger text-white border-2 border-danger border-b-4 hover:opacity-95 shadow-card",
  };

  const disabledClasses =
    "min-h-[4.5rem] bg-border text-ink border-2 border-border-strong cursor-not-allowed opacity-75";

  const baseClasses = `sahayak-pressable safe-wrap w-full rounded-button px-5 py-3 inline-flex items-center justify-center gap-3 text-center text-[1.375rem] leading-[2rem] font-semibold ${
    disabled || loading ? disabledClasses : variantClasses[variant] || variantClasses.primary
  } ${className}`;

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-7 w-7 shrink-0 animate-spin" strokeWidth={2.5} aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-7 w-7 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      ) : null}
      <span className="safe-wrap">{children}</span>
    </>
  );

  if (href && !disabled && !loading) {
    const isExternalOrTel =
      external || href.startsWith("tel:") || href.startsWith("http");
    if (isExternalOrTel) {
      return (
        <a
          href={href}
          className={baseClasses}
          aria-label={ariaLabel}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
          {...rest}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={baseClasses} aria-label={ariaLabel} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <div className="w-full">
      <button
        type={type}
        disabled={disabled || loading}
        onClick={onClick}
        aria-label={ariaLabel}
        className={baseClasses}
        {...rest}
      >
        {content}
      </button>
      {disabled && disabledReason ? (
        <p className="mt-2 text-center text-[1rem] leading-[1.625rem] text-ink-muted">
          {disabledReason}
        </p>
      ) : null}
    </div>
  );
}

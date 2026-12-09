"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/**
 * Dialog
 * Doc 01 §3.4 & §7:
 * 45% dark overlay, shadow-modal, heading, body/children, visible 56px close button, focus trap.
 */
export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement;
    const panel = panelRef.current;

    const focusables = panel
      ? panel.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      : [];
    if (focusables.length > 0) {
      focusables[0].focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && panel) {
        const items = Array.from(
          panel.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (prevFocused && typeof prevFocused.focus === "function") {
        prevFocused.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-card border-2 border-border-strong bg-surface p-5 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("btn_close")}
            className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] shrink-0 items-center justify-center gap-1 rounded-button border-2 border-border-strong bg-surface px-3 text-[1.125rem] font-semibold text-ink hover:bg-canvas"
          >
            <X className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span>{t("btn_close")}</span>
          </button>
        </div>

        {description ? (
          <p className="mt-2 text-[1.25rem] leading-[2.0625rem] text-ink-muted safe-wrap">
            {description}
          </p>
        ) : null}

        {children ? <div className="mt-4">{children}</div> : null}

        {footer ? (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

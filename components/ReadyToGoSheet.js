"use client";

import { Printer, Edit3, MapPin, ExternalLink } from "lucide-react";
import helplinesConfig from "@/config/helplines.json";
import { PENSION_FORM_TEMPLATE } from "@/lib/forms/pension-template";
import { maskAadhaarInText } from "@/lib/mask";
import { useTranslation } from "@/lib/i18n";
import BigButton from "./BigButton";
import SpeakButton from "./SpeakButton";

/**
 * S14. Ready-to-Go Printable Sheet
 * Doc 01 S14, FR-064, FR-065, Hard Rule 3:
 * Single-page A4 print layout (black on white, 14pt body in print).
 * Displays Aadhaar masked to last 4 digits only, checklist, CSC/official link,
 * counter script, source, date, and non-submission disclaimer.
 */
export default function ReadyToGoSheet({
  sheetData,
  onEdit,
}) {
  const { t } = useTranslation();

  const rawAnswers = sheetData?.answers || {};
  const todayStr = new Date().toISOString().slice(0, 10);

  // Enforce strict masking on display (never render full 12-digit Aadhaar)
  const safeAnswers = {
    ...rawAnswers,
    aadhaar: maskAadhaarInText(String(rawAnswers.aadhaar || "")),
  };

  const handlePrint = () => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="no-print flex flex-col gap-3 sm:flex-row">
        <BigButton variant="primary" icon={Printer} onClick={handlePrint}>
          {t("s14_print_btn")}
        </BigButton>
        {onEdit ? (
          <BigButton variant="secondary" icon={Edit3} onClick={onEdit}>
            {t("s11_edit_btn")}
          </BigButton>
        ) : null}
      </div>

      <article className="print-sheet flex flex-col gap-5 rounded-card border-2 border-border bg-surface p-5 shadow-card">
        <header className="border-b-2 border-border pb-3">
          <p className="text-[1rem] font-semibold text-ink-muted">
            {t("s14_title")} · {todayStr}
          </p>
          <h2 className="mt-1 text-[1.75rem] leading-[2.25rem] font-bold text-ink safe-wrap">
            {t(PENSION_FORM_TEMPLATE.titleKey)}
          </h2>
        </header>

        {/* Block 1: Pre-filled masked details */}
        <section aria-labelledby="sheet-details-heading">
          <h3
            id="sheet-details-heading"
            className="mb-2 text-[1.25rem] font-bold text-ink safe-wrap"
          >
            {t("s14_details_heading")}
          </h3>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PENSION_FORM_TEMPLATE.fields.map((field) => (
              <div
                key={field.name}
                className="rounded-card border border-border bg-canvas p-3"
              >
                <dt className="text-[0.95rem] font-semibold text-ink-muted safe-wrap">
                  {t(field.labelKey)}
                </dt>
                <dd className="mt-0.5 text-[1.25rem] font-bold text-ink safe-wrap">
                  {safeAnswers[field.name] || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Block 2: Printable Document Checklist */}
        <section aria-labelledby="sheet-checklist-heading">
          <h3
            id="sheet-checklist-heading"
            className="mb-2 text-[1.25rem] font-bold text-ink safe-wrap"
          >
            {t("s14_checklist_heading")}
          </h3>
          <ul className="flex flex-col gap-2">
            {PENSION_FORM_TEMPLATE.checklistKeys.map((docKey) => (
              <li key={docKey} className="flex items-center gap-3 text-[1.125rem]">
                <span
                  aria-hidden="true"
                  className="inline-block h-6 w-6 shrink-0 border-2 border-ink bg-white"
                />
                <span className="safe-wrap">{t(docKey)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Block 3: Where to go */}
        <section aria-labelledby="sheet-where-heading" className="rounded-card border border-border bg-canvas p-3">
          <h3
            id="sheet-where-heading"
            className="mb-2 text-[1.25rem] font-bold text-ink safe-wrap"
          >
            {t("s14_where_heading")}
          </h3>
          <p className="text-[1.125rem] text-ink safe-wrap">
            {PENSION_FORM_TEMPLATE.source_url}
          </p>
          <div className="no-print mt-3 flex flex-col gap-2 sm:flex-row">
            <BigButton
              variant="secondary"
              icon={ExternalLink}
              href={PENSION_FORM_TEMPLATE.source_url}
              external
            >
              {t("s10_official_link_btn")}
            </BigButton>
            <BigButton
              variant="secondary"
              icon={MapPin}
              href={helplinesConfig.csc_locator.url}
              external
            >
              {t("s16_csc_btn")}
            </BigButton>
          </div>
        </section>

        {/* Block 4: What to say at the counter */}
        <section aria-labelledby="sheet-counter-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id="sheet-counter-heading"
              className="text-[1.25rem] font-bold text-ink safe-wrap"
            >
              {t("s14_counter_heading")}
            </h3>
            <div className="no-print">
              <SpeakButton
                size="sm"
                label={t("s14_counter_heading")}
                text={PENSION_FORM_TEMPLATE.counterScriptKeys
                  .map((k) => t(k))
                  .join(" ")}
              />
            </div>
          </div>
          <ul className="mt-2 flex flex-col gap-2 text-[1.125rem] text-ink">
            {PENSION_FORM_TEMPLATE.counterScriptKeys.map((lineKey) => (
              <li key={lineKey} className="rounded-card border border-border p-3 safe-wrap">
                {t(lineKey)}
              </li>
            ))}
          </ul>
        </section>

        {/* Block 5: Footer Source, Date & Non-submission Disclaimer */}
        <footer className="border-t-2 border-border pt-3 text-[1rem] leading-[1.5rem] text-ink-muted">
          <p className="safe-wrap">
            <strong>{t("s10_source_label")}</strong>{" "}
            {PENSION_FORM_TEMPLATE.source_name} ·{" "}
            <strong>{t("s10_verified_label")}</strong>{" "}
            {PENSION_FORM_TEMPLATE.last_verified_at}
          </p>
          <p className="mt-1 font-semibold text-ink safe-wrap">
            {t("s11_never_submit_note")} {t("disclaimer_guidance")}
          </p>
        </footer>
      </article>
    </div>
  );
}

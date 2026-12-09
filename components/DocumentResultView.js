"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { maskAadhaarInText } from "@/lib/mask";
import BigButton from "./BigButton";
import SpeakButton from "./SpeakButton";
import StatusCard from "./StatusCard";

/**
 * S08. DocumentResultView
 * Doc 01 S08, FR-034 to FR-040:
 * - Doc type + confidence badge
 * - Editable fields with Aadhaar masking
 * - Mandatory confirmation checkbox before Continue (FR-035)
 * - Simple explanation (< 5 sentences) + 1-3 numbered next steps (FR-036)
 * - Authenticity note (FR-038)
 * - Gap Detector: have, missing, check lists (FR-039, FR-040)
 */
export default function DocumentResultView({
  scanResult,
  gapResult = null,
  onConfirm,
  onScanAnother,
}) {
  const { t } = useTranslation();

  const [fields, setFields] = useState(scanResult?.extracted_fields || {});
  const [confirmed, setConfirmed] = useState(false);

  const docTypeLabel =
    scanResult?.doc_type === "income_certificate"
      ? t("s08_type_income")
      : scanResult?.doc_type === "identity_card"
      ? t("s08_type_identity")
      : t("s08_type_other");

  const confidence = scanResult?.confidence || "low";
  const statusVariant =
    confidence === "high"
      ? "safe"
      : confidence === "medium"
      ? "info"
      : "warning";
  const confidenceWord =
    confidence === "high"
      ? t("s08_conf_high")
      : confidence === "medium"
      ? t("s08_conf_medium")
      : t("s08_conf_low");

  const handleFieldChange = (key, rawValue) => {
    const nextValue =
      key === "id_number" ? maskAadhaarInText(rawValue) : rawValue;
    setFields((prev) => ({ ...prev, [key]: nextValue }));
  };

  const editableKeys = [
    { key: "name", label: t("s08_field_name") },
    { key: "dob", label: t("s08_field_dob") },
    { key: "id_number", label: t("s08_field_id_number") },
    { key: "date", label: t("s08_field_date") },
    { key: "amount", label: t("s08_field_amount") },
    { key: "address", label: t("s08_field_address") },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Doc Type & Confidence */}
      <StatusCard
        variant={statusVariant}
        statusWord={confidenceWord}
        title={docTypeLabel}
        description={scanResult?.explanation_text}
        speakable
      >
        {scanResult?.made_by_ai ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink-muted">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("s05_made_by_ai")}</span>
          </p>
        ) : null}
      </StatusCard>

      {/* Authenticity Note (FR-038) */}
      <div
        role="note"
        className="rounded-card border-2 border-border bg-canvas px-4 py-3 text-[1.125rem] font-semibold text-ink safe-wrap"
      >
        {t("s08_authenticity_note")}
      </div>

      {/* Editable Extracted Fields (FR-035) */}
      <section className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card">
        <div className="flex items-center gap-2">
          <Edit3 className="h-6 w-6 shrink-0 text-primary-dark" strokeWidth={2.5} aria-hidden="true" />
          <h2 className="font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-ink safe-wrap">
            {t("s08_fields_heading")}
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          {editableKeys.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-1">
              <label
                htmlFor={`doc-field-${key}`}
                className="text-[1.125rem] font-semibold text-ink"
              >
                {label}
              </label>
              <input
                id={`doc-field-${key}`}
                type="text"
                value={fields[key] || ""}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                className="min-h-[4rem] w-full rounded-tile border-2 border-border-strong bg-surface px-3.5 py-2 text-[1.25rem] text-ink"
              />
            </div>
          ))}
        </div>

        {/* Required confirmation before Continue (FR-035) */}
        <label className="mt-2 flex min-h-[3.5rem] cursor-pointer items-center gap-3 rounded-card border-2 border-primary bg-primary-light p-3">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="h-8 w-8 shrink-0 accent-primary"
          />
          <span className="text-[1.125rem] font-semibold text-ink safe-wrap">
            {t("s08_confirm_checkbox")}
          </span>
        </label>

        <BigButton
          variant="primary"
          icon={CheckCircle2}
          disabled={!confirmed}
          disabledReason={t("s08_confirm_required_hint")}
          onClick={() =>
            onConfirm({
              doc_type: scanResult?.doc_type || "other_document",
              fields: {
                ...fields,
                id_number: maskAadhaarInText(fields.id_number || ""),
              },
            })
          }
        >
          {t("s08_confirm_continue_btn")}
        </BigButton>
      </section>

      {/* 1 to 3 Next Steps (FR-036) */}
      {Array.isArray(scanResult?.next_steps) &&
      scanResult.next_steps.length > 0 ? (
        <section className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card">
          <h2 className="text-[1.375rem] font-bold text-ink safe-wrap">
            {t("s08_steps_heading")}
          </h2>
          <ol className="flex flex-col gap-3">
            {scanResult.next_steps.slice(0, 3).map((step, idx) => (
              <li
                key={idx}
                className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-canvas p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-primary text-[1.25rem] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-[1.125rem] font-medium text-ink safe-wrap">
                    {step}
                  </span>
                </div>
                <SpeakButton size="sm" label={step} text={step} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* Document Gap Detector (FR-039, FR-040) */}
      {gapResult ? (
        <section className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-4 shadow-card">
          <h2 className="text-[1.375rem] font-bold text-ink safe-wrap">
            {t("s08_gap_heading")}
          </h2>

          {/* Have */}
          <div className="rounded-card border border-success bg-success-bg p-3">
            <p className="flex items-center gap-2 font-bold text-success">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("s08_gap_have")}</span>
            </p>
            <ul className="mt-1 list-disc pl-6 text-[1.125rem] text-ink">
              {gapResult.have.length > 0 ? (
                gapResult.have.map((d, idx) => (
                  <li key={idx}>{d.document_name_hi || d.document_name_en}</li>
                ))
              ) : (
                <li>{t("s08_gap_none")}</li>
              )}
            </ul>
          </div>

          {/* Missing */}
          <div className="rounded-card border border-danger bg-danger-bg p-3">
            <p className="flex items-center gap-2 font-bold text-danger">
              <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("s08_gap_missing")}</span>
            </p>
            <ul className="mt-1 list-disc pl-6 text-[1.125rem] text-ink">
              {gapResult.missing.length > 0 ? (
                gapResult.missing.map((d, idx) => (
                  <li key={idx}>{d.document_name_hi || d.document_name_en}</li>
                ))
              ) : (
                <li>{t("s08_gap_none")}</li>
              )}
            </ul>
          </div>

          {/* Check / Inconsistencies */}
          {gapResult.check.length > 0 ? (
            <div className="rounded-card border-2 border-warning bg-warning-bg p-3">
              <p className="flex items-center gap-2 font-bold text-warning">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t("s08_gap_check")}</span>
              </p>
              <ul className="mt-1 flex flex-col gap-1 text-[1.125rem] text-ink">
                {gapResult.check.map((issue, idx) => (
                  <li key={idx}>{t(issue.messageKey)}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <BigButton
        variant="secondary"
        icon={RotateCcw}
        onClick={onScanAnother}
      >
        {t("s08_scan_another_btn")}
      </BigButton>
    </div>
  );
}

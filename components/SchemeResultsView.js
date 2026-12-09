"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Camera,
  FileEdit,
  Edit3,
  Phone,
  Sparkles,
  IndianRupee,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import BigButton from "./BigButton";
import SpeakButton from "./SpeakButton";
import StatusCard from "./StatusCard";
import { DhokraDivider, EmptyCraftIllustration } from "./CraftMotifs";

const CONDITION_STYLE = {
  MATCH: {
    icon: CheckCircle2,
    badgeClass: "bg-success-bg text-success border-success",
    labelKey: "s10_cond_match",
  },
  UNKNOWN: {
    icon: AlertTriangle,
    badgeClass: "bg-warning-bg text-warning border-warning",
    labelKey: "s10_cond_needs_check",
  },
  NO_MATCH: {
    icon: XCircle,
    badgeClass: "bg-danger-bg text-danger border-danger",
    labelKey: "s10_cond_no_match",
  },
};

/**
 * S10. Scheme Results & Detail View
 * Doc 01 S10, FR-053 to FR-058, Hard Rules 1, 2, 6, 9:
 * - Displays MAY_MATCH / NEEDS_INFO chips (icon + word + colour; never "approved")
 * - Per-condition breakdown, tickable 56px document checklist, source_name, last_verified_at,
 *   official link, Benefit Gap estimate (FR-058), disclaimer (FR-056), and empty state (FR-057).
 */
export default function SchemeResultsView({
  data,
  onEditAnswers,
}) {
  const { lang, t } = useTranslation();
  const [checkedDocs, setCheckedDocs] = useState({});

  const results = data?.results || [];
  const benefitGap = data?.benefit_gap_estimate || null;

  const toggleDoc = (docKey) => {
    setCheckedDocs((prev) => ({ ...prev, [docKey]: !prev[docKey] }));
  };

  if (results.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-4 rounded-card border-2 border-border bg-surface p-6 text-center shadow-card">
          <EmptyCraftIllustration className="h-24 w-32" />
          <StatusCard
            variant="warning"
            title={t("s10_empty_title")}
            description={t("s10_empty_body")}
            speakable
            className="w-full text-left"
          >
            <div className="mt-4 flex flex-col gap-3">
              <BigButton
                variant="primary"
                icon={Edit3}
                onClick={onEditAnswers}
              >
                {t("s10_edit_answers_btn")}
              </BigButton>
              <BigButton variant="secondary" icon={Phone} href="/help">
                {t("nav_help")}
              </BigButton>
            </div>
          </StatusCard>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-[1.75rem] leading-[2.8125rem] font-bold text-ink safe-wrap">
          {`${results.length} ${t("s10_results_count_suffix")}`}
        </h2>
        <button
          type="button"
          onClick={onEditAnswers}
          className="sahayak-pressable inline-flex min-h-[3.5rem] items-center gap-2 rounded-button border-2 border-primary bg-surface px-4 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light"
        >
          <Edit3 className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>{t("s10_edit_answers_btn")}</span>
        </button>
      </div>

      {/* Calm, clear Benefit Gap summary card (FR-058, BR-11: estimate, never flashy) */}
      {benefitGap ? (
        <section
          aria-label={t("s10_benefit_gap_title")}
          className="overflow-hidden rounded-card border-2 border-border bg-surface shadow-card"
        >
          <div className="border-b-2 border-border bg-primary-light px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-primary-dark safe-wrap">
                {t("s10_benefit_gap_title")}
              </h3>
              <SpeakButton
                size="sm"
                label={`${t("s10_benefit_gap_title")}: ₹ ${benefitGap.total_yearly_estimate.toLocaleString("en-IN")}`}
              />
            </div>
          </div>
          <div className="p-5">
            <p className="text-[1.125rem] leading-[1.875rem] text-ink-muted safe-wrap">
              {t("s10_benefit_gap_body")}
            </p>
            <p className="mt-2 inline-flex items-center gap-2 font-heading text-[2rem] leading-[2.75rem] font-bold text-primary-dark">
              <IndianRupee className="h-7 w-7 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span>{benefitGap.total_yearly_estimate.toLocaleString("en-IN")}</span>
            </p>
            <DhokraDivider className="my-3" />
            <p className="text-[1rem] leading-[1.625rem] text-ink-muted safe-wrap">
              {t("disclaimer_guidance")}
            </p>
          </div>
        </section>
      ) : null}

      {/* Scheme Result Cards */}
      <div className="flex flex-col gap-5">
        {results.map((scheme) => {
          const isMayMatch = scheme.status === "MAY_MATCH";
          const cardVariant = isMayMatch ? "safe" : "warning";
          const statusWord = isMayMatch
            ? t("s10_status_may_match")
            : t("s10_status_needs_info");

          const title =
            lang === "en"
              ? scheme.name_en
              : lang === "cg"
              ? scheme.name_cg || scheme.name_hi || scheme.name_en
              : scheme.name_hi || scheme.name_en;

          const officialHref = scheme.apply_link || scheme.source_url;

          return (
            <article
              key={scheme.scheme_id}
              className={`flex flex-col gap-4 rounded-card border-2 border-border border-l-[6px] bg-surface p-4 shadow-card sm:p-5 ${
                isMayMatch ? "border-l-success" : "border-l-warning"
              }`}
            >
              {scheme.sample ? (
                <div className="inline-flex w-fit items-center gap-2 rounded-pill border border-warning bg-warning-bg px-3 py-1 text-[0.95rem] font-bold text-ink">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t("s10_sample_badge")}</span>
                </div>
              ) : null}

              <StatusCard
                variant={cardVariant}
                statusWord={statusWord}
                title={title}
                description={scheme.explanation_text || scheme.benefit_text}
                speakable
              >
                {scheme.made_by_ai ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[0.95rem] font-semibold text-ink-muted">
                    <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t("s05_made_by_ai")}</span>
                  </p>
                ) : null}
              </StatusCard>

              {/* Per-condition breakdown (FR-054) */}
              <section aria-label={t("s10_conditions_heading")}>
                <h3 className="mb-2 text-[1.25rem] font-bold text-ink safe-wrap">
                  {t("s10_conditions_heading")}
                </h3>
                <ul className="flex flex-col gap-2">
                  {(scheme.conditions || []).map((cond, idx) => {
                    const style =
                      CONDITION_STYLE[cond.status] || CONDITION_STYLE.UNKNOWN;
                    const CondIcon = style.icon;
                    const fieldLabel = t(`s10_field_${cond.field}`);
                    return (
                      <li
                        key={`${scheme.scheme_id}-${cond.field}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-canvas px-3 py-2"
                      >
                        <span className="text-[1.125rem] font-semibold text-ink safe-wrap">
                          {fieldLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-[1rem] font-bold ${style.badgeClass}`}
                        >
                          <CondIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>{t(style.labelKey)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Documents Checklist (FR-054, Doc 01 §7 ChecklistItem: 56px row, 32px checkbox) */}
              <section aria-label={t("s10_docs_heading")}>
                <h3 className="mb-2 text-[1.25rem] font-bold text-ink safe-wrap">
                  {t("s10_docs_heading")}
                </h3>
                {Array.isArray(scheme.documents) &&
                scheme.documents.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {scheme.documents.map((doc, idx) => {
                      const docKey = `${scheme.scheme_id}-doc-${idx}`;
                      const docLabel =
                        lang === "en"
                          ? doc.document_name_en
                          : doc.document_name_hi || doc.document_name_en;
                      return (
                        <li key={docKey}>
                          <label className="flex min-h-[3.5rem] cursor-pointer items-center gap-3 rounded-card border-2 border-border bg-surface px-3 py-2 hover:border-primary">
                            <input
                              type="checkbox"
                              checked={Boolean(checkedDocs[docKey])}
                              onChange={() => toggleDoc(docKey)}
                              className="h-8 w-8 shrink-0 accent-primary"
                            />
                            <span className="text-[1.125rem] font-medium text-ink safe-wrap">
                              {docLabel}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-[1.125rem] text-ink-muted">
                    {t("s10_docs_none")}
                  </p>
                )}
              </section>

              {/* Official link, Source & Last Verified Date + Disclaimer (FR-054, FR-056) */}
              <div className="rounded-card border border-border bg-canvas p-3">
                <p className="text-[1rem] leading-[1.5rem] text-ink-muted safe-wrap">
                  <strong>{t("s10_source_label")}</strong> {scheme.source_name} ·{" "}
                  <strong>{t("s10_verified_label")}</strong>{" "}
                  {scheme.last_verified_at}
                </p>
                <p className="mt-1 text-[1rem] leading-[1.5rem] font-semibold text-ink safe-wrap">
                  {t("disclaimer_guidance")}
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-3">
                {officialHref ? (
                  <BigButton
                    variant="secondary"
                    icon={ExternalLink}
                    href={officialHref}
                    external
                  >
                    {t("s10_official_link_btn")}
                  </BigButton>
                ) : null}
                <BigButton variant="primary" icon={Camera} href="/scan">
                  {t("s10_scan_docs_btn")}
                </BigButton>
                <BigButton variant="secondary" icon={FileEdit} href="/form-help">
                  {t("s10_form_help_btn")}
                </BigButton>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Phone, MapPin, Users, WifiOff } from "lucide-react";
import helplinesConfig from "@/config/helplines.json";
import { MOCK_FAQS } from "@/data/mock-skeleton";
import { useTranslation } from "@/lib/i18n";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import Dialog from "@/components/Dialog";
import ScreenStates from "@/components/ScreenStates";

/**
 * S16. Help and human handoff
 * Doc 01 S16, FR-082, FR-083, R-NAV-02:
 * Reads verified helpline numbers (1930, 112, 14555) from config/helplines.json.
 * Provides tel: call buttons, CSC locator link, Saathi summary share dialog (unchecked by default), and FAQs.
 */
export default function HelpPage() {
  const { t } = useTranslation();
  const [saathiOpen, setSaathiOpen] = useState(false);
  const [shareLang, setShareLang] = useState(false);
  const [shareTopic, setShareTopic] = useState(false);

  return (
    <AppShell
      title={t("s16_title")}
      showBack={true}
      backHref="/"
      showHelp={false}
      showBottomNav={true}
    >
      <ScreenStates status="ready">
        <div className="flex flex-col gap-6">
          <p className="text-[1.25rem] leading-[1.875rem] text-ink safe-wrap">
            {t("s16_intro")}
          </p>

          {/* Helplines from config/helplines.json */}
          <section aria-labelledby="helplines-heading" className="flex flex-col gap-3">
            <h2
              id="helplines-heading"
              className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s16_helplines_heading")}
            </h2>

            {helplinesConfig.helplines.map((line) => (
              <article
                key={line.id}
                className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-ink safe-wrap">
                      {t(line.titleKey)}
                    </h3>
                    <p className="mt-1 text-[1.125rem] leading-[1.875rem] text-ink-muted safe-wrap">
                      {t(line.descKey)}
                    </p>
                  </div>
                  <SpeakButton size="sm" label={t(line.titleKey)} />
                </div>

                <BigButton
                  variant={line.id === "emergency" ? "danger" : "primary"}
                  icon={Phone}
                  href={line.tel}
                >
                  {`${t("s16_call_prefix")} ${line.number}`}
                </BigButton>
              </article>
            ))}
          </section>

          {/* Nearest CSC */}
          <section aria-labelledby="csc-heading" className="flex flex-col gap-3">
            <h2
              id="csc-heading"
              className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s16_csc_heading")}
            </h2>
            <BigButton
              variant="secondary"
              icon={MapPin}
              href={helplinesConfig.csc_locator.url}
              external
            >
              {t("s16_csc_btn")}
            </BigButton>
            <p className="text-[1rem] leading-[1.5rem] text-ink-muted safe-wrap">
              {t("s16_csc_note")}
            </p>
          </section>

          {/* Saathi handoff consent trigger */}
          <section className="flex flex-col gap-3">
            <BigButton
              variant="secondary"
              icon={Users}
              onClick={() => setSaathiOpen(true)}
            >
              {t("s16_saathi_btn")}
            </BigButton>

            <BigButton variant="secondary" icon={WifiOff} href="/offline">
              {t("s16_offline_preview_btn")}
            </BigButton>
          </section>

          {/* FAQs */}
          <section aria-labelledby="faq-heading" className="flex flex-col gap-3">
            <h2
              id="faq-heading"
              className="font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s16_faq_heading")}
            </h2>
            {MOCK_FAQS.map((faq) => (
              <article
                key={faq.id}
                className="flex flex-col gap-2 rounded-card border-2 border-border bg-surface p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="flex-1 text-[1.25rem] leading-[1.875rem] font-semibold text-ink safe-wrap">
                    {t(faq.questionKey)}
                  </h3>
                  <SpeakButton size="sm" label={t(faq.questionKey)} />
                </div>
                <p className="text-[1.125rem] leading-[1.625rem] text-ink-muted safe-wrap">
                  {t(faq.answerKey)}
                </p>
              </article>
            ))}
          </section>
        </div>
      </ScreenStates>

      {/* Itemised consent dialog (FR-083, FR-006: never pre-ticked) */}
      <Dialog
        open={saathiOpen}
        onClose={() => setSaathiOpen(false)}
        title={t("s16_saathi_dialog_title")}
        description={t("s16_saathi_dialog_body")}
        footer={
          <>
            <BigButton variant="primary" onClick={() => setSaathiOpen(false)}>
              {t("s16_saathi_share_confirm")}
            </BigButton>
            <BigButton variant="secondary" onClick={() => setSaathiOpen(false)}>
              {t("btn_cancel")}
            </BigButton>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex min-h-[3.5rem] cursor-pointer items-center gap-3 rounded-card border-2 border-border p-3">
            <input
              type="checkbox"
              checked={shareLang}
              onChange={(e) => setShareLang(e.target.checked)}
              className="h-7 w-7 shrink-0 accent-primary"
            />
            <span className="text-[1.25rem] text-ink safe-wrap">
              {t("lang_label")}
            </span>
          </label>
          <label className="flex min-h-[3.5rem] cursor-pointer items-center gap-3 rounded-card border-2 border-border p-3">
            <input
              type="checkbox"
              checked={shareTopic}
              onChange={(e) => setShareTopic(e.target.checked)}
              className="h-7 w-7 shrink-0 accent-primary"
            />
            <span className="text-[1.25rem] text-ink safe-wrap">
              {t("s04_tiles_heading")}
            </span>
          </label>
        </div>
      </Dialog>
    </AppShell>
  );
}

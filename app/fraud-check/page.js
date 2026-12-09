"use client";

import { useState } from "react";
import {
  ShieldAlert,
  Mic,
  Image as ImageIcon,
  Phone,
  CheckCircle2,
} from "lucide-react";
import helplinesConfig from "@/config/helplines.json";
import { useTranslation } from "@/lib/i18n";
import {
  isSpeechAudioUnlocked,
  speakText,
  startListening,
  unlockSpeechAudio,
} from "@/lib/speech";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import ScreenStates from "@/components/ScreenStates";
import StatusCard from "@/components/StatusCard";

/**
 * S12. Scam Checker and Result
 * Doc 01 S12, FR-070 to FR-076:
 * - Paste text (up to 2,000 chars), dictate by voice, or attach screenshot
 * - Result card with colour + icon + word + automatic spoken explanation
 * - "Warning signs" wording (never legal certainty), 2-4 reasons, safe steps, and one-tap 1930 call
 */
export default function FraudCheckPage() {
  const { lang, t } = useTranslation();

  const [messageText, setMessageText] = useState("");
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [status, setStatus] = useState("ready"); // ready | loading | error
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState(null);

  const helpline1930 =
    helplinesConfig.helplines.find((h) => h.number === "1930") || {
      number: "1930",
      tel: "tel:1930",
    };

  const handleDictate = async () => {
    unlockSpeechAudio();
    setListening(true);
    const session = startListening({ lang });
    const res = await session.promise;
    setListening(false);
    if (res.ok && res.text) {
      setMessageText((prev) => (prev ? `${prev} ${res.text}` : res.text));
    }
  };

  const handleScreenshotPick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setScreenshotFile(file);
  };

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const str = String(reader.result || "");
        const commaIdx = str.indexOf(",");
        resolve(commaIdx >= 0 ? str.slice(commaIdx + 1) : str);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    unlockSpeechAudio();
    if (!messageText.trim() && !screenshotFile) return;

    setStatus("loading");
    setResult(null);

    try {
      const payload = { language: lang };
      if (messageText.trim()) {
        payload.message = messageText.trim().slice(0, 2000);
      }
      if (screenshotFile) {
        payload.image_base64 = await fileToBase64(screenshotFile);
        payload.image_mime =
          screenshotFile.type === "image/png" ? "image/png" : "image/jpeg";
      }

      const res = await fetch("/api/fraud-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        setStatus("error");
        return;
      }

      const json = await res.json();
      setResult(json);
      setStatus("ready");

      if (isSpeechAudioUnlocked() && json.explanation_text) {
        speakText(json.explanation_text, { lang, gestureUnlocked: true });
      }
    } catch {
      setStatus("error");
    }
  };

  const resultVariant =
    result?.risk_level === "SAFE_LOOKING"
      ? "safe"
      : result?.risk_level === "CAUTION"
      ? "warning"
      : "danger";

  const resultTitle =
    result?.risk_level === "SAFE_LOOKING"
      ? t("s12_res_safe")
      : result?.risk_level === "CAUTION"
      ? t("s12_res_caution")
      : t("s12_res_scam");

  return (
    <AppShell
      title={t("s12_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <div className="flex flex-col gap-5">
        <div
          role="note"
          className="rounded-card border-2 border-warning bg-warning-bg px-4 py-3 text-[1.125rem] font-semibold text-ink safe-wrap"
        >
          {t("s12_otp_reminder")}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-4 shadow-card"
        >
          <label
            htmlFor="fraud-message-input"
            className="text-[1.25rem] font-bold text-ink safe-wrap"
          >
            {t("s12_input_label")}
          </label>
          <textarea
            id="fraud-message-input"
            rows={4}
            maxLength={2000}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder={t("s12_input_placeholder")}
            className="w-full rounded-tile border-2 border-border-strong bg-surface p-3.5 text-[1.25rem] leading-[2rem] text-ink"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BigButton
              variant="secondary"
              icon={Mic}
              loading={listening}
              onClick={handleDictate}
            >
              {t("s12_dictate_btn")}
            </BigButton>

            <label className="sahayak-pressable flex min-h-[3.5rem] cursor-pointer items-center justify-center gap-2 rounded-button border-2 border-primary bg-surface px-4 py-2 text-center text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light">
              <ImageIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="safe-wrap">
                {screenshotFile ? screenshotFile.name : t("s12_screenshot_btn")}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleScreenshotPick}
                className="sr-only"
              />
            </label>
          </div>

          <BigButton
            type="submit"
            variant="primary"
            icon={ShieldAlert}
            disabled={!messageText.trim() && !screenshotFile}
            loading={status === "loading"}
          >
            {t("s12_check_btn")}
          </BigButton>
        </form>

        {status === "loading" ? (
          <ScreenStates status="loading" />
        ) : status === "error" ? (
          <ScreenStates status="error" onRetry={() => setStatus("ready")} />
        ) : null}

        {result ? (
          <section className="flex flex-col gap-4">
            <StatusCard
              variant={resultVariant}
              title={resultTitle}
              description={result.explanation_text}
              speakable
            >
              <p className="mt-2 text-[1rem] font-semibold text-ink-muted safe-wrap">
                {t("s12_warning_note")}
              </p>
            </StatusCard>

            {/* 2 to 4 reasons */}
            <div className="rounded-card border-2 border-border bg-surface p-4 shadow-card">
              <h2 className="font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-ink safe-wrap">
                {t("s12_reasons_heading")}
              </h2>
              <ul className="mt-2 flex flex-col gap-2.5 text-[1.125rem] leading-[1.875rem] text-ink">
                {(result.reasons || []).map((reason) => (
                  <li key={reason} className="flex items-start gap-2.5 safe-wrap">
                    <ShieldAlert className="mt-1 h-6 w-6 shrink-0 text-warning" strokeWidth={2.5} aria-hidden="true" />
                    <span>{t(`fraud_reason_${reason}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Safe next steps + one-tap 1930 */}
            <div className="rounded-card border-2 border-border bg-surface p-4 shadow-card">
              <h2 className="font-heading text-[1.375rem] leading-[2.1875rem] font-bold text-ink safe-wrap">
                {t("s12_advice_heading")}
              </h2>
              <ul className="mt-2 flex flex-col gap-2.5 text-[1.125rem] leading-[1.875rem] text-ink">
                {(result.advice_keys || []).map((adv) => (
                  <li key={adv} className="flex items-start gap-2.5 safe-wrap">
                    <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-success" strokeWidth={2.5} aria-hidden="true" />
                    <span>{t(`fraud_advice_${adv}`)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4">
                <BigButton variant="danger" icon={Phone} href={helpline1930.tel}>
                  {`${t("s16_call_prefix")} ${helpline1930.number}`}
                </BigButton>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

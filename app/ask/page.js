"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Camera,
  Check,
  Edit3,
  Keyboard,
  Phone,
  Send,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  getRecognitionLang,
  getSpeechCapabilities,
  speakText,
  startListening,
  unlockSpeechAudio,
} from "@/lib/speech";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import ChatBubble from "@/components/ChatBubble";
import MicButton from "@/components/MicButton";
import ScreenStates from "@/components/ScreenStates";
import StatusCard from "@/components/StatusCard";

const VoiceListeningSheet = dynamic(
  () => import("@/components/VoiceListeningSheet"),
  { ssr: false }
);

/**
 * S05. Ask Sahayak (Voice and Chat)
 * Doc 01 S05 & S06, FR-010 to FR-025:
 * - Voice input (hi-IN, en-IN; cg falls back to hi-IN with notice)
 * - "I heard: ... Is this correct?" confirmation (FR-012)
 * - 2-failure fallback to typing + Help (FR-015)
 * - Unsupported/denied browser hides mic and shows typing fallback (FR-016)
 * - Spoken reply after user gesture with slow toggle & "Made by AI" label
 * - Low-confidence amber StatusCard with Help link (FR-025)
 */
export default function AskSahayakPage() {
  const { lang, t } = useTranslation();

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [showTyping, setShowTyping] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(true);
  const [micDenied, setMicDenied] = useState(false);
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetStatus, setSheetStatus] = useState("listening");
  const [partialText, setPartialText] = useState("");
  const [pendingTranscript, setPendingTranscript] = useState("");

  const [screenStatus, setScreenStatus] = useState("ready"); // ready | loading | error | low_confidence
  const [sending, setSending] = useState(false);

  const sessionRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const caps = getSpeechCapabilities();
    setRecognitionSupported(caps.recognitionSupported);
    if (!caps.recognitionSupported) {
      setShowTyping(true);
    }
  }, []);

  const { fallbackNoticeKey } = getRecognitionLang(lang);
  const micAvailable = recognitionSupported && !micDenied;

  const submitQuestion = async (questionText, { speakReply = false } = {}) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    unlockSpeechAudio();
    setPendingTranscript("");
    setInputText("");
    setSending(true);
    setScreenStatus("loading");

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          language: lang,
        }),
      });

      if (!res.ok) {
        setScreenStatus("error");
        setSending(false);
        return;
      }

      const data = await res.json();
      const assistantMsg = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data.answer_text,
        madeByAi: Boolean(data.made_by_ai),
        suggestedActions: data.suggested_actions || [],
        confidence: data.confidence || "low",
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setScreenStatus(
        assistantMsg.confidence === "low" ? "low_confidence" : "ready"
      );

      if (speakReply) {
        speakText(assistantMsg.text, {
          lang,
          gestureUnlocked: true,
        });
      }
    } catch {
      setScreenStatus("error");
    } finally {
      setSending(false);
    }
  };

  const handleStartListening = async () => {
    unlockSpeechAudio();
    setPartialText("");
    setPendingTranscript("");
    setSheetStatus("listening");
    setSheetOpen(true);

    const session = startListening({
      lang,
      onInterimResult: (txt) => setPartialText(txt),
    });
    sessionRef.current = session;

    const result = await session.promise;
    sessionRef.current = null;

    if (result.ok && result.text) {
      setConsecutiveFailures(0);
      setSheetOpen(false);
      setPendingTranscript(result.text);
      return;
    }

    if (result.error === "mic_denied") {
      setMicDenied(true);
      setShowTyping(true);
      setSheetOpen(false);
      return;
    }

    if (result.error === "unsupported") {
      setRecognitionSupported(false);
      setShowTyping(true);
      setSheetOpen(false);
      return;
    }

    setConsecutiveFailures((prev) => {
      const next = prev + 1;
      if (next >= 2) {
        setShowTyping(true);
      }
      return next;
    });

    setSheetStatus("no_speech");
  };

  const handleStopListening = () => {
    setSheetStatus("processing");
    if (sessionRef.current) {
      sessionRef.current.stop();
    } else {
      setSheetOpen(false);
    }
  };

  const suggestedChips = [
    t("s05_chip_1"),
    t("s05_chip_2"),
    t("s05_chip_3"),
  ];

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitQuestion(inputText, { speakReply: false });
  };

  return (
    <AppShell
      title={t("s05_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      <div className="flex flex-col gap-4">
        {/* Chhattisgarhi Beta notice (FR-011) */}
        {lang === "cg" ? (
          <div
            role="status"
            className="rounded-card border-2 border-warning bg-warning-bg px-4 py-3 text-[1.125rem] font-semibold text-ink safe-wrap"
          >
            {t("s05_cg_voice_notice")}
          </div>
        ) : null}

        {/* Unsupported / Denied / 2-failure fallback banners (FR-015, FR-016) */}
        {!recognitionSupported ? (
          <StatusCard
            variant="info"
            title={t("s05_mic_unsupported")}
            speakable
          />
        ) : micDenied ? (
          <StatusCard variant="warning" title={t("s05_mic_denied")} speakable>
            <div className="mt-3">
              <BigButton variant="secondary" icon={Phone} href="/help">
                {t("nav_help")}
              </BigButton>
            </div>
          </StatusCard>
        ) : consecutiveFailures >= 2 ? (
          <StatusCard variant="warning" title={t("s05_two_failures")} speakable>
            <div className="mt-3">
              <BigButton variant="secondary" icon={Phone} href="/help">
                {t("nav_help")}
              </BigButton>
            </div>
          </StatusCard>
        ) : null}

        {/* Conversation Area */}
        <section
          aria-label={t("s05_title")}
          className="flex flex-col gap-3"
        >
          {messages.length === 0 ? (
            <ChatBubble
              role="assistant"
              text={t("s05_welcome_bubble")}
              madeByAi={false}
            />
          ) : (
            messages.map((msg) => (
              <ChatBubble
                key={msg.id}
                role={msg.role}
                text={msg.text}
                madeByAi={msg.madeByAi}
                suggestedActions={msg.suggestedActions}
                showFeedback={lang === "cg" && msg.role === "assistant"}
              />
            ))
          )}
        </section>

        {/* Loading, Error, Low-confidence states (Rule 7 & FR-025) */}
        {screenStatus !== "ready" ? (
          <ScreenStates
            status={screenStatus}
            onRetry={() => setScreenStatus("ready")}
          />
        ) : null}

        {/* Voice Understood Confirmation (FR-012) */}
        {pendingTranscript ? (
          <section
            aria-live="polite"
            className="rounded-card border-2 border-primary bg-primary-light p-4 shadow-card"
          >
            <p className="text-[1.125rem] font-semibold text-primary-dark safe-wrap">
              {t("s05_heard_prefix")}
            </p>
            <p className="mt-1 text-[1.375rem] font-bold text-ink safe-wrap">
              “{pendingTranscript}”
            </p>
            <p className="mt-1 text-[1.125rem] text-ink-muted safe-wrap">
              {t("s05_heard_confirm_q")}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <BigButton
                variant="primary"
                icon={Check}
                onClick={() =>
                  submitQuestion(pendingTranscript, { speakReply: true })
                }
              >
                {t("s05_confirm_send")}
              </BigButton>
              <BigButton
                variant="secondary"
                icon={Edit3}
                onClick={() => {
                  setInputText(pendingTranscript);
                  setPendingTranscript("");
                  setShowTyping(true);
                  setTimeout(() => inputRef.current?.focus(), 0);
                }}
              >
                {t("s05_edit_text")}
              </BigButton>
            </div>
          </section>
        ) : null}

        {/* Suggested Question Chips (Doc 01 S05) */}
        <section aria-label={t("s05_chips_label")} className="flex flex-wrap gap-2">
          {suggestedChips.map((chipText) => (
            <button
              key={chipText}
              type="button"
              onClick={() => submitQuestion(chipText, { speakReply: false })}
              className="sahayak-pressable min-h-[3.5rem] rounded-pill border-2 border-primary bg-surface px-4 py-2 text-[1.125rem] font-semibold text-primary-dark hover:bg-primary-light safe-wrap"
            >
              {chipText}
            </button>
          ))}
        </section>

        {/* Typing fallback form */}
        {showTyping || !micAvailable ? (
          <form
            onSubmit={handleFormSubmit}
            className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card"
          >
            <label
              htmlFor="ask-text-input"
              className="text-[1.125rem] font-semibold text-ink"
            >
              {t("s05_input_label")}
            </label>
            <input
              ref={inputRef}
              id="ask-text-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t("s05_input_placeholder")}
              maxLength={2000}
              className="min-h-[4rem] w-full rounded-tile border-2 border-border-strong bg-surface px-4 py-2 text-[1.25rem] text-ink"
            />
            <BigButton
              type="submit"
              variant="primary"
              icon={Send}
              loading={sending}
              disabled={!inputText.trim()}
            >
              {t("s05_send_btn")}
            </BigButton>
          </form>
        ) : null}

        {/* Bottom Input Bar: Keyboard toggle | 72px MicButton | Camera shortcut */}
        <section
          aria-label={t("s04_mic_label")}
          className="flex items-center justify-between gap-2 rounded-card border-2 border-border bg-surface p-3 shadow-card"
        >
          <button
            type="button"
            onClick={() => {
              setShowTyping((prev) => !prev);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-pressed={showTyping}
            className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-button border-2 border-border bg-canvas px-3 py-2 text-[1rem] font-semibold text-ink hover:border-primary"
          >
            <Keyboard className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span className="safe-wrap">{t("s05_keyboard_toggle")}</span>
          </button>

          {micAvailable ? (
            <MicButton
              size="md"
              state={sheetOpen ? "listening" : "idle"}
              label={t("s04_mic_label")}
              onClick={handleStartListening}
            />
          ) : null}

          <Link
            href="/scan"
            className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] flex-col items-center justify-center gap-1 rounded-button border-2 border-border bg-canvas px-3 py-2 text-[1rem] font-semibold text-ink hover:border-primary"
          >
            <Camera className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span className="safe-wrap">{t("s05_scan_shortcut")}</span>
          </Link>
        </section>
      </div>

      {/* S06 Voice Listening Overlay */}
      <VoiceListeningSheet
        open={sheetOpen}
        status={sheetStatus}
        partialText={partialText}
        fallbackNoticeKey={fallbackNoticeKey}
        onStop={handleStopListening}
        onClose={() => setSheetOpen(false)}
      />
    </AppShell>
  );
}

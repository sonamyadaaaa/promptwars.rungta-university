"use client";

/**
 * Browser Speech Recognition & Synthesis Wrapper
 * Sources: Doc 03 (SRS) FR-010 to FR-017, Doc 04 §6.3, Doc 01 §3.7.
 *
 * - Supports hi-IN and en-IN. Chhattisgarhi (cg) uses hi-IN recognition with a visible notice.
 * - Auto-stops after 2 s of silence or 30 s total.
 * - Returns { ok, text, error, fallbackNoticeKey? }.
 * - Synthesis plays ONLY after a user gesture (FR-017) and supports slow speed (0.7x).
 */

export const SILENCE_TIMEOUT_MS = 2000;
export const MAX_LISTEN_MS = 30000;
export const DEFAULT_SPEECH_RATE = 0.9;
export const SLOW_SPEECH_RATE = 0.7;

let userGestureUnlocked = false;

export function unlockSpeechAudio() {
  userGestureUnlocked = true;
}

export function isSpeechAudioUnlocked() {
  return userGestureUnlocked;
}

export function resetSpeechAudioLockForTests() {
  userGestureUnlocked = false;
}

const SPEECH_LANG_MAP = {
  hi: "hi-IN",
  cg: "hi-IN",
  en: "en-IN",
  ta: "ta-IN",
  kn: "kn-IN",
  bn: "bn-IN",
  mr: "mr-IN",
  te: "te-IN",
  gu: "gu-IN",
  ml: "ml-IN",
  or: "or-IN",
  pa: "pa-IN",
};

export function getRecognitionLang(lang = "hi") {
  if (lang === "cg") {
    return {
      recognitionLang: "hi-IN",
      isChhattisgarhiFallback: true,
      fallbackNoticeKey: "s05_cg_voice_notice",
    };
  }
  return {
    recognitionLang: SPEECH_LANG_MAP[lang] || "hi-IN",
    isChhattisgarhiFallback: false,
    fallbackNoticeKey: null,
  };
}

export function getSpeechCapabilities() {
  if (typeof window === "undefined") {
    return { recognitionSupported: false, synthesisSupported: false };
  }
  const RecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const synthesisSupported = Boolean(
    window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function"
  );
  return {
    recognitionSupported: Boolean(RecognitionCtor),
    synthesisSupported,
  };
}

function mapRecognitionError(code) {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "mic_denied";
  }
  if (code === "no-speech") {
    return "no_speech";
  }
  if (code === "audio-capture") {
    return "no_microphone";
  }
  if (code === "network") {
    return "network_error";
  }
  if (code === "aborted") {
    return "aborted";
  }
  return "recognition_failed";
}

/**
 * Start speech recognition session.
 * Returns { promise, stop } where promise always resolves to { ok, text, error, fallbackNoticeKey }.
 */
export function startListening({
  lang = "hi",
  silenceTimeoutMs = SILENCE_TIMEOUT_MS,
  maxDurationMs = MAX_LISTEN_MS,
  onInterimResult = null,
} = {}) {
  const { recognitionLang, fallbackNoticeKey } = getRecognitionLang(lang);

  if (typeof window === "undefined") {
    return {
      promise: Promise.resolve({
        ok: false,
        text: "",
        error: "unsupported",
        fallbackNoticeKey,
      }),
      stop: () => {},
    };
  }

  const RecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  if (!RecognitionCtor) {
    return {
      promise: Promise.resolve({
        ok: false,
        text: "",
        error: "unsupported",
        fallbackNoticeKey,
      }),
      stop: () => {},
    };
  }

  const recognition = new RecognitionCtor();
  recognition.lang = recognitionLang;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let settled = false;
  let finalTranscript = "";
  let latestInterim = "";
  let silenceTimer = null;
  let maxTimer = null;
  let manuallyStopped = false;

  const clearTimers = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  };

  let resolvePromise;
  const promise = new Promise((resolve) => {
    resolvePromise = resolve;
  });

  const finish = (result) => {
    if (settled) return;
    settled = true;
    clearTimers();
    resolvePromise({
      fallbackNoticeKey,
      ...result,
    });
  };

  const resetSilenceTimer = () => {
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => {
      try {
        recognition.stop();
      } catch {
        const combined = (finalTranscript || latestInterim).trim();
        finish(
          combined
            ? { ok: true, text: combined, error: null }
            : { ok: false, text: "", error: "no_speech" }
        );
      }
    }, silenceTimeoutMs);
  };

  maxTimer = setTimeout(() => {
    try {
      recognition.stop();
    } catch {
      const combined = (finalTranscript || latestInterim).trim();
      finish(
        combined
          ? { ok: true, text: combined, error: null }
          : { ok: false, text: "", error: "no_speech" }
      );
    }
  }, maxDurationMs);

  // Start initial 2 s silence window right away
  resetSilenceTimer();

  recognition.onresult = (event) => {
    resetSilenceTimer();
    let finalPart = "";
    let interimPart = "";

    for (let i = 0; i < event.results.length; i += 1) {
      const res = event.results[i];
      const transcript = res[0]?.transcript || "";
      if (res.isFinal) {
        finalPart += `${transcript} `;
      } else {
        interimPart += `${transcript} `;
      }
    }

    finalTranscript = finalPart.trim();
    latestInterim = interimPart.trim();
    const combined = `${finalTranscript} ${latestInterim}`.trim();
    if (onInterimResult && combined) {
      onInterimResult(combined);
    }
  };

  recognition.onerror = (event) => {
    const mapped = mapRecognitionError(event?.error);
    if (mapped === "aborted" && manuallyStopped) {
      const combined = (finalTranscript || latestInterim).trim();
      finish(
        combined
          ? { ok: true, text: combined, error: null }
          : { ok: false, text: "", error: "aborted" }
      );
      return;
    }
    finish({ ok: false, text: "", error: mapped });
  };

  recognition.onend = () => {
    const combined = (finalTranscript || latestInterim).trim();
    if (combined) {
      finish({ ok: true, text: combined, error: null });
    } else {
      finish({ ok: false, text: "", error: "no_speech" });
    }
  };

  try {
    recognition.start();
  } catch {
    finish({ ok: false, text: "", error: "recognition_failed" });
  }

  return {
    promise,
    stop: () => {
      manuallyStopped = true;
      clearTimers();
      try {
        recognition.stop();
      } catch {
        const combined = (finalTranscript || latestInterim).trim();
        finish(
          combined
            ? { ok: true, text: combined, error: null }
            : { ok: false, text: "", error: "aborted" }
        );
      }
    },
  };
}

/**
 * Speak text aloud using browser SpeechSynthesis (FR-014, FR-017).
 * Refuses to play before a user gesture unless gestureUnlocked is true.
 */
export function speakText(
  text,
  { lang = "hi", slow = false, gestureUnlocked = false, onEnd, onError } = {}
) {
  if (!gestureUnlocked && !userGestureUnlocked) {
    return { ok: false, error: "gesture_required" };
  }
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return { ok: false, error: "empty_text" };
  }
  if (
    typeof window === "undefined" ||
    !window.speechSynthesis ||
    typeof window.SpeechSynthesisUtterance !== "function"
  ) {
    return { ok: false, error: "unsupported" };
  }

  const targetLang = SPEECH_LANG_MAP[lang] || "hi-IN";
  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    utterance.rate = slow ? SLOW_SPEECH_RATE : DEFAULT_SPEECH_RATE;

    if (typeof window.speechSynthesis.getVoices === "function") {
      const voices = window.speechSynthesis.getVoices() || [];
      const exact = voices.find((v) =>
        v.lang?.toLowerCase().startsWith(targetLang.toLowerCase())
      );
      const prefix = voices.find((v) =>
        v.lang?.toLowerCase().startsWith(targetLang.slice(0, 2).toLowerCase())
      );
      if (exact) utterance.voice = exact;
      else if (prefix) utterance.voice = prefix;
    }

    if (onEnd) utterance.onend = onEnd;
    if (onError) utterance.onerror = onError;

    window.speechSynthesis.speak(utterance);
    return { ok: true, error: null, rate: utterance.rate, lang: targetLang };
  } catch {
    return { ok: false, error: "synthesis_failed" };
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
}

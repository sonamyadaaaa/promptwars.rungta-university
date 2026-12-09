import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getRecognitionLang,
  getSpeechCapabilities,
  resetSpeechAudioLockForTests,
  speakText,
  startListening,
  unlockSpeechAudio,
} from "@/lib/speech";

class MockSpeechRecognition {
  static latestInstance = null;
  constructor() {
    this.lang = "";
    this.continuous = false;
    this.interimResults = false;
    this.maxAlternatives = 1;
    this.onresult = null;
    this.onerror = null;
    this.onend = null;
    MockSpeechRecognition.latestInstance = this;
  }
  start() {}
  stop() {
    if (this.onend) this.onend();
  }
}

describe("Speech Wrapper lib/speech.js (FR-010 to FR-017)", () => {
  const originalSpeechRec = window.SpeechRecognition;
  const originalWebkitRec = window.webkitSpeechRecognition;
  const originalSynth = window.speechSynthesis;
  const originalUtterance = window.SpeechSynthesisUtterance;

  beforeEach(() => {
    vi.useFakeTimers();
    resetSpeechAudioLockForTests();
    MockSpeechRecognition.latestInstance = null;
  });

  afterEach(() => {
    vi.useRealTimers();
    window.SpeechRecognition = originalSpeechRec;
    window.webkitSpeechRecognition = originalWebkitRec;
    window.speechSynthesis = originalSynth;
    window.SpeechSynthesisUtterance = originalUtterance;
  });

  it("maps hi -> hi-IN, en -> en-IN, and cg -> hi-IN with visible fallback notice (FR-010, FR-011)", () => {
    expect(getRecognitionLang("hi")).toEqual({
      recognitionLang: "hi-IN",
      isChhattisgarhiFallback: false,
      fallbackNoticeKey: null,
    });
    expect(getRecognitionLang("en")).toEqual({
      recognitionLang: "en-IN",
      isChhattisgarhiFallback: false,
      fallbackNoticeKey: null,
    });
    expect(getRecognitionLang("cg")).toEqual({
      recognitionLang: "hi-IN",
      isChhattisgarhiFallback: true,
      fallbackNoticeKey: "s05_cg_voice_notice",
    });
    expect(getRecognitionLang("ta").recognitionLang).toBe("ta-IN");
    expect(getRecognitionLang("kn").recognitionLang).toBe("kn-IN");
    expect(getRecognitionLang("bn").recognitionLang).toBe("bn-IN");
    expect(getRecognitionLang("mr").recognitionLang).toBe("mr-IN");
    expect(getRecognitionLang("te").recognitionLang).toBe("te-IN");
    expect(getRecognitionLang("gu").recognitionLang).toBe("gu-IN");
    expect(getRecognitionLang("ml").recognitionLang).toBe("ml-IN");
    expect(getRecognitionLang("or").recognitionLang).toBe("or-IN");
    expect(getRecognitionLang("pa").recognitionLang).toBe("pa-IN");
  });

  it("reports unsupported cleanly when SpeechRecognition is missing (FR-016)", async () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    expect(getSpeechCapabilities().recognitionSupported).toBe(false);
    const session = startListening({ lang: "hi" });
    const res = await session.promise;
    expect(res).toEqual({
      ok: false,
      text: "",
      error: "unsupported",
      fallbackNoticeKey: null,
    });
  });

  it("captures Hindi transcript and emits interim results", async () => {
    window.SpeechRecognition = MockSpeechRecognition;
    const interimMock = vi.fn();

    const session = startListening({ lang: "hi", onInterimResult: interimMock });
    const rec = MockSpeechRecognition.latestInstance;
    expect(rec.lang).toBe("hi-IN");

    rec.onresult({
      results: [{ isFinal: true, 0: { transcript: "मुझे पेंशन चाहिए" } }],
    });
    expect(interimMock).toHaveBeenCalledWith("मुझे पेंशन चाहिए");

    session.stop();
    const res = await session.promise;
    expect(res.ok).toBe(true);
    expect(res.text).toBe("मुझे पेंशन चाहिए");
    expect(res.error).toBeNull();
  });

  it("auto-stops after 2 seconds of silence and 30 seconds hard cap (FR-013)", async () => {
    window.SpeechRecognition = MockSpeechRecognition;

    // Test 2s silence auto-stop
    const s1 = startListening({ lang: "hi" });
    const r1 = MockSpeechRecognition.latestInstance;
    const stopSpy1 = vi.spyOn(r1, "stop");

    vi.advanceTimersByTime(2000);
    expect(stopSpy1).toHaveBeenCalledTimes(1);
    const res1 = await s1.promise;
    expect(res1.ok).toBe(false);
    expect(res1.error).toBe("no_speech");

    // Test 30s hard cap even when results keep arriving every 1.5s
    const s2 = startListening({ lang: "en" });
    const r2 = MockSpeechRecognition.latestInstance;
    const stopSpy2 = vi.spyOn(r2, "stop");

    for (let i = 0; i < 20; i += 1) {
      vi.advanceTimersByTime(1500);
      if (i < 19) {
        r2.onresult({
          results: [{ isFinal: false, 0: { transcript: "hello" } }],
        });
      }
    }
    expect(stopSpy2).toHaveBeenCalled();
    const res2 = await s2.promise;
    expect(res2.ok).toBe(true);
    expect(res2.text).toBe("hello");
  });

  it("maps mic permission denied to mic_denied", async () => {
    window.SpeechRecognition = MockSpeechRecognition;
    const session = startListening({ lang: "hi" });
    const rec = MockSpeechRecognition.latestInstance;

    rec.onerror({ error: "not-allowed" });
    const res = await session.promise;
    expect(res).toEqual({
      ok: false,
      text: "",
      error: "mic_denied",
      fallbackNoticeKey: null,
    });
  });

  it("enforces user gesture before speaking and supports slow rate 0.7 (FR-014, FR-017)", () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    window.speechSynthesis = {
      speak: speakMock,
      cancel: cancelMock,
      getVoices: () => [{ lang: "hi-IN", name: "Hindi" }],
    };
    window.SpeechSynthesisUtterance = function Utterance(text) {
      this.text = text;
      this.lang = "";
      this.rate = 1;
      this.voice = null;
    };

    // Blocked before user gesture
    const blocked = speakText("नमस्ते", { lang: "hi" });
    expect(blocked).toEqual({ ok: false, error: "gesture_required" });
    expect(speakMock).not.toHaveBeenCalled();

    // Unlocked after gesture
    unlockSpeechAudio();
    const normalRes = speakText("नमस्ते", { lang: "hi", slow: false });
    expect(normalRes.ok).toBe(true);
    expect(normalRes.rate).toBe(0.9);
    expect(speakMock).toHaveBeenCalledTimes(1);

    const slowRes = speakText("नमस्ते", { lang: "en", slow: true });
    expect(slowRes.ok).toBe(true);
    expect(slowRes.rate).toBe(0.7);
    expect(slowRes.lang).toBe("en-IN");
    expect(speakMock).toHaveBeenCalledTimes(2);
  });
});

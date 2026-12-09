import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import { generateStructuredChatReply } from "@/lib/ai";
import AskSahayakPage from "@/app/ask/page";

class MockAskSpeechRecognition {
  static instance = null;
  constructor() {
    this.lang = "";
    this.onresult = null;
    this.onerror = null;
    this.onend = null;
    MockAskSpeechRecognition.instance = this;
  }
  start() {}
  stop() {
    if (this.onend) this.onend();
  }
}

describe("S05 Ask Sahayak & S06 Listening Overlay (FR-012, FR-016, FR-024, FR-025)", () => {
  const originalSpeechRec = window.SpeechRecognition;

  afterEach(() => {
    window.SpeechRecognition = originalSpeechRec;
    vi.unstubAllGlobals();
  });

  it("blocks lib/ai.js from running in browser environment", async () => {
    await expect(
      generateStructuredChatReply({ systemPrompt: "a", userPrompt: "b" })
    ).rejects.toThrow(/must only be used on the server/i);
  });

  it("falls back to typing when SpeechRecognition is unsupported and shows low-confidence Help banner", async () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          answer_text: "मुझे इसकी पक्की जानकारी नहीं है।",
          confidence: "low",
          grounded: false,
          suggested_actions: ["help"],
          made_by_ai: true,
        }),
      }))
    );

    render(
      <LanguageProvider>
        <SessionProvider>
          <AskSahayakPage />
        </SessionProvider>
      </LanguageProvider>
    );

    expect(
      screen.getByText(/इस ब्राउज़र में बोलने की सुविधा नहीं है/)
    ).toBeInTheDocument();

    const input = screen.getByLabelText("अपना सवाल लिखें");
    fireEvent.change(input, { target: { value: "पेंशन कैसे मिलेगी?" } });
    fireEvent.click(screen.getByRole("button", { name: "भेजें" }));

    expect(await screen.findByText("AI से बनाया गया")).toBeInTheDocument();
    expect(screen.getByText("मुझे पक्का पता नहीं")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "मदद लें" })).toHaveAttribute(
      "href",
      "/help"
    );
  });

  it("shows listening sheet and 'मैंने सुना: ... क्या यह सही है?' confirmation after voice input (FR-012)", async () => {
    window.SpeechRecognition = MockAskSpeechRecognition;

    render(
      <LanguageProvider>
        <SessionProvider>
          <AskSahayakPage />
        </SessionProvider>
      </LanguageProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "बोलिए" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("बोलिए, मैं सुन रहा हूँ…")).toBeInTheDocument();

    const rec = MockAskSpeechRecognition.instance;
    rec.onresult({
      results: [{ isFinal: true, 0: { transcript: "पेंशन कैसे मिलेगी" } }],
    });

    fireEvent.click(screen.getByRole("button", { name: "रोकें" }));

    expect(await screen.findByText("मैंने सुना:")).toBeInTheDocument();
    expect(screen.getByText("“पेंशन कैसे मिलेगी”")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "हाँ, पूछें" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "सुधारें" })).toBeInTheDocument();
  });
});

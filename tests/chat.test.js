// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import { CHAT_BODY_SCHEMA, createChatHandler } from "@/lib/api/handlers";
import {
  generateStructuredChatReply,
  registerAiProvider,
  validateChatAiOutput,
} from "@/lib/ai";

describe("AI Wrapper lib/ai.js (Doc 04 §9, ERR-07, ERR-08)", () => {
  it("retries once on transient failure and supports swappable providers", async () => {
    let calls = 0;
    registerAiProvider("flaky-test", async () => {
      calls += 1;
      if (calls === 1) throw new Error("transient error");
      return JSON.stringify({
        answer_text: "यह एक टेस्ट जवाब है।",
        confidence: "medium",
        grounded: true,
        suggested_actions: ["schemes"],
      });
    });

    const res = await generateStructuredChatReply({
      systemPrompt: "sys",
      userPrompt: "usr",
      language: "hi",
      providerName: "flaky-test",
    });

    expect(res.ok).toBe(true);
    expect(res.attempts).toBe(2);
    expect(res.data.answer_text).toBe("यह एक टेस्ट जवाब है।");
  });

  it("enforces timeout and returns safe fallback after exhausting retry", async () => {
    registerAiProvider("slow-test", ({ signal }) => {
      return new Promise((_, reject) => {
        signal.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    });

    const res = await generateStructuredChatReply({
      systemPrompt: "sys",
      userPrompt: "usr",
      language: "en",
      providerName: "slow-test",
      timeoutMs: 25,
      maxRetries: 1,
    });

    expect(res.ok).toBe(false);
    expect(res.attempts).toBe(2);
    expect(res.error).toBe("AI_TIMEOUT");
    expect(res.data.confidence).toBe("low");
    expect(res.data.grounded).toBe(false);
  });

  it("validates structured JSON and rejects invalid output", () => {
    expect(() => validateChatAiOutput("not json")).toThrow();
    expect(() => validateChatAiOutput({ confidence: "high" })).toThrow();
    const ok = validateChatAiOutput({
      answer_text: "Valid reply.",
      confidence: "high",
      grounded: true,
      suggested_actions: ["schemes", "invalid_action"],
    });
    expect(ok.suggested_actions).toEqual(["schemes"]);
  });

  it("supports Google Gemini adapter when GEMINI_API_KEY is set", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    const prevFetch = globalThis.fetch;
    process.env.GEMINI_API_KEY = "test-gemini-key";
    globalThis.fetch = async (url, init) => {
      expect(url).toContain("generativelanguage.googleapis.com");
      expect(url).toContain("test-gemini-key");
      const parsedBody = JSON.parse(init.body);
      expect(parsedBody.contents[0].parts[0].text).toContain("pension");
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      answer_text: "वृद्धावस्था पेंशन की जाँच योजनाएँ पेज से करें।",
                      confidence: "medium",
                      grounded: true,
                      suggested_actions: ["schemes"],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    try {
      const res = await generateStructuredChatReply({
        systemPrompt: "sys",
        userPrompt: "Tell me about pension",
        language: "hi",
        providerName: "gemini",
      });
      expect(res.ok).toBe(true);
      expect(res.data.grounded).toBe(true);
      expect(res.data.suggested_actions).toEqual(["schemes"]);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevKey === undefined) {
        delete process.env.GEMINI_API_KEY;
      } else {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});

describe("POST /api/chat Grounding & Fallback (FR-020, FR-021, FR-024, FR-025)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it("says 'I don't know' with low confidence when no verified scheme matches", async () => {
    const handler = withApiPipeline(createChatHandler({ schemesOverride: [] }), {
      route: "/api/chat",
      bodySchema: CHAT_BODY_SCHEMA,
    });

    const res = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "पेंशन कैसे मिलेगी?",
          language: "hi",
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.grounded).toBe(false);
    expect(json.confidence).toBe("low");
    expect(json.made_by_ai).toBe(true);
    expect(json.answer_text).toContain("पक्की जानकारी नहीं");
  });

  it("grounds answers in verified scheme records when available", async () => {
    const mockSchemesClient = {
      from() {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          not() {
            return this;
          },
          then(resolve) {
            resolve({
              data: [
                {
                  id: "v1",
                  name_en: "Verified Pension Example",
                  name_hi: "सत्यापित पेंशन योजना",
                  benefit_text: "Monthly assistance",
                  category: "pension",
                  state: "Chhattisgarh",
                  source_name: "Official Portal",
                  source_url: "https://cg.gov.in/pension",
                  last_verified_at: "2026-12-01",
                  active: true,
                },
              ],
              error: null,
            });
          },
        };
      },
    };

    const handler = withApiPipeline(
      createChatHandler({ getSchemesClient: () => mockSchemesClient }),
      {
        route: "/api/chat",
        bodySchema: CHAT_BODY_SCHEMA,
      }
    );

    const res = await handler(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "पेंशन कैसे मिलेगी?",
          language: "hi",
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.grounded).toBe(true);
    expect(json.made_by_ai).toBe(true);
    expect(json.answer_text).toContain("Official Portal");
  });
});

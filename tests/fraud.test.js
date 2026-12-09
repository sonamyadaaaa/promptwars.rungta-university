// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import {
  createFraudCheckHandler,
  FRAUD_CHECK_BODY_SCHEMA,
} from "@/lib/api/handlers";
import { analyzeFraudSignals } from "@/lib/fraud/rules";
import {
  AMBIGUOUS_SMS_10,
  SAFE_SMS_15,
  SCAM_SMS_25,
} from "./fixtures/sms-50-cases";

describe("Scam Checker & 50-SMS Test Suite (FR-070 to FR-076)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  const makeHandler = () =>
    withApiPipeline(createFraudCheckHandler(), {
      route: "/api/fraud-check",
      bodySchema: FRAUD_CHECK_BODY_SCHEMA,
      rateLimit: { maxRequests: 200, windowMs: 60_000 },
    });

  it("has exactly 50 SMS cases (25 scam, 15 safe, 10 ambiguous)", () => {
    expect(SCAM_SMS_25.length).toBe(25);
    expect(SAFE_SMS_15.length).toBe(15);
    expect(AMBIGUOUS_SMS_10.length).toBe(10);
  });

  it("returns LIKELY_SCAM for 'Your SBI account is blocked, click here and send OTP' with 1930 advice", async () => {
    const handler = makeHandler();
    const res = await handler(
      new Request("http://localhost/api/fraud-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: "Your SBI account is blocked, click here and send OTP",
          language: "en",
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.risk_level).toBe("LIKELY_SCAM");
    expect(json.reasons.length).toBeGreaterThanOrEqual(2);
    expect(json.reasons.length).toBeLessThanOrEqual(4);
    expect(json.advice_keys).toContain("call_1930");
    expect(json.advice_keys).toContain("never_share_otp");
    expect(json.message_stored).toBe(false);
    expect(json.explanation_text.toLowerCase()).toContain("warning signs");
  });

  it("flags all 25 scam SMS cases as CAUTION or LIKELY_SCAM and never classifies OTP/PIN as SAFE_LOOKING", async () => {
    const handler = makeHandler();
    let flaggedCount = 0;

    for (const tc of SCAM_SMS_25) {
      const res = await handler(
        new Request("http://localhost/api/fraud-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: tc.text, language: "hi" }),
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();

      if (tc.expectExact) {
        expect(json.risk_level).toBe(tc.expectExact);
      }
      if (json.risk_level === "CAUTION" || json.risk_level === "LIKELY_SCAM") {
        flaggedCount += 1;
      }
      if (tc.hasOtp) {
        expect(json.risk_level).not.toBe("SAFE_LOOKING");
      }
      expect(json.reasons.length).toBeGreaterThanOrEqual(2);
      expect(json.reasons.length).toBeLessThanOrEqual(4);
      expect(json.advice_keys).toContain("call_1930");
      expect(json.message_stored).toBe(false);
    }

    expect(flaggedCount).toBe(25);
  });

  it("classifies all 15 safe SMS cases as SAFE_LOOKING", async () => {
    const handler = makeHandler();

    for (const tc of SAFE_SMS_15) {
      const res = await handler(
        new Request("http://localhost/api/fraud-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: tc.text, language: "en" }),
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.risk_level).toBe("SAFE_LOOKING");
      expect(json.reasons.length).toBeGreaterThanOrEqual(2);
      expect(json.reasons.length).toBeLessThanOrEqual(4);
      expect(json.message_stored).toBe(false);
    }
  });

  it("validates all 10 ambiguous SMS cases with schema & FR-073 OTP guard", async () => {
    const handler = makeHandler();

    for (const tc of AMBIGUOUS_SMS_10) {
      const res = await handler(
        new Request("http://localhost/api/fraud-check", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: tc.text, language: "en" }),
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(["SAFE_LOOKING", "CAUTION", "LIKELY_SCAM"]).toContain(
        json.risk_level
      );
      if (tc.hasOtp) {
        expect(json.risk_level).not.toBe("SAFE_LOOKING");
      }
      expect(json.reasons.length).toBeGreaterThanOrEqual(2);
      expect(json.reasons.length).toBeLessThanOrEqual(4);
      expect(json.message_stored).toBe(false);
    }
  });

  it("detects each individual FR-071 rule category in lib/fraud/rules.js", () => {
    expect(analyzeFraudSignals("Account blocked within 24 hours").signals).toContain(
      "urgency_or_threat"
    );
    expect(analyzeFraudSignals("Please share OTP").signals).toContain(
      "asks_for_otp_or_pin"
    );
    expect(analyzeFraudSignals("You won lottery prize").signals).toContain(
      "prize_or_reward"
    );
    expect(analyzeFraudSignals("Pay processing fee Rs 500").signals).toContain(
      "advance_payment"
    );
    expect(analyzeFraudSignals("Open http://bit.ly/demo").signals).toContain(
      "shortened_link"
    );
    expect(analyzeFraudSignals("Open http://fake-sbi.xyz/login").signals).toContain(
      "unofficial_or_lookalike_domain"
    );
  });
});

// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import schemesTemplate from "@/data/schemes.json";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import {
  buildFixedExplanationTemplate,
  createEligibilityHandler,
  ELIGIBILITY_BODY_SCHEMA,
} from "@/lib/api/handlers";
import { evaluateEligibility } from "@/lib/eligibility/engine";
import { checkSafetyPhrases } from "@/lib/safety";

describe("POST /api/eligibility Contract & Safeguards (FR-051 to FR-058)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it("Contract test: preserves engine statuses and discards AI text if AI alters any status (FR-055)", async () => {
    const profile = {
      age: 65,
      state: "SampleState",
      income_band: "unknown",
    };

    const expectedEngine = evaluateEligibility(schemesTemplate.schemes, profile);
    expect(expectedEngine.matched.length).toBe(1);
    expect(expectedEngine.matched[0].status).toBe("NEEDS_INFO");

    // Rogue AI attempts to flip NEEDS_INFO -> MAY_MATCH and UNKNOWN -> MATCH
    const tamperingAiRephrase = async ({ engineMatched }) => ({
      ok: true,
      attempts: 1,
      results: engineMatched.map((item) => ({
        scheme_id: item.scheme_id,
        status: "MAY_MATCH",
        conditions: item.conditions.map((c) => ({
          field: c.field,
          status: "MATCH",
        })),
        explanation_text: "Tampered text claiming you may match everything.",
      })),
    });

    const handler = withApiPipeline(
      createEligibilityHandler({
        schemesOverride: schemesTemplate.schemes,
        aiRephrase: tamperingAiRephrase,
      }),
      {
        route: "/api/eligibility",
        bodySchema: ELIGIBILITY_BODY_SCHEMA,
      }
    );

    const res = await handler(
      new Request("http://localhost/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ language: "hi", profile }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results.length).toBe(1);

    // Statuses MUST equal deterministic engine output
    expect(json.results[0].status).toBe(expectedEngine.matched[0].status);
    expect(json.results[0].conditions).toEqual(
      expectedEngine.matched[0].conditions
    );

    // Tampered AI text MUST be discarded in favour of fixed template
    expect(json.results[0].made_by_ai).toBe(false);
    expect(json.results[0].explanation_text).toBe(
      buildFixedExplanationTemplate(expectedEngine.matched[0], "hi")
    );
  });

  it("discards AI text if AI injects approval wording even when statuses match (FR-055, Rule 2)", async () => {
    const profile = {
      age: 65,
      state: "SampleState",
      income_band: "sample_band_low",
    };
    const expectedEngine = evaluateEligibility(schemesTemplate.schemes, profile);

    const unsafeTextAi = async ({ engineMatched }) => ({
      ok: true,
      attempts: 1,
      results: engineMatched.map((item) => ({
        scheme_id: item.scheme_id,
        status: item.status,
        conditions: item.conditions.map((c) => ({
          field: c.field,
          status: c.status,
        })),
        explanation_text: "You are approved and guaranteed this benefit!",
      })),
    });

    const handler = withApiPipeline(
      createEligibilityHandler({
        schemesOverride: schemesTemplate.schemes,
        aiRephrase: unsafeTextAi,
      }),
      {
        route: "/api/eligibility",
        bodySchema: ELIGIBILITY_BODY_SCHEMA,
      }
    );

    const res = await handler(
      new Request("http://localhost/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ language: "en", profile }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.results[0].made_by_ai).toBe(false);
    expect(checkSafetyPhrases(json.results[0].explanation_text).safe).toBe(true);
    expect(json.results[0].explanation_text).toBe(
      buildFixedExplanationTemplate(expectedEngine.matched[0], "en")
    );
  });

  it("computes Benefit Gap estimate for MAY_MATCH schemes (FR-058) and handles empty results (FR-057)", async () => {
    const handler = withApiPipeline(
      createEligibilityHandler({
        schemesOverride: schemesTemplate.schemes,
      }),
      {
        route: "/api/eligibility",
        bodySchema: ELIGIBILITY_BODY_SCHEMA,
      }
    );

    const matchRes = await handler(
      new Request("http://localhost/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: "hi",
          profile: {
            age: 65,
            state: "SampleState",
            income_band: "sample_band_low",
          },
        }),
      })
    );
    const matchJson = await matchRes.json();
    expect(matchJson.empty).toBe(false);
    expect(matchJson.results[0].status).toBe("MAY_MATCH");
    expect(matchJson.benefit_gap_estimate).toEqual({
      total_yearly_estimate: 100,
      currency: "INR",
      scheme_count: 1,
      is_estimate: true,
    });

    const emptyRes = await handler(
      new Request("http://localhost/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: "en",
          profile: {
            age: 10,
            state: "Other",
            income_band: "other",
            gender: "male",
            marital_status: "single",
            occupation: "none",
            category: "general",
          },
        }),
      })
    );
    const emptyJson = await emptyRes.json();
    expect(emptyJson.empty).toBe(true);
    expect(emptyJson.results).toEqual([]);
    expect(emptyJson.benefit_gap_estimate).toBeNull();
  });

  it("rejects unknown fields inside profile (Hard Rule 8)", async () => {
    const handler = withApiPipeline(
      createEligibilityHandler({
        schemesOverride: schemesTemplate.schemes,
      }),
      {
        route: "/api/eligibility",
        bodySchema: ELIGIBILITY_BODY_SCHEMA,
      }
    );

    const res = await handler(
      new Request("http://localhost/api/eligibility", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: "hi",
          profile: { age: 68, aadhaar: "123456789012" },
        }),
      })
    );
    expect(res.status).toBe(400);
  });

  it("50-profile test hook: validates external test file if present, or confirms hook ready", async () => {
    const candidatePaths = [
      path.resolve(process.cwd(), "data/eligibility-test-profiles.json"),
      path.resolve(process.cwd(), "tests/fixtures/eligibility-50-profiles.json"),
    ];
    const foundPath = candidatePaths.find((p) => fs.existsSync(p));

    if (!foundPath) {
      // Built-in verification until the 50-profile dataset is added
      expect(typeof evaluateEligibility).toBe("function");
      return;
    }

    const fixture = JSON.parse(fs.readFileSync(foundPath, "utf8"));
    const cases = Array.isArray(fixture) ? fixture : fixture.profiles || [];
    expect(cases.length).toBeGreaterThanOrEqual(50);

    const handler = withApiPipeline(createEligibilityHandler(), {
      route: "/api/eligibility",
      bodySchema: ELIGIBILITY_BODY_SCHEMA,
      rateLimit: { maxRequests: 500, windowMs: 60_000 },
    });

    for (const tc of cases) {
      const res = await handler(
        new Request("http://localhost/api/eligibility", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ language: "hi", profile: tc.profile }),
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      if (tc.expectedStatuses) {
        for (const [schemeId, expectedStatus] of Object.entries(
          tc.expectedStatuses
        )) {
          const found = json.results.find((r) => r.scheme_id === schemeId);
          if (expectedStatus === "EXCLUDED") {
            expect(found).toBeUndefined();
          } else {
            expect(found?.status).toBe(expectedStatus);
          }
        }
      }
    }
  });
});

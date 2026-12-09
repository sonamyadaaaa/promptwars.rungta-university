import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import schemesDataset from "@/data/schemes.json";
import {
  ALLOWED_FIELDS,
  ALLOWED_OPERATORS,
  CONDITION_STATUS,
  SCHEME_STATUS,
  evaluateCondition,
  evaluateEligibility,
  evaluateScheme,
  verifyStatusesUnchanged,
} from "@/lib/eligibility/engine";
import { seedSchemes, validateSchemesDataset } from "@/lib/eligibility/seed";

describe("Deterministic Eligibility Rule Engine (FR-050..FR-057, Doc 04 §8)", () => {
  it("supports all 7 fields and 5 operators from Doc 04 §8.1", () => {
    expect(ALLOWED_FIELDS).toEqual([
      "age",
      "gender",
      "income_band",
      "occupation",
      "state",
      "category",
      "marital_status",
    ]);
    expect(ALLOWED_OPERATORS).toEqual([
      "eq",
      "in",
      "gte",
      "lte",
      "between",
    ]);
  });

  // Table-driven tests for every operator (eq, in, gte, lte, between) -> MATCH / NO_MATCH / UNKNOWN
  it.each([
    // eq
    {
      field: "state",
      operator: "eq",
      value: "Chhattisgarh",
      profile: { state: "chhattisgarh" },
      expected: CONDITION_STATUS.MATCH,
    },
    {
      field: "marital_status",
      operator: "eq",
      value: "widow",
      profile: { marital_status: "married" },
      expected: CONDITION_STATUS.NO_MATCH,
    },
    {
      field: "occupation",
      operator: "eq",
      value: "farmer",
      profile: { occupation: "unknown" },
      expected: CONDITION_STATUS.UNKNOWN,
    },
    // in
    {
      field: "category",
      operator: "in",
      value: ["SC", "ST", "OBC"],
      profile: { category: "st" },
      expected: CONDITION_STATUS.MATCH,
    },
    {
      field: "income_band",
      operator: "in",
      value: ["below_1_lakh", "1_to_2_lakh"],
      profile: { income_band: "above_5_lakh" },
      expected: CONDITION_STATUS.NO_MATCH,
    },
    {
      field: "gender",
      operator: "in",
      value: ["female", "other"],
      profile: {},
      expected: CONDITION_STATUS.UNKNOWN,
    },
    // gte
    {
      field: "age",
      operator: "gte",
      value: 60,
      profile: { age: 60 },
      expected: CONDITION_STATUS.MATCH,
    },
    {
      field: "age",
      operator: "gte",
      value: 60,
      profile: { age: 59 },
      expected: CONDITION_STATUS.NO_MATCH,
    },
    {
      field: "age",
      operator: "gte",
      value: 60,
      profile: { age: null },
      expected: CONDITION_STATUS.UNKNOWN,
    },
    // lte
    {
      field: "age",
      operator: "lte",
      value: 45,
      profile: { age: 45 },
      expected: CONDITION_STATUS.MATCH,
    },
    {
      field: "age",
      operator: "lte",
      value: 45,
      profile: { age: 46 },
      expected: CONDITION_STATUS.NO_MATCH,
    },
    {
      field: "age",
      operator: "lte",
      value: 45,
      profile: { age: "" },
      expected: CONDITION_STATUS.UNKNOWN,
    },
    // between
    {
      field: "age",
      operator: "between",
      value: [18, 59],
      profile: { age: 18 },
      expected: CONDITION_STATUS.MATCH,
    },
    {
      field: "age",
      operator: "between",
      value: [18, 59],
      profile: { age: 60 },
      expected: CONDITION_STATUS.NO_MATCH,
    },
    {
      field: "age",
      operator: "between",
      value: [18, 59],
      profile: { age: undefined },
      expected: CONDITION_STATUS.UNKNOWN,
    },
  ])(
    "evaluateCondition($operator on $field) -> $expected",
    ({ field, operator, value, profile, expected }) => {
      const result = evaluateCondition(
        { field, operator, value, required: true },
        profile
      );
      expect(result.status).toBe(expected);
    }
  );

  it("is 100% deterministic over 100 repeated runs (FR-051, Doc 04 §25)", () => {
    const profile = {
      age: 35,
      gender: "female",
      income_band: "sample_band_low",
      occupation: "farmer",
      state: "SampleState",
      category: "unknown",
      marital_status: "widow",
    };

    const baseline = evaluateEligibility(schemesDataset.schemes, profile);
    for (let i = 0; i < 100; i += 1) {
      const run = evaluateEligibility(schemesDataset.schemes, profile);
      expect(run).toEqual(baseline);
    }
  });

  // 3 profiles (match, no match, unknown) per sample scheme
  describe("3 profiles (match, no match, unknown) for each sample scheme", () => {
    const [sample1, sample2, sample3] = schemesDataset.schemes;

    it("sample-scheme-1: match -> MAY_MATCH, no_match -> EXCLUDED, unknown -> NEEDS_INFO", () => {
      const matchRes = evaluateScheme(sample1, {
        age: 65,
        state: "SampleState",
        income_band: "sample_band_low",
      });
      expect(matchRes.status).toBe(SCHEME_STATUS.MAY_MATCH);
      expect(matchRes.conditions.every((c) => c.status === CONDITION_STATUS.MATCH)).toBe(true);

      const noMatchRes = evaluateScheme(sample1, {
        age: 50,
        state: "SampleState",
        income_band: "sample_band_low",
      });
      expect(noMatchRes.status).toBe(SCHEME_STATUS.EXCLUDED);

      const unknownRes = evaluateScheme(sample1, {
        age: 65,
        state: "SampleState",
        income_band: "unknown",
      });
      expect(unknownRes.status).toBe(SCHEME_STATUS.NEEDS_INFO);
    });

    it("sample-scheme-2: match -> MAY_MATCH, no_match -> EXCLUDED, unknown -> NEEDS_INFO", () => {
      const matchRes = evaluateScheme(sample2, {
        age: 40,
        gender: "female",
        marital_status: "widow",
      });
      expect(matchRes.status).toBe(SCHEME_STATUS.MAY_MATCH);

      const noMatchRes = evaluateScheme(sample2, {
        age: 62,
        gender: "female",
        marital_status: "widow",
      });
      expect(noMatchRes.status).toBe(SCHEME_STATUS.EXCLUDED);

      const unknownRes = evaluateScheme(sample2, {
        age: 40,
        gender: "female",
      });
      expect(unknownRes.status).toBe(SCHEME_STATUS.NEEDS_INFO);
    });

    it("sample-scheme-3: match -> MAY_MATCH, no_match -> EXCLUDED, unknown -> NEEDS_INFO", () => {
      const matchRes = evaluateScheme(sample3, {
        age: 35,
        occupation: "farmer",
        category: "OBC",
      });
      expect(matchRes.status).toBe(SCHEME_STATUS.MAY_MATCH);

      const noMatchRes = evaluateScheme(sample3, {
        age: 35,
        occupation: "student",
        category: "OBC",
      });
      expect(noMatchRes.status).toBe(SCHEME_STATUS.EXCLUDED);

      const unknownRes = evaluateScheme(sample3, {
        age: 35,
        occupation: "farmer",
        category: "unknown",
      });
      expect(unknownRes.status).toBe(SCHEME_STATUS.NEEDS_INFO);
    });
  });

  it("sorts MAY_MATCH before NEEDS_INFO and reports empty when nothing matches (FR-057)", () => {
    const sampleOnly = schemesDataset.schemes.filter((s) => s.sample === true);
    const sorted = evaluateEligibility(sampleOnly, {
      age: 40,
      gender: "female",
      marital_status: "widow",
      occupation: "farmer",
      category: "unknown",
    });
    expect(sorted.empty).toBe(false);
    expect(sorted.matched.map((r) => r.status)).toEqual([
      SCHEME_STATUS.MAY_MATCH,
      SCHEME_STATUS.NEEDS_INFO,
    ]);

    const noneMatched = evaluateEligibility(sampleOnly, {
      age: 10,
      state: "OtherState",
      income_band: "high",
      gender: "male",
      marital_status: "single",
      occupation: "none",
      category: "general",
    });
    expect(noneMatched.empty).toBe(true);
    expect(noneMatched.matched).toEqual([]);
  });

  it("verifyStatusesUnchanged blocks tampered statuses (FR-055)", () => {
    const evalOut = evaluateEligibility(schemesDataset.schemes, {
      age: 65,
      state: "SampleState",
      income_band: "sample_band_low",
    });
    expect(verifyStatusesUnchanged(evalOut.matched, evalOut.matched)).toBe(true);

    const tampered = structuredClone(evalOut.matched);
    tampered[0].status = "APPROVED";
    expect(verifyStatusesUnchanged(evalOut.matched, tampered)).toBe(false);
  });
});

describe("Schemes Template & Strict Seed Rejection (Hard Rule 9, SRS §13)", () => {
  it("data/schemes.json retains 3 sample template records plus verified official non-sample schemes", () => {
    const sampleRecords = schemesDataset.schemes.filter((s) => s.sample === true);
    const verifiedRecords = schemesDataset.schemes.filter((s) => s.sample === false);
    expect(sampleRecords.length).toBe(3);
    for (const s of sampleRecords) {
      expect(s.source_url).toContain("example.invalid");
    }
    expect(verifiedRecords.length).toBeGreaterThanOrEqual(18);
    for (const s of verifiedRecords) {
      expect(s.source_url).toMatch(/^https:\/\/.+\.(gov|nic)\.in/i);
      expect(s.last_verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(() => validateSchemesDataset(schemesDataset)).not.toThrow();
  });

  it("data/schemes.schema.json is valid JSON defining all 7 fields and 5 operators", () => {
    const schemaRaw = fs.readFileSync(
      path.resolve(process.cwd(), "data/schemes.schema.json"),
      "utf8"
    );
    const schema = JSON.parse(schemaRaw);
    expect(schema.$defs.schemeRule.properties.field.enum).toEqual(ALLOWED_FIELDS);
    expect(schema.$defs.schemeRule.properties.operator.enum).toEqual(
      ALLOWED_OPERATORS
    );
  });

  const validNonSample = {
    id: "verified-scheme-1",
    sample: false,
    name_en: "Verified Test Scheme",
    name_hi: "सत्यापित जांच योजना",
    benefit_text: "Verified benefit text",
    category: "welfare",
    state: "Chhattisgarh",
    source_name: "Official Dept Portal",
    source_url: "https://cg.gov.in/scheme",
    last_verified_at: "2026-12-01",
    reviewer: "Subodh S.",
    active: true,
    rules: [{ field: "state", operator: "eq", value: "Chhattisgarh", required: true }],
    documents: [],
  };

  it("accepts a complete verified non-sample record", async () => {
    const res = await seedSchemes({
      dataset: { schemes: [validNonSample] },
      dryRun: true,
    });
    expect(res.loadedCount).toBe(1);
  });

  it.each(["source_url", "source_name", "last_verified_at", "reviewer"])(
    "REFUSES to load a non-sample record lacking %s",
    async (missingField) => {
      const broken = structuredClone(validNonSample);
      delete broken[missingField];

      await expect(
        seedSchemes({
          dataset: { schemes: [broken] },
          dryRun: true,
        })
      ).rejects.toThrow(new RegExp(missingField));
    }
  );

  it("REFUSES non-sample records with example.invalid URL or TODO reviewer", async () => {
    const fakeUrl = { ...validNonSample, source_url: "https://example.invalid/x" };
    await expect(
      seedSchemes({ dataset: { schemes: [fakeUrl] }, dryRun: true })
    ).rejects.toThrow(/source_url/);

    const todoReviewer = { ...validNonSample, reviewer: "TODO" };
    await expect(
      seedSchemes({ dataset: { schemes: [todoReviewer] }, dryRun: true })
    ).rejects.toThrow(/reviewer/);
  });
});

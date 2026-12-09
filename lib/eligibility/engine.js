/**
 * Deterministic Eligibility Rule Engine
 * Sources: Doc 03 (SRS) FR-050 to FR-057, Doc 04 (Architecture) Section 8, Hard Rule 1.
 *
 * Pure functions ONLY: no AI calls, no network calls, no database access, no side effects.
 */

export const ALLOWED_FIELDS = Object.freeze([
  "age",
  "gender",
  "income_band",
  "occupation",
  "state",
  "category",
  "marital_status",
]);

export const ALLOWED_OPERATORS = Object.freeze([
  "eq",
  "in",
  "gte",
  "lte",
  "between",
]);

export const CONDITION_STATUS = Object.freeze({
  MATCH: "MATCH",
  NO_MATCH: "NO_MATCH",
  UNKNOWN: "UNKNOWN",
});

export const SCHEME_STATUS = Object.freeze({
  MAY_MATCH: "MAY_MATCH",
  NEEDS_INFO: "NEEDS_INFO",
  EXCLUDED: "EXCLUDED",
});

function isUnknownValue(val) {
  if (val === undefined || val === null) return true;
  if (typeof val === "string") {
    const trimmed = val.trim().toLowerCase();
    return trimmed === "" || trimmed === "unknown";
  }
  return false;
}

function normalizeScalar(val) {
  if (typeof val === "string") {
    return val.trim().toLowerCase();
  }
  return val;
}

function toFiniteNumber(val) {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : NaN;
  }
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

/**
 * Evaluate one rule condition against a citizen profile (FR-052).
 * Returns { field, operator, required, note, status }.
 */
export function evaluateCondition(condition, profile = {}) {
  const { field, operator, value, required = true, note = null } = condition;

  if (!ALLOWED_FIELDS.includes(field)) {
    throw new Error(`Unsupported rule field: ${field}`);
  }
  if (!ALLOWED_OPERATORS.includes(operator)) {
    throw new Error(`Unsupported rule operator: ${operator}`);
  }

  const userValue = profile ? profile[field] : undefined;

  if (isUnknownValue(userValue)) {
    return {
      field,
      operator,
      required: Boolean(required),
      note,
      status: CONDITION_STATUS.UNKNOWN,
    };
  }

  let matched = false;

  switch (operator) {
    case "eq": {
      matched = normalizeScalar(userValue) === normalizeScalar(value);
      break;
    }
    case "in": {
      if (!Array.isArray(value)) {
        throw new Error(`Operator 'in' requires an array for field '${field}'`);
      }
      const normalizedUser = normalizeScalar(userValue);
      matched = value.some((item) => normalizeScalar(item) === normalizedUser);
      break;
    }
    case "gte": {
      const userNum = toFiniteNumber(userValue);
      const targetNum = toFiniteNumber(value);
      matched =
        Number.isFinite(userNum) &&
        Number.isFinite(targetNum) &&
        userNum >= targetNum;
      break;
    }
    case "lte": {
      const userNum = toFiniteNumber(userValue);
      const targetNum = toFiniteNumber(value);
      matched =
        Number.isFinite(userNum) &&
        Number.isFinite(targetNum) &&
        userNum <= targetNum;
      break;
    }
    case "between": {
      if (!Array.isArray(value) || value.length !== 2) {
        throw new Error(
          `Operator 'between' requires a [min, max] pair for field '${field}'`
        );
      }
      const userNum = toFiniteNumber(userValue);
      const minNum = toFiniteNumber(value[0]);
      const maxNum = toFiniteNumber(value[1]);
      matched =
        Number.isFinite(userNum) &&
        Number.isFinite(minNum) &&
        Number.isFinite(maxNum) &&
        userNum >= minNum &&
        userNum <= maxNum;
      break;
    }
    default: {
      throw new Error(`Unsupported rule operator: ${operator}`);
    }
  }

  return {
    field,
    operator,
    required: Boolean(required),
    note,
    status: matched ? CONDITION_STATUS.MATCH : CONDITION_STATUS.NO_MATCH,
  };
}

/**
 * Evaluate a single scheme against a profile (Doc 04 §8.2, FR-053, FR-054, FR-056).
 * - If any required condition is NO_MATCH -> EXCLUDED
 * - Else if any required condition is UNKNOWN -> NEEDS_INFO
 * - Else -> MAY_MATCH
 */
export function evaluateScheme(scheme, profile = {}) {
  const rules = Array.isArray(scheme.rules) ? scheme.rules : [];
  const conditions = rules.map((rule) => evaluateCondition(rule, profile));

  const requiredConditions = conditions.filter((c) => c.required !== false);

  let status = SCHEME_STATUS.MAY_MATCH;
  if (requiredConditions.some((c) => c.status === CONDITION_STATUS.NO_MATCH)) {
    status = SCHEME_STATUS.EXCLUDED;
  } else if (
    requiredConditions.some((c) => c.status === CONDITION_STATUS.UNKNOWN)
  ) {
    status = SCHEME_STATUS.NEEDS_INFO;
  }

  return {
    scheme_id: scheme.id,
    sample: Boolean(scheme.sample),
    name_en: scheme.name_en,
    name_hi: scheme.name_hi,
    name_cg: scheme.name_cg || null,
    benefit_text: scheme.benefit_text,
    benefit_amount_estimate:
      typeof scheme.benefit_amount_estimate === "number"
        ? scheme.benefit_amount_estimate
        : null,
    status,
    conditions,
    documents: Array.isArray(scheme.documents) ? [...scheme.documents] : [],
    apply_link: scheme.apply_link || null,
    source_name: scheme.source_name,
    source_url: scheme.source_url,
    last_verified_at: scheme.last_verified_at,
    disclaimer_key: "disclaimer_guidance",
  };
}

const STATUS_RANK = {
  [SCHEME_STATUS.MAY_MATCH]: 0,
  [SCHEME_STATUS.NEEDS_INFO]: 1,
};

/**
 * Evaluate all active schemes for a profile (Doc 04 §8.2, FR-051, FR-057).
 * Sorts MAY_MATCH first, then NEEDS_INFO, then by benefit_amount_estimate desc and scheme_id asc.
 */
export function evaluateEligibility(schemes, profile = {}) {
  const activeSchemes = (Array.isArray(schemes) ? schemes : []).filter(
    (s) => s && s.active !== false
  );

  const evaluated = activeSchemes.map((scheme) =>
    evaluateScheme(scheme, profile)
  );

  const matched = evaluated
    .filter((r) => r.status !== SCHEME_STATUS.EXCLUDED)
    .sort((a, b) => {
      const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
      if (rankDiff !== 0) return rankDiff;
      const amtA = a.benefit_amount_estimate ?? -1;
      const amtB = b.benefit_amount_estimate ?? -1;
      if (amtB !== amtA) return amtB - amtA;
      return String(a.scheme_id).localeCompare(String(b.scheme_id));
    });

  const excluded = evaluated.filter(
    (r) => r.status === SCHEME_STATUS.EXCLUDED
  );

  return {
    matched,
    excluded,
    empty: matched.length === 0,
  };
}

/**
 * Safeguard (FR-055, Doc 04 §8.3):
 * Verifies that AI rephrasing output did not alter any scheme or condition status.
 */
export function verifyStatusesUnchanged(engineMatched, phrasedResults) {
  if (!Array.isArray(engineMatched) || !Array.isArray(phrasedResults)) {
    return false;
  }
  if (engineMatched.length !== phrasedResults.length) {
    return false;
  }

  for (let i = 0; i < engineMatched.length; i += 1) {
    const expected = engineMatched[i];
    const actual = phrasedResults[i];
    if (!actual || actual.scheme_id !== expected.scheme_id) return false;
    if (actual.status !== expected.status) return false;

    if (Array.isArray(actual.conditions)) {
      if (actual.conditions.length !== expected.conditions.length) return false;
      for (let j = 0; j < expected.conditions.length; j += 1) {
        if (actual.conditions[j]?.status !== expected.conditions[j].status) {
          return false;
        }
      }
    }
  }
  return true;
}

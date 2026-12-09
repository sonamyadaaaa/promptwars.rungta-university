/**
 * Strict server-side schema validator.
 * Sources: Doc 03 §7 & §11.1 (NFR-SEC-05), Doc 04 §7.1, Hard Rule 8.
 * Rejects any unknown fields and validates types, enums, lengths, and exact values.
 */

function isPlainObject(val) {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function validateField(name, value, rule) {
  if (value === undefined || value === null) {
    if (rule.required) {
      return { ok: false, reason: `missing_required:${name}` };
    }
    return { ok: true, value: undefined };
  }

  if (rule.type === "string") {
    if (typeof value !== "string") {
      return { ok: false, reason: `invalid_type:${name}` };
    }
    const trimmed = rule.trim ? value.trim() : value;
    if (rule.minLength !== undefined && trimmed.length < rule.minLength) {
      return { ok: false, reason: `too_short:${name}` };
    }
    if (rule.maxLength !== undefined && trimmed.length > rule.maxLength) {
      return { ok: false, reason: `too_long:${name}` };
    }
    if (rule.pattern && !rule.pattern.test(trimmed)) {
      return { ok: false, reason: `invalid_format:${name}` };
    }
    if (rule.enum && !rule.enum.includes(trimmed)) {
      return { ok: false, reason: `invalid_enum:${name}` };
    }
    if (rule.exactValue !== undefined && trimmed !== rule.exactValue) {
      return { ok: false, reason: `invalid_exact:${name}` };
    }
    return { ok: true, value: trimmed };
  }

  if (rule.type === "boolean") {
    if (typeof value !== "boolean") {
      return { ok: false, reason: `invalid_type:${name}` };
    }
    if (rule.exactValue !== undefined && value !== rule.exactValue) {
      return { ok: false, reason: `invalid_exact:${name}` };
    }
    return { ok: true, value };
  }

  if (rule.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false, reason: `invalid_type:${name}` };
    }
    if (rule.integer && !Number.isInteger(value)) {
      return { ok: false, reason: `expected_integer:${name}` };
    }
    if (rule.min !== undefined && value < rule.min) {
      return { ok: false, reason: `too_small:${name}` };
    }
    if (rule.max !== undefined && value > rule.max) {
      return { ok: false, reason: `too_large:${name}` };
    }
    return { ok: true, value };
  }

  if (rule.type === "object") {
    const nested = validateObject(value, { fields: rule.fields || {} });
    if (!nested.ok) {
      return { ok: false, reason: `${name}.${nested.reason}` };
    }
    return { ok: true, value: nested.data };
  }

  if (Array.isArray(rule.oneOf)) {
    for (const option of rule.oneOf) {
      const attempt = validateField(name, value, option);
      if (attempt.ok) {
        return attempt;
      }
    }
    return { ok: false, reason: `invalid_union:${name}` };
  }

  return { ok: false, reason: `unsupported_schema:${name}` };
}

/**
 * Validate an input object against a strict schema `{ fields: { ... } }`.
 * Unknown keys are always rejected (Doc 04 §7.1).
 */
export function validateObject(input, schema) {
  if (!isPlainObject(input)) {
    return { ok: false, code: "VALIDATION_ERROR", reason: "expected_object" };
  }

  const allowedKeys = Object.keys(schema.fields || {});
  for (const key of Object.keys(input)) {
    if (!allowedKeys.includes(key)) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        reason: `unknown_field:${key}`,
      };
    }
  }

  const parsed = {};
  for (const key of allowedKeys) {
    const res = validateField(key, input[key], schema.fields[key]);
    if (!res.ok) {
      return { ok: false, code: "VALIDATION_ERROR", reason: res.reason };
    }
    if (res.value !== undefined) {
      parsed[key] = res.value;
    }
  }

  return { ok: true, data: parsed };
}

/**
 * Validate URLSearchParams against a strict schema, rejecting unknown query keys.
 */
export function validateQueryParams(searchParams, schema) {
  const obj = {};
  for (const [k, v] of searchParams.entries()) {
    obj[k] = v;
  }
  return validateObject(obj, schema);
}

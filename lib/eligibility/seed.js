import fs from "node:fs";
import path from "node:path";
import { ALLOWED_FIELDS, ALLOWED_OPERATORS } from "./engine.js";

/**
 * Scheme Dataset Validator & Seeder
 * Sources: Doc 03 (SRS) §13, Doc 04 §8.3, Hard Rule 9.
 *
 * Refuses to load any non-sample record lacking valid source_url, source_name,
 * last_verified_at, and reviewer.
 */

function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

function isValidIsoDate(val) {
  if (typeof val !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return false;
  }
  const date = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(val);
}

function isValidHttpsUrl(val) {
  if (!isNonEmptyString(val)) return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" && parsed.hostname !== "example.invalid";
  } catch {
    return false;
  }
}

/**
 * Validate one scheme record. Returns { ok: boolean, errors: string[] }.
 */
export function validateSchemeRecord(record) {
  const errors = [];
  if (!record || typeof record !== "object") {
    return { ok: false, errors: ["Record must be an object"] };
  }

  const idLabel = record.id || "<unknown>";

  if (!isNonEmptyString(record.id)) {
    errors.push(`${idLabel}: missing id`);
  }
  if (!isNonEmptyString(record.name_en)) {
    errors.push(`${idLabel}: missing name_en`);
  }
  if (!isNonEmptyString(record.name_hi)) {
    errors.push(`${idLabel}: missing name_hi`);
  }
  if (!isNonEmptyString(record.benefit_text)) {
    errors.push(`${idLabel}: missing benefit_text`);
  }
  if (!isNonEmptyString(record.category)) {
    errors.push(`${idLabel}: missing category`);
  }
  if (!isNonEmptyString(record.state)) {
    errors.push(`${idLabel}: missing state`);
  }

  // Provenance requirements (Hard Rule 9 & SRS §13)
  const isSample = record.sample === true;
  if (!isSample) {
    if (!isNonEmptyString(record.source_name)) {
      errors.push(`${idLabel}: non-sample record missing source_name`);
    }
    if (!isValidHttpsUrl(record.source_url)) {
      errors.push(
        `${idLabel}: non-sample record requires a valid https source_url`
      );
    }
    if (!isValidIsoDate(record.last_verified_at)) {
      errors.push(
        `${idLabel}: non-sample record requires last_verified_at (YYYY-MM-DD)`
      );
    }
    if (
      !isNonEmptyString(record.reviewer) ||
      record.reviewer.trim().toUpperCase().includes("TODO")
    ) {
      errors.push(`${idLabel}: non-sample record missing verified reviewer`);
    }
  } else {
    // Even sample records must carry template provenance placeholders
    if (!isNonEmptyString(record.source_name)) {
      errors.push(`${idLabel}: missing source_name`);
    }
    if (!isNonEmptyString(record.source_url)) {
      errors.push(`${idLabel}: missing source_url`);
    }
    if (!isValidIsoDate(record.last_verified_at)) {
      errors.push(`${idLabel}: missing valid last_verified_at (YYYY-MM-DD)`);
    }
    if (!isNonEmptyString(record.reviewer)) {
      errors.push(`${idLabel}: missing reviewer`);
    }
  }

  // Rules validation
  if (!Array.isArray(record.rules) || record.rules.length === 0) {
    errors.push(`${idLabel}: rules must be a non-empty array`);
  } else {
    record.rules.forEach((rule, idx) => {
      if (!rule || typeof rule !== "object") {
        errors.push(`${idLabel}.rules[${idx}]: rule must be an object`);
        return;
      }
      if (!ALLOWED_FIELDS.includes(rule.field)) {
        errors.push(`${idLabel}.rules[${idx}]: invalid field '${rule.field}'`);
      }
      if (!ALLOWED_OPERATORS.includes(rule.operator)) {
        errors.push(
          `${idLabel}.rules[${idx}]: invalid operator '${rule.operator}'`
        );
      }
      if (rule.operator === "in" && !Array.isArray(rule.value)) {
        errors.push(`${idLabel}.rules[${idx}]: 'in' operator requires array`);
      }
      if (
        rule.operator === "between" &&
        (!Array.isArray(rule.value) ||
          rule.value.length !== 2 ||
          typeof rule.value[0] !== "number" ||
          typeof rule.value[1] !== "number" ||
          rule.value[0] > rule.value[1])
      ) {
        errors.push(
          `${idLabel}.rules[${idx}]: 'between' operator requires [min, max] numbers with min <= max`
        );
      }
    });
  }

  // Documents validation
  if (!Array.isArray(record.documents)) {
    errors.push(`${idLabel}: documents must be an array`);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Validate an entire schemes dataset. Throws if any record fails validation.
 */
export function validateSchemesDataset(dataset) {
  const list = Array.isArray(dataset) ? dataset : dataset?.schemes;
  if (!Array.isArray(list)) {
    throw new Error("Schemes dataset must contain a 'schemes' array");
  }

  const allErrors = [];
  for (const record of list) {
    const res = validateSchemeRecord(record);
    if (!res.ok) {
      allErrors.push(...res.errors);
    }
  }

  if (allErrors.length > 0) {
    throw new Error(
      `Scheme seed validation failed:\n- ${allErrors.join("\n- ")}`
    );
  }

  return list;
}

/**
 * Load, validate, and optionally seed schemes into Supabase.
 * Refuses immediately if any non-sample record lacks source_url, source_name,
 * last_verified_at, or reviewer.
 */
export async function seedSchemes({
  filePath = path.resolve(process.cwd(), "data/schemes.json"),
  dataset = null,
  client = null,
  includeSamples = false,
  dryRun = false,
} = {}) {
  const raw =
    dataset ||
    JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
  const validated = validateSchemesDataset(raw);

  const recordsToLoad = includeSamples
    ? validated
    : validated.filter((item) => item.sample !== true);

  if (dryRun || !client) {
    return {
      validatedCount: validated.length,
      loadedCount: recordsToLoad.length,
      skippedSamples: validated.length - recordsToLoad.length,
      dryRun: true,
    };
  }

  for (const scheme of recordsToLoad) {
    const { data: upserted, error: schemeErr } = await client
      .from("schemes")
      .upsert(
        {
          slug: scheme.id,
          name_en: scheme.name_en,
          name_hi: scheme.name_hi,
          name_cg: scheme.name_cg || null,
          description_en: scheme.description_en || null,
          description_hi: scheme.description_hi || null,
          description_cg: scheme.description_cg || null,
          benefit_text: scheme.benefit_text,
          benefit_amount_estimate: scheme.benefit_amount_estimate ?? null,
          category: scheme.category,
          state: scheme.state,
          apply_link: scheme.apply_link || null,
          source_name: scheme.source_name,
          source_url: scheme.source_url,
          last_verified_at: scheme.last_verified_at,
          active: scheme.active !== false,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (schemeErr || !upserted) {
      throw new Error(
        `Failed to upsert scheme '${scheme.id}': ${schemeErr?.message || "unknown error"}`
      );
    }

    const schemeUuid = upserted.id;

    const { error: delRulesErr } = await client
      .from("scheme_rules")
      .delete()
      .eq("scheme_id", schemeUuid);
    if (delRulesErr) {
      throw new Error(
        `Failed to clear rules for '${scheme.id}': ${delRulesErr.message}`
      );
    }

    const ruleRows = scheme.rules.map((r) => ({
      scheme_id: schemeUuid,
      field: r.field,
      operator: r.operator,
      value: r.value,
      required: r.required !== false,
      note: r.note || null,
    }));

    const { error: insRulesErr } = await client
      .from("scheme_rules")
      .insert(ruleRows);
    if (insRulesErr) {
      throw new Error(
        `Failed to insert rules for '${scheme.id}': ${insRulesErr.message}`
      );
    }

    const { error: delDocsErr } = await client
      .from("scheme_documents")
      .delete()
      .eq("scheme_id", schemeUuid);
    if (delDocsErr) {
      throw new Error(
        `Failed to clear documents for '${scheme.id}': ${delDocsErr.message}`
      );
    }

    if (scheme.documents.length > 0) {
      const docRows = scheme.documents.map((d) => ({
        scheme_id: schemeUuid,
        document_name_en: d.document_name_en,
        document_name_hi: d.document_name_hi,
        mandatory: d.mandatory !== false,
      }));
      const { error: insDocsErr } = await client
        .from("scheme_documents")
        .insert(docRows);
      if (insDocsErr) {
        throw new Error(
          `Failed to insert documents for '${scheme.id}': ${insDocsErr.message}`
        );
      }
    }
  }

  return {
    validatedCount: validated.length,
    loadedCount: recordsToLoad.length,
    skippedSamples: validated.length - recordsToLoad.length,
    dryRun: false,
  };
}

/**
 * Document Gap Detector & Cross-Document Consistency Checker
 * Sources: Doc 03 (SRS) FR-039, FR-040; Doc 04 §11.
 *
 * Pure function comparing confirmed scanned documents against required scheme_documents:
 * - have: required documents matched by a confirmed scanned document
 * - missing: required documents not yet scanned/confirmed
 * - check: inconsistencies (e.g. different name or date of birth) across two confirmed documents
 */

const DOC_TYPE_SYNONYMS = {
  identity_card: [
    "identity",
    "identity proof",
    "id",
    "id proof",
    "aadhaar",
    "voter",
    "पहचान",
    "आधार",
  ],
  income_certificate: [
    "income",
    "income certificate",
    "income proof",
    "आय",
    "आय प्रमाण",
  ],
  age_proof: [
    "age",
    "age proof",
    "birth",
    "birth certificate",
    "उम्र",
    "जन्म",
  ],
  bank_passbook: [
    "bank",
    "passbook",
    "bank passbook",
    "बैंक",
    "पासबुक",
  ],
  ration_card: ["ration", "ration card", "राशन"],
  residence_certificate: [
    "residence",
    "domicile",
    "address",
    "निवास",
    "मूल निवास",
  ],
};

function normalizeDocString(val) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function resolveCanonicalDocType(rawName) {
  const norm = normalizeDocString(rawName);
  if (!norm) return "other";
  for (const [canonical, synonyms] of Object.entries(DOC_TYPE_SYNONYMS)) {
    if (normalizeDocString(canonical) === norm) return canonical;
    if (synonyms.some((syn) => norm.includes(normalizeDocString(syn)))) {
      return canonical;
    }
  }
  return norm;
}

function normalizeName(val) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeDob(val) {
  const raw = String(val || "").trim();
  if (!raw) return "";
  // Support YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY
  const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  const ymd = raw.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    const [, yyyy, mm, dd] = ymd;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  return raw.toLowerCase();
}

/**
 * Compare confirmed scanned documents with required scheme documents (FR-039, FR-040).
 */
export function detectDocumentGaps({
  confirmedDocuments = [],
  requiredDocuments = [],
} = {}) {
  const confirmedCanonicals = new Set(
    (confirmedDocuments || []).map((d) =>
      resolveCanonicalDocType(d.doc_type || d.document_name_en || "")
    )
  );

  const have = [];
  const missing = [];

  for (const req of requiredDocuments || []) {
    const reqNameEn = req.document_name_en || req.name || "";
    const reqNameHi = req.document_name_hi || reqNameEn;
    const reqCanonical = resolveCanonicalDocType(
      req.doc_type || `${reqNameEn} ${reqNameHi}`
    );

    if (confirmedCanonicals.has(reqCanonical)) {
      have.push({ ...req, canonical: reqCanonical });
    } else {
      missing.push({ ...req, canonical: reqCanonical });
    }
  }

  const check = [];
  const docsWithNames = (confirmedDocuments || [])
    .map((d) => ({
      doc_type: d.doc_type,
      raw: d.fields?.name || "",
      norm: normalizeName(d.fields?.name),
    }))
    .filter((item) => item.norm.length > 0);

  const uniqueNames = new Set(docsWithNames.map((d) => d.norm));
  if (uniqueNames.size > 1) {
    check.push({
      field: "name",
      messageKey: "s08_mismatch_name",
      values: docsWithNames.map((d) => ({
        doc_type: d.doc_type,
        value: d.raw,
      })),
    });
  }

  const docsWithDobs = (confirmedDocuments || [])
    .map((d) => ({
      doc_type: d.doc_type,
      raw: d.fields?.dob || "",
      norm: normalizeDob(d.fields?.dob),
    }))
    .filter((item) => item.norm.length > 0);

  const uniqueDobs = new Set(docsWithDobs.map((d) => d.norm));
  if (uniqueDobs.size > 1) {
    check.push({
      field: "dob",
      messageKey: "s08_mismatch_dob",
      values: docsWithDobs.map((d) => ({
        doc_type: d.doc_type,
        value: d.raw,
      })),
    });
  }

  return { have, missing, check };
}

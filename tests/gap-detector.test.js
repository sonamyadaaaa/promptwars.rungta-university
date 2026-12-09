import { describe, it, expect } from "vitest";
import { detectDocumentGaps } from "@/lib/eligibility/gap-detector";
import {
  FICTIONAL_CONFIRMED_DOCS_MATCHING,
  FICTIONAL_CONFIRMED_DOCS_MISMATCHED,
  FICTIONAL_REQUIRED_DOCUMENTS,
} from "./fixtures/sample-documents";

describe("Document Gap Detector (FR-039, FR-040)", () => {
  it("reports 2 have and 2 missing when 2 of 4 required documents are scanned (FR-039)", () => {
    const res = detectDocumentGaps({
      confirmedDocuments: FICTIONAL_CONFIRMED_DOCS_MATCHING,
      requiredDocuments: FICTIONAL_REQUIRED_DOCUMENTS,
    });

    expect(res.have.length).toBe(2);
    expect(res.have.map((d) => d.canonical)).toEqual([
      "identity_card",
      "income_certificate",
    ]);
    expect(res.missing.length).toBe(2);
    expect(res.missing.map((d) => d.canonical)).toEqual([
      "age_proof",
      "bank_passbook",
    ]);
    // Equivalent DOB formats (1958-05-14 vs 14/05/1958) must not trigger false mismatch
    expect(res.check).toEqual([]);
  });

  it("flags mismatched name and DOB across two documents in check list (FR-040)", () => {
    const res = detectDocumentGaps({
      confirmedDocuments: FICTIONAL_CONFIRMED_DOCS_MISMATCHED,
      requiredDocuments: FICTIONAL_REQUIRED_DOCUMENTS,
    });

    expect(res.check.length).toBe(2);
    expect(res.check.map((c) => c.field)).toEqual(["name", "dob"]);
    expect(res.check[0].messageKey).toBe("s08_mismatch_name");
    expect(res.check[1].messageKey).toBe("s08_mismatch_dob");
  });
});

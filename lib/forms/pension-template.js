/**
 * Guided Pension Application Preparation Template
 * Sources: Doc 01 S11 & S14, Doc 03 (SRS) FR-060 to FR-065.
 * Never submits externally; masks Aadhaar and Bank Account to last 4 digits.
 */

import { validateByRuleId } from "./validators.js";

export const PENSION_FORM_TEMPLATE = {
  id: "pension_prep_v1",
  titleKey: "s11_form_title",
  source_name: "NSAP / State Pension Preparation Template",
  source_url: "https://nsap.nic.in/",
  last_verified_at: "2026-12-01",
  fields: [
    {
      name: "applicant_name",
      labelKey: "s11_q_name",
      helpKey: "s11_help_name",
      validatorId: "VAL-11",
      inputType: "text",
    },
    {
      name: "dob",
      labelKey: "s11_q_dob",
      helpKey: "s11_help_dob",
      validatorId: "VAL-06",
      inputType: "text",
      placeholder: "YYYY-MM-DD",
    },
    {
      name: "age",
      labelKey: "s11_q_age",
      helpKey: "s11_help_age",
      validatorId: "VAL-01",
      inputType: "numeric",
    },
    {
      name: "phone",
      labelKey: "s11_q_phone",
      helpKey: "s11_help_phone",
      validatorId: "VAL-02",
      inputType: "numeric",
    },
    {
      name: "aadhaar",
      labelKey: "s11_q_aadhaar",
      helpKey: "s11_help_aadhaar",
      validatorId: "VAL-03",
      inputType: "numeric",
      sensitiveNoteKey: "s11_aadhaar_never_saved_note",
    },
    {
      name: "bank_ifsc",
      labelKey: "s11_q_ifsc",
      helpKey: "s11_help_ifsc",
      validatorId: "VAL-04",
      inputType: "text",
    },
    {
      name: "bank_account",
      labelKey: "s11_q_account",
      helpKey: "s11_help_account",
      validatorId: "VAL-05",
      inputType: "numeric",
      sensitiveNoteKey: "s11_bank_never_saved_note",
    },
    {
      name: "pin_code",
      labelKey: "s11_q_pincode",
      helpKey: "s11_help_pincode",
      validatorId: "VAL-07",
      inputType: "numeric",
    },
    {
      name: "annual_income",
      labelKey: "s11_q_income",
      helpKey: "s11_help_income",
      validatorId: "VAL-08",
      inputType: "numeric",
    },
  ],
  checklistKeys: [
    "s14_doc_1",
    "s14_doc_2",
    "s14_doc_3",
    "s14_doc_4",
  ],
  counterScriptKeys: [
    "s14_counter_line_1",
    "s14_counter_line_2",
  ],
};

/**
 * Validate and mask all answers for PENSION_FORM_TEMPLATE.
 */
export function validateAllFormAnswers(answers = {}) {
  const masked = {};
  const errors = {};

  for (const field of PENSION_FORM_TEMPLATE.fields) {
    const res = validateByRuleId(field.validatorId, answers[field.name]);
    if (!res.ok) {
      errors[field.name] = res.errorKey;
    } else {
      masked[field.name] = res.maskedValue;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    maskedAnswers: masked,
    errors,
  };
}

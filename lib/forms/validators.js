/**
 * Shared Form & Field Validators (VAL-01 to VAL-11)
 * Source: Doc 03 (SRS) Section 7, Hard Rule 3 & 8.
 * Runs identically on both client (S11) and server (POST /api/form-assist).
 */

import { maskAadhaarInText } from "../mask.js";

export function validateAge(val) {
  const str = String(val ?? "").trim();
  if (!/^\d+$/.test(str)) {
    return { ok: false, errorKey: "val_err_age" };
  }
  const num = Number.parseInt(str, 10);
  if (num < 0 || num > 120) {
    return { ok: false, errorKey: "val_err_age" };
  }
  return { ok: true, value: num, maskedValue: String(num) };
}

export function validatePhone(val) {
  const digits = String(val ?? "").replace(/[\s-]/g, "").trim();
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { ok: false, errorKey: "val_err_phone" };
  }
  return { ok: true, value: digits, maskedValue: digits };
}

/**
 * VAL-03: Aadhaar 12 digits (spaces allowed); NEVER stored or returned in full.
 */
export function validateAadhaar(val) {
  const raw = String(val ?? "").trim();
  // Allow already-masked display value ("XXXX XXXX 1234") on re-submit/edit
  if (/^X{4}\sX{4}\s\d{4}$/.test(raw)) {
    return { ok: true, value: raw, maskedValue: raw };
  }
  const digits = raw.replace(/\s+/g, "");
  if (!/^\d{12}$/.test(digits)) {
    return { ok: false, errorKey: "val_err_aadhaar" };
  }
  const masked = maskAadhaarInText(digits);
  return { ok: true, value: masked, maskedValue: masked };
}

export function validateIfsc(val) {
  const upper = String(val ?? "").trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(upper)) {
    return { ok: false, errorKey: "val_err_ifsc" };
  }
  return { ok: true, value: upper, maskedValue: upper };
}

/**
 * VAL-05: Bank account 9 to 18 digits; masked on display/sheet (Hard Rule 3).
 */
export function validateBankAccount(val) {
  const raw = String(val ?? "").trim();
  if (/^X+\d{4}$/.test(raw)) {
    return { ok: true, value: raw, maskedValue: raw };
  }
  const digits = raw.replace(/[\s-]/g, "");
  if (!/^\d{9,18}$/.test(digits)) {
    return { ok: false, errorKey: "val_err_bank_account" };
  }
  const last4 = digits.slice(-4);
  const masked = `${"X".repeat(digits.length - 4)}${last4}`;
  return { ok: true, value: masked, maskedValue: masked };
}

export function validateDate(val, { allowFuture = false } = {}) {
  const raw = String(val ?? "").trim();
  let yyyy;
  let mm;
  let dd;

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dmyMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (isoMatch) {
    [, yyyy, mm, dd] = isoMatch;
  } else if (dmyMatch) {
    [, dd, mm, yyyy] = dmyMatch;
  } else {
    return { ok: false, errorKey: "val_err_date" };
  }

  const yNum = Number.parseInt(yyyy, 10);
  const mNum = Number.parseInt(mm, 10);
  const dNum = Number.parseInt(dd, 10);

  const date = new Date(Date.UTC(yNum, mNum - 1, dNum));
  const validCalendar =
    date.getUTCFullYear() === yNum &&
    date.getUTCMonth() === mNum - 1 &&
    date.getUTCDate() === dNum;

  if (!validCalendar) {
    return { ok: false, errorKey: "val_err_date" };
  }

  if (!allowFuture) {
    const today = new Date();
    const todayUtc = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate()
    );
    if (date.getTime() > todayUtc) {
      return { ok: false, errorKey: "val_err_date" };
    }
  }

  const normalized = `${yyyy}-${mm}-${dd}`;
  return { ok: true, value: normalized, maskedValue: normalized };
}

export function validatePinCode(val) {
  const digits = String(val ?? "").trim();
  if (!/^\d{6}$/.test(digits)) {
    return { ok: false, errorKey: "val_err_pincode" };
  }
  return { ok: true, value: digits, maskedValue: digits };
}

const VALID_INCOME_BANDS = new Set([
  "below_1_lakh",
  "1_to_2_lakh",
  "2_to_5_lakh",
  "above_5_lakh",
]);

export function validateIncome(val) {
  const str = String(val ?? "").trim();
  if (!str) {
    return { ok: false, errorKey: "val_err_income" };
  }
  if (VALID_INCOME_BANDS.has(str)) {
    return { ok: true, value: str, maskedValue: str };
  }
  if (/^\d+(\.\d{1,2})?$/.test(str)) {
    const num = Number(str);
    if (Number.isFinite(num) && num >= 0) {
      return { ok: true, value: num, maskedValue: `₹ ${num}` };
    }
  }
  return { ok: false, errorKey: "val_err_income" };
}

export function validateFileMeta(file) {
  if (!file || typeof file !== "object") {
    return { ok: false, errorKey: "s07_err_file_type" };
  }
  const allowed = ["image/jpeg", "image/png", "application/pdf"];
  if (!allowed.includes(String(file.type || "").toLowerCase())) {
    return { ok: false, errorKey: "s07_err_file_type" };
  }
  if (typeof file.size !== "number" || file.size <= 0 || file.size > 10 * 1024 * 1024) {
    return { ok: false, errorKey: "s07_err_file_size" };
  }
  return { ok: true, value: file, maskedValue: file.name || "" };
}

export function validateMessageText(val) {
  const str = String(val ?? "").trim();
  if (str.length < 1 || str.length > 2000) {
    return { ok: false, errorKey: "val_err_message" };
  }
  return { ok: true, value: str, maskedValue: maskAadhaarInText(str) };
}

export function validateName(val) {
  const str = String(val ?? "").trim();
  if (str.length < 1 || str.length > 100) {
    return { ok: false, errorKey: "val_err_name" };
  }
  // Letters and combining marks (Latin + Devanagari/Indic matras), spaces, dots, hyphens, apostrophes
  if (!/^[\p{L}\p{M}\s.'-]+$/u.test(str)) {
    return { ok: false, errorKey: "val_err_name" };
  }
  return { ok: true, value: str, maskedValue: str };
}

const VALIDATOR_MAP = {
  "VAL-01": validateAge,
  "VAL-02": validatePhone,
  "VAL-03": validateAadhaar,
  "VAL-04": validateIfsc,
  "VAL-05": validateBankAccount,
  "VAL-06": validateDate,
  "VAL-07": validatePinCode,
  "VAL-08": validateIncome,
  "VAL-09": validateFileMeta,
  "VAL-10": validateMessageText,
  "VAL-11": validateName,
};

export function validateByRuleId(ruleId, val, options = {}) {
  const fn = VALIDATOR_MAP[ruleId];
  if (!fn) {
    return { ok: false, errorKey: "err_invalid_input" };
  }
  return fn(val, options);
}

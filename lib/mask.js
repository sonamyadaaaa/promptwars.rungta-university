/**
 * Aadhaar & 12-Digit Number Masking Helper
 * Sources: Doc 03 (SRS) FR-037, DR-01; Doc 04 §6.1 & §6.4; Hard Rule 3.
 *
 * Never stores Aadhaar; masks first 8 digits, preserving only last 4 digits.
 */

const TWELVE_DIGIT_REGEX = /(?<!\d)(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})(?!\d)/g;

export function containsTwelveDigitNumber(text) {
  if (typeof text !== "string") return false;
  TWELVE_DIGIT_REGEX.lastIndex = 0;
  return TWELVE_DIGIT_REGEX.test(text);
}

/**
 * Mask first 8 digits of any 12-digit number in text -> "XXXX XXXX 1234".
 */
export function maskAadhaarInText(text) {
  if (typeof text !== "string") return "";
  return text.replace(TWELVE_DIGIT_REGEX, "XXXX XXXX $3");
}

/**
 * Mask any 12-digit numbers inside extracted document fields object.
 */
export function maskExtractedFields(fields) {
  if (!fields || typeof fields !== "object") return {};
  const out = {};
  for (const [key, val] of Object.entries(fields)) {
    if (typeof val === "string") {
      out[key] = maskAadhaarInText(val);
    } else if (val && typeof val === "object" && !Array.isArray(val)) {
      out[key] = maskExtractedFields(val);
    } else {
      out[key] = val;
    }
  }
  return out;
}

/**
 * Draw an opaque cover-up box on a canvas (image path privacy cover-up, FR-037).
 * `box` uses normalized 0..1 coordinates: { x, y, width, height }.
 */
export function applyCoverBoxToCanvas(canvas, box) {
  if (!canvas || !box) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rx = Math.max(0, Math.round((box.x ?? 0.1) * canvas.width));
  const ry = Math.max(0, Math.round((box.y ?? 0.6) * canvas.height));
  const rw = Math.max(20, Math.round((box.width ?? 0.8) * canvas.width));
  const rh = Math.max(20, Math.round((box.height ?? 0.18) * canvas.height));

  ctx.save();
  ctx.fillStyle = "#1A1A1A";
  ctx.fillRect(rx, ry, rw, rh);
  ctx.restore();
}

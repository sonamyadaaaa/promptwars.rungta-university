/**
 * Fictional Sample Document Fixtures (Tests Only)
 * No real Aadhaar numbers or real citizen data.
 */

export function makeSharpTestPixels(width = 360, height = 260) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      // High-contrast checkerboard text-like edges for sharp Laplacian variance
      const isDarkStripe = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0;
      const val = isDarkStripe ? 210 : 70;
      rgba[idx] = val;
      rgba[idx + 1] = val;
      rgba[idx + 2] = val;
      rgba[idx + 3] = 255;
    }
  }
  return { rgba, width, height };
}

export function makeBlurryTestPixels(width = 360, height = 260) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    // Uniform flat grey -> zero edge variance (blurry)
    rgba[idx] = 140;
    rgba[idx + 1] = 140;
    rgba[idx + 2] = 140;
    rgba[idx + 3] = 255;
  }
  return { rgba, width, height };
}

export function makeDarkTestPixels(width = 360, height = 260) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    rgba[idx] = 12;
    rgba[idx + 1] = 12;
    rgba[idx + 2] = 12;
    rgba[idx + 3] = 255;
  }
  return { rgba, width, height };
}

export function makeFakeJpegBytes(extraLength = 64) {
  const buf = new Uint8Array(4 + extraLength);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  return buf;
}

export function makeFakePngBytes(extraLength = 64) {
  const buf = new Uint8Array(8 + extraLength);
  buf[0] = 0x89;
  buf[1] = 0x50;
  buf[2] = 0x4e;
  buf[3] = 0x47;
  return buf;
}

export function makeFakePdfBytes() {
  return new TextEncoder().encode("%PDF-1.4\n% Sample fictional PDF\n");
}

export const FICTIONAL_REQUIRED_DOCUMENTS = [
  {
    doc_type: "identity_card",
    document_name_en: "Identity Proof",
    document_name_hi: "पहचान पत्र",
    mandatory: true,
  },
  {
    doc_type: "income_certificate",
    document_name_en: "Income Certificate",
    document_name_hi: "आय प्रमाण पत्र",
    mandatory: true,
  },
  {
    doc_type: "age_proof",
    document_name_en: "Age Proof",
    document_name_hi: "उम्र का प्रमाण",
    mandatory: true,
  },
  {
    doc_type: "bank_passbook",
    document_name_en: "Bank Passbook",
    document_name_hi: "बैंक पासबुक",
    mandatory: true,
  },
];

export const FICTIONAL_CONFIRMED_DOCS_MATCHING = [
  {
    doc_type: "identity_card",
    fields: {
      name: "रमकली देवी (सैंपल)",
      dob: "1958-05-14",
      id_number: "XXXX XXXX 7777",
    },
  },
  {
    doc_type: "income_certificate",
    fields: {
      name: "रमकली देवी (सैंपल)",
      dob: "14/05/1958", // equivalent date format -> no mismatch
      amount: "₹ 48,000",
    },
  },
];

export const FICTIONAL_CONFIRMED_DOCS_MISMATCHED = [
  {
    doc_type: "identity_card",
    fields: {
      name: "रमकली देवी",
      dob: "1958-05-14",
    },
  },
  {
    doc_type: "income_certificate",
    fields: {
      name: "रमकली बाई",
      dob: "1962-05-14",
    },
  },
];

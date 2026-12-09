import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import {
  analyzeImagePixels,
  MAX_RAW_FILE_BYTES,
  validateFileInput,
} from "@/lib/image";
import { maskAadhaarInText, maskExtractedFields } from "@/lib/mask";
import CameraCapture from "@/components/CameraCapture";
import DocumentResultView from "@/components/DocumentResultView";
import {
  makeBlurryTestPixels,
  makeDarkTestPixels,
  makeSharpTestPixels,
} from "./fixtures/sample-documents";

describe("Image Quality, File Validation & Aadhaar Masking (FR-031..FR-033, FR-037)", () => {
  it("detects blurry, dark, and small images with specific retake tips", () => {
    const blurry = makeBlurryTestPixels();
    expect(
      analyzeImagePixels(blurry.rgba, blurry.width, blurry.height)
    ).toMatchObject({
      ok: false,
      reason: "too_blurry",
      tipKey: "s07_tip_too_blurry",
    });

    const dark = makeDarkTestPixels();
    expect(analyzeImagePixels(dark.rgba, dark.width, dark.height)).toMatchObject({
      ok: false,
      reason: "too_dark",
      tipKey: "s07_tip_too_dark",
    });

    const small = makeSharpTestPixels(120, 100);
    expect(
      analyzeImagePixels(small.rgba, small.width, small.height)
    ).toMatchObject({
      ok: false,
      reason: "too_small",
      tipKey: "s07_tip_too_small",
    });

    const sharp = makeSharpTestPixels();
    expect(analyzeImagePixels(sharp.rgba, sharp.width, sharp.height).ok).toBe(
      true
    );
  });

  it("rejects unsupported file types and >10 MB raw files (VAL-09)", () => {
    expect(
      validateFileInput({ type: "application/x-msdownload", size: 500 })
    ).toMatchObject({
      ok: false,
      reason: "invalid_type",
    });
    expect(
      validateFileInput({ type: "image/jpeg", size: MAX_RAW_FILE_BYTES + 1 })
    ).toMatchObject({
      ok: false,
      reason: "too_large",
    });
    expect(validateFileInput({ type: "application/pdf", size: 4096 }).ok).toBe(
      true
    );
  });

  it("masks first 8 digits of 12-digit numbers in text and extracted fields", () => {
    expect(maskAadhaarInText("ID: 9999 8888 7777")).toBe(
      "ID: XXXX XXXX 7777"
    );
    const masked = maskExtractedFields({
      name: "रमकली देवी",
      id_number: "9999-8888-7777",
    });
    expect(masked.id_number).toBe("XXXX XXXX 7777");
  });
});

describe("S07 CameraCapture & S08 DocumentResultView UI (FR-030, FR-035, FR-038)", () => {
  it("renders file input with capture='environment' and gallery/PDF fallbacks", () => {
    render(
      <LanguageProvider>
        <CameraCapture onSubmitFile={vi.fn()} />
      </LanguageProvider>
    );

    const camInput = screen.getByLabelText("📷 फोटो लें");
    expect(camInput).toHaveAttribute("capture", "environment");
    expect(
      screen.getByRole("button", { name: "🖼️ गैलरी से चुनें" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "📄 PDF चुनें" })).toBeInTheDocument();
  });

  it("requires confirmation checkbox before Continue is enabled, masks 12-digit edits, and shows authenticity note", () => {
    const onConfirm = vi.fn();
    render(
      <LanguageProvider>
        <DocumentResultView
          scanResult={{
            doc_type: "income_certificate",
            confidence: "high",
            extracted_fields: {
              name: "रमकली देवी (सैंपल)",
              dob: "1958-05-14",
              id_number: "INC-2026-0042",
              date: "2026-11-10",
              amount: "₹ 48,000",
              address: "ग्राम सैंपल",
            },
            explanation_text: "यह एक आय प्रमाण पत्र लगता है।",
            next_steps: ["नीचे जानकारी जाँचें।"],
            made_by_ai: true,
          }}
          onConfirm={onConfirm}
          onScanAnother={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(
      screen.getByText("यह सिर्फ मदद है। कागज़ के असली होने की जाँच हम नहीं करते।")
    ).toBeInTheDocument();

    const continueBtn = screen.getByRole("button", { name: "सही है, आगे बढ़ें" });
    expect(continueBtn).toBeDisabled();

    const idInput = screen.getByLabelText(/नंबर/);
    fireEvent.change(idInput, { target: { value: "9999 8888 7777" } });
    expect(idInput).toHaveValue("XXXX XXXX 7777");

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "मैंने सारी जानकारी देख ली और सही की है",
      })
    );
    expect(continueBtn).toBeEnabled();

    fireEvent.click(continueBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0][0].fields.id_number).toBe("XXXX XXXX 7777");
  });
});

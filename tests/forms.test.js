import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import {
  validateAadhaar,
  validateAge,
  validateBankAccount,
  validateDate,
  validateFileMeta,
  validateIfsc,
  validateIncome,
  validateMessageText,
  validateName,
  validatePhone,
  validatePinCode,
} from "@/lib/forms/validators";
import { createFormAssistHandler, FORM_ASSIST_BODY_SCHEMA } from "@/lib/api/handlers";
import { withApiPipeline } from "@/lib/api/middleware";
import ReadyToGoSheet from "@/components/ReadyToGoSheet";
import FormHelpPage from "@/app/form-help/page";

describe("Form Validators VAL-01 to VAL-11 (SRS §7)", () => {
  it("validates VAL-01 Age (0..120)", () => {
    expect(validateAge(65).ok).toBe(true);
    expect(validateAge(0).ok).toBe(true);
    expect(validateAge(121).ok).toBe(false);
    expect(validateAge(-1).ok).toBe(false);
    expect(validateAge("65.5").ok).toBe(false);
  });

  it("validates VAL-02 Phone (10 digits starting 6-9)", () => {
    expect(validatePhone("9876543210").ok).toBe(true);
    expect(validatePhone("5876543210").ok).toBe(false);
    expect(validatePhone("98765").ok).toBe(false);
  });

  it("validates VAL-03 Aadhaar (12 digits) and masks first 8 digits", () => {
    const ok = validateAadhaar("1234 5678 9012");
    expect(ok.ok).toBe(true);
    expect(ok.maskedValue).toBe("XXXX XXXX 9012");
    expect(ok.value).toBe("XXXX XXXX 9012");
    expect(validateAadhaar("12345").ok).toBe(false);
  });

  it("validates VAL-04 IFSC", () => {
    expect(validateIfsc("sbin0001234")).toMatchObject({
      ok: true,
      value: "SBIN0001234",
    });
    expect(validateIfsc("SBIN1001234").ok).toBe(false);
  });

  it("validates VAL-05 Bank Account (9..18 digits) and masks", () => {
    const ok = validateBankAccount("123456789012");
    expect(ok.ok).toBe(true);
    expect(ok.maskedValue).toBe("XXXXXXXX9012");
    expect(validateBankAccount("12345").ok).toBe(false);
  });

  it("validates VAL-06 Date (past calendar dates only)", () => {
    expect(validateDate("1958-05-14").ok).toBe(true);
    expect(validateDate("14/05/1958").value).toBe("1958-05-14");
    expect(validateDate("2026-02-30").ok).toBe(false);
    expect(validateDate("2099-01-01").ok).toBe(false);
  });

  it("validates VAL-07 PIN code (6 digits)", () => {
    expect(validatePinCode("491001").ok).toBe(true);
    expect(validatePinCode("49100").ok).toBe(false);
  });

  it("validates VAL-08 Income, VAL-09 File, VAL-10 Message, VAL-11 Name", () => {
    expect(validateIncome("48000").ok).toBe(true);
    expect(validateIncome("below_1_lakh").ok).toBe(true);
    expect(validateIncome("-100").ok).toBe(false);

    expect(validateFileMeta({ type: "image/jpeg", size: 2048 }).ok).toBe(true);
    expect(validateFileMeta({ type: "text/plain", size: 2048 }).ok).toBe(false);

    expect(validateMessageText("Hello").ok).toBe(true);
    expect(validateMessageText("").ok).toBe(false);

    expect(validateName("रमकली देवी").ok).toBe(true);
    expect(validateName("Ramkali123").ok).toBe(false);
  });
});

describe("S11 Form Assistant, POST /api/form-assist & S14 Ready-to-Go Sheet Masking (FR-060..065)", () => {
  it("ReadyToGoSheet renders ONLY the last 4 Aadhaar digits even if raw 12 digits are passed", () => {
    render(
      <LanguageProvider>
        <ReadyToGoSheet
          sheetData={{
            answers: {
              applicant_name: "रमकली देवी",
              dob: "1958-05-14",
              age: "68",
              phone: "9876543210",
              aadhaar: "1234 5678 9012",
              bank_ifsc: "SBIN0001234",
              bank_account: "XXXXXXXX4321",
              pin_code: "491001",
              annual_income: "48000",
            },
          }}
        />
      </LanguageProvider>
    );

    expect(screen.getByText("XXXX XXXX 9012")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("1234 5678 9012");
    expect(document.body.textContent).not.toContain("123456789012");
    expect(
      screen.getByText(/हम आपका फॉर्म जमा नहीं करते/)
    ).toBeInTheDocument();
  });

  it("S11 shows one field per screen with 'यह क्या है?' explanation and validates before Next", () => {
    render(
      <LanguageProvider>
        <SessionProvider>
          <FormHelpPage />
        </SessionProvider>
      </LanguageProvider>
    );

    expect(screen.getByText("सवाल 1 / 9")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "यह क्या है?" }));
    expect(
      screen.getByText(/जो नाम आपके पहचान पत्र/)
    ).toBeInTheDocument();

    // Invalid empty submit shows friendly error
    fireEvent.click(screen.getByRole("button", { name: "आगे बढ़ें" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Valid name advances to question 2 / 9
    fireEvent.change(screen.getByLabelText("आवेदक का पूरा नाम लिखें"), {
      target: { value: "रमकली देवी" },
    });
    fireEvent.click(screen.getByRole("button", { name: "आगे बढ़ें" }));
    expect(screen.getByText("सवाल 2 / 9")).toBeInTheDocument();
  });

  it("POST /api/form-assist enforces confirmation tick and masks Aadhaar without external submission", async () => {
    const handler = withApiPipeline(createFormAssistHandler(), {
      route: "/api/form-assist",
      bodySchema: FORM_ASSIST_BODY_SCHEMA,
    });

    const validAnswers = {
      applicant_name: "रमकली देवी",
      dob: "1958-05-14",
      age: "68",
      phone: "9876543210",
      aadhaar: "1234 5678 9012",
      bank_ifsc: "SBIN0001234",
      bank_account: "123456789012",
      pin_code: "491001",
      annual_income: "48000",
    };

    const unconfirmed = await handler(
      new Request("http://localhost/api/form-assist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          template_id: "pension_prep_v1",
          action: "finalize_sheet",
          answers: validAnswers,
          confirmed: false,
        }),
      })
    );
    expect(unconfirmed.status).toBe(400);

    const okRes = await handler(
      new Request("http://localhost/api/form-assist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          template_id: "pension_prep_v1",
          action: "finalize_sheet",
          answers: validAnswers,
          confirmed: true,
        }),
      })
    );
    expect(okRes.status).toBe(200);
    const json = await okRes.json();
    expect(json.submitted_externally).toBe(false);
    expect(json.sheet_data.answers.aadhaar).toBe("XXXX XXXX 9012");
    expect(json.sheet_data.answers.bank_account).toBe("XXXXXXXX9012");
  });
});

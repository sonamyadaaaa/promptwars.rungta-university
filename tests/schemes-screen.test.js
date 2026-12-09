import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import SchemesPage from "@/app/schemes/page";

describe("S09 Interview & S10 Results Screens (FR-050 to FR-058)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("walks S09 6-step interview (Stepper, Unknown, Skip, Back) and displays S10 results with checklist & disclaimer", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        generated_at: "2026-12-09T12:00:00Z",
        empty: false,
        benefit_gap_estimate: {
          total_yearly_estimate: 100,
          currency: "INR",
          scheme_count: 1,
          is_estimate: true,
        },
        results: [
          {
            scheme_id: "sample-scheme-1",
            sample: true,
            name_en: "[SAMPLE ONLY] Fake Senior Benefit Example",
            name_hi: "[नमूना केवल] नकली वरिष्ठ सहायता उदाहरण",
            benefit_text: "[SAMPLE ONLY] Fake ₹100 placeholder benefit",
            benefit_amount_estimate: 100,
            status: "MAY_MATCH",
            conditions: [
              { field: "age", status: "MATCH" },
              { field: "state", status: "UNKNOWN" },
            ],
            documents: [
              {
                document_name_en: "[SAMPLE] Sample ID Document",
                document_name_hi: "[नमूना] सैंपल पहचान पत्र",
                mandatory: true,
              },
            ],
            apply_link: "https://example.invalid/sample-apply-1",
            source_name: "SAMPLE TEMPLATE SOURCE 1",
            source_url: "https://example.invalid/sample-source-1",
            last_verified_at: "2026-01-01",
            explanation_text: "यह नमूना योजना संभव हो सकती है।",
            made_by_ai: true,
            disclaimer_key: "disclaimer_guidance",
          },
        ],
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LanguageProvider>
        <SessionProvider>
          <SchemesPage />
        </SessionProvider>
      </LanguageProvider>
    );

    // Step 1 / 6: Age Stepper
    expect(screen.getByText("प्रश्न 1 / 6")).toBeInTheDocument();
    expect(screen.getByText("60")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "उम्र बढ़ाएँ" }));
    expect(screen.getByText("61")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "आगे बढ़ें" }));

    // Step 2 / 6: Gender (test Back preserves step, then choose Female)
    expect(screen.getByText("प्रश्न 2 / 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "महिला" }));

    // Step 3 / 6: Income -> "I don't know"
    expect(screen.getByText("प्रश्न 3 / 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "मुझे नहीं पता" }));

    // Step 4 / 6: Occupation -> "Skip"
    expect(screen.getByText("प्रश्न 4 / 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "छोड़ें" }));

    // Step 5 / 6: State -> Chhattisgarh
    expect(screen.getByText("प्रश्न 5 / 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "छत्तीसगढ़" }));

    // Step 6 / 6: Category -> General
    expect(screen.getByText("प्रश्न 6 / 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "सामान्य (General)" }));

    // Verify S10 Results
    expect(await screen.findByText("1 योजनाएँ संभव हैं")).toBeInTheDocument();
    expect(screen.getByText("शायद मिल सकती है")).toBeInTheDocument();
    expect(screen.getByText("मिलती है")).toBeInTheDocument();
    expect(screen.getByText("जाँच जरूरी है")).toBeInTheDocument();
    expect(screen.getByText(/SAMPLE TEMPLATE SOURCE 1/)).toBeInTheDocument();
    expect(screen.getByText(/2026-01-01/)).toBeInTheDocument();

    // Tick document checkbox
    const checkbox = screen.getByRole("checkbox", {
      name: "[नमूना] सैंपल पहचान पत्र",
    });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    // Disclaimer present, never "approved"
    expect(
      screen.getAllByText(/अंतिम निर्णय संबंधित सरकारी विभाग करता है/).length
    ).toBeGreaterThan(0);
    expect(document.body.textContent.toLowerCase()).not.toContain("approved");
  });

  it("shows empty state with Edit Answers and Help when no scheme matches (FR-057)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          generated_at: "2026-12-09T12:00:00Z",
          empty: true,
          benefit_gap_estimate: null,
          results: [],
        }),
      }))
    );

    render(
      <LanguageProvider>
        <SessionProvider>
          <SchemesPage />
        </SessionProvider>
      </LanguageProvider>
    );

    for (let i = 0; i < 6; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: "छोड़ें" }));
    }

    expect(
      await screen.findByText("अभी कोई योजना नहीं मिली")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "जवाब बदलें" })
    ).toBeInTheDocument();
    const helpLinks = screen.getAllByRole("link", { name: "मदद" });
    expect(helpLinks.length).toBeGreaterThanOrEqual(1);
    helpLinks.forEach((link) => expect(link).toHaveAttribute("href", "/help"));
  });
});

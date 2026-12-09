import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import helplinesConfig from "@/config/helplines.json";
import WelcomePage from "@/app/welcome/page";
import ConsentPage from "@/app/consent/page";
import PermissionsPrimerPage from "@/app/permissions/page";
import HelpPage from "@/app/help/page";
import OfflinePage from "@/app/offline/page";
import HomePage from "@/app/page";
import ScreenStates from "@/components/ScreenStates";
import { mockPush } from "./setup";

function renderWithProviders(ui) {
  return render(
    <LanguageProvider>
      <SessionProvider>{ui}</SessionProvider>
    </LanguageProvider>
  );
}

describe("Screens S01, S02, S03, S16, S19 (Doc 01 & Rule 10)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockPush.mockClear();
  });

  it("S01 Welcome enables Continue after choosing language and routes to /consent", () => {
    renderWithProviders(<WelcomePage />);
    const continueBtn = screen.getByRole("button", { name: "आगे बढ़ें" });
    expect(continueBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "हिंदी" }));
    expect(continueBtn).toBeEnabled();

    fireEvent.click(continueBtn);
    expect(mockPush).toHaveBeenCalledWith("/consent");
  });

  it("S02 Consent supports primary consent and guest mode, routing to Home (/) in <= 3 taps", () => {
    renderWithProviders(<ConsentPage />);
    expect(screen.getByText("आधार नंबर सेव नहीं करते")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "बिना सेव किए इस्तेमाल करें" })
    );
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("S03 Permissions primer offers Allow and Type-instead fallback + denied steps", () => {
    renderWithProviders(<PermissionsPrimerPage />);
    expect(
      screen.getByRole("link", { name: "नहीं, लिखकर पूछें" })
    ).toHaveAttribute("href", "/ask");

    fireEvent.click(
      screen.getByRole("button", { name: "अनुमति मना होने की स्थिति देखें" })
    );
    expect(
      screen.getByText("कोई बात नहीं, आप लिखकर भी पूछ सकते हैं")
    ).toBeInTheDocument();
  });

  it("S16 Help renders tel: buttons for all verified helplines from config/helplines.json", () => {
    renderWithProviders(<HelpPage />);
    for (const line of helplinesConfig.helplines) {
      const callLink = screen.getByRole("link", {
        name: new RegExp(line.number),
      });
      expect(callLink).toHaveAttribute("href", line.tel);
      expect(line.source_url).toMatch(/^https:\/\/.+\.(gov|nic)\.in/i);
    }
    const numbers = helplinesConfig.helplines.map((h) => h.number);
    expect(numbers).toEqual(
      expect.arrayContaining([
        "1930",
        "112",
        "14555",
        "14567",
        "181",
        "1800-111-555",
        "1967",
        "155261",
        "1800-180-1551",
        "1800-180-1111",
        "1947",
        "1800-233-1290",
      ])
    );
  });

  it("S19 Offline displays no-internet status, all helpline tel: buttons, and retry action", () => {
    renderWithProviders(<OfflinePage />);
    expect(screen.getByText("इंटरनेट नहीं है")).toBeInTheDocument();
    for (const line of helplinesConfig.helplines) {
      expect(
        screen.getByRole("link", { name: new RegExp(line.number) })
      ).toHaveAttribute("href", line.tel);
    }
    expect(
      screen.getByRole("button", { name: "फिर से कोशिश करें" })
    ).toBeInTheDocument();
  });

  it("S04 Home renders hero MicButton, 6 tiles, and BottomNav when onboarded", () => {
    window.localStorage.setItem("sahayak_language", "hi");
    window.sessionStorage.setItem(
      "sahayak_onboarding_mode",
      JSON.stringify({ mode: "guest", micPrimerSeen: true })
    );

    renderWithProviders(<HomePage />);
    expect(screen.getByRole("button", { name: "बोलिए" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "दस्तावेज़ स्कैन करें" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "योजनाएँ खोजें" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "फॉर्म भरने में मदद" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "मैसेज जाँचें" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "पोर्टल गाइड" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /मेरे कागज़/ })).toBeInTheDocument();
  });

  it("ScreenStates renders loading, empty, error, and low_confidence states", () => {
    const { rerender } = renderWithProviders(<ScreenStates status="loading" />);
    expect(screen.getByText("कृपया प्रतीक्षा करें…")).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <SessionProvider>
          <ScreenStates status="empty" />
        </SessionProvider>
      </LanguageProvider>
    );
    expect(screen.getByText("अभी यहाँ कुछ नहीं है")).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <SessionProvider>
          <ScreenStates status="error" />
        </SessionProvider>
      </LanguageProvider>
    );
    expect(screen.getByText("कुछ गड़बड़ हुई")).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <SessionProvider>
          <ScreenStates status="low_confidence" />
        </SessionProvider>
      </LanguageProvider>
    );
    expect(screen.getByText("मुझे पक्का पता नहीं")).toBeInTheDocument();
  });
});

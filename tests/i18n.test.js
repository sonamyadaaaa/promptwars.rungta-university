import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  hi,
  en,
  cg,
  t,
  LanguageProvider,
  useTranslation,
  LANGUAGE_STORAGE_KEY,
} from "@/lib/i18n";

describe("i18n dictionaries and t(key) helper (FR-001, FR-002, Rule 5)", () => {
  it("hi, en, and cg share the exact same key set", () => {
    const hiKeys = Object.keys(hi).sort();
    const enKeys = Object.keys(en).sort();
    const cgKeys = Object.keys(cg).sort();

    expect(enKeys).toEqual(hiKeys);
    expect(cgKeys).toEqual(hiKeys);
  });

  it("cg.json marks every entry as TODO-REVIEW with Hindi text", () => {
    for (const key of Object.keys(cg)) {
      const entry = cg[key];
      expect(entry).toHaveProperty("status", "TODO-REVIEW");
      expect(typeof entry.text).toBe("string");
      expect(entry.text.length).toBeGreaterThan(0);
      expect(t(key, "cg")).toBe(entry.text);
    }
  });

  it("defaults to Hindi and falls back cleanly on unknown keys", () => {
    expect(t("s01_greeting")).toBe(hi.s01_greeting);
    expect(t("s01_greeting", "en")).toBe(en.s01_greeting);
    expect(t("non_existent_key")).toBe("non_existent_key");
  });
});

function LanguageProbe() {
  const { lang, setLanguage, t: translate } = useTranslation();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="greeting">{translate("s01_greeting")}</span>
      <button onClick={() => setLanguage("en")}>to-en</button>
      <button onClick={() => setLanguage("cg")}>to-cg</button>
    </div>
  );
}

describe("LanguageProvider persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("uses Hindi by default and persists selection in localStorage", () => {
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByTestId("lang").textContent).toBe("hi");
    expect(screen.getByTestId("greeting").textContent).toBe(hi.s01_greeting);

    fireEvent.click(screen.getByText("to-en"));
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(screen.getByTestId("greeting").textContent).toBe(en.s01_greeting);
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
  });
});

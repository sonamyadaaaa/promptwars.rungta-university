import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  hi,
  en,
  cg,
  DICTIONARIES,
  SUPPORTED_LANGUAGES,
  t,
  LanguageProvider,
  useTranslation,
  LANGUAGE_STORAGE_KEY,
} from "@/lib/i18n";

describe("i18n dictionaries and t(key) helper (FR-001, FR-002, Rule 5)", () => {
  it("all 12 supported Indian languages share the exact same key set", () => {
    const hiKeys = Object.keys(hi).sort();
    expect(SUPPORTED_LANGUAGES).toEqual([
      "hi",
      "cg",
      "en",
      "ta",
      "kn",
      "bn",
      "mr",
      "te",
      "gu",
      "ml",
      "or",
      "pa",
    ]);

    for (const code of SUPPORTED_LANGUAGES) {
      const dict = DICTIONARIES[code];
      expect(Object.keys(dict).sort()).toEqual(hiKeys);
    }
  });

  it("cg.json and regional language packs wrap entries with TODO-REVIEW", () => {
    for (const code of SUPPORTED_LANGUAGES.filter(
      (c) => c !== "hi" && c !== "en"
    )) {
      const dict = DICTIONARIES[code];
      for (const key of Object.keys(dict)) {
        const entry = dict[key];
        expect(entry).toHaveProperty("status", "TODO-REVIEW");
        expect(typeof entry.text).toBe("string");
        expect(entry.text.length).toBeGreaterThan(0);
        expect(t(key, code)).toBe(entry.text);
      }
    }
  });

  it("defaults to Hindi and falls back cleanly on unknown keys", () => {
    expect(t("s01_greeting")).toBe(hi.s01_greeting);
    expect(t("s01_greeting", "en")).toBe(en.s01_greeting);
    expect(t("s01_greeting", "cg")).toBe(cg.s01_greeting.text);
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
      <button onClick={() => setLanguage("ta")}>to-ta</button>
      <button onClick={() => setLanguage("kn")}>to-kn</button>
      <button onClick={() => setLanguage("bn")}>to-bn</button>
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

    fireEvent.click(screen.getByText("to-ta"));
    expect(screen.getByTestId("lang").textContent).toBe("ta");
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("ta");
  });
});

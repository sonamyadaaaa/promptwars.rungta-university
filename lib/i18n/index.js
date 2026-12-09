"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import hi from "./hi.json";
import en from "./en.json";
import cg from "./cg.json";

// FR-001, FR-002, FR-003, R-VOICE-05:
// Hindi is default. Language preference (non-personal) is saved in localStorage.
export const SUPPORTED_LANGUAGES = ["hi", "cg", "en"];
export const DEFAULT_LANGUAGE = "hi";
export const LANGUAGE_STORAGE_KEY = "sahayak_language";

const DICTIONARIES = { hi, en, cg };

function unwrapEntry(entry) {
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object" && typeof entry.text === "string") {
    return entry.text;
  }
  return null;
}

/**
 * Translate a UI key for the given language (defaults to Hindi).
 * Supports both plain string maps (hi/en) and { text, status } objects (cg).
 */
export function t(key, lang = DEFAULT_LANGUAGE) {
  const safeLang = SUPPORTED_LANGUAGES.includes(lang) ? lang : DEFAULT_LANGUAGE;
  const dict = DICTIONARIES[safeLang] || DICTIONARIES[DEFAULT_LANGUAGE];
  const val = unwrapEntry(dict[key]);
  if (val !== null) return val;

  const fallback = unwrapEntry(DICTIONARIES[DEFAULT_LANGUAGE][key]);
  if (fallback !== null) return fallback;

  return key;
}

const LanguageContext = createContext({
  lang: DEFAULT_LANGUAGE,
  hasSavedLanguage: false,
  hydrated: false,
  setLanguage: () => {},
  t: (key) => t(key, DEFAULT_LANGUAGE),
});

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(DEFAULT_LANGUAGE);
  const [hasSavedLanguage, setHasSavedLanguage] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
        setLang(saved);
        setHasSavedLanguage(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang === "en" ? "en" : "hi";
    }
  }, [lang]);

  const setLanguage = (nextLang) => {
    const valid = SUPPORTED_LANGUAGES.includes(nextLang)
      ? nextLang
      : DEFAULT_LANGUAGE;
    setLang(valid);
    setHasSavedLanguage(true);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, valid);
    } catch {
      // Ignore storage errors
    }
  };

  const value = useMemo(
    () => ({
      lang,
      hasSavedLanguage,
      hydrated,
      setLanguage,
      t: (key) => t(key, lang),
    }),
    [lang, hasSavedLanguage, hydrated]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  return useContext(LanguageContext);
}

export { hi, en, cg };

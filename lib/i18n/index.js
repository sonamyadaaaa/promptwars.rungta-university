"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import hi from "./hi.json";
import en from "./en.json";
import cg from "./cg.json";
import ta from "./ta.json";
import kn from "./kn.json";
import bn from "./bn.json";
import mr from "./mr.json";
import te from "./te.json";
import gu from "./gu.json";
import ml from "./ml.json";
import orLang from "./or.json";
import pa from "./pa.json";

// FR-001, FR-002, FR-003, R-VOICE-05:
// Hindi is default. Language preference (non-personal) is saved in localStorage.
export const LANGUAGE_METADATA = [
  { code: "hi", labelKey: "lang_name_hi", beta: false },
  { code: "cg", labelKey: "lang_name_cg", beta: true },
  { code: "en", labelKey: "lang_name_en", beta: false },
  { code: "ta", labelKey: "lang_name_ta", beta: false },
  { code: "kn", labelKey: "lang_name_kn", beta: false },
  { code: "bn", labelKey: "lang_name_bn", beta: false },
  { code: "mr", labelKey: "lang_name_mr", beta: false },
  { code: "te", labelKey: "lang_name_te", beta: false },
  { code: "gu", labelKey: "lang_name_gu", beta: false },
  { code: "ml", labelKey: "lang_name_ml", beta: false },
  { code: "or", labelKey: "lang_name_or", beta: false },
  { code: "pa", labelKey: "lang_name_pa", beta: false },
];

export const SUPPORTED_LANGUAGES = LANGUAGE_METADATA.map((item) => item.code);
export const DEFAULT_LANGUAGE = "hi";
export const LANGUAGE_STORAGE_KEY = "sahayak_language";

const DICTIONARIES = {
  hi,
  en,
  cg,
  ta,
  kn,
  bn,
  mr,
  te,
  gu,
  ml,
  or: orLang,
  pa,
};

function unwrapEntry(entry) {
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object" && typeof entry.text === "string") {
    return entry.text;
  }
  return null;
}

/**
 * Translate a UI key for the given language (defaults to Hindi).
 * Supports both plain string maps (hi/en) and { text, status } objects.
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
      document.documentElement.lang = lang === "cg" ? "hi" : lang;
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

export { hi, en, cg, ta, kn, bn, mr, te, gu, ml, orLang as or, pa, DICTIONARIES };

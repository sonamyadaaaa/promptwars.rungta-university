"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CONTRAST_STORAGE_KEY = "sahayak_high_contrast";

const ContrastContext = createContext({
  highContrast: false,
  toggleContrast: () => {},
});

/**
 * High-contrast visual mode state provider.
 * Applies data-contrast="high" on <html> and persists preference in localStorage.
 */
export function ContrastProvider({ children }) {
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONTRAST_STORAGE_KEY);
      if (saved === "true") {
        setHighContrast(true);
        document.documentElement.dataset.contrast = "high";
      } else {
        document.documentElement.dataset.contrast = "normal";
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(CONTRAST_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (typeof document !== "undefined") {
        document.documentElement.dataset.contrast = next ? "high" : "normal";
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ highContrast, toggleContrast }),
    [highContrast, toggleContrast]
  );

  return (
    <ContrastContext.Provider value={value}>
      {children}
    </ContrastContext.Provider>
  );
}

export function useContrast() {
  return useContext(ContrastContext);
}

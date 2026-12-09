"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// FR-004, FR-005, FR-006, Doc 04 §6.2:
// Keep guest data in memory/session only; never store Aadhaar, OTP, PIN, or credentials.
const CONSENT_STORAGE_KEY = "sahayak_onboarding_mode";

const SessionContext = createContext({
  hydrated: false,
  onboardingComplete: false,
  guestMode: false,
  consentTimestamp: null,
  micPrimerSeen: false,
  audioUnlocked: false,
  acceptConsent: () => {},
  enterGuestMode: () => {},
  markMicPrimerSeen: () => {},
  unlockAudio: () => {},
  resetOnboarding: () => {},
});

export function SessionProvider({ children }) {
  const [hydrated, setHydrated] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [consentTimestamp, setConsentTimestamp] = useState(null);
  const [micPrimerSeen, setMicPrimerSeen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.mode === "agreed") {
          setOnboardingComplete(true);
          setGuestMode(false);
          setConsentTimestamp(parsed.timestamp || null);
        } else if (parsed && parsed.mode === "guest") {
          setOnboardingComplete(true);
          setGuestMode(true);
          setConsentTimestamp(null);
        }
        if (parsed && parsed.micPrimerSeen) {
          setMicPrimerSeen(true);
        }
      }
    } catch {
      // Ignore storage failures
    } finally {
      setHydrated(true);
    }
  }, []);

  const persistSession = useCallback((payload) => {
    try {
      window.sessionStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage failures
    }
  }, []);

  const acceptConsent = useCallback(() => {
    const ts = new Date().toISOString();
    setOnboardingComplete(true);
    setGuestMode(false);
    setConsentTimestamp(ts);
    persistSession({ mode: "agreed", timestamp: ts, micPrimerSeen });
  }, [micPrimerSeen, persistSession]);

  const enterGuestMode = useCallback(() => {
    setOnboardingComplete(true);
    setGuestMode(true);
    setConsentTimestamp(null);
    // Guest mode stores no consent/personal record (FR-005); session flag only keeps navigation smooth in-tab.
    persistSession({ mode: "guest", micPrimerSeen });
  }, [micPrimerSeen, persistSession]);

  const markMicPrimerSeen = useCallback(() => {
    setMicPrimerSeen(true);
    persistSession({
      mode: guestMode ? "guest" : onboardingComplete ? "agreed" : "none",
      timestamp: consentTimestamp,
      micPrimerSeen: true,
    });
  }, [consentTimestamp, guestMode, onboardingComplete, persistSession]);

  const unlockAudio = useCallback(() => {
    setAudioUnlocked(true);
  }, []);

  const resetOnboarding = useCallback(() => {
    setOnboardingComplete(false);
    setGuestMode(false);
    setConsentTimestamp(null);
    setMicPrimerSeen(false);
    try {
      window.sessionStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      hydrated,
      onboardingComplete,
      guestMode,
      consentTimestamp,
      micPrimerSeen,
      audioUnlocked,
      acceptConsent,
      enterGuestMode,
      markMicPrimerSeen,
      unlockAudio,
      resetOnboarding,
    }),
    [
      hydrated,
      onboardingComplete,
      guestMode,
      consentTimestamp,
      micPrimerSeen,
      audioUnlocked,
      acceptConsent,
      enterGuestMode,
      markMicPrimerSeen,
      unlockAudio,
      resetOnboarding,
    ]
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}

"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

const VISIT_COUNT_KEY = "sahayak_visit_count";

/**
 * PwaManager (T4.1, Doc 01 §13, Doc 04 §21)
 * - Registers /sw.js service worker
 * - Shows "Add to Home Screen" prompt after 2nd visit when browser fires beforeinstallprompt
 */
export default function PwaManager() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in restricted contexts
      });
    }

    let visits = 1;
    try {
      const prev = Number.parseInt(
        window.localStorage.getItem(VISIT_COUNT_KEY) || "0",
        10
      );
      visits = (Number.isFinite(prev) ? prev : 0) + 1;
      window.localStorage.setItem(VISIT_COUNT_KEY, String(visits));
    } catch {
      // Ignore storage errors
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (visits >= 2) {
        setShowInstallBanner(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (!showInstallBanner || !deferredPrompt) return null;

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // Ignore prompt errors
    }
    setDeferredPrompt(null);
    setShowInstallBanner(false);
  };

  return (
    <aside
      aria-label={t("pwa_install_title")}
      className="no-print border-b-2 border-primary bg-primary-light px-4 py-3"
    >
      <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-2">
        <p className="text-[1.125rem] font-semibold text-ink safe-wrap">
          {t("pwa_install_desc")}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className="sahayak-pressable inline-flex min-h-[3.5rem] items-center gap-2 rounded-button border-2 border-primary-dark bg-primary px-4 py-2 text-[1.125rem] font-semibold text-white"
          >
            <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("pwa_install_btn")}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowInstallBanner(false)}
            aria-label={t("btn_close")}
            className="sahayak-pressable inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center justify-center rounded-button border-2 border-border bg-surface text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import TopBar from "./TopBar";
import BottomNav from "./BottomNav";

/**
 * AppShell
 * Doc 01 §4.2 & §11, Doc 04 §6.1:
 * Provides TopBar, offline listener banner, BottomNav (mobile bottom / md left rail),
 * 720px centred content column, and guidance disclaimer.
 */
export default function AppShell({
  title,
  showBack = true,
  backHref = null,
  showHelp = true,
  showBottomNav = true,
  children,
}) {
  const { t } = useTranslation();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-button focus:border-2 focus:border-focus focus:bg-primary focus:px-4 focus:py-3 focus:text-[1.125rem] focus:font-bold focus:text-white"
      >
        {t("a11y_skip_to_content")}
      </a>
      <div className={showBottomNav ? "md:pl-52" : ""}>
        <TopBar
          title={title}
          showBack={showBack}
          backHref={backHref}
          showHelp={showHelp}
        />

        {isOffline ? (
          <div
            role="status"
            aria-live="polite"
            className="border-b-2 border-warning bg-warning-bg px-4 py-3"
          >
            <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[1.125rem] font-semibold text-ink safe-wrap">
                <WifiOff className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span>{t("offline_banner_text")}</span>
              </div>
              <Link
                href="/offline"
                className="inline-flex min-h-[3.5rem] items-center rounded-button border-2 border-warning bg-surface px-4 py-2 text-[1.125rem] font-semibold text-ink underline"
              >
                {t("offline_banner_link")}
              </Link>
            </div>
          </div>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className={`mx-auto w-full max-w-[720px] px-4 pt-5 sm:px-6 ${
            showBottomNav ? "pb-28 md:pb-10" : "pb-10"
          }`}
        >
          {children}

          <footer className="mt-8 border-t border-border pt-4">
            <p className="text-[1rem] leading-[1.5rem] text-ink-muted safe-wrap">
              {t("disclaimer_guidance")}
            </p>
          </footer>
        </main>
      </div>

      {showBottomNav ? <BottomNav /> : null}
    </div>
  );
}

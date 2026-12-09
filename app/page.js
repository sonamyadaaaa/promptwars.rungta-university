"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Gift,
  FileEdit,
  ShieldAlert,
  Compass,
  FolderOpen,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import AppShell from "@/components/AppShell";
import MicButton from "@/components/MicButton";
import SpeakButton from "@/components/SpeakButton";
import StatusCard from "@/components/StatusCard";
import Tile from "@/components/Tile";
import ScreenStates from "@/components/ScreenStates";
import { DhokraDivider } from "@/components/CraftMotifs";

const MIC_STATES = ["idle", "listening", "processing", "error"];

/**
 * S04. Home
 * Doc 01 S04, R-ACC-02, R-NAV-01:
 * Greeting + replay speaker, huge 120px hero MicButton (visual-only states),
 * and 2x3 grid of >=120px Tiles reaching every main feature in <=2 taps.
 */
export default function HomePage() {
  const router = useRouter();
  const { hasSavedLanguage, hydrated, t } = useTranslation();
  const {
    hydrated: sessionHydrated,
    onboardingComplete,
    guestMode,
    micPrimerSeen,
  } = useSession();

  const [micStateIndex, setMicStateIndex] = useState(0);
  const [screenStatus] = useState("ready");

  useEffect(() => {
    if (!hydrated || !sessionHydrated) return;
    if (!hasSavedLanguage && !onboardingComplete) {
      router.replace("/welcome");
    } else if (hasSavedLanguage && !onboardingComplete) {
      router.replace("/consent");
    }
  }, [
    hydrated,
    sessionHydrated,
    hasSavedLanguage,
    onboardingComplete,
    router,
  ]);

  const currentMicState = MIC_STATES[micStateIndex];

  const handleMicTap = () => {
    if (!micPrimerSeen) {
      router.push("/permissions");
      return;
    }
    router.push("/ask");
  };

  const micHintKey =
    currentMicState === "listening"
      ? "s04_mic_hint_listening"
      : currentMicState === "processing"
      ? "s04_mic_hint_processing"
      : currentMicState === "error"
      ? "s04_mic_hint_error"
      : "s04_mic_hint_idle";

  const tiles = [
    { href: "/scan", icon: Camera, label: t("tile_scan"), tone: "paddy" },
    { href: "/schemes", icon: Gift, label: t("tile_schemes"), tone: "haldi" },
    { href: "/form-help", icon: FileEdit, label: t("tile_form"), tone: "paddy" },
    { href: "/fraud-check", icon: ShieldAlert, label: t("tile_scam"), tone: "sindoor" },
    { href: "/portal-guide", icon: Compass, label: t("tile_guide"), tone: "paddy" },
    {
      href: "/papers",
      icon: FolderOpen,
      label: t("tile_papers"),
      badge: guestMode ? t("tile_guest_badge") : "",
      tone: "haldi",
    },
  ];

  const readyToRender =
    hydrated && sessionHydrated && onboardingComplete;

  return (
    <AppShell
      title={t("s04_title")}
      showBack={false}
      showHelp={true}
      showBottomNav={true}
    >
      <ScreenStates status={readyToRender ? screenStatus : "loading"}>
        <div className="flex flex-col gap-6">
          {guestMode ? (
            <StatusCard
              variant="info"
              title={t("s04_guest_banner_title")}
              description={t("s04_guest_banner_body")}
            />
          ) : null}

          {/* Greeting + SpeakButton */}
          <section className="flex flex-col gap-3 rounded-card border-2 border-border border-l-[6px] border-l-accent bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-heading text-[1.625rem] leading-[2.5rem] font-bold text-ink safe-wrap">
              {t("s04_greeting")}
            </h2>
            <div className="shrink-0">
              <SpeakButton label={t("s04_greeting")} />
            </div>
          </section>

          {/* Hero 128px Tactile MicButton in calm focal stage */}
          <section
            aria-label={t("s04_mic_label")}
            className="flex flex-col items-center gap-4 rounded-card border-2 border-primary/20 bg-surface px-5 py-7 text-center shadow-card"
          >
            <MicButton
              size="hero"
              state={currentMicState}
              label={t("s04_mic_label")}
              onClick={handleMicTap}
            />
            <p
              aria-live="polite"
              className="text-[1.25rem] leading-[2.0625rem] font-semibold text-ink safe-wrap"
            >
              {t(micHintKey)}
            </p>
            <p className="text-[1rem] leading-[1.625rem] text-ink-muted safe-wrap">
              {t("s04_mic_cycle_note")}
            </p>
          </section>

          <DhokraDivider />

          {/* 2x3 Tile Grid (3x2 on >=768px) */}
          <section aria-labelledby="home-tiles-heading">
            <h2
              id="home-tiles-heading"
              className="mb-3 font-heading text-[1.5rem] leading-[2.4375rem] font-bold text-ink safe-wrap"
            >
              {t("s04_tiles_heading")}
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              {tiles.map((tile) => (
                <Tile
                  key={tile.href}
                  href={tile.href}
                  icon={tile.icon}
                  label={tile.label}
                  badge={tile.badge}
                  tone={tile.tone}
                />
              ))}
            </div>
          </section>
        </div>
      </ScreenStates>
    </AppShell>
  );
}

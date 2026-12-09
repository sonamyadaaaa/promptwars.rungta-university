import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import axe from "axe-core";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import WelcomePage from "@/app/welcome/page";
import ConsentPage from "@/app/consent/page";
import PermissionsPrimerPage from "@/app/permissions/page";
import HomePage from "@/app/page";
import AskSahayakPage from "@/app/ask/page";
import SchemesPage from "@/app/schemes/page";
import ScanPage from "@/app/scan/page";
import FormHelpPage from "@/app/form-help/page";
import FraudCheckPage from "@/app/fraud-check/page";
import PortalGuidePage from "@/app/portal-guide/page";
import HelpPage from "@/app/help/page";
import OfflinePage from "@/app/offline/page";

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const chan = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseCssBlockTokens(blockName) {
  const css = fs.readFileSync(
    path.resolve(process.cwd(), "app/globals.css"),
    "utf8"
  );
  const blockRegex =
    blockName === "high"
      ? /html\[data-contrast="high"\]\s*\{([\s\S]*?)\}/
      : /:root\s*\{([\s\S]*?)\}/;
  const match = css.match(blockRegex);
  const body = match ? match[1] : css;
  const tokens = {};
  const regex = /(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  let m;
  while ((m = regex.exec(body)) !== null) {
    tokens[m[1]] = m[2];
  }
  return tokens;
}

describe("T4.2 Accessibility & WCAG 2.1 AA Audit (Doc 01 §10 & §17)", () => {
  beforeEach(() => {
    window.localStorage.setItem("sahayak_language", "hi");
    window.sessionStorage.setItem(
      "sahayak_onboarding_mode",
      JSON.stringify({ mode: "guest", micPrimerSeen: true })
    );
  });

  it("all CSS colour token pairs in default & high-contrast modes meet WCAG AA (4.5:1) and body targets 7:1 AAA", () => {
    for (const mode of ["root", "high"]) {
      const tokens = parseCssBlockTokens(mode);
      const bodyPairs = [
        [tokens["--color-text"], tokens["--color-surface"]],
        [tokens["--color-text"], tokens["--color-bg"]],
        [tokens["--color-text-muted"], tokens["--color-surface"]],
        [tokens["--color-text-muted"], tokens["--color-bg"]],
      ];
      for (const [fg, bg] of bodyPairs) {
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(7.0);
      }

      const pairs = [
        ["#ffffff", tokens["--color-primary"]],
        ["#ffffff", tokens["--color-primary-dark"]],
        ["#ffffff", tokens["--color-success"]],
        ["#ffffff", tokens["--color-warning"]],
        ["#ffffff", tokens["--color-danger"]],
        [tokens["--color-success"], tokens["--color-success-bg"]],
        [tokens["--color-warning"], tokens["--color-warning-bg"]],
        [tokens["--color-danger"], tokens["--color-danger-bg"]],
      ];
      for (const [fg, bg] of pairs) {
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  const screens = [
    ["S01 Welcome", WelcomePage],
    ["S02 Consent", ConsentPage],
    ["S03 Permissions", PermissionsPrimerPage],
    ["S04 Home", HomePage],
    ["S05 Ask", AskSahayakPage],
    ["S09 Schemes", SchemesPage],
    ["S07 Scan", ScanPage],
    ["S11 FormHelp", FormHelpPage],
    ["S12 FraudCheck", FraudCheckPage],
    ["S13 PortalGuide", PortalGuidePage],
    ["S16 Help", HelpPage],
    ["S19 Offline", OfflinePage],
  ];

  it.each(screens)(
    "%s has zero axe-core WCAG 2.1 AA violations",
    async (_name, ScreenComponent) => {
      const { container } = render(
        <LanguageProvider>
          <SessionProvider>
            <ScreenComponent />
          </SessionProvider>
        </LanguageProvider>
      );

      const results = await axe.run(container, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
        rules: {
          // Verified mathematically in the contrast test above (jsdom lacks full CSS cascade)
          "color-contrast": { enabled: false },
          // Individual page components render inside root layout; landmark-unique/region checked across full app
          region: { enabled: false },
        },
      });

      expect(results.violations).toEqual([]);
    }
  );
});

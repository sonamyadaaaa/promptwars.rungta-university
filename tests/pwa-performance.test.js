import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { LanguageProvider } from "@/lib/i18n";
import PwaManager from "@/components/PwaManager";

describe("T4.1 PWA Manifest, Icons, Service Worker & T4.3 Lazy Loading", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("manifest.json includes 192x192 and 512x512 icons that exist as valid PNG files", () => {
    const manifest = JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), "public/manifest.json"),
        "utf8"
      )
    );
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons.map((i) => i.sizes)).toEqual(["192x192", "512x512"]);

    for (const icon of manifest.icons) {
      const iconPath = path.resolve(
        process.cwd(),
        "public",
        icon.src.replace(/^\//, "")
      );
      expect(fs.existsSync(iconPath)).toBe(true);
      const bytes = fs.readFileSync(iconPath);
      // PNG magic bytes: 89 50 4E 47
      expect(bytes[0]).toBe(0x89);
      expect(bytes[1]).toBe(0x50);
      expect(bytes[2]).toBe(0x4e);
      expect(bytes[3]).toBe(0x47);
    }
  });

  it("public/sw.js pre-caches shell, offline page, and help, and skips private/AI API routes", () => {
    const sw = fs.readFileSync(
      path.resolve(process.cwd(), "public/sw.js"),
      "utf8"
    );
    expect(sw).toContain('"/offline"');
    expect(sw).toContain('"/offline.html"');
    expect(sw).toContain('"/help"');
    expect(sw).toContain('request.method !== "GET"');
    expect(sw).toContain('"/api/schemes"');
    expect(sw).toContain('"/api/portal-guide"');
  });

  it("PwaManager shows install prompt on 2nd visit when beforeinstallprompt fires", () => {
    window.localStorage.setItem("sahayak_visit_count", "1");

    render(
      <LanguageProvider>
        <PwaManager />
      </LanguageProvider>
    );

    const promptEvent = new Event("beforeinstallprompt");
    promptEvent.prompt = async () => {};
    promptEvent.userChoice = Promise.resolve({ outcome: "accepted" });
    fireEvent(window, promptEvent);

    expect(
      screen.getByRole("button", { name: "होम स्क्रीन पर जोड़ें" })
    ).toBeInTheDocument();
  });

  it("feature pages lazy-load secondary views via next/dynamic (T4.3)", () => {
    const pages = [
      "app/ask/page.js",
      "app/schemes/page.js",
      "app/scan/page.js",
      "app/form-help/page.js",
    ];
    for (const rel of pages) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      expect(src).toContain('from "next/dynamic"');
      expect(src).toContain("dynamic(");
    }
  });
});

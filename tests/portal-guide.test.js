import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n";
import { withApiPipeline } from "@/lib/api/middleware";
import {
  createPortalGuideHandler,
  PORTAL_GUIDE_QUERY_SCHEMA,
} from "@/lib/api/handlers";
import {
  buildPortalGuideResponse,
  isDomainAllowListed,
} from "@/lib/guides/portal-guides";
import PortalGuidePage from "@/app/portal-guide/page";

describe("Portal Guide & Domain Allow-List (FR-080, FR-081)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("allows official .gov.in/.nic.in domains and flags non-allow-listed domains", () => {
    expect(isDomainAllowListed("https://nsap.nic.in/")).toBe(true);
    expect(isDomainAllowListed("https://pmjay.gov.in/")).toBe(true);
    expect(isDomainAllowListed("https://fake-pension-apply.xyz/")).toBe(false);

    const badGuide = buildPortalGuideResponse("pension", {
      overrideLinkRow: {
        task: "pension",
        url: "https://fake-pension-apply.xyz/form",
        domain: "fake-pension-apply.xyz",
        last_checked_at: "2026-12-09",
      },
    });
    expect(badGuide.is_official_domain).toBe(false);
    expect(badGuide.steps.length).toBeGreaterThanOrEqual(3);
    expect(badGuide.steps.length).toBeLessThanOrEqual(8);
  });

  it("GET /api/portal-guide returns 3-8 steps and allow-list flag", async () => {
    const handler = withApiPipeline(createPortalGuideHandler(), {
      route: "/api/portal-guide",
      querySchema: PORTAL_GUIDE_QUERY_SCHEMA,
    });

    const res = await handler(
      new Request("http://localhost/api/portal-guide?task=pension")
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.task).toBe("pension");
    expect(json.is_official_domain).toBe(true);
    expect(json.steps.length).toBeGreaterThanOrEqual(3);
  });

  it("S13 PortalGuidePage shows warning banner when API returns non-allow-listed link", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          task: "pension",
          titleKey: "s13_task_pension",
          url: "https://untrusted-site.xyz/pension",
          domain: "untrusted-site.xyz",
          last_checked_at: "2026-12-09",
          is_official_domain: false,
          steps: ["s13_pension_step_1", "s13_pension_step_2", "s13_pension_step_3"],
        }),
      }))
    );

    render(
      <LanguageProvider>
        <PortalGuidePage />
      </LanguageProvider>
    );

    expect(
      await screen.findByText("सावधान: यह लिंक आधिकारिक सूची में नहीं है")
    ).toBeInTheDocument();
    expect(screen.getByText("untrusted-site.xyz")).toBeInTheDocument();
  });
});

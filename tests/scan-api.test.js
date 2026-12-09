// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import { createScanHandler, sniffScanFileMime } from "@/lib/api/handlers";
import {
  makeFakeJpegBytes,
  makeFakePdfBytes,
  makeFakePngBytes,
} from "./fixtures/sample-documents";

describe("POST /api/scan Route & Magic-Byte Checks (FR-034, FR-036, FR-037)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it("sniffs JPEG, PNG, and PDF signatures and rejects spoofed executables", () => {
    expect(sniffScanFileMime(makeFakeJpegBytes())).toBe("image/jpeg");
    expect(sniffScanFileMime(makeFakePngBytes())).toBe("image/png");
    expect(sniffScanFileMime(makeFakePdfBytes())).toBe("application/pdf");
    expect(sniffScanFileMime(new TextEncoder().encode("MZ_FAKE_EXE"))).toBeNull();
  });

  it("extracts sample identity document, masks 12-digit number, and returns 1-3 steps + authenticity note", async () => {
    const handler = withApiPipeline(createScanHandler(), {
      route: "/api/scan",
      rateLimit: { maxRequests: 10, windowMs: 60_000 },
    });

    const form = new FormData();
    form.append(
      "file",
      new File([makeFakeJpegBytes()], "sample-identity.jpg", {
        type: "image/jpeg",
      })
    );
    form.append("language", "hi");

    const res = await handler(
      new Request("http://localhost/api/scan", {
        method: "POST",
        body: form,
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.doc_type).toBe("identity_card");
    expect(json.extracted_fields.id_number).toBe("XXXX XXXX 7777");
    expect(json.next_steps.length).toBeGreaterThanOrEqual(1);
    expect(json.next_steps.length).toBeLessThanOrEqual(3);
    expect(json.authenticity_note_key).toBe("s08_authenticity_note");
  });

  it("rejects files larger than 1 MB with 413 PAYLOAD_TOO_LARGE", async () => {
    const handler = withApiPipeline(createScanHandler(), {
      route: "/api/scan",
      rateLimit: { maxRequests: 10, windowMs: 60_000 },
    });

    const overOneMb = makeFakeJpegBytes(1024 * 1024 + 10);
    const form = new FormData();
    form.append(
      "file",
      new File([overOneMb], "huge.jpg", { type: "image/jpeg" })
    );
    form.append("language", "hi");

    const res = await handler(
      new Request("http://localhost/api/scan", {
        method: "POST",
        body: form,
      })
    );

    expect(res.status).toBe(413);
  });

  it("rejects disguised executable claiming image/jpeg MIME type", async () => {
    const handler = withApiPipeline(createScanHandler(), {
      route: "/api/scan",
      rateLimit: { maxRequests: 10, windowMs: 60_000 },
    });

    const form = new FormData();
    form.append(
      "file",
      new File([new TextEncoder().encode("MZ_NOT_A_JPEG")], "evil.jpg", {
        type: "image/jpeg",
      })
    );
    form.append("language", "hi");

    const res = await handler(
      new Request("http://localhost/api/scan", {
        method: "POST",
        body: form,
      })
    );

    expect(res.status).toBe(400);
  });
});

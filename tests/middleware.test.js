import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextResponse } from "next/server";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import { createServerSupabaseClient } from "@/lib/supabase";

function makeRequest(url, options = {}) {
  const { method = "GET", headers = {}, body = undefined } = options;
  return new Request(url, {
    method,
    headers: {
      "x-forwarded-for": "203.0.113.10",
      ...headers,
    },
    body,
  });
}

describe("API Middleware Pipeline (Doc 04 §7.1 & §7.3, SRS §8 & §9)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it("rejects unknown fields in JSON body with standard error shape", async () => {
    const logs = [];
    const sink = { info: (l) => logs.push(JSON.parse(l)), error: vi.fn() };

    const handler = withApiPipeline(
      async () => NextResponse.json({ ok: true }),
      {
        route: "/api/test-body",
        bodySchema: {
          fields: {
            language: { type: "string", required: true, enum: ["hi", "en", "cg"] },
          },
        },
        logSink: sink,
      }
    );

    const res = await handler(
      makeRequest("http://localhost/api/test-body", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          language: "hi",
          aadhaar: "123456789012",
          extra_unexpected: true,
        }),
      })
    );

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message_key: "err_invalid_input",
        retryable: false,
      },
    });
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");

    // Structured log must contain zero personal content or Aadhaar
    expect(logs.length).toBe(1);
    const serialized = JSON.stringify(logs[0]);
    expect(serialized).not.toContain("123456789012");
    expect(serialized).not.toContain("aadhaar");
    expect(logs[0].error_code).toBe("VALIDATION_ERROR");
  });

  it("rejects unknown query parameters", async () => {
    const handler = withApiPipeline(
      async () => NextResponse.json({ ok: true }),
      {
        route: "/api/test-query",
        querySchema: {
          fields: {
            category: { type: "string", required: false },
          },
        },
      }
    );

    const res = await handler(
      makeRequest("http://localhost/api/test-query?category=pension&inject=1")
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("enforces body size limits with 413 PAYLOAD_TOO_LARGE", async () => {
    const handler = withApiPipeline(
      async () => NextResponse.json({ ok: true }),
      {
        route: "/api/test-size",
        maxBodyBytes: 32,
        bodySchema: {
          fields: {
            note: { type: "string", required: true },
          },
        },
      }
    );

    const largeBody = JSON.stringify({ note: "a".repeat(100) });
    const res = await handler(
      makeRequest("http://localhost/api/test-size", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: largeBody,
      })
    );

    expect(res.status).toBe(413);
    const json = await res.json();
    expect(json.error).toEqual({
      code: "PAYLOAD_TOO_LARGE",
      message_key: "err_payload_too_large",
      retryable: false,
    });
  });

  it("enforces rate limiting and returns 429 with Retry-After", async () => {
    const handler = withApiPipeline(
      async () => NextResponse.json({ ok: true }),
      {
        route: "/api/test-rl",
        rateLimit: { maxRequests: 2, windowMs: 60_000 },
      }
    );

    const r1 = await handler(makeRequest("http://localhost/api/test-rl"));
    const r2 = await handler(makeRequest("http://localhost/api/test-rl"));
    const r3 = await handler(makeRequest("http://localhost/api/test-rl"));

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get("Retry-After")).toBeTruthy();
    const json = await r3.json();
    expect(json.error).toEqual({
      code: "RATE_LIMITED",
      message_key: "err_rate_limited",
      retryable: true,
    });
  });

  it("enforces authentication (401) and role checks (403)", async () => {
    const handler = withApiPipeline(
      async () => NextResponse.json({ ok: true }),
      {
        route: "/api/test-auth",
        requireAuth: true,
        allowedRoles: ["admin"],
        authResolver: async (req) => {
          const auth = req.headers.get("authorization");
          if (auth === "Bearer citizen-token") {
            return { user: { id: "u1" }, role: "citizen" };
          }
          if (auth === "Bearer admin-token") {
            return { user: { id: "a1" }, role: "admin" };
          }
          return null;
        },
      }
    );

    const unauth = await handler(makeRequest("http://localhost/api/test-auth"));
    expect(unauth.status).toBe(401);

    const forbidden = await handler(
      makeRequest("http://localhost/api/test-auth", {
        headers: { authorization: "Bearer citizen-token" },
      })
    );
    expect(forbidden.status).toBe(403);

    const allowed = await handler(
      makeRequest("http://localhost/api/test-auth", {
        headers: { authorization: "Bearer admin-token" },
      })
    );
    expect(allowed.status).toBe(200);
  });

  it("blocks createServerSupabaseClient in browser environment", () => {
    // jsdom test environment defines window
    expect(typeof window).toBe("object");
    expect(() => createServerSupabaseClient()).toThrow(
      /must only be called on the server/i
    );
  });
});

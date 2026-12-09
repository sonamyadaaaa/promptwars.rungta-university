import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getUserFromRequest } from "@/lib/supabase";
import { checkRateLimit, getClientIdentifier } from "./rate-limit";
import { validateObject, validateQueryParams } from "./validate";
import { logApiEvent } from "./logger";

/**
 * Unified API Route Pipeline Middleware
 * Sources: Doc 04 §7.1 & §7.3, Doc 03 §8, §9, §11.1 (NFR-SEC-05..08), Hard Rule 8.
 *
 * Pipeline:
 * 1. Security headers
 * 2. Auth & role check (if required or optional)
 * 3. Rate limiting (per IP or authenticated user)
 * 4. Query param validation (reject unknown params)
 * 5. Body size cap & JSON parse + strict schema validation (reject unknown fields)
 * 6. Route handler execution
 * 7. Structured PII-free logging & standard error shape { error: { code, message_key, retryable } }
 */

const DEFAULT_MAX_BODY_BYTES = 64 * 1024; // 64 KB

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store",
};

export class ApiError extends Error {
  constructor(status, code, messageKey, retryable = false) {
    super(code);
    this.status = status;
    this.code = code;
    this.messageKey = messageKey;
    this.retryable = retryable;
  }
}

export function errorResponse(
  status,
  code,
  messageKey,
  retryable = false,
  extraHeaders = {}
) {
  return NextResponse.json(
    {
      error: {
        code,
        message_key: messageKey,
        retryable,
      },
    },
    {
      status,
      headers: {
        ...SECURITY_HEADERS,
        ...extraHeaders,
      },
    }
  );
}

export function withApiPipeline(handler, options = {}) {
  const {
    route = "/api/unknown",
    rateLimit = { maxRequests: 60, windowMs: 60_000, envMaxKey: null },
    maxBodyBytes = DEFAULT_MAX_BODY_BYTES,
    bodySchema = null,
    querySchema = null,
    requireAuth = false,
    allowedRoles = null,
    authResolver = getUserFromRequest,
    logSink = console,
  } = options;

  return async function wrappedHandler(request) {
    const startedAt = Date.now();
    const requestId = randomUUID();
    const method = request.method || "GET";

    const finalize = (response, errorCode = null) => {
      response.headers.set("X-Request-Id", requestId);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
        if (!response.headers.has(k)) {
          response.headers.set(k, v);
        }
      }
      logApiEvent(
        {
          request_id: requestId,
          method,
          route,
          status: response.status,
          latency_ms: Date.now() - startedAt,
          error_code: errorCode,
        },
        logSink
      );
      return response;
    };

    try {
      // 1. Auth check (AUTH-05, ERR-12)
      let authContext = null;
      if (requireAuth) {
        try {
          authContext = await authResolver(request);
        } catch {
          return finalize(
            errorResponse(503, "DB_UNAVAILABLE", "err_db_unavailable", true),
            "DB_UNAVAILABLE"
          );
        }
        if (!authContext || !authContext.user) {
          return finalize(
            errorResponse(401, "UNAUTHORISED", "err_unauthorised", false),
            "UNAUTHORISED"
          );
        }
        if (
          Array.isArray(allowedRoles) &&
          !allowedRoles.includes(authContext.role)
        ) {
          return finalize(
            errorResponse(403, "FORBIDDEN", "err_forbidden", false),
            "FORBIDDEN"
          );
        }
      }

      // 2. Rate limiting (NFR-SEC-07, ERR-10)
      if (rateLimit) {
        const clientKey = getClientIdentifier(
          request,
          authContext?.user?.id || null
        );
        const rl = checkRateLimit({
          route,
          clientKey,
          maxRequests: rateLimit.maxRequests ?? 60,
          windowMs: rateLimit.windowMs ?? 60_000,
          envMaxKey: rateLimit.envMaxKey || null,
        });
        if (!rl.allowed) {
          return finalize(
            errorResponse(
              429,
              "RATE_LIMITED",
              "err_rate_limited",
              true,
              { "Retry-After": String(rl.retryAfterSeconds) }
            ),
            "RATE_LIMITED"
          );
        }
      }

      // 3. Query param validation (reject unknown query params)
      let validatedQuery = {};
      if (querySchema) {
        const url = new URL(request.url);
        const qRes = validateQueryParams(url.searchParams, querySchema);
        if (!qRes.ok) {
          return finalize(
            errorResponse(400, "VALIDATION_ERROR", "err_invalid_input", false),
            "VALIDATION_ERROR"
          );
        }
        validatedQuery = qRes.data;
      }

      // 4. Body size cap & strict schema validation
      let validatedBody = undefined;
      if (bodySchema) {
        const contentLengthHeader = request.headers.get("content-length");
        if (contentLengthHeader) {
          const declaredBytes = Number.parseInt(contentLengthHeader, 10);
          if (Number.isFinite(declaredBytes) && declaredBytes > maxBodyBytes) {
            return finalize(
              errorResponse(
                413,
                "PAYLOAD_TOO_LARGE",
                "err_payload_too_large",
                false
              ),
              "PAYLOAD_TOO_LARGE"
            );
          }
        }

        const rawText = await request.text();
        const byteLength = Buffer.byteLength(rawText, "utf8");
        if (byteLength > maxBodyBytes) {
          return finalize(
            errorResponse(
              413,
              "PAYLOAD_TOO_LARGE",
              "err_payload_too_large",
              false
            ),
            "PAYLOAD_TOO_LARGE"
          );
        }

        let parsedJson;
        try {
          parsedJson = rawText.length > 0 ? JSON.parse(rawText) : null;
        } catch {
          return finalize(
            errorResponse(400, "INVALID_JSON", "err_invalid_input", false),
            "INVALID_JSON"
          );
        }

        const bRes = validateObject(parsedJson, bodySchema);
        if (!bRes.ok) {
          return finalize(
            errorResponse(400, "VALIDATION_ERROR", "err_invalid_input", false),
            "VALIDATION_ERROR"
          );
        }
        validatedBody = bRes.data;
      }

      // 5. Execute route handler
      const result = await handler(request, {
        requestId,
        user: authContext?.user || null,
        role: authContext?.role || "guest",
        body: validatedBody,
        query: validatedQuery,
      });

      return finalize(result, null);
    } catch (err) {
      if (err instanceof ApiError) {
        return finalize(
          errorResponse(err.status, err.code, err.messageKey, err.retryable),
          err.code
        );
      }
      return finalize(
        errorResponse(500, "INTERNAL_ERROR", "err_internal", true),
        "INTERNAL_ERROR"
      );
    }
  };
}

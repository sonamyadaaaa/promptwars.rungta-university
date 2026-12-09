/**
 * In-memory per-route, per-client rate limiter.
 * Sources: Doc 03 §11.1 (NFR-SEC-07), §12.1; Doc 04 §7.1; Hard Rule 8.
 */

const buckets = new Map();

export function resetRateLimiter() {
  buckets.clear();
}

export function getClientIdentifier(request, userId = null) {
  if (userId) return `user:${userId}`;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0].trim();
    if (firstIp) return `ip:${firstIp}`;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return `ip:${realIp.trim()}`;
  return "ip:unknown";
}

/**
 * Check and record one request against the rate-limit bucket.
 * Returns { allowed, remaining, retryAfterSeconds }.
 */
export function checkRateLimit({
  route,
  clientKey,
  maxRequests = 60,
  windowMs = 60_000,
  envMaxKey = null,
  now = Date.now(),
}) {
  let effectiveMax = maxRequests;
  if (envMaxKey && process.env[envMaxKey]) {
    const parsed = Number.parseInt(process.env[envMaxKey], 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      effectiveMax = parsed;
    }
  }

  const key = `${route}::${clientKey}`;
  const existing = buckets.get(key);

  if (!existing || now - existing.windowStart >= windowMs) {
    buckets.set(key, { count: 1, windowStart: now });
    return {
      allowed: true,
      remaining: Math.max(0, effectiveMax - 1),
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= effectiveMax) {
    const msLeft = Math.max(1, windowMs - (now - existing.windowStart));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(msLeft / 1000),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, effectiveMax - existing.count),
    retryAfterSeconds: 0,
  };
}

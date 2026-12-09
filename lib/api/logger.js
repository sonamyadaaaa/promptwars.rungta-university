/**
 * Structured JSON logger without personal content.
 * Sources: Doc 03 §11.8 (NFR-MNT-03), Doc 04 §7.1 & §18.
 * Never logs message text, document text, Aadhaar, phone numbers, or auth tokens.
 */

const ALLOWED_KEYS = new Set([
  "timestamp",
  "request_id",
  "method",
  "route",
  "status",
  "latency_ms",
  "error_code",
]);

export function buildLogEntry(fields) {
  const safe = {
    timestamp: new Date().toISOString(),
  };
  for (const key of Object.keys(fields || {})) {
    if (ALLOWED_KEYS.has(key) && fields[key] !== undefined && fields[key] !== null) {
      safe[key] = fields[key];
    }
  }
  return safe;
}

export function logApiEvent(fields, sink = console) {
  const entry = buildLogEntry(fields);
  const line = JSON.stringify(entry);
  if (entry.status >= 500) {
    sink.error(line);
  } else {
    sink.info(line);
  }
  return entry;
}

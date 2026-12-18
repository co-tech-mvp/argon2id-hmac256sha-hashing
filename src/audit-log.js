import { redactEvent } from "./redact.js";

/**
 * One JSON object per line on stderr. Stdout stays free for the hash record.
 * PIN, pepper, HMAC, salt, and hash bytes are redacted.
 * @param {Record<string, unknown>} event
 */
export function auditLog(event) {
  const line = JSON.stringify({
    timestamp: new Date().toISOString(),
    ...redactEvent(event),
  });
  process.stderr.write(`${line}\n`);
}

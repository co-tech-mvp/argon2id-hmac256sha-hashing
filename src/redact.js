const SECRET_FIELDS = new Set([
  "pin",
  "pepper",
  "password",
  "secret",
  "hmac",
  "mac",
  "keyedPin",
  "message",
]);

/**
 * Keeps the non-secret PHC parameter prefix and drops the salt and hash.
 * @param {unknown} verifier
 * @returns {string}
 */
export function redactVerifier(verifier) {
  if (typeof verifier !== "string") {
    return "[REDACTED]";
  }
  const parts = verifier.split("$");
  if (parts.length >= 4 && parts[1] === "argon2id" && parts[2] === "v=19") {
    return `$argon2id$${parts[2]}$${parts[3]}$[REDACTED]`;
  }
  return "[REDACTED]";
}

/**
 * @param {Record<string, unknown>} event
 * @returns {Record<string, unknown>}
 */
export function redactEvent(event) {
  /** @type {Record<string, unknown>} */
  const safe = {};
  for (const [key, value] of Object.entries(event)) {
    if (SECRET_FIELDS.has(key)) {
      safe[key] = "[REDACTED]";
      continue;
    }
    if (key === "verifier" || key === "verifierPreview") {
      safe.verifierPreview = redactVerifier(value);
      continue;
    }
    if (key === "salt" || key === "hash") {
      safe[key] = "[REDACTED]";
      continue;
    }
    safe[key] = value;
  }
  safe.pin = "[REDACTED]";
  safe.pepper = "[REDACTED]";
  return safe;
}

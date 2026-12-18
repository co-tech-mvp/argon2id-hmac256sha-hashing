import { PinHashError } from "./errors.js";
import { DIGEST_BYTES, SALT_BYTES } from "./constants.js";
import { LIMITS } from "./params.js";

const VERIFIER_RE =
  /^\$argon2id\$v=19\$m=([1-9]\d{0,6}),t=([1-9]\d{0,6}),p=([1-9]\d{0,6})\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

/**
 * @param {string} raw
 * @param {{ min: number, max: number }} limit
 * @param {string} name
 */
function assertParsedCost(raw, limit, name) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < limit.min || value > limit.max) {
    throw new PinHashError("INVALID_VERIFIER", `${name} is outside the allowed range.`);
  }
  return value;
}

/**
 * Rejects Argon2d, Argon2i, other versions, and costs that would stall verify.
 * Salt and hash lengths are fixed for algorithm argon2id-hmac-sha256-v1.
 * @param {unknown} verifier
 * @returns {{ memoryCost: number, timeCost: number, parallelism: number, salt: string, hash: string }}
 */
export function parseVerifier(verifier) {
  if (typeof verifier !== "string" || verifier.length > 300) {
    throw new PinHashError("INVALID_VERIFIER", "Verifier is not a supported Argon2id string.");
  }

  const match = VERIFIER_RE.exec(verifier);
  if (!match) {
    throw new PinHashError("INVALID_VERIFIER", "Verifier is not a supported Argon2id string.");
  }

  const memoryCost = assertParsedCost(match[1], LIMITS.memoryCost, "memoryCost");
  const timeCost = assertParsedCost(match[2], LIMITS.timeCost, "timeCost");
  const parallelism = assertParsedCost(match[3], LIMITS.parallelism, "parallelism");

  const salt = Buffer.from(match[4], "base64");
  const hash = Buffer.from(match[5], "base64");
  if (salt.length !== SALT_BYTES || hash.length !== DIGEST_BYTES) {
    throw new PinHashError("INVALID_VERIFIER", "Verifier salt or hash length is not supported.");
  }

  return { memoryCost, timeCost, parallelism, salt: match[4], hash: match[5] };
}

/**
 * Rebuilds the Argon2 PHC string argon2.verify expects.
 * @param {{ params?: { memoryCost: number, timeCost: number, parallelism: number }, memoryCost?: number, timeCost?: number, parallelism?: number, salt: string, hash: string }} parts
 * @returns {string}
 */
export function formatVerifier(parts) {
  const params = parts.params ?? parts;
  return `$argon2id$v=19$m=${params.memoryCost},t=${params.timeCost},p=${params.parallelism}$${parts.salt}$${parts.hash}`;
}

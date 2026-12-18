import { createHmac } from "node:crypto";
import { buildHmacInput } from "./build-hmac-input.js";
import { zeroize } from "./zeroize.js";

/**
 * HMAC-SHA256(key = pepper, message = context || pin).
 * The digest is the Argon2 password. The PIN itself is never passed to Argon2.
 * @param {string} pin
 * @param {Buffer} pepper
 * @param {string} context
 * @returns {Buffer}
 */
export function hmacPin(pin, pepper, context) {
  const message = buildHmacInput(pin, context);
  try {
    return createHmac("sha256", pepper).update(message).digest();
  } finally {
    zeroize(message);
  }
}

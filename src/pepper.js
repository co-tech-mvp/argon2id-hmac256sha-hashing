import { randomBytes } from "node:crypto";
import { PinHashError } from "./errors.js";

const PEPPER_B64URL = /^[A-Za-z0-9_-]{43}$/;
export const PEPPER_ENV = "PIN_HASH_PEPPER";

/**
 * @returns {Buffer}
 */
export function generatePepper() {
  return randomBytes(32);
}

/**
 * @param {Buffer} pepper
 * @returns {string}
 */
export function encodePepper(pepper) {
  if (!Buffer.isBuffer(pepper) || pepper.length !== 32) {
    throw new PinHashError("INVALID_PEPPER", "Pepper must be 32 bytes.");
  }
  return pepper.toString("base64url");
}

/**
 * Accepts a 32-byte Buffer or a 43-character base64url string.
 * The charset is checked before decoding so Node's base64url decoder
 * cannot ignore stray characters and still produce 32 bytes.
 * @param {unknown} value
 * @returns {Buffer}
 */
export function decodePepper(value) {
  if (Buffer.isBuffer(value)) {
    if (value.length !== 32) {
      throw new PinHashError("INVALID_PEPPER", "Pepper must be 32 bytes.");
    }
    return Buffer.from(value);
  }

  if (typeof value !== "string" || !PEPPER_B64URL.test(value)) {
    throw new PinHashError(
      "INVALID_PEPPER",
      "Pepper must be a 32-byte Buffer or a 43-character base64url string.",
    );
  }

  const decoded = Buffer.from(value, "base64url");
  if (decoded.length !== 32) {
    throw new PinHashError("INVALID_PEPPER", "Pepper must be 32 bytes.");
  }
  return decoded;
}

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {Buffer}
 */
export function pepperFromEnv(env = process.env) {
  const raw = env[PEPPER_ENV];
  if (typeof raw !== "string" || raw.length === 0) {
    throw new PinHashError(
      "INVALID_PEPPER",
      `${PEPPER_ENV} is not set. Export it, or set it in .env in the current directory.`,
    );
  }
  return decodePepper(raw);
}

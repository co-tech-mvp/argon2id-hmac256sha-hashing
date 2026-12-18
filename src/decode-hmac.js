import { PinHashError } from "./errors.js";
import { DIGEST_BYTES } from "./constants.js";

const HMAC_B64URL = /^[A-Za-z0-9_-]{43}$/;

/**
 * The secure endpoint accepts the 32-byte HMAC digest as base64url.
 * The charset is checked before decoding so stray characters cannot slip through.
 * @param {unknown} value
 * @returns {Buffer}
 */
export function decodeHmac(value) {
  if (typeof value !== "string" || !HMAC_B64URL.test(value)) {
    throw new PinHashError(
      "INVALID_HASH",
      "Hash must be a 43-character base64url HMAC-SHA256 digest.",
    );
  }

  const decoded = Buffer.from(value, "base64url");
  if (decoded.length !== DIGEST_BYTES) {
    throw new PinHashError("INVALID_HASH", "Hash must be a 32-byte HMAC-SHA256 digest.");
  }
  return decoded;
}

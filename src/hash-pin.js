import { validatePin } from "./validate-pin.js";
import { decodePepper } from "./pepper.js";
import { resolveContext, resolvePepperId } from "./identifiers.js";
import { resolveParams, isBelowRecommended } from "./params.js";
import { hmacPin } from "./hmac-pin.js";
import { argon2idHash } from "./argon2id.js";
import { createRecord } from "./record.js";
import { auditLog } from "./audit-log.js";
import { elapsedMs } from "./elapsed-ms.js";
import { zeroize } from "./zeroize.js";
import { PinHashError } from "./errors.js";
import { redactVerifier } from "./redact.js";

/**
 * HMAC-SHA256 the PIN with the pepper, then Argon2id the digest.
 * The returned record is what you store. It does not contain the PIN or the pepper.
 *
 * @param {{
 *   pin: string,
 *   pepper: string | Buffer,
 *   pepperId?: string,
 *   context?: string,
 *   params?: { memoryCost?: number, timeCost?: number, parallelism?: number },
 *   log?: (event: Record<string, unknown>) => void
 * }} input
 */
export async function hashPin(input) {
  const log = input.log ?? auditLog;
  const started = process.hrtime.bigint();
  /** @type {Buffer | undefined} */
  let pepperCopy;
  /** @type {Buffer | undefined} */
  let keyedPin;

  try {
    const pin = validatePin(input.pin);
    const pepperId = resolvePepperId(input.pepperId);
    const context = resolveContext(input.context);
    const params = resolveParams(input.params);
    pepperCopy = decodePepper(input.pepper);
    keyedPin = hmacPin(pin, pepperCopy, context);

    const verifier = await argon2idHash(keyedPin, params);
    const durationMs = elapsedMs(started);
    const record = createRecord({ pepperId, context, verifier, params });

    log({
      level: isBelowRecommended(params) ? "warn" : "info",
      event: "pin_hash",
      outcome: "hashed",
      algorithm: record.algorithm,
      pepperId,
      context,
      params: record.params,
      durationMs,
      ...(isBelowRecommended(params) ? { warning: "below_recommended_minimum" } : {}),
      verifierPreview: redactVerifier(verifier),
    });

    return { record, durationMs };
  } catch (error) {
    log({
      level: "error",
      event: "pin_hash",
      outcome: "rejected",
      failure: error instanceof PinHashError ? error.code : "HASH_FAILED",
      durationMs: elapsedMs(started),
      pinLength: typeof input.pin === "string" ? input.pin.length : null,
    });
    if (error instanceof PinHashError) {
      throw error;
    }
    throw new PinHashError("HASH_FAILED", "PIN hashing failed.", { cause: error });
  } finally {
    zeroize(keyedPin);
    zeroize(pepperCopy);
  }
}

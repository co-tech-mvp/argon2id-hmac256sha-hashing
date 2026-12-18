import { validatePin } from "./validate-pin.js";
import { decodePepper } from "./pepper.js";
import { hmacPin } from "./hmac-pin.js";
import { argon2idVerify } from "./argon2id.js";
import { readRecord } from "./record.js";
import { isBelowRecommended } from "./params.js";
import { auditLog } from "./audit-log.js";
import { elapsedMs } from "./elapsed-ms.js";
import { zeroize } from "./zeroize.js";
import { PinHashError } from "./errors.js";
import { redactVerifier } from "./redact.js";

/**
 * Recomputes HMAC-SHA256 with the same pepper and context, then asks Argon2id
 * to compare. The boolean is the only result that should reach a client.
 * `failure` is for server logs and metrics.
 *
 * @param {{
 *   pin: string,
 *   record: unknown,
 *   pepper: string | Buffer,
 *   log?: (event: Record<string, unknown>) => void
 * }} input
 * @returns {Promise<{ match: true } | { match: false, failure: "mismatch" | "invalid_verifier" }>}
 */
export async function verifyPin(input) {
  const log = input.log ?? auditLog;
  const started = process.hrtime.bigint();
  /** @type {Buffer | undefined} */
  let pepperCopy;
  /** @type {Buffer | undefined} */
  let keyedPin;

  try {
    const pin = validatePin(input.pin);
    const record = readRecord(input.record);
    pepperCopy = decodePepper(input.pepper);
    keyedPin = hmacPin(pin, pepperCopy, record.context);

    let match = false;
    try {
      match = await argon2idVerify(record.verifier, keyedPin);
    } catch {
      log(verifyEvent(record, "rejected", "invalid_verifier", elapsedMs(started)));
      return { match: false, failure: "invalid_verifier" };
    }

    const failure = match ? undefined : "mismatch";
    log(verifyEvent(record, match ? "match" : "mismatch", failure, elapsedMs(started)));
    if (match) {
      return { match: true };
    }
    return { match: false, failure: "mismatch" };
  } catch (error) {
    if (error instanceof PinHashError && error.code === "INVALID_VERIFIER") {
      log({
        level: "error",
        event: "pin_verify",
        outcome: "rejected",
        failure: "invalid_verifier",
        durationMs: elapsedMs(started),
      });
      return { match: false, failure: "invalid_verifier" };
    }

    log({
      level: "error",
      event: "pin_verify",
      outcome: "rejected",
      failure: error instanceof PinHashError ? error.code : "HASH_FAILED",
      durationMs: elapsedMs(started),
      pinLength: typeof input.pin === "string" ? input.pin.length : null,
    });

    if (error instanceof PinHashError) {
      throw error;
    }
    throw new PinHashError("HASH_FAILED", "PIN verification failed.", { cause: error });
  } finally {
    zeroize(keyedPin);
    zeroize(pepperCopy);
  }
}

/**
 * @param {{ algorithm: string, pepperId: string, context: string, params: { memoryCost: number, timeCost: number, parallelism: number }, verifier: string }} record
 * @param {string} outcome
 * @param {string | undefined} failure
 * @param {number} durationMs
 */
function verifyEvent(record, outcome, failure, durationMs) {
  return {
    level: isBelowRecommended(record.params) ? "warn" : "info",
    event: "pin_verify",
    outcome,
    ...(failure ? { failure } : {}),
    algorithm: record.algorithm,
    pepperId: record.pepperId,
    context: record.context,
    params: record.params,
    durationMs,
    ...(isBelowRecommended(record.params) ? { warning: "below_recommended_minimum" } : {}),
    verifierPreview: redactVerifier(record.verifier),
  };
}

import { argon2idVerify } from "./argon2id.js";
import { readRecord } from "./record.js";
import { isBelowRecommended } from "./params.js";
import { auditLog } from "./audit-log.js";
import { elapsedMs } from "./elapsed-ms.js";
import { PinHashError } from "./errors.js";
import { redactVerifier } from "./redact.js";

/**
 * Runs only the Argon2id step. The caller already computed HMAC-SHA256 with the pepper.
 * @param {{
 *   keyedPin: Buffer,
 *   record: unknown,
 *   log?: (event: Record<string, unknown>) => void
 * }} input
 * @returns {Promise<{ match: true } | { match: false, failure: "mismatch" | "invalid_verifier" }>}
 */
export async function verifyHmac(input) {
  const log = input.log ?? auditLog;
  const started = process.hrtime.bigint();

  try {
    const record = readRecord(input.record);
    let match = false;
    try {
      match = await argon2idVerify(record.verifier, input.keyedPin);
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
        event: "pin_verify_secure",
        outcome: "rejected",
        failure: "invalid_verifier",
        durationMs: elapsedMs(started),
      });
      return { match: false, failure: "invalid_verifier" };
    }
    throw error instanceof PinHashError
      ? error
      : new PinHashError("HASH_FAILED", "PIN verification failed.", { cause: error });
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
    event: "pin_verify_secure",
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

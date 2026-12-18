import { PinHashError } from "./errors.js";
import { ALGORITHM_ID } from "./constants.js";
import { formatVerifier, parseVerifier } from "./parse-verifier.js";
import { resolveContext, resolvePepperId } from "./identifiers.js";

/**
 * @param {{ memoryCost: number, timeCost: number, parallelism: number }} params
 */
function publicParams(params) {
  return {
    memoryCost: params.memoryCost,
    timeCost: params.timeCost,
    parallelism: params.parallelism,
  };
}

/**
 * @param {unknown} declared
 * @param {{ memoryCost: number, timeCost: number, parallelism: number }} params
 */
function sameParams(declared, params) {
  if (declared === null || typeof declared !== "object" || Array.isArray(declared)) {
    return false;
  }
  const record = /** @type {Record<string, unknown>} */ (declared);
  if (Object.keys(record).length !== 3) {
    return false;
  }
  return (
    record.memoryCost === params.memoryCost &&
    record.timeCost === params.timeCost &&
    record.parallelism === params.parallelism
  );
}

/**
 * Stored record. Salt and hash are separate fields. The packed PHC string is rebuilt at verify time.
 * @param {{ pepperId: string, context: string, verifier: string, params: { memoryCost: number, timeCost: number, parallelism: number } }} input
 */
export function createRecord(input) {
  const parsed = parseVerifier(input.verifier);
  if (
    input.params.memoryCost !== parsed.memoryCost ||
    input.params.timeCost !== parsed.timeCost ||
    input.params.parallelism !== parsed.parallelism
  ) {
    throw new PinHashError("INVALID_VERIFIER", "Record params do not match the verifier.");
  }
  return {
    algorithm: ALGORITHM_ID,
    pepperId: input.pepperId,
    context: input.context,
    params: publicParams(parsed),
    salt: parsed.salt,
    hash: parsed.hash,
  };
}

/**
 * @param {unknown} value
 */
export function readRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new PinHashError("INVALID_VERIFIER", "Hash record must be an object.");
  }

  const record = /** @type {Record<string, unknown>} */ (value);
  if (record.algorithm !== ALGORITHM_ID) {
    throw new PinHashError("INVALID_VERIFIER", "Unsupported hash algorithm.");
  }

  const parsed = resolveStoredVerifier(record);
  return {
    algorithm: ALGORITHM_ID,
    pepperId: resolvePepperId(record.pepperId),
    context: resolveContext(record.context),
    params: publicParams(parsed),
    salt: parsed.salt,
    hash: parsed.hash,
    verifier: formatVerifier(parsed),
  };
}

/**
 * Accepts the broken-out salt and hash, and the older packed `verifier` string.
 * When both are present they have to describe the same value.
 * @param {Record<string, unknown>} record
 */
function resolveStoredVerifier(record) {
  const packed = typeof record.verifier === "string" ? parseVerifier(record.verifier) : null;
  if (packed && !sameParams(record.params, packed)) {
    throw new PinHashError("INVALID_VERIFIER", "Record params do not match the verifier.");
  }
  if (packed && typeof record.salt === "string" && record.salt !== packed.salt) {
    throw new PinHashError("INVALID_VERIFIER", "Record salt does not match the verifier.");
  }
  if (packed && typeof record.hash === "string" && record.hash !== packed.hash) {
    throw new PinHashError("INVALID_VERIFIER", "Record hash does not match the verifier.");
  }

  if (packed && typeof record.salt !== "string" && typeof record.hash !== "string") {
    return packed;
  }

  if (typeof record.salt !== "string" || typeof record.hash !== "string") {
    throw new PinHashError("INVALID_VERIFIER", "Hash record is missing a salt and hash.");
  }
  if (record.params === null || typeof record.params !== "object" || Array.isArray(record.params)) {
    throw new PinHashError("INVALID_VERIFIER", "Record params are missing.");
  }

  const parsed = parseVerifier(formatVerifier({
    params: /** @type {{ memoryCost: number, timeCost: number, parallelism: number }} */ (record.params),
    salt: record.salt,
    hash: record.hash,
  }));
  if (!sameParams(record.params, parsed)) {
    throw new PinHashError("INVALID_VERIFIER", "Record params do not match the verifier.");
  }
  return parsed;
}

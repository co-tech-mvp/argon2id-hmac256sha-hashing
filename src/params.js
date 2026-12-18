import { PinHashError } from "./errors.js";
import { DIGEST_BYTES, SALT_BYTES } from "./constants.js";

/**
 * Costs are Argon2's own units: memoryCost is KiB.
 * Defaults follow the OWASP Argon2id recommendation (19 MiB, t=2, p=1).
 * The floor is lower so local timing comparisons still run, and it is still
 * too expensive to treat as a fast hash. Values under the recommended minimum
 * are allowed and logged as a warning.
 */
export const LIMITS = {
  memoryCost: { min: 8192, max: 131072, recommendedMin: 19456 },
  timeCost: { min: 1, max: 4, recommendedMin: 2 },
  parallelism: { min: 1, max: 4, recommendedMin: 1 },
};

export const DEFAULT_PARAMS = {
  memoryCost: LIMITS.memoryCost.recommendedMin,
  timeCost: LIMITS.timeCost.recommendedMin,
  parallelism: LIMITS.parallelism.recommendedMin,
  hashLength: DIGEST_BYTES,
  saltLength: SALT_BYTES,
};

const OVERRIDABLE = new Set(["memoryCost", "timeCost", "parallelism"]);

/**
 * @param {unknown} value
 * @param {{ min: number, max: number }} limit
 * @param {string} name
 */
function assertCost(value, limit, name) {
  if (!Number.isInteger(value) || value < limit.min || value > limit.max) {
    throw new PinHashError(
      "INVALID_PARAMS",
      `${name} must be an integer from ${limit.min} to ${limit.max}.`,
    );
  }
}

/**
 * @param {Record<string, unknown>} [overrides]
 */
export function resolveParams(overrides = {}) {
  if (overrides === null || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new PinHashError("INVALID_PARAMS", "Params must be an object.");
  }

  for (const key of Object.keys(overrides)) {
    if (!OVERRIDABLE.has(key)) {
      throw new PinHashError("INVALID_PARAMS", "Unsupported hash param.");
    }
  }

  const params = {
    memoryCost: overrides.memoryCost ?? DEFAULT_PARAMS.memoryCost,
    timeCost: overrides.timeCost ?? DEFAULT_PARAMS.timeCost,
    parallelism: overrides.parallelism ?? DEFAULT_PARAMS.parallelism,
    hashLength: DIGEST_BYTES,
    saltLength: SALT_BYTES,
  };

  assertCost(params.memoryCost, LIMITS.memoryCost, "memoryCost");
  assertCost(params.timeCost, LIMITS.timeCost, "timeCost");
  assertCost(params.parallelism, LIMITS.parallelism, "parallelism");
  return params;
}

/**
 * @param {{ memoryCost: number, timeCost: number }} params
 */
export function isBelowRecommended(params) {
  return (
    params.memoryCost < LIMITS.memoryCost.recommendedMin ||
    params.timeCost < LIMITS.timeCost.recommendedMin
  );
}

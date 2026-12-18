import { PinHashError } from "../src/errors.js";

/**
 * @param {Record<string, string>} options
 * @param {string} name
 */
export function requiredOption(options, name) {
  const value = options[name];
  if (typeof value !== "string" || value.length === 0) {
    throw new PinHashError("INVALID_PARAMS", `--${name} is required.`);
  }
  return value;
}

/**
 * @param {string} raw
 * @param {string} name
 */
export function readInt(raw, name) {
  if (!/^[1-9]\d{0,6}$/.test(raw)) {
    throw new PinHashError("INVALID_PARAMS", `--${name} must be a positive integer.`);
  }
  return Number(raw);
}

/**
 * @param {Record<string, string>} options
 */
export function readParamOverrides(options) {
  /** @type {{ memoryCost?: number, timeCost?: number, parallelism?: number }} */
  const params = {};
  if (options.memory !== undefined) {
    params.memoryCost = readInt(options.memory, "memory");
  }
  if (options.time !== undefined) {
    params.timeCost = readInt(options.time, "time");
  }
  if (options.parallelism !== undefined) {
    params.parallelism = readInt(options.parallelism, "parallelism");
  }
  return params;
}

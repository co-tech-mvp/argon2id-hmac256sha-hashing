import { PinHashError } from "./errors.js";
import { DEFAULT_CONTEXT, DEFAULT_PEPPER_ID } from "./constants.js";

const TOKEN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/;

/**
 * @param {unknown} context
 * @returns {string}
 */
export function resolveContext(context = DEFAULT_CONTEXT) {
  if (typeof context !== "string" || !TOKEN.test(context)) {
    throw new PinHashError(
      "INVALID_CONTEXT",
      "Context must be 1-32 characters: letters, digits, '.', '_' or '-'.",
    );
  }
  return context;
}

/**
 * @param {unknown} pepperId
 * @returns {string}
 */
export function resolvePepperId(pepperId = DEFAULT_PEPPER_ID) {
  if (typeof pepperId !== "string" || !TOKEN.test(pepperId)) {
    throw new PinHashError(
      "INVALID_PEPPER_ID",
      "Pepper id must be 1-32 characters: letters, digits, '.', '_' or '-'.",
    );
  }
  return pepperId;
}

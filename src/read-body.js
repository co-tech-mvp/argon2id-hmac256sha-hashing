import { PinHashError } from "./errors.js";

/**
 * @param {unknown} body
 * @returns {Record<string, unknown>}
 */
export function readBody(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new PinHashError("INVALID_REQUEST", "Request body must be a JSON object.");
  }
  return /** @type {Record<string, unknown>} */ (body);
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function readId(value) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new PinHashError("INVALID_REQUEST", "id must be a UUID.");
  }
  return value;
}

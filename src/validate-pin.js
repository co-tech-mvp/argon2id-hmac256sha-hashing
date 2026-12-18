import { PinHashError } from "./errors.js";

/**
 * A PIN is a digit string, not a number. `000042` and `42` are not the same secret.
 * @param {unknown} pin
 * @returns {string}
 */
export function validatePin(pin) {
  if (typeof pin !== "string" || pin.length !== 6 || !/^[0-9]{6}$/.test(pin)) {
    throw new PinHashError(
      "INVALID_PIN",
      "PIN must be a string of exactly 6 digits. Keep leading zeros; do not pass a number.",
    );
  }
  return pin;
}

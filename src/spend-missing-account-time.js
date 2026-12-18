import { generatePepper } from "./pepper.js";
import { hashPin } from "./hash-pin.js";
import { zeroize } from "./zeroize.js";

/**
 * Runs the same PIN hashing work when the account does not exist, then drops
 * the result. Login responses can then take similar time for unknown accounts
 * and wrong PINs. The dummy pepper is random per call and is not stored.
 *
 * @param {{
 *   pin: string,
 *   params?: { memoryCost?: number, timeCost?: number, parallelism?: number },
 *   log?: (event: Record<string, unknown>) => void
 * }} input
 */
export async function spendMissingAccountTime(input) {
  const pepper = generatePepper();
  try {
    await hashPin({
      pin: input.pin,
      pepper,
      pepperId: "missing-account",
      params: input.params,
      log: input.log,
    });
    return { performed: true };
  } finally {
    zeroize(pepper);
  }
}

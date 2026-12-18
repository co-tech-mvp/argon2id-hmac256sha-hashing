import { pepperFromEnv } from "../src/pepper.js";

/**
 * @param {Record<string, string>} options
 * @returns {string | Buffer}
 */
export function readPepper(options) {
  if (options["pepper-b64"] !== undefined) {
    process.stderr.write(
      "warning: --pepper-b64 is visible in shell history. Prefer PIN_HASH_PEPPER.\n",
    );
    return options["pepper-b64"];
  }
  return pepperFromEnv();
}

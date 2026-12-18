import { readFile } from "node:fs/promises";
import { verifyPin } from "../../src/verify-pin.js";
import { PinHashError } from "../../src/errors.js";
import { readPepper } from "../read-pepper.js";
import { requiredOption } from "../options.js";
import { warnAboutPinArgument } from "../warn-pin.js";

/**
 * @param {Record<string, string>} options
 */
export async function verifyCommand(options) {
  warnAboutPinArgument();
  const recordPath = requiredOption(options, "record");
  let record;
  try {
    record = JSON.parse(await readFile(recordPath, "utf8"));
  } catch {
    throw new PinHashError("INVALID_VERIFIER", "Could not read the hash record JSON file.");
  }

  const result = await verifyPin({
    pin: requiredOption(options, "pin"),
    record,
    pepper: readPepper(options),
  });

  process.stdout.write(`${JSON.stringify({ match: result.match })}\n`);
  if (!result.match) {
    process.exitCode = 2;
  }
}

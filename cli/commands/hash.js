import { hashPin } from "../../src/hash-pin.js";
import { readPepper } from "../read-pepper.js";
import { readParamOverrides, requiredOption } from "../options.js";
import { warnAboutPinArgument } from "../warn-pin.js";

/**
 * @param {Record<string, string>} options
 */
export async function hashCommand(options) {
  warnAboutPinArgument();
  const { record } = await hashPin({
    pin: requiredOption(options, "pin"),
    pepper: readPepper(options),
    pepperId: options["pepper-id"],
    context: options.context,
    params: readParamOverrides(options),
  });
  process.stdout.write(`${JSON.stringify(record, null, 2)}\n`);
}

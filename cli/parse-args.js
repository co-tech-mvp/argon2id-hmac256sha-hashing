import { PinHashError } from "../src/errors.js";

/**
 * @param {string[]} argv
 * @returns {{ command: string, options: Record<string, string> }}
 */
export function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (!command || command === "help" || command === "--help" || command === "-h") {
    return { command: "help", options: {} };
  }

  /** @type {Record<string, string>} */
  const options = {};
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith("--") || token.length < 3) {
      throw new PinHashError("INVALID_PARAMS", `Unexpected argument "${token}".`);
    }
    const key = token.slice(2);
    const value = rest[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new PinHashError("INVALID_PARAMS", `Missing value for --${key}.`);
    }
    if (Object.hasOwn(options, key)) {
      throw new PinHashError("INVALID_PARAMS", `Duplicate option --${key}.`);
    }
    options[key] = value;
    index += 1;
  }

  return { command, options };
}

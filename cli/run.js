import { PinHashError } from "../src/errors.js";
import { loadPepperEnv } from "./load-env.js";
import { parseArgs } from "./parse-args.js";
import { printHelp } from "./help.js";
import { generatePepperCommand } from "./commands/generate-pepper.js";
import { hashCommand } from "./commands/hash.js";
import { verifyCommand } from "./commands/verify.js";
import { demoCommand } from "./commands/demo.js";

const COMMANDS = new Map([
  ["generate-pepper", generatePepperCommand],
  ["hash", hashCommand],
  ["verify", verifyCommand],
  ["demo", demoCommand],
]);

async function main() {
  loadPepperEnv();
  const { command, options } = parseArgs(process.argv.slice(2));
  if (command === "help") {
    printHelp();
    return;
  }

  const run = COMMANDS.get(command);
  if (!run) {
    throw new PinHashError("INVALID_PARAMS", `Unknown command "${command}".`);
  }
  await run(options);
}

main().catch((error) => {
  if (error instanceof PinHashError) {
    process.stderr.write(`${error.code}: ${error.message}\n`);
    if (error.cause instanceof Error && error.cause.message) {
      process.stderr.write(`cause: ${error.cause.message}\n`);
    }
  } else {
    process.stderr.write("PIN hashing failed.\n");
  }
  process.exitCode = 1;
});

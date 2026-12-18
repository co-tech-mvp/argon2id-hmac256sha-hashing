import { LIMITS } from "../src/params.js";
import { PEPPER_ENV } from "../src/pepper.js";

export function printHelp() {
  process.stdout.write(`Argon2id + HMAC-SHA256 PIN hash POC

Usage:
  npm run generate-pepper
  npm run hash -- --pin 123456 [--memory KiB] [--time n] [--parallelism n] [--pepper-id v1] [--context pin-v1]
  npm run verify -- --pin 123456 --record ./record.json
  npm run demo

Pepper:
  ${PEPPER_ENV} must be the 43-character base64url secret from generate-pepper.
  hash and verify read it from .env in the current directory.
  A value already in the process environment wins over .env.
  --pepper-b64 is accepted for a local test. It is written into shell history.

Costs:
  --memory     KiB, ${LIMITS.memoryCost.min}-${LIMITS.memoryCost.max}, recommended ${LIMITS.memoryCost.recommendedMin}
  --time       iterations, ${LIMITS.timeCost.min}-${LIMITS.timeCost.max}, recommended ${LIMITS.timeCost.recommendedMin}
  --parallelism ${LIMITS.parallelism.min}-${LIMITS.parallelism.max}, recommended ${LIMITS.parallelism.recommendedMin}

verify exit codes:
  0  PIN matches
  2  PIN does not match, or the stored record is not usable
  1  the PIN, pepper, or command was rejected

Stdout is the test result. The audit log is JSON on stderr, with the PIN and pepper redacted.
`);
}

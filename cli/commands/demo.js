import { hashPin } from "../../src/hash-pin.js";
import { verifyPin } from "../../src/verify-pin.js";
import { generatePepper } from "../../src/pepper.js";
import { PinHashError } from "../../src/errors.js";
import { zeroize } from "../../src/zeroize.js";

const SILENT = () => {};

/**
 * Local walk-through. The pepper exists only in this process.
 * Functional steps use the minimum allowed cost so the demo returns quickly.
 * The last section times the recommended cost against cheaper and stronger memory settings.
 */
export async function demoCommand() {
  const pepper = generatePepper();
  const otherPepper = generatePepper();
  const fast = { memoryCost: 8192, timeCost: 1, parallelism: 1 };

  process.stdout.write("Argon2id + HMAC-SHA256 PIN demo\n");
  process.stdout.write("Pepper: ephemeral 32-byte secret, not printed and not stored.\n");
  process.stdout.write("Functional steps use memoryCost 8192 KiB and timeCost 1.\n");
  process.stdout.write("That is below the OWASP minimum and is only for this local demo.\n\n");

  await expectRejection("12345");
  await expectRejection("1234567");
  await expectRejection("12 456");

  const leading = await hashPin({
    pin: "000042",
    pepper,
    params: fast,
    log: SILENT,
  });
  const leadingCheck = await verifyPin({
    pin: "000042",
    record: leading.record,
    pepper,
    log: SILENT,
  });
  process.stdout.write(
    `Leading zeros: hash("000042") verifies ${leadingCheck.match}. The value is the 6-character string, not the number 42.\n`,
  );

  const first = await hashPin({ pin: "123456", pepper, params: fast, log: SILENT });
  const second = await hashPin({ pin: "123456", pepper, params: fast, log: SILENT });
  process.stdout.write(
    `Same PIN, two hashes: salts differ = ${first.record.salt !== second.record.salt}.\n`,
  );
  process.stdout.write(`Salt: ${first.record.salt}\n`);
  process.stdout.write(`Hash: ${first.record.hash}\n`);

  const match = await verifyPin({
    pin: "123456",
    record: first.record,
    pepper,
    log: SILENT,
  });
  const wrongPin = await verifyPin({
    pin: "123457",
    record: first.record,
    pepper,
    log: SILENT,
  });
  const wrongPepper = await verifyPin({
    pin: "123456",
    record: first.record,
    pepper: otherPepper,
    log: SILENT,
  });
  process.stdout.write(`Verify correct PIN: ${match.match}\n`);
  process.stdout.write(`Verify off-by-one PIN: ${wrongPin.match}\n`);
  process.stdout.write(`Verify correct PIN with other pepper: ${wrongPepper.match}\n\n`);

  process.stdout.write("Memory cost timing for one hash of the same PIN (timeCost 2, parallelism 1):\n");
  for (const memoryCost of [8192, 19456, 65536]) {
    const timed = await hashPin({
      pin: "123456",
      pepper,
      params: { memoryCost, timeCost: 2, parallelism: 1 },
      log: SILENT,
    });
    const label = memoryLabel(memoryCost);
    process.stdout.write(`  memoryCost ${memoryCost} KiB (${label}): ${timed.durationMs} ms\n`);
  }

  process.stdout.write("\nStdout above is local test output. Do not ship it to a log pipeline.\n");
  zeroize(pepper);
  zeroize(otherPepper);
}

/**
 * @param {number} memoryCost
 */
function memoryLabel(memoryCost) {
  if (memoryCost === 19456) {
    return "recommended";
  }
  if (memoryCost < 19456) {
    return "below recommended";
  }
  return "higher memory";
}

/**
 * @param {string} pin
 */
async function expectRejection(pin) {
  const pepper = generatePepper();
  try {
    await hashPin({
      pin,
      pepper,
      params: { memoryCost: 8192, timeCost: 1, parallelism: 1 },
      log: SILENT,
    });
    process.stdout.write(`Reject "${pin}": expected a rejection, but hashing succeeded.\n`);
  } catch (error) {
    const code = error instanceof PinHashError ? error.code : "ERROR";
    process.stdout.write(`Reject "${pin}": ${code}\n`);
  } finally {
    zeroize(pepper);
  }
}

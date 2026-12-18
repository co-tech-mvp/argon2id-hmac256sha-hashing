import assert from "node:assert/strict";
import test from "node:test";
import { hashPin } from "../src/hash-pin.js";
import { verifyPin } from "../src/verify-pin.js";
import { spendMissingAccountTime } from "../src/spend-missing-account-time.js";
import { encodePepper, generatePepper } from "../src/pepper.js";
import { PinHashError } from "../src/errors.js";
import { formatVerifier } from "../src/parse-verifier.js";

const FAST = { memoryCost: 8192, timeCost: 1, parallelism: 1 };

function collectLogs() {
  /** @type {Record<string, unknown>[]} */
  const events = [];
  return {
    events,
    log(event) {
      events.push(event);
    },
  };
}

test("same PIN and pepper produce different verifiers that both verify", async () => {
  const pepper = generatePepper();
  const logs = collectLogs();
  const first = await hashPin({ pin: "123456", pepper, params: FAST, log: logs.log });
  const second = await hashPin({ pin: "123456", pepper, params: FAST, log: logs.log });

  assert.equal("verifier" in first.record, false);
  assert.notEqual(first.record.salt, second.record.salt);
  assert.notEqual(first.record.hash, second.record.hash);
  assert.equal(first.record.algorithm, "argon2id-hmac-sha256-v1");
  assert.equal(JSON.stringify(first.record).includes("123456"), false);

  const match = await verifyPin({ pin: "123456", record: first.record, pepper, log: logs.log });
  const also = await verifyPin({ pin: "123456", record: second.record, pepper, log: logs.log });
  assert.deepEqual(match, { match: true });
  assert.deepEqual(also, { match: true });
});

test("wrong PIN, wrong pepper, and wrong context do not match", async () => {
  const pepper = generatePepper();
  const logs = collectLogs();
  const { record } = await hashPin({
    pin: "000042",
    pepper,
    context: "pin-v1",
    params: FAST,
    log: logs.log,
  });

  assert.deepEqual(
    await verifyPin({ pin: "000043", record, pepper, log: logs.log }),
    { match: false, failure: "mismatch" },
  );
  assert.deepEqual(
    await verifyPin({ pin: "000042", record, pepper: generatePepper(), log: logs.log }),
    { match: false, failure: "mismatch" },
  );

  const shifted = { ...record, context: "pin-v2" };
  assert.deepEqual(
    await verifyPin({ pin: "000042", record: shifted, pepper, log: logs.log }),
    { match: false, failure: "mismatch" },
  );
});

test("a tampered algorithm or cost is an invalid verifier, not a PIN mismatch", async () => {
  const pepper = generatePepper();
  const logs = collectLogs();
  const { record } = await hashPin({ pin: "555555", pepper, params: FAST, log: logs.log });

  const downgraded = {
    ...record,
    params: { ...record.params, memoryCost: 8 },
  };
  assert.deepEqual(
    await verifyPin({ pin: "555555", record: downgraded, pepper, log: logs.log }),
    { match: false, failure: "invalid_verifier" },
  );

  const lied = {
    algorithm: record.algorithm,
    pepperId: record.pepperId,
    context: record.context,
    params: { ...record.params, timeCost: 2 },
    verifier: formatVerifier(record),
  };
  assert.deepEqual(
    await verifyPin({ pin: "555555", record: lied, pepper, log: logs.log }),
    { match: false, failure: "invalid_verifier" },
  );

  const otherType = { ...record, algorithm: "argon2id-hmac-sha256-v0" };
  assert.deepEqual(
    await verifyPin({ pin: "555555", record: otherType, pepper, log: logs.log }),
    { match: false, failure: "invalid_verifier" },
  );
});

test("logs redact the PIN and the encoded pepper", async () => {
  const pepper = generatePepper();
  const encoded = encodePepper(pepper);
  const logs = collectLogs();
  await hashPin({ pin: "246810", pepper: encoded, params: FAST, log: logs.log });
  const encodedLog = JSON.stringify(logs.events);
  assert.equal(encodedLog.includes("246810"), false);
  assert.equal(encodedLog.includes(encoded), false);
  assert.match(encodedLog, /\[REDACTED\]/);
  assert.match(encodedLog, /below_recommended_minimum/);
});

test("default costs hash and verify", async () => {
  const pepper = generatePepper();
  const logs = collectLogs();
  const { record } = await hashPin({ pin: "135790", pepper, log: logs.log });
  assert.equal(record.params.memoryCost, 19456);
  assert.equal(record.params.timeCost, 2);
  const result = await verifyPin({ pin: "135790", record, pepper, log: logs.log });
  assert.deepEqual(result, { match: true });

  const packed = {
    algorithm: record.algorithm,
    pepperId: record.pepperId,
    context: record.context,
    params: record.params,
    verifier: formatVerifier(record),
  };
  const packedResult = await verifyPin({ pin: "135790", record: packed, pepper, log: logs.log });
  assert.deepEqual(packedResult, { match: true });
});

test("missing-account equalization spends a hash and returns no verifier", async () => {
  const logs = collectLogs();
  const result = await spendMissingAccountTime({ pin: "135790", params: FAST, log: logs.log });
  assert.deepEqual(result, { performed: true });
  assert.equal(JSON.stringify(result).includes("verifier"), false);
  assert.equal(logs.events.at(-1)?.pepperId, "missing-account");
});

test("invalid PIN is rejected before hashing", async () => {
  await assert.rejects(
    () => hashPin({ pin: "12345", pepper: generatePepper(), params: FAST, log: () => {} }),
    (error) => error instanceof PinHashError && error.code === "INVALID_PIN",
  );
});

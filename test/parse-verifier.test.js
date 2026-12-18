import assert from "node:assert/strict";
import test from "node:test";
import { formatVerifier, parseVerifier } from "../src/parse-verifier.js";
import { PinHashError } from "../src/errors.js";

const SALT = "AAAAAAAAAAAAAAAAAAAAAA";
const HASH = "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";

test("accepts an Argon2id v19 verifier inside the cost cap", () => {
  const parsed = parseVerifier(`$argon2id$v=19$m=19456,t=2,p=1$${SALT}$${HASH}`);
  assert.deepEqual(parsed, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    salt: SALT,
    hash: HASH,
  });
  assert.equal(formatVerifier(parsed), `$argon2id$v=19$m=19456,t=2,p=1$${SALT}$${HASH}`);
});

test("rejects other Argon2 types, downgraded costs, and oversized costs", () => {
  const samples = [
    `$argon2i$v=19$m=19456,t=2,p=1$${SALT}$${HASH}`,
    `$argon2d$v=19$m=19456,t=2,p=1$${SALT}$${HASH}`,
    `$argon2id$v=16$m=19456,t=2,p=1$${SALT}$${HASH}`,
    `$argon2id$v=19$m=8,t=1,p=1$${SALT}$${HASH}`,
    `$argon2id$v=19$m=999999,t=2,p=1$${SALT}$${HASH}`,
    `$argon2id$v=19$m=19456,t=2,p=1$${SALT.slice(0, 10)}$${HASH}`,
    "",
  ];
  for (const verifier of samples) {
    assert.throws(() => parseVerifier(verifier), (error) => {
      assert.ok(error instanceof PinHashError);
      assert.equal(error.code, "INVALID_VERIFIER");
      return true;
    });
  }
});

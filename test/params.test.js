import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_PARAMS, isBelowRecommended, resolveParams } from "../src/params.js";
import { PinHashError } from "../src/errors.js";

test("defaults to the OWASP Argon2id costs", () => {
  assert.deepEqual(resolveParams(), {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    hashLength: 32,
    saltLength: 16,
  });
  assert.equal(DEFAULT_PARAMS.memoryCost, 19456);
  assert.equal(isBelowRecommended(resolveParams()), false);
});

test("allows the local timing floor and rejects costs outside the cap", () => {
  const low = resolveParams({ memoryCost: 8192, timeCost: 1, parallelism: 1 });
  assert.equal(isBelowRecommended(low), true);
  for (const overrides of [
    { memoryCost: 8191 },
    { memoryCost: 131073 },
    { timeCost: 5 },
    { parallelism: 8 },
    { hashLength: 16 },
    { saltLength: 8 },
  ]) {
    assert.throws(() => resolveParams(overrides), (error) => {
      assert.ok(error instanceof PinHashError);
      assert.equal(error.code, "INVALID_PARAMS");
      return true;
    });
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { decodePepper, encodePepper, generatePepper, pepperFromEnv } from "../src/pepper.js";
import { PinHashError } from "../src/errors.js";

test("generated peppers round-trip through base64url", () => {
  const pepper = generatePepper();
  const encoded = encodePepper(pepper);
  assert.match(encoded, /^[A-Za-z0-9_-]{43}$/);
  assert.deepEqual(decodePepper(encoded), pepper);
  assert.deepEqual(decodePepper(pepper), pepper);
  assert.notEqual(decodePepper(pepper), pepper);
});

test("rejects short, padded, and dirty peppers", () => {
  const encoded = encodePepper(generatePepper());
  for (const value of [
    encoded.slice(0, 42),
    `${encoded}=`,
    ` ${encoded}`,
    `${encoded.slice(0, 42)}+`,
    Buffer.alloc(16),
    "not-a-pepper",
  ]) {
    assert.throws(() => decodePepper(value), (error) => {
      assert.ok(error instanceof PinHashError);
      assert.equal(error.code, "INVALID_PEPPER");
      return true;
    });
  }
});

test("reads the pepper only from PIN_HASH_PEPPER", () => {
  const encoded = encodePepper(generatePepper());
  assert.deepEqual(pepperFromEnv({ PIN_HASH_PEPPER: encoded }), decodePepper(encoded));
  assert.throws(() => pepperFromEnv({}), /PIN_HASH_PEPPER is not set/);
});

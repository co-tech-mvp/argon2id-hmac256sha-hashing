import assert from "node:assert/strict";
import test from "node:test";
import { validatePin } from "../src/validate-pin.js";
import { PinHashError } from "../src/errors.js";

test("accepts a 6-digit string, including leading zeros", () => {
  assert.equal(validatePin("000042"), "000042");
  assert.equal(validatePin("123456"), "123456");
});

test("rejects numbers, short values, and non-digits", () => {
  for (const pin of [42, "42", "12345", "1234567", "12345a", "12 456", "١٢٣٤٥٦", ""]) {
    assert.throws(() => validatePin(pin), (error) => {
      assert.ok(error instanceof PinHashError);
      assert.equal(error.code, "INVALID_PIN");
      if (typeof pin === "string" && pin.length > 0) {
        assert.equal(error.message.includes(pin), false);
      }
      return true;
    });
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { decodeHmac } from "../src/decode-hmac.js";
import { PinHashError } from "../src/errors.js";

test("decodes a 43-character base64url HMAC", () => {
  const encoded = Buffer.alloc(32, 7).toString("base64url");
  assert.equal(decodeHmac(encoded).length, 32);
});

test("rejects a short or dirty HMAC", () => {
  const encoded = Buffer.alloc(32, 7).toString("base64url");
  for (const value of [encoded.slice(0, 42), `${encoded}=`, "not-a-hash", ""]) {
    assert.throws(() => decodeHmac(value), (error) => {
      assert.ok(error instanceof PinHashError);
      assert.equal(error.code, "INVALID_HASH");
      return true;
    });
  }
});

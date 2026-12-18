import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { buildHmacInput } from "../src/build-hmac-input.js";
import { hmacPin } from "../src/hmac-pin.js";

test("prefixes the context length so concatenated splits do not collide", () => {
  const left = buildHmacInput("cdef", "ab");
  const right = buildHmacInput("def", "abc");
  assert.equal(Buffer.concat([Buffer.from("ab"), Buffer.from("cdef")]).equals(Buffer.concat([Buffer.from("abc"), Buffer.from("def")])), true);
  assert.equal(left.equals(right), false);
  assert.deepEqual([...left.subarray(0, 2)], [0x00, 0x02]);
});

test("locks the v1 HMAC input for pin 123456 and context pin-v1", () => {
  const message = buildHmacInput("123456", "pin-v1");
  assert.equal(message.toString("hex"), "000670696e2d7631313233343536");

  const pepper = Buffer.alloc(32, 0x11);
  const mac = hmacPin("123456", pepper, "pin-v1");
  const independent = createHmac("sha256", pepper).update(message).digest();
  assert.deepEqual(mac, independent);
  assert.equal(mac.toString("hex"), "741e0b8ce5fc1b735a20297c2d2da3b3aacf8b3020f747d8efb068a86c7e53f3");
  assert.notDeepEqual(mac, hmacPin("123456", Buffer.alloc(32, 0x12), "pin-v1"));
});

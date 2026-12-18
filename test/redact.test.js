import assert from "node:assert/strict";
import test from "node:test";
import { redactEvent, redactVerifier } from "../src/redact.js";

test("audit events keep costs and drop the PIN, pepper, salt, and hash", () => {
  const verifier =
    "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$RdescudvJCsgt3ubbbbbbbbbbbbbbbbbbbbbbbb";
  const event = redactEvent({
    event: "pin_hash",
    pin: "246810",
    pepper: "this-is-the-pepper-value-do-not-keep",
    verifier,
    params: { memoryCost: 19456, timeCost: 2, parallelism: 1 },
  });
  const encoded = JSON.stringify(event);
  assert.equal(encoded.includes("246810"), false);
  assert.equal(encoded.includes("this-is-the-pepper-value-do-not-keep"), false);
  assert.equal(encoded.includes("c29tZXNhbHRzb21lc2FsdA"), false);
  assert.equal(event.pin, "[REDACTED]");
  assert.equal(event.pepper, "[REDACTED]");
  assert.equal(event.verifierPreview, redactVerifier(verifier));
  assert.equal(event.verifier, undefined);
  assert.match(event.verifierPreview, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$\[REDACTED\]$/);
});

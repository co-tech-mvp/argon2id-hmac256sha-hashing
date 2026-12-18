import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/create-app.ts";
import { encodePepper, generatePepper } from "../src/pepper.js";
import { hmacPin } from "../src/hmac-pin.js";
import { DEFAULT_CONTEXT } from "../src/constants.js";

const pepper = generatePepper();
process.env.PIN_HASH_PEPPER = encodePepper(pepper);

/**
 * @param {import("@nestjs/common").INestApplication} app
 * @param {string} path
 * @param {unknown} body
 */
async function post(app, path, body) {
  const address = app.getHttpServer().address();
  const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test("create, raw verify, and secure verify", async () => {
  const app = await createApp();
  await app.listen(0);
  try {
    const created = await post(app, "/records", { pin: "123456" });
    assert.equal(created.status, 201);
    assert.equal(typeof created.body.id, "string");
    assert.equal("pin" in created.body, false);
    assert.equal("salt" in created.body, false);
    assert.equal("hash" in created.body, false);

    const rawMatch = await post(app, "/verify/raw", { id: created.body.id, pin: "123456" });
    assert.equal(rawMatch.status, 200);
    assert.deepEqual(rawMatch.body, { success: true });

    const rawMiss = await post(app, "/verify/raw", { id: created.body.id, pin: "654321" });
    assert.equal(rawMiss.status, 200);
    assert.deepEqual(rawMiss.body, { success: false });

    const hashed = await post(app, "/hash", { pin: "123456" });
    assert.equal(hashed.status, 200);
    assert.equal(typeof hashed.body.hash, "string");
    assert.equal(hashed.body.hash, hmacPin("123456", pepper, DEFAULT_CONTEXT).toString("base64url"));

    const digest = hashed.body.hash;
    const secureMatch = await post(app, "/verify/secure", { id: created.body.id, hash: digest });
    assert.equal(secureMatch.status, 200);
    assert.deepEqual(secureMatch.body, { success: true });

    const wrongDigest = hmacPin("654321", pepper, DEFAULT_CONTEXT).toString("base64url");
    const secureMiss = await post(app, "/verify/secure", { id: created.body.id, hash: wrongDigest });
    assert.equal(secureMiss.status, 200);
    assert.deepEqual(secureMiss.body, { success: false });

    const missing = await post(app, "/verify/raw", {
      id: "00000000-0000-4000-8000-000000000000",
      pin: "123456",
    });
    assert.equal(missing.status, 200);
    assert.deepEqual(missing.body, { success: false });
  } finally {
    await app.close();
  }
});

test("invalid pin and hash return 400", async () => {
  const app = await createApp();
  await app.listen(0);
  try {
    const badPin = await post(app, "/records", { pin: "12345" });
    assert.equal(badPin.status, 400);
    assert.equal(badPin.body.error, "INVALID_PIN");

    const badHashPin = await post(app, "/hash", { pin: "12345" });
    assert.equal(badHashPin.status, 400);
    assert.equal(badHashPin.body.error, "INVALID_PIN");

    const created = await post(app, "/records", { pin: "000042" });
    const badHash = await post(app, "/verify/secure", { id: created.body.id, hash: "short" });
    assert.equal(badHash.status, 400);
    assert.equal(badHash.body.error, "INVALID_HASH");
  } finally {
    await app.close();
  }
});

test("swagger docs are served", async () => {
  const app = await createApp();
  await app.listen(0);
  try {
    const address = app.getHttpServer().address();
    const docs = await fetch(`http://127.0.0.1:${address.port}/`);
    const spec = await fetch(`http://127.0.0.1:${address.port}/openapi.json`);
    const document = await spec.json();
    assert.equal(docs.status, 200);
    assert.equal(spec.status, 200);
    assert.equal(document.paths["/records"] !== undefined, true);
    assert.equal(document.paths["/hash"] !== undefined, true);
    assert.equal(document.paths["/verify/raw"] !== undefined, true);
    assert.equal(document.paths["/verify/secure"] !== undefined, true);
  } finally {
    await app.close();
  }
});

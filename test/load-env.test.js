import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadPepperEnv, pepperValueFromEnvFile } from "../src/load-pepper-env.js";
import { encodePepper, generatePepper } from "../src/pepper.js";

test("reads a quoted or exported pepper and ignores other lines", () => {
  const pepper = encodePepper(generatePepper());
  const text = ["# comment", "OTHER=value", `export PIN_HASH_PEPPER='${pepper}'`, ""].join("\n");
  assert.equal(pepperValueFromEnvFile(text), pepper);
  assert.equal(pepperValueFromEnvFile("# PIN_HASH_PEPPER=not-this\n"), "");
});

test("fills an empty environment from .env and leaves a real environment value in place", async () => {
  const fromFile = encodePepper(generatePepper());
  const fromEnv = encodePepper(generatePepper());
  const directory = await mkdtemp(join(tmpdir(), "pin-hash-load-"));
  const filePath = join(directory, ".env");
  try {
    await writeFile(filePath, `PIN_HASH_PEPPER=${fromFile}\n`);
    const empty = {};
    assert.equal(loadPepperEnv(empty, filePath), true);
    assert.equal(empty.PIN_HASH_PEPPER, fromFile);

    const existing = { PIN_HASH_PEPPER: fromEnv };
    assert.equal(loadPepperEnv(existing, filePath), false);
    assert.equal(existing.PIN_HASH_PEPPER, fromEnv);
    assert.equal(loadPepperEnv({}, join(directory, "missing.env")), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

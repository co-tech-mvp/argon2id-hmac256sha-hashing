import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { encodePepper, generatePepper } from "../src/pepper.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "cli", "run.js");

/**
 * @param {string[]} args
 * @param {{ env?: NodeJS.ProcessEnv, cwd?: string, omit?: string[] }} [options]
 */
function runCli(args, options = {}) {
  const childEnv = { ...process.env, ...options.env };
  for (const key of options.omit ?? []) {
    delete childEnv[key];
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], {
      cwd: options.cwd ?? root,
      env: childEnv,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

test("the CLI hashes a PIN and verifies it without logging the secret", async () => {
  const pepper = encodePepper(generatePepper());
  const directory = await mkdtemp(join(tmpdir(), "pin-hash-"));
  const recordPath = join(directory, "record.json");
  try {
    const hashed = await runCli(
      ["hash", "--pin", "123456", "--memory", "8192", "--time", "1", "--parallelism", "1"],
      { env: { PIN_HASH_PEPPER: pepper } },
    );
    assert.equal(hashed.code, 0);
    const record = JSON.parse(hashed.stdout);
    assert.equal(record.algorithm, "argon2id-hmac-sha256-v1");
    assert.equal(record.params.memoryCost, 8192);
    assert.equal("pin" in record, false);
    assert.equal("pepper" in record, false);
    assert.equal(hashed.stderr.includes("123456"), false);
    assert.equal(hashed.stderr.includes(pepper), false);
    assert.match(hashed.stderr, /\[REDACTED\]/);

    await writeFile(recordPath, hashed.stdout);

    const matched = await runCli(["verify", "--pin", "123456", "--record", recordPath], {
      env: { PIN_HASH_PEPPER: pepper },
    });
    assert.equal(matched.code, 0);
    assert.equal(matched.stdout.trim(), '{"match":true}');
    assert.equal(matched.stderr.includes(pepper), false);

    const missed = await runCli(["verify", "--pin", "654321", "--record", recordPath], {
      env: { PIN_HASH_PEPPER: pepper },
    });
    assert.equal(missed.code, 2);
    assert.equal(missed.stdout.trim(), '{"match":false}');
    assert.match(missed.stderr, /"failure":"mismatch"/);
    assert.equal(missed.stderr.includes("654321"), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("hash reads PIN_HASH_PEPPER from .env in the current directory", async () => {
  const pepper = encodePepper(generatePepper());
  const directory = await mkdtemp(join(tmpdir(), "pin-hash-env-"));
  try {
    await writeFile(join(directory, ".env"), `# local secret\nexport PIN_HASH_PEPPER="${pepper}"\n`);
    const hashed = await runCli(
      ["hash", "--pin", "123456", "--memory", "8192", "--time", "1", "--parallelism", "1"],
      { cwd: directory, omit: ["PIN_HASH_PEPPER"] },
    );
    assert.equal(hashed.code, 0);
    assert.equal(hashed.stderr.includes(pepper), false);
    assert.equal(hashed.stderr.includes("is not set"), false);
    assert.equal(JSON.parse(hashed.stdout).algorithm, "argon2id-hmac-sha256-v1");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("generate-pepper prints only the secret on stdout", async () => {
  const generated = await runCli(["generate-pepper"]);
  assert.equal(generated.code, 0);
  const pepper = generated.stdout.trim();
  assert.match(pepper, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(generated.stderr.includes(pepper), false);
});

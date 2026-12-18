import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PinHashError } from "../src/errors.js";
import { PEPPER_ENV } from "../src/pepper.js";

const PEPPER_LINE = new RegExp(`^(?:export\\s+)?${PEPPER_ENV}\\s*=\\s*(.*)$`);

/**
 * Copies PIN_HASH_PEPPER from .env when the process does not already have one.
 * An existing process value wins, so a shell or secret manager overrides the file.
 * Only this key is copied. The value is never logged.
 * @param {NodeJS.ProcessEnv} [env]
 * @param {string} [filePath]
 * @returns {boolean} true when the file supplied the value
 */
export function loadPepperEnv(env = process.env, filePath = resolve(process.cwd(), ".env")) {
  if (typeof env[PEPPER_ENV] === "string" && env[PEPPER_ENV].length > 0) {
    return false;
  }

  let text;
  try {
    text = readFileSync(filePath, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw new PinHashError("INVALID_PEPPER", "Could not read .env.");
  }

  const value = pepperValueFromEnvFile(text);
  if (!value) {
    return false;
  }
  env[PEPPER_ENV] = value;
  return true;
}

/**
 * @param {string} text
 * @returns {string}
 */
export function pepperValueFromEnvFile(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const match = PEPPER_LINE.exec(trimmed);
    if (!match) {
      continue;
    }
    return unquote(match[1].trim());
  }
  return "";
}

/**
 * @param {string} value
 * @returns {string}
 */
function unquote(value) {
  if (value.length < 2) {
    return value;
  }
  const first = value[0];
  const last = value[value.length - 1];
  if ((first === "\"" && last === "\"") || (first === "'" && last === "'")) {
    return value.slice(1, -1);
  }
  return value;
}

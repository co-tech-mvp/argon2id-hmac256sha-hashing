import argon2 from "argon2";

/**
 * Argon2id over the HMAC digest. The digest is the password argument.
 * A new random salt is generated inside this call and stored in the PHC string.
 * @param {Buffer} keyedPin
 * @param {{ memoryCost: number, timeCost: number, parallelism: number, hashLength: number, saltLength: number }} params
 * @returns {Promise<string>}
 */
export async function argon2idHash(keyedPin, params) {
  return argon2.hash(keyedPin, {
    type: argon2.argon2id,
    memoryCost: params.memoryCost,
    timeCost: params.timeCost,
    parallelism: params.parallelism,
    hashLength: params.hashLength,
    saltLength: params.saltLength,
  });
}

/**
 * Constant-time check inside the Argon2 library. Wrong password resolves false.
 * Malformed input rejects.
 * @param {string} verifier
 * @param {Buffer} keyedPin
 * @returns {Promise<boolean>}
 */
export async function argon2idVerify(verifier, keyedPin) {
  return argon2.verify(verifier, keyedPin);
}

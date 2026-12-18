/** Stored-record identifier. Bump only when the encoding or construction changes. */
export const ALGORITHM_ID = "argon2id-hmac-sha256-v1";

/** Domain separator mixed into the HMAC so this MAC cannot be reused as a password hash. */
export const DEFAULT_CONTEXT = "pin-v1";

/** Label for the pepper the caller stored outside the database. */
export const DEFAULT_PEPPER_ID = "v1";

/** Argon2id PHC version embedded in the verifier. */
export const ARGON2_VERSION = 19;

/** HMAC-SHA256 digest and Argon2 hash length. Fixed for this algorithm id. */
export const DIGEST_BYTES = 32;

/** Random salt length. Fixed for this algorithm id. The salt is stored inside the PHC string. */
export const SALT_BYTES = 16;

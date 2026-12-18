# Argon2id + HMAC-SHA256 PIN hash

Local proof of concept for hashing a 6-digit PIN. The library turns a PIN into a stored verifier. The CLI exercises that library with different PINs and Argon2 cost settings.

This is a hashing construction, not a login system. It does not rate-limit guesses, lock accounts, or store the pepper.

## What the two algorithms do

A 6-digit PIN has 1,000,000 possible values, about 20 bits. The two algorithms cover two different failures:

| Piece | Job |
| --- | --- |
| HMAC-SHA256 | Mixes in a 32-byte secret pepper so a stolen verifier cannot be checked without that pepper. HMAC alone can test millions of PINs per second, so it is the pepper step |
| Argon2id | Memory-hard hash so each guess costs RAM and time. The salt and the cost settings are stored with the hash |

Argon2id also has its own secret parameter. This package does not use it. The pepper step is HMAC-SHA256 so the construction stays explicit and can later move into an HSM or KMS that already supports HMAC.

## Construction

`argon2id-hmac-sha256-v1` does this:

1. Treat the PIN as a 6-character string. `000042` is not `42`.
2. Build `uint16be(context length) || utf8(context) || utf8(pin)`. The default context is `pin-v1`.
3. Compute `HMAC-SHA256(key = pepper, message)`. The pepper is the HMAC key, so the PIN is bound to a server-side secret before the slow hash. The length prefix keeps two different context/PIN splits from producing the same input. The digest is 32 bytes.
4. Hash that digest with Argon2id, a fresh 16-byte salt, and a 32-byte output.
5. Store the record below. Do not store the PIN, the pepper, or the HMAC digest.

```json
{
  "algorithm": "argon2id-hmac-sha256-v1",
  "pepperId": "v1",
  "context": "pin-v1",
  "params": { "memoryCost": 19456, "timeCost": 2, "parallelism": 1 },
  "salt": "<16-byte salt, base64>",
  "hash": "<32-byte Argon2 hash, base64>"
}
```

Verification repeats the HMAC with the same pepper and context, then calls Argon2id verify. The comparison happens inside Argon2. The same PIN hashed twice produces two different verifiers because the salt is random. Both still verify.

The pepper never goes in the database. `pepperId` is only a label so the app can load the matching secret. Losing the pepper means those verifiers cannot be checked. A pepper stored in the same database as the verifiers does not count as a pepper.

## What a 6-digit PIN still needs

Hashing does not make a 6-digit PIN a strong secret.

- Someone who has the pepper and the verifiers can try all 1,000,000 PINs. At roughly 20 ms per Argon2id guess, one core spends a few hours per account. More memory makes that slower. It does not make the search large.
- Someone who does not have the pepper cannot test those guesses. The pepper is the control that matters if the database is copied.
- Someone who can call the login endpoint never needs the database. Slow hashing only raises the cost of each online guess. The account still needs a small attempt budget, lockout, and alerting. Those are application controls, and they are not in this package.
- HMAC-SHA256 by itself is the wrong tool for the PIN. It would fall to an offline scan of one million values almost immediately.

Default Argon2id settings are the OWASP configuration: 19 MiB (`memoryCost` 19456 KiB), 2 iterations, parallelism 1. The CLI can go down to 8 MiB and 1 iteration so timing comparisons finish quickly. Hashes below the recommendation are created, they verify, and the audit log records `below_recommended_minimum`. Costs above 128 MiB, 4 iterations, or parallelism 4 are rejected so a bad parameter cannot stall the process. Argon2d, Argon2i, and other PHC versions are rejected.

Changing `m`, `t`, or `p` inside an existing verifier does not turn it into a cheaper valid hash. The stored hash bytes were produced at the original cost, and the parser also refuses costs outside the range above.

## What you run

```sh
npm install
npm test
npm run demo
```

`npm run demo` uses an ephemeral pepper, checks leading zeros, shows that a new salt changes the hash, checks a wrong PIN and a wrong pepper, then times three memory settings. The hash command writes `salt` and `hash` as separate fields.

```sh
npm run generate-pepper
```

Put that value in `.env` as `PIN_HASH_PEPPER=...`. `npm run hash` and `npm run verify` read that file from the current directory. A `PIN_HASH_PEPPER` already exported in the shell wins over the file. Node does not load `.env` on its own; this CLI does.

```sh
npm run hash -- --pin 123456 > record.json
npm run verify -- --pin 123456 --record record.json
npm run verify -- --pin 654321 --record record.json
```

Hash and verify exit `0` on success. Verify exits `2` when the PIN does not match or the record is unusable, and `1` when the command, PIN, or pepper is rejected.

Stdout is the record or the match result. Stderr is the audit log: one JSON object per line. The PIN, pepper, HMAC, salt, and hash are `[REDACTED]`. Keep stderr. Do not send stdout to a log pipeline.

`--pin` and `--pepper-b64` show up in shell history and the process list. They exist so this POC can be tried from a terminal. Application code should call `hashPin` and `verifyPin` in-process and load the pepper from a secret store.

```js
import { hashPin, verifyPin, spendMissingAccountTime } from "./src/index.js";

const { record } = await hashPin({ pin, pepper });
const result = await verifyPin({ pin, record, pepper });

if (!account) {
  await spendMissingAccountTime({ pin, params: recordParams });
}
```

`spendMissingAccountTime` runs the same hashing work when the account does not exist, then drops the result, so the response time is closer to a real verification. Return only `result.match` to a client. `result.failure` (`mismatch` or `invalid_verifier`) stays in server logs. `invalid_verifier` means the stored record was missing, altered, or outside the allowed costs.

## Logging and secrets

Each hash and verify writes an audit event with the algorithm, pepper id, context, cost settings, duration, outcome, and a verifier preview that keeps only the cost prefix. PIN and pepper fields are always `[REDACTED]`, including when a caller puts those values on the event.

The pepper is 32 bytes, encoded as 43-character base64url. `npm run generate-pepper` prints it on stdout and the warning on stderr. `.env.example` shows the variable name. The CLI copies only `PIN_HASH_PEPPER` from `.env`. `.env` and `record.json` are gitignored.

A PIN tied to a person is personal data. Store the verifier, restrict who can read it, and keep the pepper in a separate secret store. This POC does not define log retention, access reviews, or key custody. Those still have to be set for ISO 27001, SOC 2, and GDPR.

Pepper rotation is a new `pepperId`, the old pepper kept until each record has been checked and rewritten, and a rehash on the next successful verify. That workflow is not implemented. There is no old record format to migrate. The stored `algorithm` value is the compatibility marker: change the HMAC encoding, digest length, or salt length only by introducing a new algorithm id.

## Tests

`npm test` covers the PIN rules, pepper decoding, the locked HMAC vector, verifier parsing, redaction, hash/verify behavior, and the CLI. Fast tests use 8 MiB and 1 iteration. One test runs the default 19 MiB setting.

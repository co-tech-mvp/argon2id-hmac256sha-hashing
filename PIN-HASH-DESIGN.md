# PIN hashing design

This document describes how a 6-digit PIN is hashed, what is sent, and what is stored on the HID record.

Algorithm id: `argon2id-hmac-sha256-v1`

## Purpose

A 6-digit PIN has 1,000,000 possible values. The stored value must be expensive to guess if the HID record is copied. The sending side uses one algorithm.

| Step | Who runs it | Algorithm | What it protects |
| --- | --- | --- | --- |
| Pepper | Caller | HMAC-SHA256 | A copied HID record cannot be guessed without the pepper |
| Salt | Verifier | Argon2id | Each guess costs memory and time, and the same PIN does not produce the same stored hash |

The caller implements only HMAC-SHA256. The verifier runs Argon2id and stores the result.

## What each side holds

| Item | Caller | Verifier | HID record |
| --- | --- | --- | --- |
| PIN | Present only while it is entered | Not stored | Not stored |
| Pepper | Yes, secret | Yes, same secret | No |
| HMAC | Computed and sent | Received, then hashed | No |
| Salt | No | Generated when the PIN is set | Yes |
| Argon2 hash | No | Computed | Yes |
| Argon2 settings | No | Applied | Yes |

The pepper is one value, defined once and reused. The salt is new for each PIN that is set, and it is stored with that hash.

## Construction

The PIN is a 6-character string. `000042` and `42` are different values.

### Caller: pepper

1. Build the HMAC message:

```text
message = uint16be(length of context) || utf8(context) || utf8(PIN)
```

The default context is `pin-v1`. The length prefix keeps two different context and PIN splits from producing the same message.

2. Compute:

```text
hmac = HMAC-SHA256(key = pepper, message = message)
```

The result is 32 bytes. The same PIN, context, and pepper always produce the same HMAC.

3. Send the 32-byte HMAC to the verifier over a protected channel.

### Verifier: salt

1. Generate a random 16-byte salt.
2. Hash the HMAC with Argon2id:

| Setting | Value |
| --- | --- |
| Algorithm | Argon2id |
| Version | 19 |
| memoryCost | 19456 KiB, which is 19 MiB |
| timeCost | 2 |
| parallelism | 1 |
| salt | 16 random bytes |
| hash | 32 bytes |

3. Store the salt, hash, and settings on the HID record. Do not store the PIN, the pepper, or the HMAC.

### Stored record

```json
{
  "algorithm": "argon2id-hmac-sha256-v1",
  "pepperId": "v1",
  "context": "pin-v1",
  "params": {
    "memoryCost": 19456,
    "timeCost": 2,
    "parallelism": 1
  },
  "salt": "ptYg+rsWxzDikOObpFQnmw",
  "hash": "NA03vGkqGDa1pD2IsaWOaat0goIqxCZkyMll1ULnb44"
}
```

`pepperId` names which pepper was used. The pepper itself stays in a secret store.

If every hash uses the same Argon2 settings, those settings can live in code and HID can store `salt` and `hash`. If the settings change later, each record must keep the settings that produced its hash.

## Flows

### Set a PIN

```mermaid
sequenceDiagram
  participant Caller
  participant Verifier
  participant HID

  Note over Caller: Holds the pepper and the entered PIN
  Caller->>Caller: Build the HMAC message from context and PIN
  Caller->>Caller: HMAC-SHA256 with the pepper
  Caller->>Verifier: 32-byte HMAC
  Verifier->>Verifier: Generate a random 16-byte salt
  Verifier->>Verifier: Argon2id of the HMAC with that salt
  Verifier->>HID: Store salt, hash, and Argon2 settings
```

### Check a PIN

```mermaid
sequenceDiagram
  participant Caller
  participant Verifier
  participant HID

  Caller->>Caller: HMAC-SHA256 of the entered PIN with the pepper
  Caller->>Verifier: 32-byte HMAC
  Verifier->>HID: Load that identity's salt, hash, and settings
  Verifier->>Verifier: Argon2id of the HMAC with the stored salt
  Verifier->>Verifier: Compare the result with the stored hash
  Verifier-->>Caller: Match or no match
```

Verification repeats the same computation. It does not look up the PIN. The caller sends the HMAC for the PIN just entered. The verifier loads the salt already stored for that identity and checks whether Argon2id reproduces the stored hash.

A wrong PIN produces a different HMAC, so the Argon2 result does not match. A missing or altered salt also fails the check.

## Why the salt is stored

Argon2id mixes the salt into the hash. The hash does not contain the salt, so the salt that was used has to be saved with that hash. On a later check, Argon2id is run again with that same salt.

The salt is random for each PIN that is set. Two identities with the same PIN therefore store different hashes. The salt is not a secret. It can sit on the HID record next to the hash.

The pepper is the secret, and it is the same for every PIN. It is defined once and kept outside HID.

## Why the same hash for the same PIN is a problem

If every identity with PIN `123456` stored the same hash, anyone who can read HID could see which identities share a PIN, without knowing the pepper. If the pepper were also copied, one pass over the 1,000,000 PINs would match every identity that uses that PIN. A unique salt means that pass has to be repeated for each identity.

Checking one identity stays simple: load that identity's salt and hash, take the HMAC from the caller, and run Argon2id.

## What the caller implements

The caller implements one algorithm: HMAC-SHA256.

The caller needs:

- the pepper
- the context, `pin-v1`
- the PIN as a 6-character string

The caller does not need the salt, the Argon2 settings, or the stored hash. It sends the HMAC. The verifier applies the salt before comparing.

The HMAC must travel on a protected channel. That 32-byte value is enough to pass the check for that PIN.

## Worked example

PIN `123456`, context `pin-v1`, and the pepper already configured for this project produce one HMAC. After Argon2id, the HID values are:

| Field | Value |
| --- | --- |
| salt | `ptYg+rsWxzDikOObpFQnmw` |
| hash | `NA03vGkqGDa1pD2IsaWOaat0goIqxCZkyMll1ULnb44` |
| memoryCost | 19456 |
| timeCost | 2 |
| parallelism | 1 |

Hashing `123456` again with the same pepper produces the same HMAC and a different salt and hash. Both records verify.

## What this does not do

Hashing does not make a 6-digit PIN a strong secret.

- If the pepper and the HID records are both copied, each identity can be guessed by trying the 1,000,000 PINs. Argon2id makes each guess cost memory and time. It does not make the search large.
- If only the HID records are copied, the guesses cannot be tested without the pepper.
- If someone can call the check endpoint, they do not need the database. Each online guess is slowed by Argon2id. The account still needs an attempt limit, lockout, and alerting.
- The caller holds the pepper, so the caller can test PINs with HMAC alone. The pepper on the caller side is a secret of the same class as the pepper on the verifier side.

This design does not define attempt limits, pepper rotation, or secret custody. Those still have to be set for the production system.

## Local proof of concept

The current CLI runs both steps in one process. It reads the pepper from `PIN_HASH_PEPPER` in `.env`.

```sh
npm run hash -- --pin 123456 > record.json
npm run verify -- --pin 123456 --record record.json
```

`record.json` must contain only the JSON object. A file that also contains the npm command log will not parse.

Stdout from hash is the record. Stderr is the audit log, with the PIN, pepper, HMAC, salt, and hash redacted.

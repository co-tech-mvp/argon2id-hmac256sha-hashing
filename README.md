# PIN hash API

```sh
npm install
npm start
```

Swagger: `http://127.0.0.1:3000`. The API reads `PIN_HASH_PEPPER` from `.env`. Records stay in memory until the process stops.

## Create a record

```sh
curl -s -X POST http://127.0.0.1:3000/records \
  -H 'content-type: application/json' \
  -d '{"pin":"123456"}'
```

Returns `{ "id": "..." }`.

## Option A: raw PIN

Use this when TLS 1.3 or HTTPS is enough. The PIN is sent to the server, which runs both hashing steps.

```mermaid
sequenceDiagram
  participant Caller
  participant API
  participant Store

  Caller->>API: POST /records { pin }
  API->>API: HMAC-SHA256 with pepper from .env
  API->>API: Argon2id with a new salt
  API->>Store: Save id, salt, hash
  API-->>Caller: { id }

  Caller->>API: POST /verify/raw { id, pin }
  API->>Store: Load salt and hash
  API->>API: HMAC-SHA256 with pepper from .env
  API->>API: Argon2id with stored salt
  API-->>Caller: { success }
```

```sh
curl -s -X POST http://127.0.0.1:3000/verify/raw \
  -H 'content-type: application/json' \
  -d '{"id":"PASTE-ID","pin":"123456"}'
```

## Option B: peppered HMAC

Use this when the pepper is shared and the first hash is done before transit. `POST /hash` uses the current pepper from `.env` and returns the HMAC. `POST /verify/secure` checks that hash against the stored salt.

```mermaid
sequenceDiagram
  participant Caller
  participant API
  participant Store

  Caller->>API: POST /records { pin }
  API->>API: HMAC-SHA256 with pepper from .env
  API->>API: Argon2id with a new salt
  API->>Store: Save id, salt, hash
  API-->>Caller: { id }

  Caller->>API: POST /hash { pin }
  API->>API: HMAC-SHA256 with pepper from .env
  API-->>Caller: { hash }

  Caller->>API: POST /verify/secure { id, hash }
  API->>Store: Load salt and hash
  API->>API: Argon2id with stored salt
  API-->>Caller: { success }
```

```sh
curl -s -X POST http://127.0.0.1:3000/hash \
  -H 'content-type: application/json' \
  -d '{"pin":"123456"}'
```

```sh
curl -s -X POST http://127.0.0.1:3000/verify/secure \
  -H 'content-type: application/json' \
  -d '{"id":"PASTE-ID","hash":"PASTE-HASH"}'
```

A match returns `{"success":true}`. A wrong PIN or hash returns `{"success":false}`.

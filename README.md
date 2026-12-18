# PIN hash test

Run these from this directory. Node 20 or later.

```sh
npm install
```

If `.env` does not already contain `PIN_HASH_PEPPER`, create one:

```sh
npm run generate-pepper --silent
```

Copy the 43-character value into `.env`:

```sh
PIN_HASH_PEPPER=paste-the-value-here
```

Hash a PIN and save the record:

```sh
npm run hash --silent -- --pin 123456 > record.json
```

Check the same PIN. Expect `{"match":true}`:

```sh
npm run verify --silent -- --pin 123456 --record record.json
```

Check a different PIN. Expect `{"match":false}`:

```sh
npm run verify --silent -- --pin 654321 --record record.json
```

`record.json` must contain only the JSON object. `--silent` keeps the npm command log out of the file.

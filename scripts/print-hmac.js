import { loadPepperEnv } from "../src/load-pepper-env.js";
import { pepperFromEnv } from "../src/pepper.js";
import { validatePin } from "../src/validate-pin.js";
import { hmacPin } from "../src/hmac-pin.js";
import { DEFAULT_CONTEXT } from "../src/constants.js";
import { zeroize } from "../src/zeroize.js";

loadPepperEnv();
const pin = validatePin(process.argv[2]);
const pepper = pepperFromEnv();
const digest = hmacPin(pin, pepper, DEFAULT_CONTEXT);
process.stdout.write(`${digest.toString("base64url")}\n`);
zeroize(digest);
zeroize(pepper);

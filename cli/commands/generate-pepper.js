import { encodePepper, generatePepper } from "../../src/pepper.js";

export function generatePepperCommand() {
  const pepper = generatePepper();
  const encoded = encodePepper(pepper);
  pepper.fill(0);
  process.stderr.write("pepper: write this only to a secret store or PIN_HASH_PEPPER. Do not commit it.\n");
  process.stdout.write(`${encoded}\n`);
}

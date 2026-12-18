/**
 * Length-prefixes the context so two different splits of the same bytes
 * cannot produce the same HMAC input.
 *
 * message = uint16be(context length) || utf8(context) || utf8(pin)
 * @param {string} pin
 * @param {string} context
 * @returns {Buffer}
 */
export function buildHmacInput(pin, context) {
  const contextBytes = Buffer.from(context, "utf8");
  const pinBytes = Buffer.from(pin, "utf8");
  const message = Buffer.alloc(2 + contextBytes.length + pinBytes.length);
  message.writeUInt16BE(contextBytes.length, 0);
  contextBytes.copy(message, 2);
  pinBytes.copy(message, 2 + contextBytes.length);
  return message;
}

/**
 * Best-effort wipe. JavaScript may already have copied these bytes;
 * this still drops the buffers we own as soon as the hash call returns.
 * @param {Buffer | undefined} buffer
 */
export function zeroize(buffer) {
  if (Buffer.isBuffer(buffer)) {
    buffer.fill(0);
  }
}

/**
 * @param {bigint} started
 * @returns {number}
 */
export function elapsedMs(started) {
  return Math.round(Number(process.hrtime.bigint() - started) / 1e5) / 10;
}

/**
 * @function msUntilNextClose
 * @description Time until the next period boundary plus a delay, so a refresh follows the candle close.
 */
export function msUntilNextClose({ nowMs, periodMs, delayMs }: { nowMs: number; periodMs: number; delayMs: number }): number {
  const nextBoundary = (Math.floor((nowMs - delayMs) / periodMs) + 1) * periodMs;
  return nextBoundary + delayMs - nowMs;
}

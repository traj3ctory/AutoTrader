import { onBeforeUnmount, watch } from "vue";
import { MS_PER_MINUTE } from "../constants/time";
import { CANDLE_CLOSE_DELAY_MS } from "../constants/live";
import type { INullable } from "../types/common";
import { msUntilNextClose } from "../utils/schedule";

/**
 * @function useCandleCloseRefresh
 * @description Runs a refresh just after each interval boundary; zero minutes turns it off.
 */
export function useCandleCloseRefresh({ minutes, refresh }: { minutes: () => number; refresh: () => Promise<void> }) {
  let timer: INullable<number> = null;

  function stop() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }

  // Each wait is measured from the clock, so a throttled tab cannot drift off the candle closes.
  function start() {
    stop();
    const periodMs = minutes() * MS_PER_MINUTE;
    if (periodMs <= 0) return;
    const wait = msUntilNextClose({ nowMs: Date.now(), periodMs, delayMs: CANDLE_CLOSE_DELAY_MS });
    timer = window.setTimeout(() => {
      start();
      void refresh();
    }, wait);
  }

  watch(minutes, start);
  onBeforeUnmount(stop);

  return { start };
}

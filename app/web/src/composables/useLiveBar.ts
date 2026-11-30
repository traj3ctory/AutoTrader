import type { ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { TF_MINUTES } from "../constants/analyzer";
import { SECONDS_PER_MINUTE } from "../constants/time";
import { LiveApply, type LiveCandle, type LiveTarget } from "../types/live";
import type { INullable } from "../types/common";
import { placeCandle } from "../utils/liveCandle";

/**
 * @function useLiveBar
 * @description Draws the forming candle on the chart without touching the analysis behind it.
 */
export function useLiveBar({
  shown,
  series,
  candleTimes,
  redraw,
}: {
  shown: () => INullable<LiveTarget>;
  series: () => INullable<ISeriesApi<"Candlestick">>;
  candleTimes: () => number[];
  redraw: () => void;
}) {
  let latest: INullable<LiveCandle> = null;
  let redrawQueued = false;

  function queueRedraw() {
    if (redrawQueued) return;
    redrawQueued = true;
    // Two frames let the chart paint its new price scale before the overlays are measured.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        redrawQueued = false;
        redraw();
      })
    );
  }

  function apply(candle: LiveCandle): LiveApply {
    latest = candle;
    const target = shown();
    const times = candleTimes();
    const bars = series();
    if (!bars || !times.length || target?.symbol !== candle.symbol || target.tf !== candle.tf) return LiveApply.Ignored;
    const lastTimeSec = times[times.length - 1];
    const stepSec = (TF_MINUTES[candle.tf] ?? 0) * SECONDS_PER_MINUTE;
    const placed = placeCandle({ timeSec: candle.timeSec, lastTimeSec, stepSec });
    if (placed !== LiveApply.Applied) return placed;
    const { timeSec, open, high, low, close } = candle;
    bars.update({ time: timeSec as UTCTimestamp, open, high, low, close });
    if (timeSec > lastTimeSec) times.push(timeSec);
    queueRedraw();
    return placed;
  }

  // Reloaded history ends at the last finished candle, so the forming one is drawn again.
  function reapply() {
    if (latest) apply(latest);
  }

  function forget() {
    latest = null;
  }

  return { apply, reapply, forget };
}

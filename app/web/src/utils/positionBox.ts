import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { BOX_FUTURE_WIDTH_PX, BOX_GAP_PX, PAST_TRADE_MIN_BOX_PX } from "../constants/analyzer";
import type { ActiveBoxSpec, PositionBoxCoords } from "../types/chart";
import type { INullable } from "../types/common";
import { candleAt } from "./tradeReplay";

// A live setup sits right of the latest candle; a past trade spans signal to exit.
function horizontalSpan({ chart, box, candleTimes }: { chart: IChartApi; box: ActiveBoxSpec; candleTimes: number[] }) {
  const xOf = (time: INullable<number>) => (time === null || time === undefined ? null : chart.timeScale().timeToCoordinate(time as UTCTimestamp));
  const lastX = xOf(candleTimes[candleTimes.length - 1]);
  if (box.label !== "Past") {
    if (lastX === null) return null;
    const plotWidth = chart.timeScale().width();
    const preferred = Math.round(lastX) + BOX_GAP_PX;
    // Pulled inside the plot while the latest candle is on screen, so labels are not cut off.
    const left = lastX <= plotWidth ? Math.min(preferred, plotWidth - BOX_FUTURE_WIDTH_PX) : preferred;
    return { left, width: BOX_FUTURE_WIDTH_PX };
  }
  const startX = xOf(candleAt({ candleTimes, timeSec: box.entryTimeSec }));
  const endX = box.exitTimeSec ? xOf(candleAt({ candleTimes, timeSec: box.exitTimeSec })) : lastX;
  if (startX === null || endX === null) return null;
  return { left: Math.round(startX), width: Math.max(PAST_TRADE_MIN_BOX_PX, Math.round(endX - startX)) };
}

// The part of a price range inside the plot, so its label stays readable at the edge.
function visibleSpan({ from, to, height }: { from: number; to: number; height: number }) {
  const top = Math.min(height, Math.max(0, Math.min(from, to)));
  const bottom = Math.min(height, Math.max(0, Math.max(from, to)));
  return { top, size: bottom > top ? Math.max(2, bottom - top) : 0 };
}

/**
 * @function buildPositionBox
 * @description Converts a box spec into chart pixel coordinates.
 */
export function buildPositionBox({
  chart,
  series,
  box,
  candleTimes,
  plotHeight,
}: {
  chart: IChartApi;
  series: ISeriesApi<"Candlestick">;
  box: ActiveBoxSpec;
  candleTimes: number[];
  plotHeight: number;
}): INullable<PositionBoxCoords> {
  const yEntry = series.priceToCoordinate(box.entry);
  const yStop = series.priceToCoordinate(box.stop);
  const yTarget = series.priceToCoordinate(box.target);
  const span = horizontalSpan({ chart, box, candleTimes });
  if (yEntry === null || yStop === null || yTarget === null || !span) return null;
  const reward = visibleSpan({ from: yEntry, to: yTarget, height: plotHeight });
  const risk = visibleSpan({ from: yEntry, to: yStop, height: plotHeight });
  const outside = (y: number) => y < 0 || y > plotHeight;
  return {
    ...box,
    ...span,
    rewardTop: reward.top,
    rewardHeight: reward.size,
    riskTop: risk.top,
    riskHeight: risk.size,
    entryTop: yEntry,
    stopOffChart: outside(yStop),
    targetOffChart: outside(yTarget),
  };
}

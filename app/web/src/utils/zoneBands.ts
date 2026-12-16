import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import {
  MIN_ZONE_BAND_PX,
  ZONE_FILL_DEMAND,
  ZONE_FILL_SUPPLY,
  ZONE_FILL_USED_DEMAND,
  ZONE_FILL_USED_SUPPLY,
  ZONE_LABEL_CHAR_PX,
  ZONE_LABEL_HEIGHT_PX,
  ZONE_LABEL_MIN_GAP_PX,
  ZONE_LABEL_PAD_PX,
} from "../constants/analyzer";
import type { ZoneInfo } from "../types/analyzer";
import type { PlotArea, ZoneBand } from "../types/chart";
import { mergeZones } from "./mergeZones";

// Where a label prints: above its band, or at the top of the plot.
function labelBox(band: ZoneBand) {
  const y = Math.max(0, band.top - ZONE_LABEL_HEIGHT_PX);
  return { left: band.left, right: band.left + band.label.length * ZONE_LABEL_CHAR_PX + ZONE_LABEL_PAD_PX, y };
}

/**
 * @function hideCrowdedLabels
 * @description Blanks labels that would print over another; the newest band keeps its label.
 */
function hideCrowdedLabels(bands: ZoneBand[]): ZoneBand[] {
  const kept: ReturnType<typeof labelBox>[] = [];
  const hidden = new Set<string>();
  for (const band of [...bands].sort((a, b) => b.left - a.left)) {
    if (!band.label) continue;
    const box = labelBox(band);
    const crowded = kept.some(
      (other) => box.left < other.right && other.left < box.right && Math.abs(other.y - box.y) < ZONE_LABEL_MIN_GAP_PX
    );
    if (crowded) hidden.add(band.key);
    else kept.push(box);
  }
  return bands.map((band) => (hidden.has(band.key) ? { ...band, label: "" } : band));
}

// The x position of the candle holding a time; anything older than the chart starts at its left edge.
function timeToX({ chart, candleTimes, timeSec }: { chart: IChartApi; candleTimes: number[]; timeSec: number }): number {
  const candleTime = candleTimes.filter((t) => t <= timeSec).pop();
  if (candleTime === undefined) return 0;
  return chart.timeScale().timeToCoordinate(candleTime as UTCTimestamp) ?? 0;
}

/**
 * @function buildZoneBands
 * @description Maps zones to chart-pixel bands that start at each zone's source candle.
 */
export function buildZoneBands({
  chart,
  series,
  zones,
  candleTimes,
  plot,
}: {
  chart: IChartApi;
  series: ISeriesApi<"Candlestick">;
  zones: ZoneInfo[];
  candleTimes: number[];
  plot: PlotArea;
}): ZoneBand[] {
  const bands: ZoneBand[] = [];
  const firstTime = candleTimes[0];
  mergeZones({ zones }).forEach((zone, idx) => {
    if (firstTime !== undefined && !zone.isTarget && zone.timeSec < firstTime) return;
    const yHigh = series.priceToCoordinate(zone.high);
    const yLow = series.priceToCoordinate(zone.low);
    if (yHigh === null || yLow === null) return;
    const demand = zone.kind === "demand";
    const firstX = candleTimes.length ? timeToX({ chart, candleTimes, timeSec: candleTimes[0] }) : 0;
    const left = Math.max(0, Math.round(firstX), Math.round(timeToX({ chart, candleTimes, timeSec: zone.timeSec })));
    const until = zone.untilSec === undefined ? plot.width : timeToX({ chart, candleTimes, timeSec: zone.untilSec });
    const width = Math.min(plot.width, Math.round(until)) - left;
    if (width <= 0) return;
    const used = zone.consumed;
    bands.push({
      key: `${zone.kind}-${zone.low}-${zone.high}-${idx}`,
      kind: zone.kind,
      label: `${demand ? "Demand" : "Supply"} ${zone.tfLabels.join(" + ")}${zone.isTarget ? " - target" : ""}`,
      left,
      width,
      top: Math.min(yHigh, yLow),
      height: Math.max(MIN_ZONE_BAND_PX, Math.abs(yLow - yHigh)),
      consumed: used,
      fill: demand ? (used ? ZONE_FILL_USED_DEMAND : ZONE_FILL_DEMAND) : used ? ZONE_FILL_USED_SUPPLY : ZONE_FILL_SUPPLY,
    });
  });
  // A band wholly outside the plot gets no label, or the label alone would show at the edge.
  const outside = (band: ZoneBand) => band.top + band.height <= 0 || band.top >= plot.height;
  return hideCrowdedLabels(bands.map((band) => (outside(band) ? { ...band, label: "" } : band)));
}

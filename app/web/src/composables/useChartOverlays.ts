import { ref } from "vue";
import type { IChartApi, ISeriesApi } from "lightweight-charts";
import type { ZoneInfo } from "../types/analyzer";
import type { ActiveBoxSpec, PlotArea, PositionBoxCoords, ZoneBand } from "../types/chart";
import type { INullable } from "../types/common";
import { buildPositionBox } from "../utils/positionBox";
import { buildZoneBands } from "../utils/zoneBands";

/**
 * @function useChartOverlays
 * @description Keeps the zone bands, trade box and plot size in step with the chart's scales.
 */
export function useChartOverlays({
  chart,
  series,
  zones,
  box,
  candleTimes,
}: {
  chart: () => INullable<IChartApi>;
  series: () => INullable<ISeriesApi<"Candlestick">>;
  zones: () => ZoneInfo[];
  box: () => INullable<ActiveBoxSpec>;
  candleTimes: () => number[];
}) {
  const positionBox = ref<INullable<PositionBoxCoords>>(null);
  const zoneBands = ref<ZoneBand[]>([]);
  // The area inside both axes; overlays are clipped to it.
  const plotArea = ref<PlotArea>({ width: 0, height: 0 });

  function update() {
    const view = chart();
    const bars = series();
    if (!view || !bars) {
      positionBox.value = null;
      return;
    }
    const plot = { width: view.timeScale().width(), height: view.paneSize().height };
    plotArea.value = plot;
    zoneBands.value = buildZoneBands({ chart: view, series: bars, zones: zones(), candleTimes: candleTimes(), plot });
    const active = box();
    positionBox.value = active
      ? buildPositionBox({ chart: view, series: bars, box: active, candleTimes: candleTimes(), plotHeight: plot.height })
      : null;
  }

  /**
   * @function scheduleUpdate
   * @description Redraws overlays after the chart has painted its new price scale.
   */
  function scheduleUpdate() {
    window.requestAnimationFrame(() => window.requestAnimationFrame(update));
  }

  return { positionBox, zoneBands, plotArea, update, scheduleUpdate };
}

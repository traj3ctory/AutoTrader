import { BADGE_ZONE_LABEL, ZONE_TF_LABELS } from "../constants/analyzer";
import type { ZoneInfo } from "../types/analyzer";
import type { ChartZone, ZoneStep } from "../types/chart";

function toChartZone(zone: ZoneInfo): ChartZone {
  const tfNames = ZONE_TF_LABELS[zone.tf ?? ""];
  return {
    kind: zone.kind,
    low: zone.low,
    high: zone.high,
    consumed: Boolean(zone.consumed),
    isTarget: Boolean(zone.isTarget),
    // A zone with no source time counts as older than the chart.
    timeSec: zone.timeSec ?? 0,
    tfLabels: [(zone.refined ? tfNames?.refined : tfNames?.base) ?? zone.tf ?? ""],
  };
}

function combine({ into, next }: { into: ChartZone; next: ChartZone }): ChartZone {
  return {
    kind: into.kind,
    low: Math.min(into.low, next.low),
    high: Math.max(into.high, next.high),
    consumed: into.consumed && next.consumed,
    isTarget: into.isTarget || next.isTarget,
    timeSec: Math.min(into.timeSec, next.timeSec),
    // The badge name goes last so it never splits the engine's timeframe names.
    tfLabels: [...new Set([...into.tfLabels, ...next.tfLabels])].sort(
      (a, b) => Number(a === BADGE_ZONE_LABEL) - Number(b === BADGE_ZONE_LABEL)
    ),
  };
}

function mergeOverlapping({ zones }: { zones: ChartZone[] }): ChartZone[] {
  const sorted = [...zones].sort((a, b) => a.kind.localeCompare(b.kind) || a.low - b.low);
  return sorted.reduce<ChartZone[]>((merged, next) => {
    const last = merged[merged.length - 1];
    if (last && last.kind === next.kind && next.low <= last.high) {
      return [...merged.slice(0, -1), combine({ into: last, next })];
    }
    return [...merged, next];
  }, []);
}

function shapeKey(zone: ChartZone): string {
  return [zone.kind, zone.low, zone.high, zone.consumed, zone.isTarget, ...zone.tfLabels].join("|");
}

/**
 * @function mergeZones
 * @description Draws overlapping zones of one side as one band that changes shape only when a new zone forms.
 */
export function mergeZones({ zones }: { zones: ZoneInfo[] }): ZoneStep[] {
  const drawable = zones.map(toChartZone);
  const starts = [...new Set(drawable.map((zone) => zone.timeSec))].sort((a, b) => a - b);
  const steps: ZoneStep[] = [];
  const open = new Map<string, ZoneStep>();
  starts.forEach((fromSec, index) => {
    const existing = drawable.filter((zone) => zone.timeSec <= fromSec);
    for (const cluster of mergeOverlapping({ zones: existing })) {
      const key = shapeKey(cluster);
      const previous = open.get(key);
      const untilSec = starts[index + 1];
      if (previous && previous.untilSec === fromSec) {
        previous.untilSec = untilSec;
        continue;
      }
      const step = { ...cluster, timeSec: fromSec, untilSec };
      steps.push(step);
      open.set(key, step);
    }
  });
  return steps;
}

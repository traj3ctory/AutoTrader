import type { AnalyzeResponse, SignalHistoryEntry } from "../types/analyzer";
import type { INullable } from "../types/common";
import type { LiveTarget } from "../types/live";

/**
 * @function liveTargetFor
 * @description Names the charted coin to follow live; a recorded trade stays frozen as history.
 */
export function liveTargetFor({
  analysis,
  trade,
}: {
  analysis: INullable<AnalyzeResponse>;
  trade: INullable<SignalHistoryEntry>;
}): INullable<LiveTarget> {
  if (!analysis || trade?.symbol === analysis.symbol) return null;
  return { symbol: analysis.symbol, tf: analysis.tf };
}

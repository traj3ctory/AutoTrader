import type { ActiveBoxSpec } from "../types/chart";
import type { IdeaReport } from "../types/idea";

export function ideaBox({ report }: { report: IdeaReport }): ActiveBoxSpec {
  const [first] = report.targets;
  return {
    label: "Idea",
    direction: report.direction,
    entry: report.entry,
    stop: report.stop,
    target: first.price,
    rr: first.rr,
    // A typed idea has no signal candle; the box sits beside the latest one.
    entryTimeSec: 0,
  };
}

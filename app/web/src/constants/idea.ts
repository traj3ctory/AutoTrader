import { IdeaDirection, SignalMatch } from "../types/idea";

/** Pasted text holding one of these is read as a whole idea and split into the fields. */
export const PASTED_IDEA_PATTERN = /\b(?:sl|stop|tp|target|take\s*profit)(?![a-z])/i;
export const IDEA_TIMEOUT_MS = 90_000;

/** Words that can appear in an idea and are never a coin name. */
export const IDEA_WORDS = new Set(
  (
    "long short buy sell sl stop loss stoploss tp target targets take profit cmp market now current entry enter limit at " +
    "price order trade coin setup idea lev leverage cross isolated on the and a an is for perp perpetual futures usdt zone"
  ).split(" ")
);

export const IDEA_DIRECTION_LABELS: Record<IdeaDirection, string> = {
  [IdeaDirection.Long]: "Long",
  [IdeaDirection.Short]: "Short",
};

export const IDEA_DIRECTION_TONES: Record<IdeaDirection, string> = {
  [IdeaDirection.Long]: "border-accent-bull bg-accent-bull/15 text-accent-bull",
  [IdeaDirection.Short]: "border-accent-bear bg-accent-bear/15 text-accent-bear",
};

export const IDEA_PRICE_FIELDS = [
  { key: "entry", label: "Entry", placeholder: "Current price" },
  { key: "stop", label: "SL", placeholder: "Stop price" },
  { key: "target", label: "TP", placeholder: "Target price" },
] as const;

export const SIGNAL_MATCH_TONES: Record<SignalMatch, string> = {
  [SignalMatch.None]: "border-accent-warn/40 bg-accent-warn/10 text-accent-warn",
  [SignalMatch.Same]: "border-accent-brand/40 bg-accent-brand/10 text-ink-primary",
  [SignalMatch.Opposite]: "border-accent-bear/40 bg-accent-bear/10 text-accent-bear",
};

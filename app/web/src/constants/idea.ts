import { SignalMatch } from "../types/idea";

export const IDEA_PLACEHOLDER = "short CMP\nsl 0.018021\ntp 0.003245";
export const IDEA_TIMEOUT_MS = 90_000;

/** Words that can appear in an idea and are never a coin name. */
export const IDEA_WORDS = new Set(
  (
    "long short buy sell sl stop loss stoploss tp target targets take profit cmp market now current entry enter limit at " +
    "price order trade coin setup idea lev leverage cross isolated on the and a an is for perp perpetual futures usdt zone"
  ).split(" ")
);

export const SIGNAL_MATCH_TONES: Record<SignalMatch, string> = {
  [SignalMatch.None]: "border-accent-warn/40 bg-accent-warn/10 text-accent-warn",
  [SignalMatch.Same]: "border-accent-brand/40 bg-accent-brand/10 text-ink-primary",
  [SignalMatch.Opposite]: "border-accent-bear/40 bg-accent-bear/10 text-accent-bear",
};

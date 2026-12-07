import type { INullable } from "./common";

export enum IdeaDirection {
  Long = "long",
  Short = "short",
}

export enum SignalMatch {
  None = "none",
  Same = "same",
  Opposite = "opposite",
}

/** A typed idea; no coin means the one on the chart, no entry means the current price. */
export interface ParsedIdea {
  symbol: INullable<string>;
  direction: IdeaDirection;
  entry: INullable<number>;
  stop: number;
  targets: number[];
}

export interface IdeaParseResult {
  idea: INullable<ParsedIdea>;
  errors: string[];
}

/** The fields as typed; an empty entry means the current price. */
export interface IdeaForm {
  coin: string;
  direction: INullable<IdeaDirection>;
  entry: string;
  stop: string;
  target: string;
}

export interface IdeaFormResult {
  idea: INullable<ParsedIdea & { symbol: string }>;
  errors: string[];
}

export interface IdeaTarget {
  price: number;
  pct: number;
  rr: number;
}

export interface IdeaEngineSetup {
  engine: string;
  direction: IdeaDirection;
  entry: number;
  stop: number;
  target: number;
  rr: number;
  watchOnly: string[];
}

export interface IdeaAlternative {
  label: string;
  entry: number;
  stopPct: number;
  rr: number;
}

export interface IdeaReport {
  symbol: string;
  direction: IdeaDirection;
  entry: number;
  entryIsMarket: boolean;
  marketPrice: number;
  stop: number;
  stopPct: number;
  targets: IdeaTarget[];
  signal: { match: SignalMatch; text: string; setups: IdeaEngineSetup[] };
  support: string[];
  against: string[];
  info: string[];
  otherEntries: IdeaAlternative[];
}

import type { SignalHistoryEntry } from "./market";
import type { INullable } from "./common";

export enum ReportFilter {
  All = "ALL",
  Wins = "WIN",
  Losses = "LOSS",
  Open = "OPEN",
}

export interface SignalReportRow {
  item: SignalHistoryEntry;
  side: "LONG" | "SHORT" | "—";
  plannedRR: INullable<number>;
  netR: INullable<number>;
}

export interface ModeReportStats {
  mode: string;
  total: number;
  wins: number;
  losses: number;
  open: number;
  winRatePct: INullable<number>;
  netR: number;
  avgR: INullable<number>;
}

export interface SignalReportSummary {
  total: number;
  closed: number;
  wins: number;
  losses: number;
  open: number;
  expired: number;
  unresolved: number;
  winRatePct: INullable<number>;
  totalNetR: number;
  avgNetR: INullable<number>;
  avgWinR: INullable<number>;
  avgLossR: INullable<number>;
  avgPlannedRR: INullable<number>;
  profitFactor: INullable<number>;
  bestTrade: INullable<SignalReportRow>;
  worstTrade: INullable<SignalReportRow>;
  maxWinStreak: number;
  maxLossStreak: number;
  byMode: ModeReportStats[];
  rows: SignalReportRow[];
}

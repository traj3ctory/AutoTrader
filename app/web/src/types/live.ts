export enum LiveStatus {
  Off = "off",
  Connecting = "connecting",
  Live = "live",
  Reconnecting = "reconnecting",
  Unavailable = "unavailable",
}

export enum LiveApply {
  Applied = "applied",
  Ignored = "ignored",
  Gap = "gap",
}

export interface LiveTarget {
  symbol: string;
  tf: string;
}

export interface LiveCandle extends LiveTarget {
  timeSec: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface StreamMessage {
  topic?: string;
  op?: string;
  success?: boolean;
  data?: { start: number; open: string; high: string; low: string; close: string }[];
}

export enum StreamEvent {
  Candles = "candles",
  Rejected = "rejected",
  Other = "other",
}

export type StreamRead =
  | { event: StreamEvent.Candles; candles: LiveCandle[] }
  | { event: StreamEvent.Rejected }
  | { event: StreamEvent.Other };

import { LiveApply, StreamEvent, type LiveCandle, type LiveTarget, type StreamMessage, type StreamRead } from "../types/live";

const MS_PER_SECOND = 1_000;
const SUBSCRIBE_OP = "subscribe";

export function liveTopic({ symbol, tf }: LiveTarget): string {
  return `kline.${tf}.${symbol}`;
}

function parseMessage({ raw }: { raw: string }): StreamMessage {
  try {
    return (JSON.parse(raw) as StreamMessage | null) ?? {};
  } catch {
    return {};
  }
}

/**
 * @function readStreamMessage
 * @description Turns one stream message into candles for the wanted coin, oldest first.
 */
export function readStreamMessage({ raw, target }: { raw: string; target: LiveTarget }): StreamRead {
  const message = parseMessage({ raw });
  if (message.op === SUBSCRIBE_OP && message.success === false) return { event: StreamEvent.Rejected };
  if (message.topic !== liveTopic(target) || !Array.isArray(message.data)) return { event: StreamEvent.Other };
  const candles = message.data
    .map((row) => ({
      ...target,
      timeSec: Math.floor(row.start / MS_PER_SECOND),
      open: Number(row.open),
      high: Number(row.high),
      low: Number(row.low),
      close: Number(row.close),
    }))
    .filter((c) => [c.timeSec, c.open, c.high, c.low, c.close].every((value) => Number.isFinite(value) && value > 0))
    .sort((a, b) => a.timeSec - b.timeSec);
  return candles.length ? { event: StreamEvent.Candles, candles } : { event: StreamEvent.Other };
}

/**
 * @function placeCandle
 * @description Says whether a live candle updates the last bar, follows it, is old, or leaves a hole.
 */
export function placeCandle({ timeSec, lastTimeSec, stepSec }: { timeSec: number; lastTimeSec: number; stepSec: number }): LiveApply {
  if (timeSec < lastTimeSec) return LiveApply.Ignored;
  return timeSec - lastTimeSec > stepSec ? LiveApply.Gap : LiveApply.Applied;
}

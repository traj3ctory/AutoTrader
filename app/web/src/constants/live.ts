const configuredStreamUrl: string | undefined = import.meta.env.VITE_BYBIT_STREAM_URL;

/** Bybit's public candle stream; it needs no API key. */
export const LIVE_STREAM_URL = configuredStreamUrl || "wss://stream.bybit.com/v5/public/linear";
export const LIVE_PING_MS = 20_000;
/** Silence longer than this, with pings going out, means the connection is dead. */
export const LIVE_STALE_MS = 45_000;
export const LIVE_RETRY_BASE_MS = 1_000;
export const LIVE_RETRY_MAX_MS = 30_000;
/** Wait after a candle closes so Bybit has published it before the analysis asks for it. */
export const CANDLE_CLOSE_DELAY_MS = 5_000;

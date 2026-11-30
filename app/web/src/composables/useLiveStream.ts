import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { LIVE_PING_MS, LIVE_RETRY_BASE_MS, LIVE_RETRY_MAX_MS, LIVE_STALE_MS, LIVE_STREAM_URL } from "../constants/live";
import { LiveStatus, StreamEvent, type LiveCandle, type LiveTarget } from "../types/live";
import type { INullable } from "../types/common";
import { liveTopic, readStreamMessage } from "../utils/liveCandle";

/**
 * @function useLiveStream
 * @description Follows one coin's forming candle over Bybit's stream and reconnects when the link drops.
 */
export function useLiveStream({
  target,
  onCandle,
}: {
  target: () => INullable<LiveTarget>;
  onCandle: (candle: LiveCandle) => void;
}) {
  const status = ref<LiveStatus>(LiveStatus.Off);
  const latest = ref<INullable<LiveCandle>>(null);
  const targetKey = computed(() => {
    const wanted = target();
    return wanted ? liveTopic(wanted) : "";
  });
  let socket: INullable<WebSocket> = null;
  let pingTimer: INullable<number> = null;
  let retryTimer: INullable<number> = null;
  let retries = 0;
  let lastMessageAt = 0;

  function disconnect() {
    if (pingTimer !== null) window.clearInterval(pingTimer);
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    pingTimer = null;
    retryTimer = null;
    if (socket) {
      // Detached first so a closing socket cannot deliver another coin's candle or schedule a retry.
      socket.onopen = socket.onmessage = socket.onclose = null;
      socket.close();
      socket = null;
    }
    latest.value = null;
  }

  function retryLater() {
    disconnect();
    status.value = LiveStatus.Reconnecting;
    const delay = Math.min(LIVE_RETRY_MAX_MS, LIVE_RETRY_BASE_MS * 2 ** retries);
    retries += 1;
    retryTimer = window.setTimeout(connect, delay);
  }

  function handleMessage({ raw, wanted }: { raw: string; wanted: LiveTarget }) {
    lastMessageAt = Date.now();
    const read = readStreamMessage({ raw, target: wanted });
    if (read.event === StreamEvent.Rejected) {
      disconnect();
      status.value = LiveStatus.Unavailable;
    } else if (read.event === StreamEvent.Candles) {
      retries = 0;
      status.value = LiveStatus.Live;
      latest.value = read.candles[read.candles.length - 1];
      read.candles.forEach(onCandle);
    }
  }

  function keepAlive() {
    if (Date.now() - lastMessageAt > LIVE_STALE_MS) retryLater();
    else if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: "ping" }));
  }

  function connect() {
    disconnect();
    const wanted = target();
    if (!wanted) {
      status.value = LiveStatus.Off;
      return;
    }
    if (status.value !== LiveStatus.Reconnecting) status.value = LiveStatus.Connecting;
    lastMessageAt = Date.now();
    const next = new WebSocket(LIVE_STREAM_URL);
    next.onopen = () => next.send(JSON.stringify({ op: "subscribe", args: [liveTopic(wanted)] }));
    next.onmessage = (event: MessageEvent<string>) => handleMessage({ raw: event.data, wanted });
    next.onclose = retryLater;
    socket = next;
    pingTimer = window.setInterval(keepAlive, LIVE_PING_MS);
  }

  function restart() {
    retries = 0;
    status.value = LiveStatus.Off;
    connect();
  }

  // A laptop wake or a long-hidden tab can leave a dead link that has not reported closing yet.
  function reviveIfSilent() {
    const silent = Date.now() - lastMessageAt > LIVE_PING_MS;
    const dropped = status.value === LiveStatus.Reconnecting;
    if (document.visibilityState === "visible" && target() && (dropped || (socket && silent))) restart();
  }

  watch(targetKey, restart);
  onMounted(() => {
    document.addEventListener("visibilitychange", reviveIfSilent);
    window.addEventListener("online", reviveIfSilent);
    restart();
  });
  onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", reviveIfSilent);
    window.removeEventListener("online", reviveIfSilent);
    disconnect();
  });

  return { status, latest };
}

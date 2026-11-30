import { LiveStatus } from "../types/live";

export const LIVE_STATUS_LABELS: Record<LiveStatus, string> = {
  [LiveStatus.Off]: "",
  [LiveStatus.Connecting]: "Connecting",
  [LiveStatus.Live]: "Live",
  [LiveStatus.Reconnecting]: "Reconnecting",
  [LiveStatus.Unavailable]: "No live feed",
};

export const LIVE_STATUS_TONES: Record<LiveStatus, string> = {
  [LiveStatus.Off]: "",
  [LiveStatus.Connecting]: "bg-surface-elevated text-ink-secondary",
  [LiveStatus.Live]: "bg-accent-bull/20 text-accent-bull",
  [LiveStatus.Reconnecting]: "bg-accent-warn/20 text-accent-warn",
  [LiveStatus.Unavailable]: "bg-surface-elevated text-ink-muted",
};

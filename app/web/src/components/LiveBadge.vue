<script setup lang="ts">
import { LIVE_STATUS_LABELS, LIVE_STATUS_TONES } from "../constants/liveLabels";
import { LiveStatus } from "../types/live";

defineProps<{
  status: LiveStatus;
}>();
</script>

<template>
  <span
    v-if="status !== LiveStatus.Off"
    class="rounded px-1.5 py-0.5 text-xs"
    :class="LIVE_STATUS_TONES[status]"
    title="Price and forming candle only; signals use finished candles."
  >
    {{ LIVE_STATUS_LABELS[status] }}
  </span>
</template>

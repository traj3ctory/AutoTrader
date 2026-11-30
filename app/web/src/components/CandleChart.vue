<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { TIMEFRAMES } from "../constants/analyzer";
import { useCandleChart } from "../composables/useCandleChart";
import { useLiveStream } from "../composables/useLiveStream";
import { LiveApply, LiveStatus } from "../types/live";
import { formatPrice } from "../utils/price";
import { LoadState, type AnalyzeResponse, type SignalHistoryEntry } from "../types/analyzer";
import type { INullable } from "../types/common";
import type { ActiveBoxSpec } from "../types/chart";
import LoadingSpinner from "./LoadingSpinner.vue";
import PositionBoxOverlay from "./PositionBoxOverlay.vue";
import ZoneBandsOverlay from "./ZoneBandsOverlay.vue";
import PastTradeBar from "./PastTradeBar.vue";
import LiveBadge from "./LiveBadge.vue";

const props = defineProps<{
  analysis: INullable<AnalyzeResponse>;
  analyzeState: LoadState;
  selectedSymbol: string;
  selectedTf: string;
  focusedTrade: INullable<SignalHistoryEntry>;
  ideaBox: INullable<ActiveBoxSpec>;
}>();

const emit = defineEmits<{
  changeTf: [tf: string];
  backToLive: [];
  refreshNeeded: [];
}>();

const containerRef = ref<INullable<HTMLElement>>(null);
const {
  showEma,
  toggleEma,
  positionBox,
  zoneBands,
  plotArea,
  updatePositionBox,
  shownLiveTarget,
  applyLiveCandle,
  forgetLiveCandle,
} = useCandleChart({
  containerRef,
  analysis: () => props.analysis,
  selectedTf: () => props.selectedTf,
  trade: () => props.focusedTrade,
  idea: () => props.ideaBox,
});

// One refresh per missed candle is enough to fill a hole left by a dropped connection.
let refreshedForTimeSec = 0;
const { status: liveStatus, latest: liveCandle } = useLiveStream({
  target: shownLiveTarget,
  onCandle: (candle) => {
    if (applyLiveCandle(candle) !== LiveApply.Gap || candle.timeSec === refreshedForTimeSec) return;
    if (props.analyzeState === LoadState.Loading) return;
    refreshedForTimeSec = candle.timeSec;
    emit("refreshNeeded");
  },
});
// A dropped link must not leave an old forming candle to be redrawn over newer history.
watch(liveStatus, (status) => status !== LiveStatus.Live && forgetLiveCandle());

const title = computed(() => {
  const shown = props.analysis;
  if (!shown) return "Chart";
  const price = liveCandle.value?.symbol === shown.symbol ? liveCandle.value.close : shown.price;
  return `${shown.ticker} · ${formatPrice({ price })}`;
});
</script>

<template>
  <section class="flex min-h-80 flex-1 flex-col rounded-lg border border-border-subtle bg-surface-panel p-3 transition-colors duration-200">
    <div class="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h2 class="text-xs font-semibold text-ink-primary">
          {{ title }}
        </h2>
        <LiveBadge :status="liveStatus" />
        <span
          v-if="analysis"
          class="rounded px-1.5 py-0.5 text-xs transition-colors duration-150"
          :class="
            analysis.structure4h === 'bullish'
              ? 'bg-accent-bull/20 text-accent-bull'
              : analysis.structure4h === 'bearish'
                ? 'bg-accent-bear/20 text-accent-bear'
                : 'bg-surface-elevated text-ink-secondary'
          "
        >
          4H {{ analysis.structure4h }}
        </span>
        <span
          v-if="analysis"
          class="rounded px-1.5 py-0.5 text-xs transition-colors duration-150"
          :class="
            analysis.structure1d === 'bullish'
              ? 'bg-accent-bull/20 text-accent-bull'
              : analysis.structure1d === 'bearish'
                ? 'bg-accent-bear/20 text-accent-bear'
                : 'bg-surface-elevated text-ink-secondary'
          "
        >
          1D {{ analysis.structure1d }}
        </span>
        <span class="hidden text-xs text-ink-muted xl:inline">Zones</span>
      </div>

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="mr-1 cursor-pointer rounded px-2 py-0.5 text-xs font-medium transition-all duration-150 active:scale-95"
          :class="
            showEma
              ? 'border border-accent-brand/40 bg-accent-brand/20 text-accent-brand'
              : 'bg-surface-elevated text-ink-secondary hover:text-ink-primary'
          "
          @click="toggleEma"
        >
          EMA 9/20
        </button>
        <button
          v-for="tf in TIMEFRAMES"
          :key="tf.value"
          type="button"
          class="cursor-pointer rounded px-2 py-0.5 text-xs font-medium transition-all duration-150 active:scale-95"
          :class="
            selectedTf === tf.value
              ? 'bg-accent-brand text-white'
              : 'bg-surface-elevated text-ink-secondary hover:text-ink-primary'
          "
          :disabled="analyzeState === LoadState.Loading"
          @click="emit('changeTf', tf.value)"
        >
          {{ tf.label }}
        </button>
      </div>
    </div>

    <PastTradeBar v-if="focusedTrade" :item="focusedTrade" @back-to-live="emit('backToLive')" />

    <div
      class="relative min-h-56 w-full flex-1 overflow-hidden rounded border border-border-subtle"
      @wheel.passive="updatePositionBox"
      @pointermove="updatePositionBox"
      @pointerup="updatePositionBox"
    >
      <div ref="containerRef" class="h-full w-full" />
      <div
        class="pointer-events-none absolute left-0 top-0 overflow-hidden"
        :style="{ width: `${plotArea.width}px`, height: `${plotArea.height}px` }"
      >
        <ZoneBandsOverlay :bands="zoneBands" />
        <PositionBoxOverlay :box="positionBox" />
      </div>
      <div
        v-if="analyzeState === LoadState.Loading"
        class="absolute inset-0 z-20 flex items-center justify-center bg-surface-panel/75 transition-opacity duration-200"
      >
        <div class="rounded-lg border border-border-subtle bg-surface-elevated px-4 py-2.5 shadow-lg">
          <LoadingSpinner size="md" :label="`Analyzing ${selectedSymbol} (${selectedTf === '60' ? '1H' : selectedTf === '240' ? '4H' : selectedTf + 'm'})...`" />
        </div>
      </div>
    </div>
  </section>
</template>

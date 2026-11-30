<script setup lang="ts">
import { ZONE_LABEL_HEIGHT_PX } from "../constants/analyzer";
import type { ZoneBand } from "../types/chart";

defineProps<{
  bands: ZoneBand[];
}>();
</script>

<template>
  <div class="pointer-events-none absolute inset-0 z-5">
    <div
      v-for="band in bands"
      :key="band.key"
      class="absolute border-y"
      :class="band.kind === 'demand' ? 'border-accent-bull/50' : 'border-accent-bear/50'"
      :style="{ left: `${band.left}px`, width: `${band.width}px`, top: `${band.top}px`, height: `${band.height}px`, backgroundColor: band.fill }"
    >
      <span
        class="absolute left-1 whitespace-nowrap rounded px-1 text-xs font-medium"
        :style="{ top: `${Math.max(-ZONE_LABEL_HEIGHT_PX, -band.top)}px` }"
        :class="band.kind === 'demand' ? 'text-accent-bull' : 'text-accent-bear'"
      >
        {{ band.label }}
      </span>
    </div>
  </div>
</template>

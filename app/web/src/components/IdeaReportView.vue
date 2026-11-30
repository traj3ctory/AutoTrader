<script setup lang="ts">
import { computed } from "vue";
import { SIGNAL_MATCH_TONES } from "../constants/idea";
import { RiskMode } from "../types/enums";
import type { IdeaReport } from "../types/idea";
import { formatPrice } from "../utils/price";
import { calculatePositionSize } from "../utils/sizing";

const props = defineProps<{
  report: IdeaReport;
  accountBalance: number;
  checkedAt: string;
}>();

const size = computed(() =>
  calculatePositionSize({
    entry: props.report.entry,
    stop: props.report.stop,
    balance: props.accountBalance,
    riskMode: RiskMode.Scalp,
  })
);
</script>

<template>
  <div class="flex flex-col gap-2 text-xs">
    <p class="rounded border px-2 py-1 font-medium" :class="SIGNAL_MATCH_TONES[report.signal.match]">
      {{ report.signal.text }}
    </p>
    <p v-for="setup in report.signal.setups" :key="setup.engine" class="text-ink-secondary">
      {{ setup.engine }} {{ setup.direction }}: entry {{ formatPrice({ price: setup.entry }) }} · SL
      {{ formatPrice({ price: setup.stop }) }} · TP {{ formatPrice({ price: setup.target }) }} · {{ setup.rr }}R
      <span v-if="setup.watchOnly.length" class="text-accent-warn">(watch only: {{ setup.watchOnly.join(", ") }})</span>
    </p>

    <p class="text-ink-primary">
      <strong class="uppercase">{{ report.symbol }} {{ report.direction }}</strong> · entry
      {{ formatPrice({ price: report.entry }) }}
      <span class="text-ink-muted">({{ report.entryIsMarket ? `price at ${checkedAt}` : `your price; market ${formatPrice({ price: report.marketPrice })} at ${checkedAt}` }})</span>
      · SL {{ formatPrice({ price: report.stop }) }} ({{ report.stopPct }}%)
      <span v-for="(target, index) in report.targets" :key="index">
        · TP {{ formatPrice({ price: target.price }) }} ({{ target.pct }}%, {{ target.rr }}R)
      </span>
    </p>
    <p v-if="size" class="text-ink-secondary">
      At {{ size.riskPct }}% risk of ${{ accountBalance }}: risk ${{ size.riskUsd.toFixed(2) }} · position
      ${{ size.notionalUsd.toFixed(2) }} · qty {{ size.qty.toFixed(3) }} · max leverage {{ size.maxSafeLev }}x
    </p>

    <div class="grid gap-2 md:grid-cols-2">
      <div>
        <h3 class="font-semibold text-accent-bull">For</h3>
        <ul class="list-disc pl-4 text-ink-secondary">
          <li v-for="line in report.support" :key="line">{{ line }}</li>
          <li v-if="!report.support.length">Nothing found.</li>
        </ul>
      </div>
      <div>
        <h3 class="font-semibold text-accent-bear">Against</h3>
        <ul class="list-disc pl-4 text-ink-secondary">
          <li v-for="line in report.against" :key="line">{{ line }}</li>
          <li v-if="!report.against.length">Nothing found.</li>
        </ul>
      </div>
    </div>
    <p v-for="line in report.info" :key="line" class="text-ink-muted">{{ line }}</p>

    <div v-if="report.otherEntries.length">
      <h3 class="font-semibold text-ink-primary">Other entry prices, same stop and first target (untested, may never fill)</h3>
      <ul class="text-ink-secondary">
        <li v-for="item in report.otherEntries" :key="`${item.label}-${item.entry}`">
          {{ formatPrice({ price: item.entry }) }} · {{ item.rr }}R · stop {{ item.stopPct }}% — {{ item.label }}
        </li>
      </ul>
    </div>
    <p class="text-ink-muted">A check against the app's rules, not financial advice.</p>
  </div>
</template>

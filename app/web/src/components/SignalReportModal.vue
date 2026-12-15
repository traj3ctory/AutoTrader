<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import type { SignalHistoryEntry } from "../types/analyzer";
import { ReportFilter } from "../types/report";
import { historyOutcomeClass, historyOutcomeLabel } from "../utils/badges";
import { buildSignalReport, filterReportRows } from "../utils/signalReport";
import { formatClosedAt, formatSeenAt } from "../utils/time";

const props = defineProps<{
  open: boolean;
  items: SignalHistoryEntry[];
}>();

const emit = defineEmits<{
  close: [];
  showTrade: [item: SignalHistoryEntry];
}>();

const activeFilter = ref<ReportFilter>(ReportFilter.All);
const report = computed(() => buildSignalReport({ items: props.items }));
const filteredRows = computed(() => filterReportRows({ rows: report.value.rows, filter: activeFilter.value }));

const filterTabs = computed(() => [
  { key: ReportFilter.All, label: `All (${report.value.total})` },
  { key: ReportFilter.Wins, label: `Wins (${report.value.wins})` },
  { key: ReportFilter.Losses, label: `Losses (${report.value.losses})` },
  { key: ReportFilter.Open, label: `Open (${report.value.open})` },
]);

function formatSignedR(val: number | null): string {
  if (val === null) return "—";
  return `${val >= 0 ? "+" : ""}${val.toFixed(2)}R`;
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && props.open) emit("close");
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onUnmounted(() => window.removeEventListener("keydown", handleKeydown));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div class="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface-panel shadow-2xl">
        <header class="flex items-center justify-between border-b border-border-subtle px-4 py-3">
          <div>
            <h2 class="text-sm font-semibold text-ink-primary">Called Signals Performance Report</h2>
            <p class="text-xs text-ink-secondary">
              {{ report.total }} total called · {{ report.closed }} decided ({{ report.wins }}W / {{ report.losses }}L) · {{ report.open }} open
            </p>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs text-ink-secondary hover:text-ink-primary"
            @click="emit('close')"
          >
            Close
          </button>
        </header>

        <div class="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div class="rounded border border-border-subtle bg-surface-elevated p-2.5">
              <p class="text-ink-muted">Win Rate</p>
              <p class="mt-0.5 text-base font-semibold" :class="(report.winRatePct ?? 0) >= 50 ? 'text-accent-bull' : 'text-accent-bear'">
                {{ report.winRatePct !== null ? `${report.winRatePct}%` : "—" }}
              </p>
              <p class="mt-0.5 text-ink-secondary">{{ report.wins }}W / {{ report.losses }}L decided</p>
            </div>

            <div class="rounded border border-border-subtle bg-surface-elevated p-2.5">
              <p class="text-ink-muted">Total Net R</p>
              <p class="mt-0.5 text-base font-semibold" :class="report.totalNetR >= 0 ? 'text-accent-bull' : 'text-accent-bear'">
                {{ formatSignedR(report.totalNetR) }}
              </p>
              <p class="mt-0.5 text-ink-secondary">Expectancy {{ formatSignedR(report.avgNetR) }}</p>
            </div>

            <div class="rounded border border-border-subtle bg-surface-elevated p-2.5">
              <p class="text-ink-muted">Avg Win / Loss</p>
              <p class="mt-0.5 text-base font-semibold text-ink-primary">
                <span class="text-accent-bull">{{ formatSignedR(report.avgWinR) }}</span>
                <span class="mx-1 text-ink-muted">/</span>
                <span class="text-accent-bear">{{ formatSignedR(report.avgLossR) }}</span>
              </p>
              <p class="mt-0.5 text-ink-secondary">
                Planned R:R {{ report.avgPlannedRR !== null ? `${report.avgPlannedRR.toFixed(2)}` : "—" }}
              </p>
            </div>

            <div class="rounded border border-border-subtle bg-surface-elevated p-2.5">
              <p class="text-ink-muted">Profit Factor &amp; Streaks</p>
              <p class="mt-0.5 text-base font-semibold text-accent-brand">
                {{ report.profitFactor !== null ? report.profitFactor.toFixed(2) : "—" }}
              </p>
              <p class="mt-0.5 text-ink-secondary">
                Best {{ report.maxWinStreak }}W · Worst {{ report.maxLossStreak }}L
              </p>
            </div>
          </div>

          <section v-if="report.byMode.length > 0" class="rounded border border-border-subtle bg-surface-elevated p-3">
            <h3 class="mb-2 font-semibold uppercase tracking-wide text-ink-primary">Breakdown by Strategy</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead class="border-b border-border-subtle text-ink-muted">
                  <tr>
                    <th class="py-1 pr-2">Mode</th>
                    <th class="py-1 pr-2">Total</th>
                    <th class="py-1 pr-2">W / L / Open</th>
                    <th class="py-1 pr-2">Win %</th>
                    <th class="py-1 pr-2">Net R</th>
                    <th class="py-1">Avg R</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-subtle/50">
                  <tr v-for="m in report.byMode" :key="m.mode">
                    <td class="py-1.5 pr-2 font-medium text-ink-primary">{{ m.mode }}</td>
                    <td class="py-1.5 pr-2 text-ink-secondary">{{ m.total }}</td>
                    <td class="py-1.5 pr-2 text-ink-secondary">{{ m.wins }} / {{ m.losses }} / {{ m.open }}</td>
                    <td class="py-1.5 pr-2" :class="(m.winRatePct ?? 0) >= 50 ? 'text-accent-bull' : 'text-accent-bear'">
                      {{ m.winRatePct !== null ? `${m.winRatePct}%` : "—" }}
                    </td>
                    <td class="py-1.5 pr-2 font-semibold" :class="m.netR >= 0 ? 'text-accent-bull' : 'text-accent-bear'">
                      {{ formatSignedR(m.netR) }}
                    </td>
                    <td class="py-1.5" :class="(m.avgR ?? 0) >= 0 ? 'text-accent-bull' : 'text-accent-bear'">
                      {{ formatSignedR(m.avgR) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="rounded border border-border-subtle bg-surface-elevated p-3">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 class="font-semibold uppercase tracking-wide text-ink-primary">Called Trades</h3>
              <div class="flex items-center gap-1">
                <button
                  v-for="tab in filterTabs"
                  :key="tab.key"
                  type="button"
                  class="cursor-pointer rounded border px-2 py-0.5 text-xs"
                  :class="
                    activeFilter === tab.key
                      ? 'border-accent-brand bg-accent-brand text-white'
                      : 'border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary'
                  "
                  @click="activeFilter = tab.key"
                >
                  {{ tab.label }}
                </button>
              </div>
            </div>

            <div class="max-h-72 overflow-y-auto">
              <table class="w-full text-left">
                <thead class="sticky top-0 border-b border-border-subtle bg-surface-elevated text-ink-muted">
                  <tr>
                    <th class="py-1.5 pr-2">Coin</th>
                    <th class="py-1.5 pr-2">Mode</th>
                    <th class="py-1.5 pr-2">Side</th>
                    <th class="py-1.5 pr-2">Planned R:R</th>
                    <th class="py-1.5 pr-2">Outcome</th>
                    <th class="py-1.5 pr-2">Net R</th>
                    <th class="py-1.5 pr-2">Seen / Closed</th>
                    <th class="py-1.5 text-right">Chart</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border-subtle/50">
                  <tr v-for="row in filteredRows" :key="row.item.id" class="hover:bg-surface-panel/60">
                    <td class="py-1.5 pr-2 font-semibold text-ink-primary">{{ row.item.symbol.replace("USDT", "") }}</td>
                    <td class="py-1.5 pr-2 text-ink-secondary">{{ row.item.mode }}</td>
                    <td class="py-1.5 pr-2 font-medium" :class="row.side === 'LONG' ? 'text-accent-bull' : row.side === 'SHORT' ? 'text-accent-bear' : 'text-ink-muted'">
                      {{ row.side }}
                    </td>
                    <td class="py-1.5 pr-2 text-ink-secondary">{{ row.plannedRR !== null ? `${row.plannedRR.toFixed(2)}R` : "—" }}</td>
                    <td class="py-1.5 pr-2">
                      <span class="rounded px-1.5 py-0.5 text-xs font-semibold" :class="historyOutcomeClass(row.item)">
                        {{ historyOutcomeLabel(row.item) }}
                      </span>
                    </td>
                    <td
                      class="py-1.5 pr-2 font-semibold"
                      :class="row.netR === null ? 'text-ink-muted' : row.netR >= 0 ? 'text-accent-bull' : 'text-accent-bear'"
                    >
                      {{ formatSignedR(row.netR) }}
                    </td>
                    <td class="py-1.5 pr-2 text-ink-muted">
                      {{ formatSeenAt(row.item.seenAtUtc) }}
                      <span v-if="row.item.closedAtUtc"> → {{ formatClosedAt({ closedUtc: row.item.closedAtUtc, seenIsoUtc: row.item.seenAtUtc }) }}</span>
                    </td>
                    <td class="py-1.5 text-right">
                      <button
                        type="button"
                        class="cursor-pointer rounded border border-border-subtle bg-surface-panel px-1.5 py-0.5 text-xs text-ink-primary hover:border-accent-brand"
                        @click="emit('showTrade', row.item); emit('close')"
                      >
                        Chart
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
              <p v-if="filteredRows.length === 0" class="py-4 text-center text-ink-muted">
                No called trades match this filter.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  </Teleport>
</template>

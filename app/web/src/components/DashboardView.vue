<script setup lang="ts">
import { historySummary } from "../utils/historyText";
import { formatSeenAt } from "../utils/time";
import { computed, ref } from "vue";
import { AUTOMATION_GATE_GOAL } from "../constants/analyzer";
import { useDashboardStats } from "../composables/useDashboardStats";
import { LoadState, type DashboardResponse, type SignalHistoryEntry } from "../types/analyzer";
import LoadingSpinner from "./LoadingSpinner.vue";

const props = defineProps<{
  dashboard: DashboardResponse | null;
  dashboardState: LoadState;
  signalHistory?: SignalHistoryEntry[];
}>();

const liveSignals = computed(() =>
  props.signalHistory?.length ? props.signalHistory : props.dashboard?.signalHistory || []
);

const emit = defineEmits<{
  refresh: [];
  selectCoin: [symbol: string];
}>();

const searchQuery = ref("");
const activeBacktestTab = ref<"oos" | "edge">("oos");

const { scorecardStats, mistakeTags, filteredRecords } = useDashboardStats({
  dashboard: () => props.dashboard,
  searchQuery,
});

function toggleTagFilter(tag: string) {
  searchQuery.value = searchQuery.value === tag ? "" : tag;
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
    <div class="shrink-0 space-y-3 rounded-xl border border-border-subtle bg-surface-panel p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-ink-primary">Scorecard, Journal &amp; Backtest Analysis</h2>
          <p class="mt-0.5 text-xs text-ink-secondary">
            Scorecard updated {{ dashboard?.scorecard.last_updated || "—" }} · Consolidated review &amp; edge tracking
          </p>
        </div>

        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:border-accent-brand disabled:opacity-50"
          :disabled="dashboardState === LoadState.Loading"
          @click="emit('refresh')"
        >
          <LoadingSpinner v-if="dashboardState === LoadState.Loading" label="Loading..." />
          <span v-else>Refresh</span>
        </button>
      </div>

      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div class="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
          <div class="text-xs text-ink-muted">Reviewed</div>
          <div class="mt-0.5 text-lg font-semibold text-ink-primary">{{ scorecardStats.reviewed }}</div>
        </div>
        <div class="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
          <div class="text-xs text-ink-muted">Correct</div>
          <div class="mt-0.5 text-lg font-semibold text-accent-bull">{{ scorecardStats.correct }}</div>
        </div>
        <div class="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
          <div class="text-xs text-ink-muted">Invalidated</div>
          <div class="mt-0.5 text-lg font-semibold text-accent-warn">{{ scorecardStats.invalidated }}</div>
        </div>
        <div class="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
          <div class="text-xs text-ink-muted">Accuracy</div>
          <div class="mt-0.5 text-lg font-semibold text-accent-brand">{{ scorecardStats.accuracyPct }}%</div>
        </div>
        <div class="col-span-2 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 sm:col-span-1">
          <div class="text-xs text-ink-muted">Trades</div>
          <div class="mt-0.5 text-lg font-semibold text-ink-primary">
            {{ scorecardStats.taken }}
            <span class="text-xs font-normal text-ink-secondary">
              ({{ scorecardStats.wins }}W / {{ scorecardStats.losses }}L)
            </span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-elevated px-3.5 py-2.5 text-xs">
        <div class="flex min-w-64 flex-1 items-center gap-3">
          <span class="whitespace-nowrap text-ink-secondary">
            Automation Gate:
            <strong class="text-ink-primary">{{ scorecardStats.qualifying }} / {{ AUTOMATION_GATE_GOAL }}</strong>
            ({{ scorecardStats.gatePct }}%)
          </span>
          <div class="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-panel">
            <div
              class="h-full rounded-full bg-accent-brand transition-all"
              :style="{ width: `${scorecardStats.gatePct}%` }"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="[tag, count] in mistakeTags.slice(0, 6)"
            :key="tag"
            type="button"
            class="cursor-pointer rounded-md border px-2 py-0.5 text-xs transition"
            :class="
              searchQuery === tag
                ? 'border-accent-brand bg-accent-brand/15 text-ink-primary'
                : 'border-border-subtle bg-surface-panel text-ink-secondary hover:border-accent-brand/60'
            "
            @click="toggleTagFilter(tag)"
          >
            {{ tag }} <strong class="text-accent-brand">{{ count }}</strong>
          </button>
        </div>
      </div>
    </div>

    <div class="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
      <div class="flex min-h-0 flex-col gap-3 lg:col-span-7">
        <section class="flex min-h-0 flex-1 flex-col rounded-xl border border-border-subtle bg-surface-panel p-4">
          <div class="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-ink-primary">
              Scorecard History ({{ filteredRecords.length }})
            </h3>
            <div class="flex items-center gap-2">
              <input
                v-model="searchQuery"
                name="scorecard_search"
                type="text"
                placeholder="Filter coin, type, outcome..."
                class="w-56 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent-brand focus:outline-none"
              />
              <button
                v-if="searchQuery"
                type="button"
                class="cursor-pointer rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs text-ink-secondary hover:text-ink-primary"
                @click="searchQuery = ''"
              >
                Clear
              </button>
            </div>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto">
            <table v-if="filteredRecords.length > 0" class="w-full text-left text-xs">
              <thead class="sticky top-0 border-b border-border-subtle bg-surface-panel text-ink-muted">
                <tr>
                  <th class="py-2 pr-3 font-medium">Date</th>
                  <th class="py-2 pr-3 font-medium">Coin</th>
                  <th class="py-2 pr-3 font-medium">Type</th>
                  <th class="py-2 pr-3 font-medium">Outcome</th>
                  <th class="py-2 pr-3 font-medium">Trade</th>
                  <th class="py-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle/50">
                <tr v-for="rec in filteredRecords" :key="rec.id" class="transition hover:bg-surface-elevated/60">
                  <td class="py-2.5 pr-3 whitespace-nowrap text-ink-secondary">{{ rec.date }}</td>
                  <td class="py-2.5 pr-3 whitespace-nowrap font-semibold">
                    <button
                      type="button"
                      class="cursor-pointer text-accent-brand hover:underline"
                      @click="emit('selectCoin', rec.coin.replace('.P', ''))"
                    >
                      {{ rec.coin.replace("USDT.P", "") }}
                    </button>
                  </td>
                  <td class="py-2.5 pr-3 whitespace-nowrap text-ink-secondary">
                    {{ rec.trade_type }} · {{ rec.direction }}
                  </td>
                  <td class="py-2.5 pr-3 whitespace-nowrap">
                    <span
                      class="inline-block rounded-md px-2 py-0.5 font-medium"
                      :class="
                        rec.outcome.includes('Correct')
                          ? 'bg-accent-bull/15 text-accent-bull'
                          : 'bg-accent-bear/15 text-accent-bear'
                      "
                    >
                      {{ rec.outcome }}
                    </span>
                  </td>
                  <td class="py-2.5 pr-3 whitespace-nowrap text-ink-secondary">{{ rec.trade_result }}</td>
                  <td class="py-2.5 leading-relaxed text-ink-secondary">{{ rec.review_note }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="py-6 text-center text-xs text-ink-muted">
              No scorecard records match "{{ searchQuery }}".
            </p>
          </div>
        </section>

        <section class="flex min-h-0 flex-1 flex-col rounded-xl border border-border-subtle bg-surface-panel p-4">
          <h3 class="mb-3 shrink-0 text-xs font-semibold uppercase tracking-wide text-ink-primary">
            Ledger Lessons &amp; Mistake Tags
          </h3>
          <div class="min-h-0 flex-1 space-y-2.5 overflow-y-auto text-xs">
            <div
              v-for="(item, idx) in (dashboard?.journal || []).slice(0, 12)"
              :key="idx"
              class="rounded-lg border border-border-subtle bg-surface-elevated p-3"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-semibold text-ink-primary">
                  {{ item.coin.replace("USDT.P", "") }} · {{ item.date }}
                </span>
                <span class="rounded-md bg-surface-panel px-2 py-0.5 text-xs text-accent-warn">
                  {{ item.mistake_tag }}
                </span>
              </div>
              <p class="mt-1.5 font-medium text-ink-primary">{{ item.result }}</p>
              <p class="mt-1 leading-relaxed text-ink-secondary">{{ item.note }}</p>
            </div>
          </div>
        </section>
      </div>

      <div class="flex min-h-0 flex-col gap-3 lg:col-span-5">
        <section class="rounded-xl border border-border-subtle bg-surface-panel p-4">
          <h3 class="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-primary">
            Recent Tradeable Signals ({{ liveSignals.length }})
          </h3>
          <div v-if="liveSignals.length > 0" class="max-h-72 space-y-2 overflow-y-auto text-xs">
            <div
              v-for="sig in liveSignals.slice(0, 12)"
              :key="sig.id"
              class="rounded-lg border border-border-subtle bg-surface-elevated p-2.5"
            >
              <div class="flex items-center justify-between gap-2">
                <button
                  type="button"
                  class="cursor-pointer font-semibold text-accent-brand hover:underline"
                  @click="emit('selectCoin', sig.symbol)"
                >
                  {{ sig.symbol }} · {{ sig.mode }}
                </button>
                <span class="text-ink-muted">{{ formatSeenAt(sig.seenAtUtc) }}</span>
              </div>
              <p class="mt-1 leading-relaxed text-ink-secondary">{{ historySummary({ item: sig }) }}</p>
            </div>
          </div>
          <p v-else class="text-xs text-ink-muted">No tradeable signals recorded yet.</p>
        </section>

        <section class="flex min-h-0 flex-1 flex-col rounded-xl border border-border-subtle bg-surface-panel p-4">
          <div class="mb-3 flex shrink-0 items-center justify-between gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-ink-primary">
              Backtest Reports
            </h3>
            <div class="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-elevated p-0.5 text-xs">
              <button
                type="button"
                class="cursor-pointer rounded-md px-2.5 py-1 transition"
                :class="
                  activeBacktestTab === 'oos'
                    ? 'bg-surface-panel font-medium text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                "
                @click="activeBacktestTab = 'oos'"
              >
                OOS (Aug–Nov)
              </button>
              <button
                type="button"
                class="cursor-pointer rounded-md px-2.5 py-1 transition"
                :class="
                  activeBacktestTab === 'edge'
                    ? 'bg-surface-panel font-medium text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                "
                @click="activeBacktestTab = 'edge'"
              >
                Edge Decay
              </button>
            </div>
          </div>
          <pre
            v-if="activeBacktestTab === 'oos'"
            class="min-h-0 flex-1 overflow-auto whitespace-pre-wrap rounded-lg border border-border-subtle bg-surface-elevated p-3 text-xs leading-relaxed text-ink-secondary"
          >{{ dashboard?.backtests.oos || "No OOS results found." }}</pre>
          <pre
            v-else
            class="min-h-0 flex-1 overflow-auto whitespace-pre-wrap rounded-lg border border-border-subtle bg-surface-elevated p-3 text-xs leading-relaxed text-ink-secondary"
          >{{ dashboard?.backtests.edgeDecay || "No edge-decay results found." }}</pre>
        </section>
      </div>
    </div>
  </div>
</template>

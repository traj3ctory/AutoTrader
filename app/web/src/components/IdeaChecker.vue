<script setup lang="ts">
import { IDEA_PLACEHOLDER } from "../constants/idea";
import { LoadState } from "../types/analyzer";
import type { IdeaReport } from "../types/idea";
import type { INullable } from "../types/common";
import IdeaReportView from "./IdeaReportView.vue";
import LoadingSpinner from "./LoadingSpinner.vue";

defineProps<{
  text: string;
  errors: string[];
  report: INullable<IdeaReport>;
  state: LoadState;
  checkedAt: string;
  selectedSymbol: string;
  accountBalance: number;
}>();

const emit = defineEmits<{
  updateText: [value: string];
  check: [];
  clear: [];
}>();
</script>

<template>
  <section class="shrink-0 rounded-lg border border-border-subtle bg-surface-panel p-2">
    <div class="flex flex-wrap items-start gap-2">
      <h2 class="pt-1 text-xs font-semibold text-ink-primary">Check my idea</h2>
      <textarea
        name="trade_idea"
        :value="text"
        :rows="text.includes('\n') ? 3 : 1"
        :placeholder="IDEA_PLACEHOLDER.replace(/\n/g, '  ')"
        :aria-label="`Trade idea for ${selectedSymbol}, or name another coin`"
        class="min-w-48 flex-1 resize-y rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-xs text-ink-primary transition-colors duration-150 focus:border-accent-brand focus:outline-none"
        @input="emit('updateText', ($event.target as HTMLTextAreaElement).value)"
        @keydown.meta.enter.prevent="emit('check')"
        @keydown.ctrl.enter.prevent="emit('check')"
      />
      <button
        type="button"
        :disabled="!text.trim() || state === LoadState.Loading"
        class="cursor-pointer rounded bg-accent-brand px-2.5 py-1 text-xs font-medium text-white transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-default disabled:opacity-50"
        @click="emit('check')"
      >
        Check
      </button>
      <button
        v-if="text || report"
        type="button"
        class="cursor-pointer rounded border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs text-ink-primary transition-colors duration-150 hover:border-accent-brand"
        @click="emit('clear')"
      >
        Clear
      </button>
      <LoadingSpinner v-if="state === LoadState.Loading" label="Checking..." />
    </div>
    <ul v-if="errors.length" class="mt-1 text-xs text-accent-bear" role="alert">
      <li v-for="line in errors" :key="line">{{ line }}</li>
    </ul>
    <div v-if="report" class="mt-2 max-h-56 overflow-y-auto">
      <IdeaReportView :report="report" :account-balance="accountBalance" :checked-at="checkedAt" />
    </div>
  </section>
</template>

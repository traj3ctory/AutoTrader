<script setup lang="ts">
import { computed } from "vue";
import { IDEA_DIRECTION_LABELS, IDEA_DIRECTION_TONES, IDEA_PRICE_FIELDS, PASTED_IDEA_PATTERN } from "../constants/idea";
import { LoadState } from "../types/analyzer";
import { IdeaDirection, type IdeaForm, type IdeaReport } from "../types/idea";
import type { INullable } from "../types/common";
import IdeaReportView from "./IdeaReportView.vue";
import LoadingSpinner from "./LoadingSpinner.vue";

const props = defineProps<{
  form: IdeaForm;
  errors: string[];
  report: INullable<IdeaReport>;
  state: LoadState;
  checkedAt: string;
  accountBalance: number;
}>();

const emit = defineEmits<{
  edit: [changes: Partial<IdeaForm>];
  pasteIdea: [text: string];
  check: [];
  clear: [];
}>();

const hasInput = computed(() => Object.values(props.form).some(Boolean));

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData("text") ?? "";
  if (!PASTED_IDEA_PATTERN.test(text)) return;
  event.preventDefault();
  emit("pasteIdea", text);
}

const typed = (event: Event) => (event.target as HTMLInputElement).value;
</script>

<template>
  <section class="shrink-0 rounded-lg border border-border-subtle bg-surface-panel p-2">
    <form class="flex flex-wrap items-end gap-2" @submit.prevent="emit('check')" @paste="onPaste">
      <h2 class="w-full pb-1 text-xs font-semibold text-ink-primary sm:w-auto">Check my idea</h2>
      <label class="flex w-24 flex-col gap-0.5 text-xs text-ink-muted">
        Coin
        <input
          name="idea_coin"
          type="text"
          autocapitalize="characters"
          autocomplete="off"
          placeholder="e.g. SOL"
          :value="form.coin"
          class="w-full rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-ink-primary transition-colors duration-150 focus:border-accent-brand focus:outline-none"
          @input="emit('edit', { coin: typed($event) })"
        />
      </label>
      <div class="flex gap-1" role="group" aria-label="Type">
        <button
          v-for="direction in Object.values(IdeaDirection)"
          :key="direction"
          type="button"
          :aria-pressed="form.direction === direction"
          class="cursor-pointer rounded border px-2.5 py-1 text-xs font-medium transition-colors duration-150"
          :class="form.direction === direction ? IDEA_DIRECTION_TONES[direction] : 'border-border-subtle bg-surface-elevated text-ink-secondary hover:border-accent-brand'"
          @click="emit('edit', { direction })"
        >
          {{ IDEA_DIRECTION_LABELS[direction] }}
        </button>
      </div>
      <label v-for="field in IDEA_PRICE_FIELDS" :key="field.key" class="flex min-w-24 flex-1 flex-col gap-0.5 text-xs text-ink-muted">
        {{ field.label }}
        <input
          :name="`idea_${field.key}`"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :placeholder="field.placeholder"
          :value="form[field.key]"
          class="w-full rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-ink-primary transition-colors duration-150 focus:border-accent-brand focus:outline-none"
          @input="emit('edit', { [field.key]: typed($event) })"
        />
      </label>
      <button
        type="submit"
        :disabled="!hasInput || state === LoadState.Loading"
        class="cursor-pointer rounded bg-accent-brand px-2.5 py-1 text-xs font-medium text-white transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-default disabled:opacity-50"
      >
        Check
      </button>
      <button
        v-if="hasInput || report"
        type="button"
        class="cursor-pointer rounded border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs text-ink-primary transition-colors duration-150 hover:border-accent-brand"
        @click="emit('clear')"
      >
        Clear
      </button>
      <LoadingSpinner v-if="state === LoadState.Loading" label="Checking..." />
    </form>
    <ul v-if="errors.length" class="mt-1 text-xs text-accent-bear" role="alert">
      <li v-for="line in errors" :key="line">{{ line }}</li>
    </ul>
    <div v-if="report" class="mt-2 max-h-56 overflow-y-auto">
      <IdeaReportView :report="report" :account-balance="accountBalance" :checked-at="checkedAt" />
    </div>
  </section>
</template>

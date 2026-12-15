<script setup lang="ts">
import { ref } from "vue";
import { LoadState } from "../types/analyzer";
import LoadingSpinner from "./LoadingSpinner.vue";

defineProps<{
  state: LoadState;
  errorMessage: string;
}>();

const emit = defineEmits<{
  signIn: [password: string];
}>();

const password = ref("");
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-surface-canvas p-4">
    <form
      class="flex w-full max-w-xs flex-col gap-3 rounded-lg border border-border-subtle bg-surface-panel p-4"
      @submit.prevent="password && emit('signIn', password)"
    >
      <h1 class="text-sm font-semibold text-ink-primary">AutoTrader</h1>
      <label class="flex flex-col gap-1 text-xs text-ink-muted">
        Password
        <!-- text-base stops iPhones zooming into the field -->
        <input
          v-model="password"
          name="password"
          type="password"
          autocomplete="current-password"
          required
          class="w-full rounded border border-border-subtle bg-surface-elevated px-2 py-1.5 text-base text-ink-primary focus:border-accent-brand focus:outline-none"
        />
      </label>
      <button
        type="submit"
        :disabled="state === LoadState.Loading"
        class="cursor-pointer rounded bg-accent-brand px-3 py-1.5 text-sm font-medium text-white transition-all duration-150 hover:opacity-90 active:scale-95 disabled:cursor-default disabled:opacity-50"
      >
        Sign in
      </button>
      <LoadingSpinner v-if="state === LoadState.Loading" label="Checking..." />
      <p v-if="errorMessage" role="alert" class="text-xs text-accent-bear">{{ errorMessage }}</p>
    </form>
  </main>
</template>

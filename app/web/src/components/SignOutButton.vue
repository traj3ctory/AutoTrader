<script setup lang="ts">
import { useAuthStore } from "../stores/useAuthStore";
import { AuthState } from "../types/auth";

const auth = useAuthStore();
</script>

<template>
  <button
    v-if="auth.state === AuthState.SignedIn"
    type="button"
    class="cursor-pointer rounded border border-border-subtle bg-surface-elevated px-2 py-1 text-xs font-medium whitespace-nowrap text-ink-secondary hover:border-accent-brand hover:text-ink-primary"
    @click="auth.signOut()"
  >
    Sign out
  </button>
</template>

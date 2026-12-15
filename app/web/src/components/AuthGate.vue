<script setup lang="ts">
import { onMounted } from "vue";
import App from "../App.vue";
import { useAuthStore } from "../stores/useAuthStore";
import { AuthState } from "../types/auth";
import LoadingSpinner from "./LoadingSpinner.vue";
import LoginScreen from "./LoginScreen.vue";

const auth = useAuthStore();

onMounted(() => void auth.check());
</script>

<template>
  <App v-if="auth.state === AuthState.Open || auth.state === AuthState.SignedIn" />
  <LoginScreen
    v-else-if="auth.state === AuthState.SignedOut"
    :state="auth.signInState"
    :error-message="auth.errorMessage"
    @sign-in="(password) => auth.signIn({ password })"
  />
  <main v-else class="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-canvas p-4 text-sm text-ink-secondary">
    <LoadingSpinner v-if="auth.state === AuthState.Checking" label="Opening..." />
    <template v-else>
      <p role="alert" class="text-accent-bear">{{ auth.errorMessage }}</p>
      <button
        type="button"
        class="cursor-pointer rounded border border-border-subtle bg-surface-elevated px-3 py-1.5 text-ink-primary hover:border-accent-brand"
        @click="auth.check()"
      >
        Try again
      </button>
    </template>
  </main>
</template>

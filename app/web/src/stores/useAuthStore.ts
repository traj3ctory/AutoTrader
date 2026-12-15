import { ref } from "vue";
import { defineStore } from "pinia";
import { AUTH_URLS } from "../constants/auth";
import { LoadState } from "../types/analyzer";
import { AuthState, type SessionStatus } from "../types/auth";
import { appRequest } from "../utils/appRequest";

const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Could not reach the app");

export const useAuthStore = defineStore("auth", () => {
  const state = ref<AuthState>(AuthState.Checking);
  const signInState = ref<LoadState>(LoadState.Idle);
  const errorMessage = ref("");

  async function check() {
    state.value = AuthState.Checking;
    errorMessage.value = "";
    try {
      const status = await appRequest<SessionStatus>({ url: AUTH_URLS.session });
      if (!status.required) state.value = AuthState.Open;
      else state.value = status.signedIn ? AuthState.SignedIn : AuthState.SignedOut;
    } catch (err) {
      errorMessage.value = messageOf(err);
      state.value = AuthState.Unavailable;
    }
  }

  async function signIn({ password }: { password: string }) {
    signInState.value = LoadState.Loading;
    errorMessage.value = "";
    try {
      await appRequest<SessionStatus, { password: string }>({ url: AUTH_URLS.login, method: "POST", data: { password } });
      signInState.value = LoadState.Ready;
      state.value = AuthState.SignedIn;
    } catch (err) {
      errorMessage.value = messageOf(err);
      signInState.value = LoadState.Error;
    }
  }

  async function signOut() {
    await appRequest<SessionStatus, object>({ url: AUTH_URLS.logout, method: "POST", data: {} });
    // A fresh page drops everything loaded while signed in, including its timers.
    window.location.reload();
  }

  return { state, signInState, errorMessage, check, signIn, signOut };
});

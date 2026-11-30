import { computed, ref, watch } from "vue";
import { IDEA_TIMEOUT_MS } from "../constants/idea";
import { LoadState } from "../types/analyzer";
import type { IdeaReport } from "../types/idea";
import type { INullable } from "../types/common";
import { appRequest } from "../utils/appRequest";
import { ideaBox } from "../utils/ideaBox";
import { parseIdea } from "../utils/parseIdea";

/**
 * @function useTradeIdea
 * @description Checks a typed trade idea and keeps its report only while that coin is on screen.
 */
export function useTradeIdea({
  selectedSymbol,
  showCoin,
}: {
  selectedSymbol: () => string;
  showCoin: (symbol: string) => Promise<void>;
}) {
  const text = ref("");
  const errors = ref<string[]>([]);
  const report = ref<INullable<IdeaReport>>(null);
  const state = ref<LoadState>(LoadState.Idle);
  const checkedAt = ref("");
  const box = computed(() => (report.value ? ideaBox({ report: report.value }) : null));
  // Only the newest request may write a result.
  let latest = 0;
  let switchingTo = "";

  function clear() {
    latest += 1;
    report.value = null;
    errors.value = [];
    state.value = LoadState.Idle;
  }

  async function check() {
    const parsed = parseIdea({ text: text.value });
    clear();
    if (!parsed.idea) {
      errors.value = parsed.errors;
      return;
    }
    const request = latest;
    const { direction, entry, stop, targets, symbol } = parsed.idea;
    state.value = LoadState.Loading;
    try {
      const data = await appRequest<IdeaReport>({
        url: "/idea",
        params: { symbol: symbol ?? selectedSymbol(), direction, entry: entry ?? undefined, stop, targets: targets.join(",") },
        timeout: IDEA_TIMEOUT_MS,
      });
      if (request !== latest) return;
      if (data.symbol !== selectedSymbol()) {
        // Switching the chart to the idea's coin must not discard the check that asked for it.
        switchingTo = data.symbol;
        await showCoin(data.symbol);
        if (request !== latest) return;
      }
      report.value = data;
      checkedAt.value = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      state.value = LoadState.Ready;
    } catch (err) {
      if (request !== latest) return;
      errors.value = [err instanceof Error ? err.message : "Could not check the idea"];
      state.value = LoadState.Error;
    }
  }

  function reset() {
    text.value = "";
    clear();
  }

  watch(selectedSymbol, (symbol) => {
    const own = symbol === switchingTo;
    switchingTo = "";
    if (!own) reset();
  });

  return { text, errors, report, state, checkedAt, box, check, reset };
}

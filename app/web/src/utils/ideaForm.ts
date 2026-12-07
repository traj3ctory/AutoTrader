import type { IdeaForm, IdeaFormResult } from "../types/idea";
import { parseIdea } from "./parseIdea";

const COIN_PATTERN = /^[a-z0-9]+(\.p)?$/i;

// Very small prices must stay in plain digits, never 1e-7.
const toText = (price: number) => price.toLocaleString("en-US", { useGrouping: false, maximumSignificantDigits: 15 });

export function emptyIdeaForm(): IdeaForm {
  return { coin: "", direction: null, entry: "", stop: "", target: "" };
}

// A decimal point only: "0,018" is rejected rather than read as two prices.
const toPrice = (text: string) => (/^\d*\.?\d+$/.test(text.trim()) ? Number(text) : 0);

/**
 * @function readIdeaForm
 * @description Turns the typed fields into an idea and names anything missing.
 */
export function readIdeaForm({ form }: { form: IdeaForm }): IdeaFormResult {
  const errors: string[] = [];
  const coin = form.coin.trim();
  if (!COIN_PATTERN.test(coin)) errors.push("Coin: write its name, for example SOL.");
  if (!form.direction) errors.push("Choose long or short.");
  const stop = toPrice(form.stop);
  if (!stop) errors.push("SL: write one price.");
  const targets = form.target.trim().split(/,?\s+|[/|]/).filter(Boolean).map(toPrice);
  if (!targets.length || targets.includes(0)) errors.push("TP: write a price, or several with a comma and space.");
  const entry = form.entry.trim() ? toPrice(form.entry) : null;
  if (entry === 0) errors.push("Entry: write one price, or leave it empty for the current price.");

  if (errors.length || !form.direction) return { idea: null, errors };
  return { idea: { symbol: coin, direction: form.direction, entry, stop, targets }, errors };
}

/**
 * @function fillIdeaForm
 * @description Splits a pasted idea into the fields, leaving the coin empty when the text names none.
 */
export function fillIdeaForm({ text }: { text: string }): { form: IdeaForm | null; errors: string[] } {
  const { idea, errors } = parseIdea({ text });
  if (!idea) return { form: null, errors };
  return {
    form: {
      coin: idea.symbol ?? "",
      direction: idea.direction,
      entry: idea.entry === null ? "" : toText(idea.entry),
      stop: toText(idea.stop),
      target: idea.targets.map(toText).join(", "),
    },
    errors: [],
  };
}

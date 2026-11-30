import { IDEA_WORDS } from "../constants/idea";
import { IdeaDirection, type IdeaParseResult } from "../types/idea";
import type { INullable } from "../types/common";

const NUMBER = String.raw`(\d*\.?\d+)`;
const SEPARATOR = String.raw`\s*[:=@\-]?\s*`;
// A keyword may carry a number ("tp1 0.5") only when a space or sign separates it from the price.
const STOP_PATTERN = new RegExp(String.raw`\b(?:stop\s*-?\s*loss|stop|sl)(?![a-z])${SEPARATOR}${NUMBER}`, "g");
const TARGET_PATTERN = new RegExp(
  String.raw`\b(?:take\s*-?\s*profit|targets?|tp)(?:\s?\d(?=\s*[:=@\-]|\s+\d))?(?![a-z])${SEPARATOR}${NUMBER}((?:\s*[,/|]\s*\d*\.?\d+)*)`,
  "g"
);
const ENTRY_PATTERN = new RegExp(
  String.raw`(?:\b(?:entry|enter|limit|at|long|short|buy|sell)(?![a-z])|@)(?:\s*(?:price|at))?${SEPARATOR}${NUMBER}(?![a-z\d])`,
  "g"
);
const MARKET_PATTERN = /\b(?:cmp|market|now|current(?:\s+price)?)\b/;

const allNumbers = (text: string) => (text.match(/\d*\.?\d+/g) ?? []).map(Number);

function readSymbol({ text }: { text: string }): { symbol: INullable<string>; error?: string } {
  const words = text.split(/[^a-z0-9.]+/).map((word) => word.replace(/\.p$/, "").replace(/\.+$/, ""));
  const coins = words
    .filter((word) => /[a-z]/.test(word) && !/^(?:\d+x|x\d+|tp\d*\.?\d*|sl\d*\.?\d*)$/.test(word))
    .map((word) => (word.length > 4 ? word.replace(/usdt$/, "") : word))
    .filter((word) => !IDEA_WORDS.has(word) && /^[a-z0-9]+$/.test(word));
  const unique = [...new Set(coins)];
  if (unique.length > 1) return { symbol: null, error: `Which word is the coin? Found: ${unique.join(", ")}` };
  return { symbol: unique.length ? `${unique[0].toUpperCase()}USDT` : null };
}

/**
 * @function parseIdea
 * @description Reads a pasted trade idea and names anything missing instead of guessing it.
 */
export function parseIdea({ text }: { text: string }): IdeaParseResult {
  // Thousands separators go first, so "61,000" stays one price.
  const clean = text.toLowerCase().replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
  const errors: string[] = [];
  const longSide = /\b(?:long|buy)\b/.test(clean);
  const shortSide = /\b(?:short|sell)\b/.test(clean);
  if (longSide === shortSide) errors.push(longSide ? "Write long or short, not both." : "Direction missing: write long or short.");
  if (/\d\s*%/.test(clean)) errors.push("Use prices, not percentages.");

  const stops = [...clean.matchAll(STOP_PATTERN)].map((match) => Number(match[1]));
  if (stops.length !== 1) errors.push(stops.length ? "Give one stop only." : "Stop missing: write sl and a price.");

  const targets = [...clean.matchAll(TARGET_PATTERN)].flatMap((match) => [Number(match[1]), ...allNumbers(match[2])]);
  if (!targets.length) errors.push("Target missing: write tp and a price.");

  // Stop and target text is removed first, so their prices are never read as the entry.
  const rest = clean.replace(STOP_PATTERN, " ").replace(TARGET_PATTERN, " ");
  const entries = [...new Set([...rest.matchAll(ENTRY_PATTERN)].map((match) => Number(match[1])))];
  const atMarket = MARKET_PATTERN.test(rest);
  if (atMarket && entries.length) errors.push("Write CMP or an entry price, not both.");
  else if (entries.length > 1) errors.push("Give one entry price only.");
  else if (!atMarket && !entries.length) errors.push("Entry missing: write CMP or a price.");

  const coin = readSymbol({ text: rest });
  if (coin.error) errors.push(coin.error);

  if (errors.length) return { idea: null, errors };
  const direction = longSide ? IdeaDirection.Long : IdeaDirection.Short;
  return {
    idea: { symbol: coin.symbol, direction, entry: atMarket ? null : entries[0], stop: stops[0], targets },
    errors,
  };
}

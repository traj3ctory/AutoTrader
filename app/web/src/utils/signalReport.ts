import type { SignalHistoryEntry } from "../types/market";
import { SignalOutcome } from "../types/enums";
import type { INullable } from "../types/common";
import { ReportFilter, type ModeReportStats, type SignalReportRow, type SignalReportSummary } from "../types/report";

function extractSide({ item }: { item: SignalHistoryEntry }): "LONG" | "SHORT" | "—" {
  if (item.direction === "long") return "LONG";
  if (item.direction === "short") return "SHORT";
  const match = item.summary.match(/\b(LONG|SHORT)\b/i);
  if (!match) return "—";
  return match[1].toUpperCase() === "LONG" ? "LONG" : "SHORT";
}

function extractPlannedRR({ item }: { item: SignalHistoryEntry }): INullable<number> {
  const { entry, stop, target } = item;
  if (entry !== undefined && stop !== undefined && target !== undefined) {
    const risk = Math.abs(entry - stop);
    if (risk > 0) return Number((Math.abs(target - entry) / risk).toFixed(2));
  }
  const match = item.summary.match(/R:R\s+([\d.]+)/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

function isWinOutcome(item: SignalHistoryEntry): boolean {
  return item.outcome === SignalOutcome.Win;
}

function isLossOutcome(item: SignalHistoryEntry): boolean {
  return item.outcome === SignalOutcome.Loss;
}

function isOpenOutcome(item: SignalHistoryEntry): boolean {
  return !item.outcome || item.outcome === SignalOutcome.Open;
}

function computeStreaks({ rows }: { rows: SignalReportRow[] }): { maxWinStreak: number; maxLossStreak: number } {
  let maxWin = 0;
  let maxLoss = 0;
  let curWin = 0;
  let curLoss = 0;
  // Walk chronologically (oldest first) so streaks reflect the actual sequence of called trades.
  for (const row of [...rows].reverse()) {
    if (isWinOutcome(row.item)) {
      curWin += 1;
      curLoss = 0;
      maxWin = Math.max(maxWin, curWin);
    } else if (isLossOutcome(row.item)) {
      curLoss += 1;
      curWin = 0;
      maxLoss = Math.max(maxLoss, curLoss);
    }
  }
  return { maxWinStreak: maxWin, maxLossStreak: maxLoss };
}

function buildModeStats({ rows }: { rows: SignalReportRow[] }): ModeReportStats[] {
  const groups = new Map<string, SignalReportRow[]>();
  for (const row of rows) {
    const list = groups.get(row.item.mode) ?? [];
    list.push(row);
    groups.set(row.item.mode, list);
  }
  return [...groups.entries()].map(([mode, items]) => {
    const wins = items.filter((r) => isWinOutcome(r.item)).length;
    const losses = items.filter((r) => isLossOutcome(r.item)).length;
    const open = items.filter((r) => isOpenOutcome(r.item)).length;
    const decided = wins + losses;
    const closedR = items
      .filter((r) => (isWinOutcome(r.item) || isLossOutcome(r.item) || r.item.outcome === SignalOutcome.BreakEven) && r.netR !== null)
      .map((r) => r.netR as number);
    const netR = closedR.reduce((sum, val) => sum + val, 0);
    return {
      mode,
      total: items.length,
      wins,
      losses,
      open,
      winRatePct: decided > 0 ? Number(((wins / decided) * 100).toFixed(1)) : null,
      netR: Number(netR.toFixed(2)),
      avgR: closedR.length > 0 ? Number((netR / closedR.length).toFixed(2)) : null,
    };
  });
}

/**
 * @function buildSignalReport
 * @description Computes win rate, R:R, expectancy, streaks, and per-mode stats from signal history.
 */
export function buildSignalReport({ items }: { items: SignalHistoryEntry[] }): SignalReportSummary {
  const rows: SignalReportRow[] = items.map((item) => ({
    item,
    side: extractSide({ item }),
    plannedRR: extractPlannedRR({ item }),
    netR: typeof item.netR === "number" && Number.isFinite(item.netR) ? item.netR : null,
  }));

  const winRows = rows.filter((r) => isWinOutcome(r.item));
  const lossRows = rows.filter((r) => isLossOutcome(r.item));
  const openRows = rows.filter((r) => isOpenOutcome(r.item));
  const expired = rows.filter((r) => r.item.outcome === SignalOutcome.Expired).length;
  const unresolved = rows.filter((r) => r.item.outcome === SignalOutcome.Unresolved).length;
  const decided = winRows.length + lossRows.length;

  const closedWithR = rows.filter(
    (r) => (isWinOutcome(r.item) || isLossOutcome(r.item) || r.item.outcome === SignalOutcome.BreakEven) && r.netR !== null
  );
  const totalNetR = closedWithR.reduce((sum, r) => sum + (r.netR as number), 0);
  const winRValues = winRows.map((r) => r.netR).filter((v): v is number => v !== null);
  const lossRValues = lossRows.map((r) => r.netR).filter((v): v is number => v !== null);

  const grossWinR = winRValues.reduce((sum, v) => sum + Math.max(v, 0), 0);
  const grossLossAbsR = Math.abs(lossRValues.reduce((sum, v) => sum + Math.min(v, 0), 0));
  const plannedValues = rows.map((r) => r.plannedRR).filter((v): v is number => v !== null);

  const sortedByR = [...closedWithR].sort((a, b) => (b.netR as number) - (a.netR as number));
  const { maxWinStreak, maxLossStreak } = computeStreaks({ rows });

  return {
    total: rows.length,
    closed: decided,
    wins: winRows.length,
    losses: lossRows.length,
    open: openRows.length,
    expired,
    unresolved,
    winRatePct: decided > 0 ? Number(((winRows.length / decided) * 100).toFixed(1)) : null,
    totalNetR: Number(totalNetR.toFixed(2)),
    avgNetR: closedWithR.length > 0 ? Number((totalNetR / closedWithR.length).toFixed(2)) : null,
    avgWinR: winRValues.length > 0 ? Number((winRValues.reduce((a, b) => a + b, 0) / winRValues.length).toFixed(2)) : null,
    avgLossR: lossRValues.length > 0 ? Number((lossRValues.reduce((a, b) => a + b, 0) / lossRValues.length).toFixed(2)) : null,
    avgPlannedRR: plannedValues.length > 0 ? Number((plannedValues.reduce((a, b) => a + b, 0) / plannedValues.length).toFixed(2)) : null,
    profitFactor: grossLossAbsR > 0 ? Number((grossWinR / grossLossAbsR).toFixed(2)) : null,
    bestTrade: sortedByR[0] ?? null,
    worstTrade: sortedByR.length > 0 ? sortedByR[sortedByR.length - 1] : null,
    maxWinStreak,
    maxLossStreak,
    byMode: buildModeStats({ rows }),
    rows,
  };
}

/**
 * @function filterReportRows
 * @description Filters report rows by outcome tab.
 */
export function filterReportRows({ rows, filter }: { rows: SignalReportRow[]; filter: ReportFilter }): SignalReportRow[] {
  if (filter === ReportFilter.Wins) return rows.filter((r) => isWinOutcome(r.item));
  if (filter === ReportFilter.Losses) return rows.filter((r) => isLossOutcome(r.item));
  if (filter === ReportFilter.Open) return rows.filter((r) => isOpenOutcome(r.item));
  return rows;
}

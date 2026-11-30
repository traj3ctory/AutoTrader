"""Intraday limit whose fill candle also reaches the stop: cancelled (old rule) vs filled then stopped."""
import inspect
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "2026-11-26-zone-shape"))
import zoneShapeTest as base  # noqa: E402

sb = base.sb
NEW_RULE = "if expired or (invalid and not filled):"
OLD_RULE = "if invalid or expired:"


def old_engine():
    """The replay as it was before the fix, rebuilt from the current source."""
    source = inspect.getsource(sb.run_intraday)
    assert source.count(NEW_RULE) == 1, "engine source changed; this comparison no longer applies"
    namespace = dict(vars(sb))
    exec("from __future__ import annotations\n" + source.replace(NEW_RULE, OLD_RULE), namespace)
    return namespace["run_intraday"]


def main():
    engines = {"old: stop cancels the order": old_engine(), "fixed: filled, then stopped": sb.run_intraday}
    results = {name: [] for name in engines}
    used, fill_bar_targets = [], 0
    for symbol in base.SYMBOLS:
        five = sb.fetch_5m(symbol, sb.ms(sb.WARMUP_START), sb.ms(sb.TEST_END), base.DATA / f"{symbol}_5m.json.gz")
        if len(five) < base.MIN_CANDLES:
            continue
        used.append(symbol)
        frames = {"5": five}
        for interval in ("15", "60", "240", "D"):
            frames[interval] = sb.aggregate(five, interval)
        for name, engine in engines.items():
            results[name] += [t for t in engine(symbol, frames, base.COST_PCT) if t.outcome != "OPEN"]
    fixed = results["fixed: filled, then stopped"]
    fill_bar_targets = [t for t in fixed if t.outcome == "TP" and t.exit_t - t.entry_t == sb.INTERVAL_MS["15"]]
    print(f"{len(used)} coins, 2026-08-01 to 11-15, cost {base.COST_PCT}%; halves split at 09-23\n")
    for name, trades in results.items():
        print(base.line(name, trades))
    print("\n90% range of avgR (resampling coins)")
    for name, trades in results.items():
        print(f"{name:30} {base.interval_by_coin(trades, used)}")
    print(f"\ntargets booked on the fill candle itself (order of prices unknown): {len(fill_bar_targets)}, "
          f"{sum(t.net_r for t in fill_bar_targets):+.2f}R")


if __name__ == "__main__":
    main()

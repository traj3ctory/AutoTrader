"""Scalp 6h rule: what the engine booked against exits that can really be traded. Test only."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "2026-11-26-zone-shape"))
import zoneShapeTest as base  # noqa: E402

sb, v3, api = base.sb, base.v3, base.api
CURRENT = "current: breakeven at entry"
# The rule as it ran live until 2026-11-27, when it was removed.
RULE = {"time_stop": True, "time_stop_candles": 72, "time_stop_min_r": -0.3}
ARMS = {
    CURRENT: RULE,
    "no time-stop": {},
    "close at market after 6h": {**RULE, "time_stop_exit": v3.TIME_STOP_MARKET},
    "exit at entry if price returns": {**RULE, "time_stop_exit": v3.TIME_STOP_LIMIT},
}


def main():
    results = {name: [] for name in ARMS}
    used, breakevens, untraded = [], 0, 0
    for symbol in base.SYMBOLS:
        five = sb.fetch_5m(symbol, sb.ms(sb.WARMUP_START), sb.ms(sb.TEST_END), base.DATA / f"{symbol}_5m.json.gz")
        if len(five) < base.MIN_CANDLES:
            continue
        used.append(symbol)
        frames = {"5": five}
        for interval in ("15", "60", "240", "D"):
            frames[interval] = sb.aggregate(five, interval)
        by_time = {c.t: c for c in five}
        for name, extra in ARMS.items():
            trades = v3.run_scalp_v3(symbol, frames, base.COST_PCT, **{**api.LIVE_SCALP_KWARGS, **extra})
            closed = [t for t in trades if t.outcome != "OPEN"]
            results[name] += closed
            if name == CURRENT:
                for t in (t for t in closed if t.outcome == "BE"):
                    candle = by_time[t.exit_t - sb.INTERVAL_MS["5"]]
                    breakevens += 1
                    untraded += not candle.l <= t.entry <= candle.h
        print(symbol, "done", flush=True)
    print(f"\n{len(used)} coins, 2026-08-01 to 11-15, cost {base.COST_PCT}%; halves split at 09-23\n\n== scalp")
    for name, trades in results.items():
        print(base.line(name, trades))
    print("\n== 90% range of avgR (resampling coins)")
    for name, trades in results.items():
        best = max(sum(t.net_r for t in trades if t.symbol == coin) for coin in used)
        total = sum(t.net_r for t in trades)
        print(f"{name:32} {base.interval_by_coin(trades, used)}  total without best coin {total - best:+.1f}R")
    market = [t for t in results["close at market after 6h"] if t.outcome == "TS"]
    print(f"\ncurrent rule: {breakevens} breakeven exits, {untraded} at a price that candle never traded")
    if market:
        print(f"market arm: {len(market)} time-stop exits, average {sum(t.net_r for t in market) / len(market):+.3f}R")


if __name__ == "__main__":
    main()

"""Max stop width again, on today's live scalp rules (no time-stop). Test only."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "2026-11-26-zone-shape"))
import zoneShapeTest as base  # noqa: E402

sb, v3, api = base.sb, base.v3, base.api
CAPS = (None, 30.0, 20.0, 15.0, 10.0, 5.0, 4.0, 3.0, 2.0)
BUCKETS = (0, 3, 5, 10, 15, 20, 30, 1000)


def label(cap):
    return "no cap (live)" if cap is None else f"max stop {cap:g}%"


def main():
    results = {cap: [] for cap in CAPS}
    used = []
    for symbol in base.SYMBOLS:
        five = sb.fetch_5m(symbol, sb.ms(sb.WARMUP_START), sb.ms(sb.TEST_END), base.DATA / f"{symbol}_5m.json.gz")
        if len(five) < base.MIN_CANDLES:
            continue
        used.append(symbol)
        frames = {"5": five}
        for interval in ("15", "60", "240", "D"):
            frames[interval] = sb.aggregate(five, interval)
        for cap in CAPS:
            trades = v3.run_scalp_v3(symbol, frames, base.COST_PCT, max_stop_pct=cap, **api.LIVE_SCALP_KWARGS)
            results[cap] += [t for t in trades if t.outcome != "OPEN"]
        print(symbol, "done", flush=True)
    print(f"\n{len(used)} coins, 2026-08-01 to 11-15, cost {base.COST_PCT}%; halves split at 09-23\n\n== scalp")
    for cap, trades in results.items():
        print(base.line(label(cap), trades))
    print("\n== 90% range of avgR (resampling coins)")
    for cap, trades in results.items():
        best = max(sum(t.net_r for t in trades if t.symbol == coin) for coin in used)
        total = sum(t.net_r for t in trades)
        print(f"{label(cap):20} {base.interval_by_coin(trades, used)}  total without best coin {total - best:+.1f}R")
    print("\n== uncapped trades by stop width")
    for low, high in zip(BUCKETS, BUCKETS[1:]):
        group = [t for t in results[None] if low <= abs(t.entry - t.stop) / t.entry * 100 < high]
        hours = sorted((t.exit_t - t.entry_t) / 3_600_000 for t in group)
        if group:
            print(f"{low:>3}-{high:<4}% n={len(group):3} totalR={sum(t.net_r for t in group):+7.2f} "
                  f"avgR={sum(t.net_r for t in group) / len(group):+.3f} median hours held={hours[len(hours) // 2]:.0f}")


if __name__ == "__main__":
    main()

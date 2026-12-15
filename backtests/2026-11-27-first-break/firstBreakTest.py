"""Current zone rule vs the same rule counting only the first close beyond each swing. Test only."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "2026-11-26-zone-shape"))
import zoneShapeTest as base  # noqa: E402
import zoneVariants as zv  # noqa: E402

sb, api = base.sb, base.api


def first_break_only(candles, interval):
    """Current candle choice and shape; later closes beyond an already broken swing create nothing."""
    zones, seen_pivots, seen = [], set(), set()
    for j, kind, pivot in zv._breaks(candles, interval):
        if (kind, pivot.t) in seen_pivots:
            continue
        seen_pivots.add((kind, pivot.t))
        index = next((i for i in range(j - 1, max(-1, j - zv.LOOKBACK - 1), -1)
                      if zv._opposite_colour(candles[i], kind)), None)
        if index is None or (kind, index) in seen:
            continue
        seen.add((kind, index))
        source = candles[index]
        high = source.c if kind == "demand" else source.h
        if high > source.l:
            zones.append(zv._zone(candles=candles, interval=interval, kind=kind, source_index=index,
                                  break_index=j, low=source.l, high=high))
    return zones


FIRST = "6 current, first break only"
zv.BUILDERS = {"1 current": zv.CURRENT_BUILDER, FIRST: first_break_only}
zv.NAMES = list(zv.BUILDERS)
zv.SPLIT = None

if __name__ == "__main__":
    base.main()

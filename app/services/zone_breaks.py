"""Finds zones that a candle has closed beyond. The chart leaves these out; the analysis still reads them."""
import strategyBacktest as sb

# A zone's own timeframe picks the smaller candle whose close breaks it.
BREAK_TF = {"240": "60", "60": "15"}
BREAK_TF_NAMES = {"60": "1H", "15": "15m"}


def broken_on(*, zone, frames, now_ms):
    """Name of the timeframe that closed beyond the zone, or None. Wicks do not count."""
    source = zone.source_tf.split("->")[0]
    tf = BREAK_TF[source]
    # Candles inside the one that formed the zone cannot break it.
    formed_by = zone.t + sb.INTERVAL_MS[source]
    span = sb.INTERVAL_MS[tf]
    for candle in reversed(frames[tf]):
        if candle.t < formed_by:
            break
        beyond = candle.c < zone.low if zone.kind == "demand" else candle.c > zone.high
        if beyond and candle.t + span <= now_ms:
            return BREAK_TF_NAMES[tf]
    return None

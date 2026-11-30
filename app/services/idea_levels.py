"""Arithmetic for a typed trade idea: which side each level sits on, distances and reward to risk."""
import math

LONG, SHORT = "long", "short"


def side(direction):
    return 1 if direction == LONG else -1


def parse_level(raw, name):
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be a price") from None
    if not math.isfinite(value) or value <= 0:
        raise ValueError(f"{name} must be a price above zero")
    return value


def check_sides(*, direction, entry, stop, targets):
    """Raises when a stop or target is on the wrong side of the entry."""
    sign = side(direction)
    stop_word, target_word = ("below", "above") if direction == LONG else ("above", "below")
    if (entry - stop) * sign <= 0:
        raise ValueError(f"For a {direction}, the stop must be {stop_word} the entry ({entry:g})")
    if any((target - entry) * sign <= 0 for target in targets):
        raise ValueError(f"For a {direction}, every target must be {target_word} the entry ({entry:g})")


def stop_pct(entry, stop):
    return abs(entry - stop) / entry * 100


def reward_risk(entry, stop, target):
    return abs(target - entry) / abs(entry - stop)


def target_rows(*, entry, stop, targets):
    return [
        {"price": t, "pct": round(abs(t - entry) / entry * 100, 1), "rr": round(reward_risk(entry, stop, t), 2)}
        for t in targets
    ]

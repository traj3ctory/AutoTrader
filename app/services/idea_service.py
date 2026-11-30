"""Checks a trade idea the user typed against the analysis and Bybit data. Reads only."""
import re

import riskGuard
from services import idea_market
from services.analysis_service import analyze_symbol
from services.idea_checks import engine_signal, idea_facts
from services.idea_levels import LONG, SHORT, check_sides, parse_level, stop_pct, target_rows
from services.idea_zones import better_priced_entries, tracked_zones
from services.movers_service import normalize_symbol

SYMBOL_PATTERN = re.compile(r"^[A-Z0-9]{1,20}USDT$")
MAX_TARGETS = 5


def parse_request(*, symbol, direction, entry, stop, targets):
    symbol = normalize_symbol(symbol or "")
    # The symbol names a cache file later, so only plain coin names pass.
    if not SYMBOL_PATTERN.match(symbol):
        raise ValueError("Coin name is missing or not valid")
    if direction not in (LONG, SHORT):
        raise ValueError("Direction must be long or short")
    raw_targets = [t for t in (targets or "").split(",") if t.strip()]
    if not raw_targets or len(raw_targets) > MAX_TARGETS:
        raise ValueError(f"Give between 1 and {MAX_TARGETS} targets")
    return {
        "symbol": symbol,
        "direction": direction,
        "entry": parse_level(entry, "Entry") if entry else None,
        "stop": parse_level(stop, "Stop"),
        "targets": [parse_level(t, "Target") for t in raw_targets],
    }


def check_idea(request):
    symbol, direction, stop, targets = (request[k] for k in ("symbol", "direction", "stop", "targets"))
    ticker = idea_market.ticker(symbol)
    market = ticker["price"]
    entry = request["entry"] or market
    check_sides(direction=direction, entry=entry, stop=stop, targets=targets)
    analysis = analyze_symbol(symbol, include_candles=False)
    locked = bool(riskGuard.status().get("locked"))
    zones = tracked_zones(analysis)
    return {
        "symbol": symbol,
        "direction": direction,
        "entry": entry,
        "entryIsMarket": request["entry"] is None,
        "marketPrice": market,
        "stop": stop,
        "stopPct": round(stop_pct(entry, stop), 1),
        "targets": target_rows(entry=entry, stop=stop, targets=targets),
        "signal": engine_signal(analysis=analysis, direction=direction, locked=locked),
        **idea_facts(
            analysis=analysis, zones=zones, direction=direction, entry=entry, stop=stop, target=targets[0],
            ticker=ticker, history=idea_market.daily_range(symbol), locked=locked,
        ),
        "otherEntries": better_priced_entries(
            zones=zones, direction=direction, market=market, stop=stop, target=targets[0]
        ),
    }

"""Live 24h quotes for the ledger and synced watchlist coins."""
import gzip
import json
import sys
import time
import strategyBacktest as sb

from services.config import ROOT
from services.history_service import load_json
from services.movers_service import normalize_symbol

TICKERS_URL = "https://api.bybit.com/v5/market/tickers?category=linear"
TICKERS_RETRIES = 1
TICKERS_TIMEOUT = 4
_COOLDOWN_SEC = 30.0
_CANDLES_24H = 288
_CACHE_DIR = ROOT / "backtests" / "live" / "data"

_cooldown_until = 0.0
_last_live_quotes = {}


def watchlist_symbols():
    ledger = load_json(ROOT / "SETUP_LEDGER.json", {}).get("setups", {})
    synced = load_json(ROOT / "TV_WATCHLIST.json", {}).get("symbols", [])
    return {normalize_symbol(raw) for raw in [*ledger, *synced]}


def quote_row(ticker):
    return {
        "ticker": f"{ticker['symbol']}.P",
        "symbol": ticker["symbol"],
        "pct": round(float(ticker["price24hPcnt"]) * 100, 2),
        "turnoverM": round(float(ticker["turnover24h"]) / 1e6, 1),
        "price": float(ticker["lastPrice"]),
    }


def _cached_quote_from_candles(sym):
    cache_path = _CACHE_DIR / f"{sym}_5m.json.gz"
    if not cache_path.exists():
        return None
    try:
        with gzip.open(cache_path, "rt", encoding="utf-8") as handle:
            rows = json.load(handle)
    except (EOFError, OSError, ValueError):
        return None
    if not rows:
        return None
    recent = rows[-_CANDLES_24H:]
    first_open = float(recent[0].get("o") or recent[0].get("c") or 0)
    last_close = float(recent[-1]["c"])
    pct = round(((last_close - first_open) / first_open) * 100, 2) if first_open > 0 else 0.0
    turnover_m = round(sum(float(c.get("v", 0)) * float(c["c"]) for c in recent) / 1e6, 1)
    return {
        "ticker": f"{sym}.P",
        "symbol": sym,
        "pct": pct,
        "turnoverM": turnover_m,
        "price": last_close,
    }


def _fallback_quotes(wanted):
    rows = []
    for sym in sorted(wanted):
        row = _last_live_quotes.get(sym) or _cached_quote_from_candles(sym)
        if row is not None:
            rows.append(row)
    return rows


def watchlist_quotes():
    global _cooldown_until
    wanted = watchlist_symbols()
    if time.monotonic() < _cooldown_until:
        return _fallback_quotes(wanted)
    try:
        payload = sb.request_json(TICKERS_URL, retries=TICKERS_RETRIES, timeout=TICKERS_TIMEOUT)
        if payload.get("retCode") != 0:
            raise RuntimeError(f"Bybit tickers error: {payload.get('retMsg')}")
        rows = [quote_row(item) for item in payload["result"]["list"] if item["symbol"] in wanted]
        for row in rows:
            _last_live_quotes[row["symbol"]] = row
        return rows
    except Exception as exc:
        _cooldown_until = time.monotonic() + _COOLDOWN_SEC
        print(f"[watchlist-fallback] using cached quotes ({exc})", file=sys.stderr, flush=True)
        return _fallback_quotes(wanted)

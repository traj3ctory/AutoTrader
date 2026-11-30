"""Bybit facts about one coin that the analysis payload does not carry."""
import time

import strategyBacktest as sb

BYBIT_MARKET = "https://api.bybit.com/v5/market"
REQUEST_RETRIES = 2
DAILY_LIMIT = 1000
DAILY_CACHE_SECONDS = 600
RECENT_DAYS = 30
_DAILY_CACHE = {}


def _rows(path):
    payload = sb.request_json(f"{BYBIT_MARKET}/{path}", retries=REQUEST_RETRIES)
    if payload.get("retCode") != 0:
        raise ValueError(f"Bybit: {payload.get('retMsg')}")
    return payload["result"]["list"]


def ticker(symbol):
    try:
        rows = _rows(f"tickers?category=linear&symbol={symbol}")
    except ValueError:
        rows = []
    if not rows:
        raise ValueError(f"{symbol} was not found on Bybit perpetuals")
    row = rows[0]
    funding = row.get("fundingRate")
    return {
        "price": float(row["lastPrice"]),
        "high24h": float(row["highPrice24h"]),
        "low24h": float(row["lowPrice24h"]),
        "fundingPct": float(funding) * 100 if funding else None,
        "fundingHours": row.get("fundingIntervalHour"),
    }


def daily_range(symbol):
    """Highest and lowest traded prices over the daily candles Bybit returns."""
    cached = _DAILY_CACHE.get(symbol)
    if cached and time.time() - cached["at"] < DAILY_CACHE_SECONDS:
        return cached["range"]
    rows = _rows(f"kline?category=linear&symbol={symbol}&interval=D&limit={DAILY_LIMIT}")
    if not rows:
        return None
    # Bybit lists the newest candle first.
    recent = rows[:RECENT_DAYS]
    span = {
        "days": len(rows),
        "fullHistory": len(rows) < DAILY_LIMIT,
        "high": max(float(r[2]) for r in rows),
        "low": min(float(r[3]) for r in rows),
        "recentDays": len(recent),
        "recentHigh": max(float(r[2]) for r in recent),
        "recentLow": min(float(r[3]) for r in recent),
    }
    _DAILY_CACHE[symbol] = {"at": time.time(), "range": span}
    return span

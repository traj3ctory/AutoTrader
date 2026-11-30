"""Coin name rule shared by the app and the scripts."""
import re

# A coin name becomes part of a cache file path and of Bybit requests, so only plain names pass.
SYMBOL_PATTERN = re.compile(r"[A-Z0-9]{1,20}USDT")


def require_symbol(symbol):
    """Returns the name unchanged, or raises ValueError when it is not a plain USDT coin name."""
    if not SYMBOL_PATTERN.fullmatch(symbol):
        raise ValueError("Coin name is missing or not valid")
    return symbol

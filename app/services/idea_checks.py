"""Facts for and against a typed idea, plus what the tested engines say. The engines always win."""
from services.idea_levels import LONG, SHORT, reward_risk, side, stop_pct
from services.idea_zones import first_obstacle
from services.price_format import fmt_price
from services.trade_tier import zone_veto

MIN_REWARD_RISK = 1.5
ENGINE_NAMES = {"scalp": "Scalp", "intraday": "Intraday"}


def engine_signal(*, analysis, direction, locked):
    """Reports the tested setups; a typed idea is never turned into a signal."""
    setups = []
    for mode, name in ENGINE_NAMES.items():
        data = analysis[mode]
        pos = data.get("pending") or data.get("position")
        if data.get("tradeable") and pos:
            veto = zone_veto(badge=analysis.get("zone4hBadge"), direction=pos["direction"])
            blocks = (["risk lock"] if locked else []) + ([f"4H zone veto: {veto}"] if veto else [])
            setups.append({
                "engine": name, "direction": pos["direction"], "entry": pos["entry"], "stop": pos["stop"],
                "target": pos["target"], "rr": pos["rr"], "watchOnly": blocks,
            })
    if not setups:
        return {"match": "none", "text": "No tested signal on this coin right now. Your idea is untested.", "setups": []}
    same = any(s["direction"] == direction for s in setups)
    text = (
        "The app has a tested signal in your direction, with its own levels."
        if same else "The app's tested signal points the opposite way."
    )
    return {"match": "same" if same else "opposite", "text": text, "setups": setups}


def _trend_facts(analysis, direction, facts):
    wanted = "bullish" if direction == LONG else "bearish"
    for key, name in (("structure4h", "4H"), ("structure1d", "Daily")):
        state = analysis.get(key)
        if state == "range":
            facts["against"].append(f"{name} trend is sideways.")
        else:
            facts["support" if state == wanted else "against"].append(f"{name} trend is {state}.")
    ema = analysis.get("emaOrder") or ""
    if ema.startswith(("BULL", "BEAR")):
        agrees = ema.startswith("BULL") == (direction == LONG)
        order = "9 above 20" if ema.startswith("BULL") else "9 below 20"
        facts["support" if agrees else "against"].append(f"5m averages: {order}.")


def _range_facts(*, direction, entry, stop, target, ticker, history, facts):
    sign = side(direction)
    if ticker["low24h"] <= stop <= ticker["high24h"]:
        facts["against"].append(
            f"Stop is inside the last 24h range ({fmt_price(ticker['low24h'])} to {fmt_price(ticker['high24h'])})."
        )
    if not history:
        return
    extreme, word = (history["high"], "highest") if direction == LONG else (history["low"], "lowest")
    span = "since listing" if history["fullHistory"] else f"in the last {history['days']} days"
    if (target - extreme) * sign > 0:
        gap = abs(target - extreme) / extreme * 100
        facts["against"].append(
            f"Target is {gap:.0f}% beyond the {word} price on Bybit {span} ({fmt_price(extreme)})."
        )
        return
    recent = history["recentHigh"] if direction == LONG else history["recentLow"]
    if (target - recent) * sign > 0:
        facts["info"].append(
            f"Target is beyond the {history['recentDays']}-day {'high' if direction == LONG else 'low'} "
            f"({fmt_price(recent)})."
        )


def idea_facts(*, analysis, zones, direction, entry, stop, target, ticker, history, locked):
    facts = {"support": [], "against": [], "info": []}
    ratio = reward_risk(entry, stop, target)
    bucket = "support" if ratio >= MIN_REWARD_RISK else "against"
    word = "meets" if ratio >= MIN_REWARD_RISK else "is below"
    facts[bucket].append(f"Reward to risk {ratio:.2f} {word} the {MIN_REWARD_RISK} minimum.")
    _trend_facts(analysis, direction, facts)
    obstacle = first_obstacle(zones=zones, direction=direction, entry=entry)
    if obstacle:
        zone = obstacle["zone"]
        label = f"{zone['kind']} zone {fmt_price(zone['low'])} to {fmt_price(zone['high'])}"
        if zone.get("brokenOn"):
            label += f" (broken on {zone['brokenOn']}, not drawn)"
        distance = obstacle["distance"] / abs(entry - stop)
        if not obstacle["distance"]:
            facts["against"].append(f"Entry is inside an opposing {label}.")
        elif obstacle["edge"] * side(direction) < target * side(direction):
            bucket = "against" if distance < MIN_REWARD_RISK else "info"
            facts[bucket].append(f"First opposing {label} is {distance:.2f}R away, before your target.")
    veto = zone_veto(badge=analysis.get("zone4hBadge"), direction=direction)
    if veto:
        facts["against"].append(f"4H zone veto: {veto}.")
    if locked:
        facts["against"].append("Risk lock is on.")
    rate = ticker.get("fundingPct")
    if rate:
        pays = (rate > 0) == (direction == LONG)
        every = f" every {ticker['fundingHours']}h" if ticker.get("fundingHours") else ""
        facts["against" if pays else "support"].append(
            f"Funding: {direction}s {'pay' if pays else 'receive'} {abs(rate):.3f}%{every}."
        )
    _range_facts(direction=direction, entry=entry, stop=stop, target=target, ticker=ticker, history=history, facts=facts)
    facts["info"].append(f"Stop is {stop_pct(entry, stop):.1f}% from entry.")
    return facts

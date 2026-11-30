"""Zones the analysis already tracks, read from the point of view of a typed idea."""
from services.idea_levels import LONG, reward_risk, side, stop_pct

ENTRY_ZONE_LIMIT = 2


def tracked_zones(analysis):
    """Every distinct zone in the payload: both engines' nearby zones and the 4H badge zones."""
    near = analysis.get("nearZones") or {}
    zones = [z for engine in near.values() for rows in engine.values() for z in rows if not z.get("consumed")]
    badge = analysis.get("zone4hBadge") or {}
    zones += [s["zone"] for s in (badge.get("sides") or {}).values() if s.get("zone")]
    unique = {(z["kind"], z["low"], z["high"]): z for z in zones}
    return list(unique.values())


def first_obstacle(*, zones, direction, entry):
    """The opposing zone price meets first on the way to the target, or the one the entry is inside."""
    sign = side(direction)
    kind = "supply" if direction == LONG else "demand"
    ahead = []
    for zone in zones:
        near, far = (zone["low"], zone["high"]) if direction == LONG else (zone["high"], zone["low"])
        if zone["kind"] == kind and (far - entry) * sign > 0:
            ahead.append((max(0.0, (near - entry) * sign), near, zone))
    if not ahead:
        return None
    distance, edge, zone = min(ahead, key=lambda item: item[0])
    return {"zone": zone, "edge": edge, "distance": distance}


def better_priced_entries(*, zones, direction, market, stop, target):
    """Edges and middles of same-side zones that give a better price than market. None of these is tested."""
    sign = side(direction)
    kind = "demand" if direction == LONG else "supply"
    found = []
    for zone in zones:
        if zone["kind"] != kind or zone.get("brokenOn"):
            continue
        near = zone["high"] if direction == LONG else zone["low"]
        points = (("near edge", near), ("middle", (zone["low"] + zone["high"]) / 2))
        for name, price in points:
            improves = (market - price) * sign > 0
            inside_stop = (price - stop) * sign > 0
            if improves and inside_stop:
                found.append({"zone": zone, "name": name, "entry": price})
    found.sort(key=lambda item: abs(item["entry"] - market))
    return [
        {
            "label": f"{item['name'].capitalize()} of {kind} {item['zone']['low']:g} to {item['zone']['high']:g}",
            "entry": item["entry"],
            "stopPct": round(stop_pct(item["entry"], stop), 1),
            "rr": round(reward_risk(item["entry"], stop, target), 2),
        }
        for item in found[: ENTRY_ZONE_LIMIT * 2]
    ]

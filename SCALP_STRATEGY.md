# Scalp Strategy (v6 — 2026-11-16)

Single source of truth for the scalp path. Supersedes the loose written version that carried a
stale VWAP gate and no stated 4H rule. Every gate below is marked **MEASURED** (backtested on this
repo's data) or **ASSUMED** (carried on judgement, never tested) so it is always obvious which
parts are load-bearing evidence and which are convention.

**v6 change (2026-11-16):** the written rules had drifted from what the backtest engine actually
does. This version restates the zone rule (§2), the target (§6) and the caveats (§10) so they
describe the tested engine, and `scripts/apiAnalyze.py` now replays that engine live. **When this
document and the engine verdict disagree, the engine verdict wins** - it is the only thing with
measured results behind it.

---

## 1. Timeframe stack

| Timeframe | Job | Is it a signal? |
|---|---|---|
| **4H** | Trend bias + mark 4H supply/demand zones | No — guidance + veto only |
| **1H** | Draw the zone | No |
| **15m** | Refine the zone to tight boundaries | No — **never** a signal timeframe |
| **5m** | 9/20 EMA cross, slope, entry | **Yes — the only trigger** |

A 15m EMA cross is not an entry. It is a real event worth *reporting*, but 15m exists to refine
zones, not to fire trades.

---

## 2. Entry trigger — all five required

1. **Cross** — 9 EMA crosses 20 EMA on the **5m**. Above = long, below = short.
2. **Closed candle** — the confirming 5m candle must be closed, never live/forming.
3. **Slope** — both EMAs sloping in the trade's direction after the cross.
4. **Zone anchor (mandatory)  [MEASURED]** — a live, **unused** 15m-refined zone (drawn from a 1H
   zone) must exist on the correct side of price when the cross closes: demand with its near edge
   at or below price for a long, supply with its near edge at or above price for a short. The
   nearest such zone anchors the stop. No zone, no trade. A zone is **consumed after one signal**
   and is dead once price closes through it - neither can anchor another trade.
   Price does **not** have to be reacting inside the zone. The earlier wording ("at, or immediately
   after, a reaction/retest at the zone") was never what the engine tested, and when measured on
   the same data it was far worse: **+0.058 avgR** for the reaction requirement vs **+0.455** for
   the anchor rule. Do not reinstate it.
5. **One position per symbol** — while the engine is in a trade on a coin, new crosses on that coin
   are ignored. **Late entry  [MEASURED 2026-11-17]** — entering up to 12 candles (60 minutes) after the
   signal, keeping the engine's original SL and TP, scored the same as entering at the signal close
   (in-sample +0.455 vs +0.44 to +0.50; out-of-sample +0.123 vs +0.12 to +0.13). The stop sits half a
   4H ATR beyond the zone, so a few 5m candles barely move the R. Past 60 minutes is untested: treat
   it as a missed signal. Never widen the stop or move the target to compensate for a late fill.
   **The one-position rule stays  [MEASURED]** — signals that fire while the engine is already in a
   trade on that coin were weaker (out-of-sample +0.072 avgR all coins, −0.025 on the core 6 + SOL,
   vs +0.123 / +0.211 for the engine), so `ENGINE IN TRADE` hiding a later cross is not a lost edge.
   See `backtests/2026-11-17-live-fit/`.

Entry is at **market price** (this is the scalp/intraday distinction: Intraday uses a limit at the
zone edge; scalp takes the confirmed cross at market).

---

## 3. The two 4H rules — separate, do not conflate

### (a) Direction — ranks counter-trend lower, no longer blocks it  **[MEASURED 2026-11-25]**

Decision 2026-11-25: both sides are allowed on every 4H reading, but a trade with the 4H trend is
ranked higher and is the only tier that raises a sound alert.

| 4H reads | Long | Short |
|---|---|---|
| `bullish` | WITH-TREND (top tier) | COUNTER-TREND (lower tier) |
| `range` / neutral | allowed (middle tier) | allowed (middle tier) |
| `bearish` | COUNTER-TREND (lower tier) | WITH-TREND (top tier) |

Counter-trend signals still pass every other gate (zone anchor, 1D and micro-break for shorts, 1.5R
room). They carry a COUNTER-TREND badge, sort below with-trend signals, and never trigger the sound
alert. Evidence (`backtests/2026-11-25-trend-gate/`, OOS 2026-08-01 to 2026-11-15, 27 coins): with-trend
+0.261 avgR (137 trades), counter-trend +0.133 (67), 4H range +0.046 (134). With-trend was best on
every coin set; counter-trend was +0.250 on the original 17 but -0.122 on the current ledger 16, so
it is unreliable, not an equal edge. Standard error is about 0.18R per bucket.

Earlier evidence, when counter-trend was blocked outright (`backtests/2026-08-26-gate-review/`):

Measured over 17 coins / 3 months at the v4 config (`backtests/2026-08-26-gate-review/`):

```
block counter-trend only   +0.455 avgR   48.1% win   162 trades   ← adopted
hard match required        +0.391 avgR   42.6% win   129 trades   ← previous code
report only, never block   +0.305 avgR   42.0% win   181 trades
```

**Reporting is mandatory, not optional.** The block is silent-by-default only if you let it be.
Every run must state the trend relationship for **both** directions in plain words —
`TREND SUPPORTS` / `TREND NEUTRAL (allowed, not supporting)` / `COUNTER-TREND (lower tier)` — and,
when nothing fires, name **which specific gate** suppressed each side. `apiAnalyze.py` prints all
of this automatically as of 2026-08-26. Never report a bare "no signal" while a cross exists and a
gate is quietly vetoing it.

The same rule applies to the cross itself: report the **standing EMA order and when it last
flipped**, not just whether a flip happened on the current candle. On 2026-08-26 a real bearish
cross fired at 13:10 UTC and was still the live state four hours later, while the tooling kept
reporting "cross: none" because it only ever looked at the newest candle. That is a reporting
failure, not a strategy failure, and it is now fixed in the analyzer.

**Known limitation:** 4H structure is derived from *confirmed swing pivots*, so it lags sharp
reversals by construction — it can still read `bullish` hours after price has broken down. When
this tag is the thing blocking a trade, say so explicitly rather than presenting it as current
truth.

### (b) Zone veto — proximity to drawn 4H zones  **[ASSUMED]**

Mark 4H supply/demand before mapping any scalp. A long into overhead 4H supply, or a short into 4H
demand, is capped at **Watch Only** unless the setup is explicitly a reaction trade at that zone.
The analyzer app enforces this cap (2026-11-25): a signal with a NEAR 4H SUPPLY badge on a long, or
NEAR 4H DEMAND on a short, is shown as WATCH ONLY with the reason, never alerts, and the ledger sync
records it as Watch Only. It cannot tell a reaction trade apart, so judge that by hand.

### (c) BTC/ETH confirmation — advisory only

Each tradeable signal shows ALIGNED / MIXED / CONFLICTING from the 4H structure of BTC and ETH
against the trade direction (the coin itself is left out). It informs size and conviction; it never
blocks. Untested.

---

## 4. Shorts — two extra gates  **[MEASURED]**

Longs are unaffected by both. Independent of the 4H trend tier:

1. **1D structure** must read `bearish` or `range`/neutral. (Separate check, separate timeframe.)
2. **5m micro-structure break** — price breaks the prior 5-candle swing low, confirming at the signal.

Evidence: adding these turned shorts from a net loser (−0.032R avg) into a net winner (+0.140R
avg) with no cost to longs. Keep both.

---

## 5. What is NOT a gate

These are **reported as context** and must never veto an otherwise valid setup:

- **Session VWAP** — removed as a confirmation gate 2026-08-25. Keeping it cost real money:
  VWAP-on measured **+0.247 avgR** vs **+0.391** with it off, same config. Report the value; never
  trade off it.
- **Directional efficiency** — downgraded 2026-07-31. Gated bars averaged −0.123R vs +0.033R
  ungated; the filter was selecting *against* the setups the framework exists to take.
- **FVG presence** — a zone-quality signal worth mentioning (higher conviction when present), but it
  does not affect entry, sizing, R:R, or which zones are tradeable.

Do not restore any of these as hard gates without a fresh backtest showing positive expectancy.

---

## 6. Stops, targets, R:R

- **SL** — beyond the zone's *exit* line (the far edge, not the entry edge), buffered by ~50% of the
  4H ATR (`scalpScreen.mjs` reports 4H ATR% — use it, don't re-derive by hand).
- **Zones too close together?** If the nearest zone edge sits so close that a normal wick clears it,
  it is not a real invalidation point — skip to the **next real structural level**. If that pushes
  R:R below floor, the trade does not qualify: **reduce size or skip it. Never shrink the stop to
  make the math work.**
- **Target zones  [MEASURED 2026-11-25]** — opposing zones for the target are the 1H (60->15) set plus 4H (240->60) zones, intact; 1H zones must have formed within the last 60 days, 4H zones have no age limit (a visible 4H swing level is a valid target); a 4H zone dies only when a 4H candle closes through it (1H zones: a 5m close). Old zones (e.g. a 5-month-old one-cent zone) no longer set targets. OOS 27 coins, current live rules (no time stop since 2026-11-27) make +0.270 avgR / +75.2R over 279 trades. The comparison that chose these zone rules exited at the 6h close: before +0.078 avgR / +26.5R; +4H zones, 4H-close invalidation, 60d cap +0.270 avgR / +77.8R, 288 trades (`backtests/2026-11-25-trend-gate/results_target_zones_live.txt` still shows the inflated +0.330 / +95.0R); 174 of those 288 (60%) had a planned target of exactly 2R, mostly the no-zone fallback.
- **TP  [MEASURED]** — zone to zone (decided 2026-11-25): the single full exit is the first live opposing zone edge when it leaves at least 1.5R, otherwise no trade; with no opposing zone ahead (price discovery) TP1 is the single full exit at 2R (the card shows that 2R, not 1.5R). The whole position exits at that target. The old fixed 2R/1.5R exit was the earlier backtest and is superseded.
- **R:R floor** — 1:1.5 minimum, 1:2 preferred (same rule, stated as a floor).
- **Structural targets, TP2 and partial exits  [ASSUMED]** — placing TP at a prior swing, running a
  TP2 inside an R band, or scaling out at TP1 were never backtested. They may be used as discretion,
  but the measured results in this document do not describe them.
- **Zone-edge TP update (2026-11-25 OOS test, 2026-08-01 → 2026-11-15, 0.14% cost):** Targeting the
  1st opposing zone edge (`>= 1.5R`, price discovery `2.0R`) improved Scalp v4 from `+0.143` to **`+0.188 avgR`**
  on original 17 and `+0.123` to **`+0.174 avgR`** on current 16; Intraday current 16 doubled (`+0.074` → **`+0.141 avgR`**),
  while original 17 dipped (`+0.282` → `+0.102`). Scaling `50%` at `1.5R` + BE helped Intraday (`+0.160 avgR / +14.54R` vs `+5.31R`),
  whereas Scalp v4 still scored higher on full exit at TP1 (`+50.81R` vs `+43.25R`). Scalp Zone is **context only**
  (`-0.128 avgR` on Core 7): the app shows it but it is never tradeable, never alerts and never draws the chart box.

### Managing a trade whose TP1 R:R is thin  [ASSUMED]

| TP1 R:R | Action |
|---|---|
| < 1:1 | Don't partial — it locks in a loss-sized win. Question the entry; usually the stop is too wide or the target too close. |
| 1:1 – 2:1 | Scale out 50–75% at TP1, move remainder to **breakeven**. Converts a mediocre trade into a guaranteed non-loss with a free runner. |
| ≥ 2:1 | No urgency. Either let it run full size, or move to breakeven once 1R+ in profit. |

---

## 7. Time stop  **[REMOVED 2026-11-27]**

There is no time stop. Hold to the original stop or target.

The earlier rule (at 6 hours and −0.3R or worse, move the stop to breakeven) booked a breakeven fill at a
price that never traded, because a losing trade is already past breakeven. Tested on 27 coins
(`backtests/2026-11-27-time-stop/results.txt`): as booked +95.0R (not achievable), exit at market +77.8R,
no rule +75.2R, exit only if price returns to entry +71.1R. Maximum holding time is untested.

---

## 8. Risk — the part that actually decides outcomes

- **0.5% of available balance per scalp** (Intraday: 1%).
- No reduced-size tier (removed 2026-11-25): the R:R floor is 1.5R, below it is no trade.
- **Max daily loss 3%.**
- **Max 1–2 open trades.**
- **Stop after 2 consecutive losses.**
- **Enforced by `scripts/riskGuard.py`** from the user's `RISK_LOG.json` (log each trade taken, fill `r` on close). A locked state caps every setup at Watch Only.

> Research consensus is that position sizing and risk control determine long-run outcome more than
> entry signals — one study found systematic sizing rules gave a **47% higher 3-year survival rate**
> than sizing by feel, while most traders spend ~90% of effort on entries and <10% on sizing. This
> section is short, but it is the highest-leverage part of the document.

---

## 9. Rejected — do not re-add without new evidence

- **Session filter** (block shorts outside 06:00–17:00 UTC, half-size evenings) — tested 2026-08-01,
  cost ~6R over the test period with no offsetting benefit.
- **VWAP / directional-efficiency hard gates** — see §5.
- **15m as a signal timeframe** — see §1.

---

## 10. Honest caveats

- **The trigger is a lagging crossover.** Published work on MA crossovers finds raw 9/21-style
  systems run ~60–65% losers and roughly a 1.0 profit factor, because in ranging markets the two
  lines whip around each other. The 9/20 pair is a 2.2× ratio, below the ~3× commonly cited for
  suppressing whipsaw. **The gates and the zone read are doing the work here, not the cross.**
- **Sample size is modest.** The numbers in §3 come from 129–181 trades over one 3-month window on
  17 coins. Four variants were compared and the best selected, so some of the margin may be
  selection effect. Treat +0.455 avgR as directional evidence, not a promise.
- **+0.455 is the top of its own range.** The engine holds one position per coin and consumes
  zones, so which trades fire depends on where the replay starts. Shifting the start by 0–14 days
  on the same data gives **+0.26 to +0.455 avgR** - always positive, but +0.455 is the best case.
- **Out of sample the edge is much smaller.** With the rules frozen, 2026-08-01 to 2026-11-15
  (`backtests/2026-11-16-oos/`) measured **+0.143 avgR, 36.4% win, 195 trades** on the original 17
  coins and **+0.123 avgR, 170 trades** on the current ledger coins. By month: Aug +0.134,
  Sep +0.045, Oct −0.001, Nov +0.723 (almost all shorts). Plan around roughly +0.1R per trade with
  flat months, not +0.45R.
- **Costs matter.** All figures are net of **0.14% round trip** (charged once per trade - earlier
  versions of this document said "per side", which overstated it). Real fees plus slippage above
  that eat directly into a +0.1R edge. An earlier ungated baseline measured +0.033R — inside noise
  and fully consumed by fees.
- **Which trades fire depends on where the replay starts (measured 2026-11-17).** Shifting the
  replay start 0-28 days on the core 6 + SOL, only 37% of signals appear under every start (59% across
  all coins). The unstable ones are not worse: stable signals +0.081 avgR, unstable +0.258 (core) and
  +0.085 vs +0.103 (all coins). So the engine's expectancy holds whichever set fires; the live replay
  start is anchored to the first of the month so the scanner is self-consistent, and it is not meant
  to reproduce one particular backtest's trade list. `backtests/2026-11-17-path-dependence/`.
- **The out-of-sample drop is broad, not one bad slice (measured 2026-11-17).** Splitting 470 trades
  by direction, R:R, 4H and 1D structure, stop width, session, and coin, no slice with 15+ trades in
  both windows was negative in both. Shorts (+0.229 OOS) held up better than longs (+0.089), the EU
  session (+0.375) beat the US session (-0.099, but it was positive in-sample), and UAI was negative in
  both windows (not a ledger coin). With ~17 slices tested, a couple would look striking by chance, so
  **no new gate was added**; the earlier rejected session filter stays rejected.
  `backtests/2026-11-17-edge-decay/`. Practical read: expect about +0.12R per trade, i.e. roughly
  +0.06% of balance per scalp at 0.5% risk, with months that are flat or negative.
- **The live analyzer used to apply different rules.** Until 2026-11-16 `apiAnalyze.py` required
  price inside the zone, used a different slope test and read the still-forming candle. Replayed on
  the backtest data that version scored **+0.117 avgR** (121 trades). Signals it produced before
  that date were not the tested trade.
- **Base rate.** Across markets, consistent retail profitability runs roughly 3–15% depending on
  study and instrument. A system that says "no trade" most of the day is behaving correctly.

---

## 11. Execution flow (per coin)

1. `python3 scripts/apiAnalyze.py SYMBOL` (or `--ledger --summary` for every ledger coin, add
   `--trade-type both` for the intraday engine too) — **live read, every time**, before any opinion
   is formed. It replays the backtest engine over 150 days of closed candles and prints one of:
   - `VALID LONG/SHORT` — the signal closed on the last closed candle; levels shown are the tested trade.
   - `ENGINE IN TRADE` — the signal was earlier; entering now is **not** the tested trade.
   - `ENGINE ORDER STILL RESTING` (intraday) — an old limit that never filled; treat as stale.
   - `NO SIGNAL` — with the gate blocking each side named.
   Only `VALID` is a tested entry. Signals close on 5m candles, so a read taken minutes later will
   already show `ENGINE IN TRADE`.
2. `node scripts/scalpScreen.mjs SYMBOL` — 4H ATR% for the stop buffer + context values.
3. TradingView: 4H structure & zones → 1H zone → 15m refine → 5m EMAs. One persistent tab; switch
   symbols via the symbol-search box, **never** a URL nav with a new `symbol=` param.
4. News/catalyst check (the API has no news feed).
5. Apply §2–§6. If a gate blocks the trade, **name the gate out loud** — never report "no signal"
   when a cross exists and something else is vetoing it.
6. Ledger → `node scripts/buildTradeMap.mjs` → paste Pine → verify against the ledger.

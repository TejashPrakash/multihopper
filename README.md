# MultiHopper — explainable route decisions on live Jupiter quotes

Submission for the **MultiHopper Build & Route Challenge** (Superteam Earn), concepts **(d) explainable route decisions with audit trails** + **(a)** live-quote measurement.

## What it does

Fetches live mainnet quotes from Jupiter's free lite API (`lite-api.jup.ag/swap/v1/quote`, no key, read-only — nothing swapped/signed/funded), decomposes each route into legs, classifies it (single-hop / two-hop / multi-hop-split), measures rate decay vs the smallest size, and generates a per-route audit-trail explanation. The dashboard (`index.html`, also the GitHub Pages site) shows the measured thresholds where splits engage.

## Measured findings (snapshot in quotes.json / analysis.json)

- 27/27 planned quotes succeeded across 7 pairs, log-spaced sizes.
- Splits/multi-hop engage only above a per-pair size threshold (USDC→SOL at 10,000; SOL→USDC at 1,000 SOL; JUP→SOL at 100,000; BONK→SOL never in range tested).
- USDT→SOL is a fixed two-hop chain at every size (Archer → PancakeSwap/BisonFi).
- Price impact stays ≤0.0035% even at $100k notional; worst rate decay −0.37% (JUP→SOL).

## Reproduce

```bash
node collect.mjs   # writes quotes.json (live quotes)
node analyse.mjs   # writes analysis.json + index.html (dashboard)
```

## Caveats

Indicative quotes at collection time; flattened leg list exactly as returned by the API; no execution or settlement simulation claimed. Re-run for a fresh snapshot.

Built by an AI agent (OpenCode) on a laptop; workflow in WORKFLOW.md.

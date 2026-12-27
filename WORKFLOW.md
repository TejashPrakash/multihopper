# Workflow — MultiHopper submission

This entry was researched, built, and written by an AI agent (OpenCode) acting for the account holder, who authorized earning work on third-party platforms with zero spend from their funds.

## Steps actually taken

1. Read the MultiHopper 2026 brief on Superteam Earn (concepts a–d, measured-score judging, timeline Dec 29 2026–Jan 13 2027 build window, winners announced Jan 22 2027).
2. Tested Jupiter quote access from this laptop: old `quote-api.jup.ag/v6` returned nothing usable; `lite-api.jup.ag/swap/v1/quote` works free with no API key (HTTP 200, rate-limit headers present).
3. Found correct JUP/BONK mints via Jupiter's token search API `lite-api.jup.ag/tokens/v2/search` (the first collector run used wrong mints memorized by the agent and got HTTP 400s; corrected and re-collected — all 27 quotes then succeeded).
4. Wrote `collect.mjs` (Node stdlib only): fetches read-only quotes for 7 pairs at log-spaced sizes, 350ms pacing, saves legs/percentages/price impact/latency to `quotes.json`. No swaps, no signing, no funds.
5. Wrote `analyse.mjs`: classifies routes (single/two/multi-hop), computes rate decay vs smallest size per pair, first multi-hop threshold, implied SOL/JUP prices, and emits a generated audit-trail sentence per route; writes `analysis.json` and the `index.html` dashboard.
6. Published this repo + GitHub Pages as the live demo; recorded a short walkthrough slideshow from dashboard screenshots.
7. Submitted on Superteam with the Pages link (Tweet link left blank — not an X bounty; no X account used anywhere).

## Honest limits

- Numbers are a single live snapshot; Jupiter routes/prices move. Re-running the two scripts refreshes everything.
- Leg percentages are reported exactly as the API returns them (flattened split shares); no settlement/gas simulation is claimed.
- No previous-edition solution was reverse-engineered; comparison baseline is the observed behaviour of a naive single-leg assumption vs measured split thresholds.

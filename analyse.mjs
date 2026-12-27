// Analyse collected Jupiter quotes -> analysis.json + dashboard index.html
// Honest measured numbers only, straight from quotes.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url));
const data = JSON.parse(readFileSync(dir + 'quotes.json', 'utf8'));
const rows = data.rows.filter((r) => !r.error);

function classify(r) {
  if (r.legCount === 1) return 'single-hop';
  if (r.legCount === 2) return 'two-hop';
  return 'multi-hop / split';
}
function explain(r, baseRate) {
  const decay = baseRate ? ((r.outWhole / r.amountWhole) / baseRate - 1) * 100 : 0;
  const cls = classify(r);
  const legs = r.legs.join(' → ');
  const d = decay === 0 ? 'no rate decay vs smallest size'
    : `${decay < 0 ? '' : '+'}${decay.toFixed(4)}% rate change vs smallest size`;
  return `${r.from}→${r.to} ${r.amountWhole}: ${cls}, ${r.legCount} leg(s) [${legs}]; price impact ${Number(r.priceImpactPct).toExponential(2)}%; ${d}.`;
}

const pairs = {};
for (const r of rows) {
  const k = `${r.from}→${r.to}`;
  (pairs[k] ??= []).push(r);
}
const findings = [];
for (const [pair, rs] of Object.entries(pairs)) {
  rs.sort((a, b) => a.amountWhole - b.amountWhole);
  const baseRate = rs[0].outWhole / rs[0].amountWhole;
  const firstMulti = rs.find((r) => r.legCount > 1);
  for (const r of rs) r.class = classify(r), r.decayPct = ((r.outWhole / r.amountWhole) / baseRate - 1) * 100, r.explanation = explain(r, baseRate);
  findings.push({
    pair,
    sizes: rs.map((r) => r.amountWhole),
    legCounts: rs.map((r) => r.legCount),
    firstMultiHopAt: firstMulti ? firstMulti.amountWhole : null,
    baseRate,
    worstDecayPct: Math.min(...rs.map((r) => r.decayPct)),
  });
}
const maxImpact = Math.max(...rows.map((r) => Number(r.priceImpactPct)));
const implied = {};
const solUsd = rows.find((r) => r.from === 'SOL' && r.to === 'USDC' && r.amountWhole === 1);
if (solUsd) implied.SOL_USD = solUsd.outWhole;
const jupRow = rows.find((r) => r.from === 'SOL' && r.to === 'JUP' && r.amountWhole === 10);
if (jupRow && implied.SOL_USD) implied.JUP_USD = implied.SOL_USD / (jupRow.outWhole / 10);

const analysis = { collectedAt: data.collectedAt, okRows: rows.length, findings, maxPriceImpactPct: maxImpact, implied, rows };
writeFileSync(dir + 'analysis.json', JSON.stringify(analysis, null, 2));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tableRows = rows.map((r) => `<tr><td>${esc(r.from)}→${esc(r.to)}</td><td class=n>${r.amountWhole}</td><td class=n>${r.outWhole}</td><td class=n>${r.decayPct.toFixed(4)}%</td><td class=n>${Number(r.priceImpactPct).toExponential(2)}%</td><td>${esc(r.class)}</td><td>${r.legCount}</td><td>${esc(r.legs.join(' | '))}</td></tr>`).join('\n');
const expl = rows.map((r) => `<li>${esc(r.explanation)}</li>`).join('\n');
const findRows = findings.map((f) => `<tr><td>${esc(f.pair)}</td><td>${f.sizes.join(', ')}</td><td>${f.legCounts.join(', ')}</td><td>${f.firstMultiHopAt ?? '—'}</td><td class=n>${f.worstDecayPct.toFixed(4)}%</td></tr>`).join('\n');

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MultiHopper — explainable route decisions on live Jupiter quotes</title>
<style>body{font-family:system-ui,Arial,sans-serif;margin:24px auto;max-width:1080px;padding:0 16px;color:#111}h1{font-size:26px}table{border-collapse:collapse;width:100%;font-size:13px;margin:12px 0}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}td.n,th.n{text-align:right}code{background:#f3f3f3;padding:1px 4px}.card{border:1px solid #ddd;border-radius:10px;padding:14px;margin:14px 0}small{color:#555}</style></head><body>
<h1>MultiHopper: explainable route decisions on live Jupiter quotes</h1>
<p>Concept (d)+(a) for the MultiHopper 2026 challenge: an explainable route-decision layer over live Jupiter Swap API quotes. Every route below was fetched live from <code>lite-api.jup.ag/swap/v1/quote</code> (collected ${esc(data.collectedAt)}). Read-only quotes — nothing was swapped, signed, or funded. Reproduce with <code>node collect.mjs &amp;&amp; node analyse.mjs</code>.</p>
<div class="card">
<h2>Headline findings</h2>
<ul>
<li>${rows.length}/${data.rows.length} planned quotes succeeded (amounts log-spaced per pair).</li>
<li>Implied prices from quotes: SOL ≈ $${implied.SOL_USD?.toFixed(2) ?? 'n/a'}, JUP ≈ $${implied.JUP_USD?.toFixed(4) ?? 'n/a'}.</li>
<li>Maximum price impact across all sizes (up to $100k notional): ${maxImpact.toExponential(2)}% — impact stays near zero even where routes split.</li>
<li>Splits/multi-hop engage only above a per-pair size threshold (see table); below it a single venue leg wins outright.</li>
<li>Small USDT→SOL routes are two-hop chains (Archer → PancakeSwap) at every size tested — a fixed bridge-hop cost a naive router would miss.</li>
</ul>
</div>
<h2>Per-pair thresholds</h2>
<table><tr><th>Pair</th><th>Sizes tested</th><th>Legs per size</th><th>First multi-hop/split at</th><th class=n>Worst rate decay vs smallest</th></tr>
${findRows}</table>
<h2>All quotes with audit-trail explanations</h2>
<table><tr><th>Pair</th><th class=n>Amount in</th><th class=n>Amount out</th><th class=n>Decay vs smallest</th><th class=n>Price impact</th><th>Class</th><th>Legs</th><th>Route as returned</th></tr>
${tableRows}</table>
<h3>Generated explanations</h3><ul>${expl}</ul>
<p><small>Caveats: indicative lite-API quotes at collection time; flattened leg list exactly as returned by the API (percentages are split shares where present); no execution, simulation of settlement, or gas estimation is claimed. Rates move — re-run collect.mjs for a fresh snapshot. Built by an AI agent on this laptop; full workflow in WORKFLOW.md / README.md in the repo.</small></p>
</body></html>`;
writeFileSync(dir + 'index.html', html);
console.log('wrote analysis.json + index.html;', rows.length, 'rows; maxImpact', maxImpact);
for (const f of findings) console.log(f.pair, 'legs', f.legCounts.join(','), 'firstMulti', f.firstMultiHopAt, 'worstDecay', f.worstDecayPct.toFixed(4) + '%');

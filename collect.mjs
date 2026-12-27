// MultiHopper prototype data collector.
// Fetches live mainnet quotes from Jupiter's free lite API (no key, no signing, no funds moved).
// Read-only: quote endpoints only. Nothing is swapped or signed.
import { writeFileSync } from 'node:fs';

const API = 'https://lite-api.jup.ag/swap/v1/quote';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TOKENS = {
  SOL:  { mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
  JUP:  { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', decimals: 6 },
  BONK: { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', decimals: 5 },
};

// Amounts in whole tokens per input token (log-spaced).
const PLANS = [
  { from: 'USDC', to: 'SOL', amounts: [1, 10, 100, 1000, 10000, 100000] },
  { from: 'SOL', to: 'USDC', amounts: [0.01, 0.1, 1, 10, 100, 1000] },
  { from: 'USDT', to: 'SOL', amounts: [1, 100, 10000] },
  { from: 'JUP', to: 'SOL', amounts: [10, 1000, 100000] },
  { from: 'BONK', to: 'SOL', amounts: [1000, 100000, 10000000] },
  { from: 'SOL', to: 'JUP', amounts: [0.1, 10, 100] },
  { from: 'SOL', to: 'BONK', amounts: [0.1, 10, 100] },
];

function legLabel(step) {
  const parts = [];
  if (Array.isArray(step)) return step.map(legLabel).join(' + ');
  if (step?.swapInfo?.label) parts.push(step.swapInfo.label);
  if (step?.percent) parts.push(`${step.percent}%`);
  return parts.join(' ') || 'direct';
}

async function quote(from, to, amountWhole) {
  const F = TOKENS[from], T = TOKENS[to];
  const amount = String(Math.round(amountWhole * 10 ** F.decimals));
  const url = `${API}?inputMint=${F.mint}&outputMint=${T.mint}&amount=${amount}`;
  const t0 = Date.now();
  const res = await fetch(url);
  const latencyMs = Date.now() - t0;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const q = await res.json();
  const legs = (q.routePlan || []).map(legLabel);
  return {
    from, to, amountWhole,
    inAmount: q.inAmount, outAmount: q.outAmount,
    outWhole: Number(q.outAmount) / 10 ** T.decimals,
    priceImpactPct: q.priceImpactPct,
    swapUsdValue: q.swapUsdValue,
    legs, legCount: legs.length,
    otherAmountThreshold: q.otherAmountThreshold,
    latencyMs,
    fetchedAt: new Date().toISOString(),
  };
}

const rows = [];
for (const p of PLANS) {
  for (const a of p.amounts) {
    try {
      const r = await quote(p.from, p.to, a);
      rows.push(r);
      console.log(`${r.from}->${r.to} ${a}: out=${r.outWhole} impact=${r.priceImpactPct}% legs=${r.legCount} [${r.legs.join(' | ')}] ${r.latencyMs}ms`);
    } catch (e) {
      console.log(`${p.from}->${p.to} ${a}: ERROR ${e.message}`);
      rows.push({ from: p.from, to: p.to, amountWhole: a, error: e.message });
    }
    await sleep(350);
  }
}

writeFileSync(new URL('./quotes.json', import.meta.url), JSON.stringify({ collectedAt: new Date().toISOString(), api: API, rows }, null, 2));
console.log(`saved ${rows.length} rows`);

// MintScope Long Tail — self-test.
// Extracts the CORE LOGIC block from index.html and exercises it against the
// live CoinGecko public API, exactly as the browser page does.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const m = html.match(/\/\* === CORE LOGIC START === \*\/([\s\S]*?)\/\* === CORE LOGIC END === \*\//);
if (!m) { console.error("FAIL: core logic block not found"); process.exit(1); }
const core = new Function(m[1] + `
  return { cgUrl, marketsPath, trendingPath, fmtPrice, fmtCompact, fmtPct,
           pctClass, chg, computeSignals, tagTrending, sparkPoints, findSol };`)();

const assert = (cond, msg) => { if (!cond) { console.error("FAIL:", msg); process.exit(1); } console.log("ok -", msg); };

// The VM shares a proxy egress IP, so the keyless API rate-limits bursts.
// Retry with backoff (test-only; the browser page runs from the visitor's own IP
// and handles 429 via its cache + status line instead).
async function fetchRetry(url, tries = 5) {
  let last;
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url);
    if (r.status === 200) return r;
    last = r.status;
    console.log(`   …HTTP ${r.status}, retry ${i + 1}/${tries} in 20s`);
    await new Promise(res => setTimeout(res, 20000));
  }
  throw new Error("HTTP " + last + " after retries");
}

(async () => {
  // 1. Live fetch: markets (solana-ecosystem)
  const mUrl = core.cgUrl(core.marketsPath(), "");
  const mRes = await fetchRetry(mUrl);
  assert(mRes.status === 200, "markets endpoint HTTP 200");
  const markets = await mRes.json();
  assert(Array.isArray(markets) && markets.length >= 40, `markets array length ${markets.length} (>= 40)`);
  const s0 = markets[0];
  for (const f of ["id","symbol","name","image","current_price","market_cap","total_volume",
                   "price_change_percentage_1h_in_currency","price_change_percentage_24h_in_currency",
                   "price_change_percentage_7d_in_currency","sparkline_in_7d"])
    assert(s0[f] !== undefined, `markets[0] has field ${f}`);
  assert(Array.isArray(s0.sparkline_in_7d.price) && s0.sparkline_in_7d.price.length > 100,
         `sparkline points: ${s0.sparkline_in_7d.price.length}`);

  // 2. SOL extraction + formatting
  const sol = core.findSol(markets);
  assert(sol, "findSol located solana in the ecosystem list");
  console.log(`   SOL live: ${core.fmtPrice(sol.current_price)} | 1h ${core.fmtPct(core.chg(sol,"1h"))} | 24h ${core.fmtPct(core.chg(sol,"24h"))} | 7d ${core.fmtPct(core.chg(sol,"7d"))} | mcap ${core.fmtCompact(sol.market_cap)} | vol ${core.fmtCompact(sol.total_volume)}`);

  // 3. Signals
  const sig = core.computeSignals(markets);
  assert(sig.gainers.length === 5 && sig.losers.length === 5 && sig.spikes.length === 5, "signals: 5 gainers / 5 losers / 5 spikes");
  assert(core.chg(sig.gainers[0],"24h") >= core.chg(sig.gainers[4],"24h"), "gainers sorted desc");
  assert(core.chg(sig.losers[0],"24h") <= core.chg(sig.losers[4],"24h"), "losers sorted asc (worst first)");
  assert(sig.spikes[0].turnover >= sig.spikes[4].turnover, "spikes sorted by turnover desc");
  console.log("   top gainer:", sig.gainers[0].symbol.toUpperCase(), core.fmtPct(core.chg(sig.gainers[0],"24h")));
  console.log("   top loser :", sig.losers[0].symbol.toUpperCase(), core.fmtPct(core.chg(sig.losers[0],"24h")));
  console.log("   top spike :", sig.spikes[0].m.symbol.toUpperCase(), sig.spikes[0].turnover.toFixed(2) + "x turnover");

  // 4. Live fetch: trending + Solana tagging
  const tRes = await fetchRetry(core.cgUrl(core.trendingPath(), ""));
  assert(tRes.status === 200, "trending endpoint HTTP 200");
  const trending = await tRes.json();
  assert(Array.isArray(trending.coins) && trending.coins.length > 0, `trending coins: ${trending.coins.length}`);
  const tagged = core.tagTrending(trending.coins, markets);
  assert(tagged.length === trending.coins.length, "tagTrending maps every trending coin");
  assert(tagged.every(t => typeof t.isSolana === "boolean"), "every trending coin has isSolana flag");
  console.log("   trending tagged Solana:", tagged.filter(t => t.isSolana).map(t => t.symbol).join(", ") || "(none right now)");

  // 5. Sparkline + formatters edge cases
  const pts = core.sparkPoints(sol.sparkline_in_7d.price, 110, 30);
  assert(pts.split(" ").length >= 10, "sparkPoints produced a polyline");
  assert(core.fmtPrice(0.0000123) === "$0.0000123" || core.fmtPrice(0.0000123).startsWith("$0.000012"), "fmtPrice handles sub-cent prices");
  assert(core.fmtPct(null) === "—" && core.fmtCompact(null) === "—", "null-safe formatters");
  assert(core.cgUrl("/coins/markets?a=1", "CG-TEST") === "https://api.coingecko.com/api/v3/coins/markets?a=1&x_cg_demo_api_key=CG-TEST", "demo key appended correctly");
  assert(core.cgUrl("/ping", "") === "https://api.coingecko.com/api/v3/ping", "keyless URL built correctly (no doubled base)");

  console.log("\nALL TESTS PASSED");
})().catch(e => { console.error("FAIL:", e.message); process.exit(1); });

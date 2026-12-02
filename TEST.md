# TEST.md — verification log

**Run:** 2 Dec 2026, ~11:52 UTC (18:52 WIB), from the build VM with Node v24.22.1.
**Command:** `NODE_USE_ENV_PROXY=1 node test-core.js` (the VM reaches the internet
through a shared proxy; a browser visitor uses their own connection).

## What was tested

`test-core.js` extracts the exact `CORE LOGIC` block shipped inside `index.html`
(URL building, formatters, signal computation, trending tagging, sparkline builder)
and runs it against the **live** CoinGecko public API — the same endpoints and the
same parsing code the browser page uses. Result: **ALL TESTS PASSED** (33 assertions).

Verified live:

- `GET /coins/markets?category=solana-ecosystem&per_page=50&sparkline=true&price_change_percentage=1h,24h,7d`
  → HTTP 200, 50 tokens, every field the page parses is present
  (`current_price`, `market_cap`, `total_volume`, all three `*_in_currency` change
  fields, `sparkline_in_7d.price` with 168 points).
- `GET /search/trending` → HTTP 200, 15 trending coins; tagging against the
  ecosystem id set worked (at test time: **PENGU** and **SOL** carried the SOLANA tag).
- Signals computed from live data: 5 gainers / 5 losers / 5 volume-spike entries,
  correctly sorted; stablecoins excluded from gainers/losers.
- Formatters: sub-cent prices, null-safety, compact $ values.
- Full inline script of `index.html` passes `node --check` (syntax valid).

## Live numbers seen during the passing run

- SOL: **$72.26** · 1h −0.11% · 24h −1.95% · 7d +6.84% · market cap **$42.83B** · 24h volume **$2.19B**
- Top gainer (24h, ecosystem, ex-stables): OUSD +0.35% (a quiet market moment)
- Top loser: WLFI −4.17% · Top volume spike: WLFI, 0.53× turnover

## Bug found and fixed by this test

The first runs failed: the app code passed `CG_BASE + path` into `cgUrl()`, which
already prepends `CG_BASE` — producing a doubled-base URL
(`…/api/v3https://api.coingecko.com/api/v3/…`, HTTP 404). Fixed in `index.html`
(the refresh calls now pass the bare path) and a regression assertion was added
("keyless URL built correctly (no doubled base)").

## Known behaviour

The keyless public API rate-limits bursts (HTTP 429), especially from shared IPs.
The page handles this by design: it renders the localStorage cache instantly,
shows a clear status line, and retries on Refresh / every 3 minutes. A free
CoinGecko demo key can be pasted into the page's settings box to raise limits.

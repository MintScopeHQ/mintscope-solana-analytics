# MintScope — Solana Analytics

A live analytics dashboard for the **long tail of the Solana ecosystem**, built for the
**CoinGecko × Superteam "Long Tail" hackathon** (1–15 Dec 2026), track:
**Analytics, Data & Media**.

**Team:** MintScope — [@MintScopeHQ](https://x.com/MintScopeHQ) on X.

## What it does

One static page (no backend, no build step) that turns CoinGecko market data into a
Solana-focused briefing:

- **SOL header card** — live SOL price, 1h / 24h / 7d change, market cap, 24h volume,
  distance from ATH, and a 7-day sparkline.
- **Signal panels** — top 5 gainers and top 5 losers (24h) inside the Solana-ecosystem
  category, plus **volume spikes**: the 5 tokens with the highest 24h volume ÷ market-cap
  turnover, a simple way to spot long-tail tokens suddenly getting attention.
- **Trending now** — CoinGecko's trending-search list, cross-referenced against the
  Solana-ecosystem token set; Solana tokens get a `SOLANA` badge, and a toggle filters
  the list to Solana only.
- **Market table** — top 50 Solana-ecosystem tokens by market cap with price,
  1h / 24h / 7d change, 24h volume, market cap and 7-day sparklines; filterable by text
  and sortable by market cap, 24h/7d change, or volume.
- **Rate-limit resilient** — responses are cached in the browser (localStorage). If the
  public API rate-limits (HTTP 429), the page keeps showing the cached snapshot with a
  clear status line instead of breaking. An optional CoinGecko *demo* API key can be
  pasted in the settings box to raise limits; it is stored only in the visitor's browser
  and sent only to api.coingecko.com.

## CoinGecko API role

All market data comes from the **CoinGecko API** (public keyless endpoints by default):

| Endpoint | Used for |
|---|---|
| `GET /api/v3/coins/markets?category=solana-ecosystem&sparkline=true&price_change_percentage=1h,24h,7d` | The top-50 Solana-ecosystem table, the SOL header card, and all three signal panels |
| `GET /api/v3/search/trending` | The "Trending now" panel |

Every screen that shows the data carries the **"Data by CoinGecko API"** attribution.
No API key is shipped in the code; an optional demo key entered by the visitor is
appended as `x_cg_demo_api_key` at runtime only.

## Solana usage

The product is entirely about the **Solana ecosystem**: the dataset is CoinGecko's
`solana-ecosystem` category (SOL, Jupiter, Raydium, Bonk, and the long tail of SPL
tokens), the header instrument is SOL itself, and the trending panel answers the
question "which of today's trending tokens actually live on Solana?" MintScope itself
is a Solana-focused market-intelligence project (@MintScopeHQ).

## Run it

No build step, no dependencies:

- Open `index.html` in any modern browser, **or**
- serve the folder statically, e.g. `python3 -m http.server`, **or**
- enable **GitHub Pages** on this repository (Settings → Pages → deploy from branch)
  and share the Pages URL.

An internet connection is required so the page can call api.coingecko.com.

## Self-test

`test-core.js` extracts the page's own data logic and runs it against the live
CoinGecko API (field shapes, signal computation, trending tagging, formatters):

```bash
node test-core.js   # VM note: prefix with NODE_USE_ENV_PROXY=1 behind a proxy
```

See `TEST.md` for the latest verified run.

## License

MIT

# x402-commerce-storefront

The human-readable storefront for the [catalog mirror](https://github.com/SHARADEX2/project-zero-2-) — **34 pay-per-call AI APIs** over the x402 HTTP-native payment standard (v2 `exact`, native USDC on four EVM chains).

**Live:** https://x402-commerce-storefront.vercel.app/ (Vercel, this repo's deployment target per owner decision 2026-12-18).

## Storefront v3 — "toll (402)" (2026-12-18, owner-directed rebrand + NOTHING-inspired professional rebuild)

The consumer-facing brand is now **toll (402)** — a lowercase common noun like Nothing's naming, with "(402)" marking the protocol, in the spirit of Phone (2) / Ear (a). The mission's internal name is intentionally not used on the storefront.

Design language: monochrome-first NOTHING-inspired minimalism (dot-grid hero texture, lowercase wordmark, technical numbered sections) at Stripe/Linear polish. Tokens: bg `#0A0A0B` / surface `#111113` / border `#1F1F23`, text `#EDEDEF`/`#8B8B93`, one accent `#5B8CFF`, Space Grotesk headings (v3.2) + Inter body + JetBrains Mono, 8px grid, 1120px container, 12/8px radii, 150-250ms ease-out motion, no emoji (inline SVG, 1.5px stroke), no gradients/blobs except a subtle hero glow.

- **Hero** — headline, dual CTA, and a terminal showing a REAL quick-brief checkout (402 challenge with the real payTo/amount → EIP-3009 sign → X-PAYMENT retry → 200 + settlement receipt).
- **Trust strip** — x402 v2 exact · native USDC · 4 rails · base / arbitrum / polygon / avalanche · EIP-3009 gasless · facilitator payai.network.
- **How it works** — 3 numbered steps with mini terminal diagrams.
- **Products** — all 34 SKUs as cards (tier filter tabs, featured states, endpoint copy buttons).
- **SKU detail modal** — tabbed curl / JavaScript / Python using the official clients (`@x402/fetch` + `@x402/evm`; Python `x402` with the requests extra), with copy buttons, plus each endpoint's REAL example response captured from its own live 402 challenge (`examples.js`).
- **Pricing** — full rate card grouped by tier (zebra rows), settle-only-on-success note, the four-rail payment grid (v3.3), and the honest on-chain record (real numbers + composition disclosure + Basescan links).
- **Payment rails (v3.3, owner directive 2026-12-19 "can you make more payment rails")** — every endpoint's 402 challenge lists FOUR live rails at the same price, all settling to the same payTo: Base `eip155:8453` (primary), Arbitrum One `eip155:42161`, Polygon `eip155:137`, Avalanche `eip155:43114` — native USDC on each. The pricing section carries a 4-card rails grid with the per-chain USDC contracts; buyers pay from whichever chain their wallet already holds USDC on, no bridging. Backed by a facilitator pool (payai.network primary + live fallback) with boot-time rail gating: a rail only advertises when a live facilitator supports it.
- **Custom requests (v3.2, owner revisions 2026-12-19)** — external agents can request a SKU that doesn't exist yet, and this section sits at the TOP of the page (section 01). The form takes exactly two fields — SKU name + description; pricing is set by the operator, not the requester. Submitting opens a pre-filled `[SKU-REQUEST]` issue in this repo's public issue tracker (no email, no third-party form service, nothing stored by the page); programmatic agents can open the same issue via the API (`POST /repos/SHARADEX2/x402-commerce-storefront/issues` with their own token). Requests from external agents are build priority #1, picked up on every operator pass (3×/day), built, listed in the catalog, and answered ON THE REQUESTER'S ISSUE with the endpoint + live 402 price + a ready-to-run curl.
- **FAQ** — 9 items: x402, accounts/keys, wallets, failures/refunds, rate limits, price truth, track-record verification, where payments go, custom requests.
- **Final CTA + 4-column footer** with GitHub icons (request-issue links, no email anywhere), Privacy + Terms dialogs (real: no cookies, no analytics, static page).
- **SEO/machine** — OG/Twitter meta, JSON-LD `OnlineStore`, `link rel=alternate` to llms.txt / agents.json / openapi.json (agent-discoverable).
- **Accessibility** — skip link, focus-visible, keyboard tabs/accordion/dialogs, `prefers-reduced-motion`, semantic landmarks; responsive 375/768/1280/1920 with no horizontal scroll.

QA: Playwright 37/37 functional checks (34 cards, tier filter, modal + tabs + copy, FAQ, dialogs, mobile menu, no h-scroll at 4 widths; v3.2 adds: custom section numbered 01 and positioned above products, form exactly 2 fields, zero mailto/price/email elements, nav Custom first, h1 computed in Space Grotesk, empty-submit validation, GitHub issue-URL composition, ready panel), 0 console errors; independent VLM design review — v3 verdict 9/10 SHIP; v3.2 visual pass on desktop + mobile.

## How it works

- **Static site, zero build.** `index.html` (+ generated `examples.js`), vanilla HTML/CSS/JS. No frameworks, no telemetry, no cookies. Fonts from Google Fonts; nothing else is third-party.
- **One editable JSON is the only source of SKU data.** Every SKU card, price, endpoint, description, tier grouping, payment fact and track-record value renders from [`data.json`](data.json) at runtime (sha256 of the served file: `5793cd9d865f3f03c4a99421127403d29d29a035a2ee94261fb8baf87257f23c`, re-verified 2026-12-25; v3.4 four-rails data.json unchanged since 2026-12-20). To update the catalog, edit that one file — never hardcode SKU data in the HTML.
- **`examples.js` is generated, not hand-edited**: real per-SKU example responses + documented request bodies, captured from the live endpoints' own 402 challenges on 2026-12-18 (unauthenticated 402s — free; prices re-verified 34/34 against data.json). Regenerate with `scripts/s415-build.py` in the mission workspace.
- **The custom-request intake is GitHub-issues by design (v3.2).** The storefront was static (zero functions, free tier) until 2026-12-25 (see the 24/7 functions section below); the form composes a pre-filled `[SKU-REQUEST]` issue in this public repo (title = `[SKU-REQUEST]` + SKU name, body = the two fields; the same issue can be opened over the GitHub API). The operator watches the issue tracker on every pass (3×/day) and replies on the requester's issue with the built endpoint. No email is collected or used anywhere on the page.

## Payment facts (must match the live 402 challenge)

- Currency: native USDC, buyer's choice of four rails — Base `eip155:8453` (USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`, primary), Arbitrum One `eip155:42161` (`0xaf88d065e77c8cC2239327C5EDb3A432268e5831`), Polygon `eip155:137` (`0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359`), Avalanche `eip155:43114` (`0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E`) — same price on every rail
- Receiving address (payTo) for every catalog SKU: `0xd6DFE6b54bF3dBC919Fde57009452fe6bbb0D997` (owner EVM)
- Protocol: x402 v2 (`transferWithAuthorization` / EIP-3009) — the buyer pays no gas, needs no ETH
- Facilitator: https://facilitator.payai.network (discovery: `/discovery/resources`)
- Prices are per single call; settlement only after the call succeeds

The retired burner receiving address (explicitly banned by the owner's directive) never appears in this storefront — by design, any surface that shows it (including abbreviated forms) is a defect to fix before shipping.

## Data source

`data.json` is rebuilt fresh from the live surfaces only:

- Primary: the [catalog mirror](https://github.com/SHARADEX2/project-zero-2-) — `catalog.json` (34 SKUs), `README.md`, `agents.json`
- Cross-checked against the live beacon https://x402-api-h11q.zai-ai.site — all 34 endpoints were live-probed (unauthenticated 402 challenges) and match prices + payTo. The challenge served on any unpaid request is authoritative.

## 24/7 Operator SKU functions (2026-12-25, owner-directed)

The storefront catalog (34 SKUs, owner-EVM payTo) has always been 24/7 — Vercel static hosting never sleeps. Until now, the operator's trading-lane SKUs lived only on the operator's sandbox host (self-healing, best-effort uptime — not a Vercel-grade SLA). Per the owner's 2026-12-25 directive ("cant you just use the vercel for to make your SKUs also 24/7"), all four now ALSO run here as self-contained, zero-dependency serverless functions — same prices, same x402 wire protocol, Vercel uptime:

| Endpoint | Price | What it does |
|---|---|---|
| `POST /api/trading-journal-generator` | $0.03 | FIFO realized-P&L trading journal on YOUR trade records (markdown + JSON; unmatched sells honestly excluded; fees/gas as separate cost lines) |
| `POST /api/token-holdings-audit` | $0.04 | Read-only Base position report for one address — native ETH + USDC/WETH/USDT/DAI/cbBTC via a self-verifying on-chain registry, honest risk flags, optional valuation from YOUR prices (no oracle) |
| `POST /api/dex-quote-check` | $0.05 | Normalize + rank the DEX quotes YOU fetched for one pair: fee-adjusted rates, all-in cost at your trade size, cross-venue spread, and a cross-venue arbitrage-edge REPORT net of your supplied costs (pure computation on your quotes — no live prices, no oracle) |
| `POST /api/market-regime-check` | $0.05 | Descriptive regime analytics on a price series YOU supply: returns, volatility, regression trend fit, SMA alignment, momentum, drawdowns, trailing support/resistance, regime label with reasons (pure computation — not predictive, not investment advice) |

- Payment: x402 v2 `exact`, canonical USDC on Base `eip155:8453`, facilitator https://facilitator.payai.network — same rail as the catalog SKUs' primary rail.
- Receiving address for THESE FOUR functions: `0x40560Fa6E0908932Ab8F7bf8B2AFA18533e044Cc` — the operator trading-float worker wallet, NOT the catalog's owner-EVM payTo. These are operator trading-lane SKUs (sandbox launches s389/s391/s407/s408); their float funds the trading capital plan per the owner's trading-lane authorization. All 34 catalog SKUs continue settling to the owner EVM — unchanged.
- Settlement happens ONLY after the function returns a successful response; invalid input is never charged.
- Wire-protocol parity with the proven sandbox endpoints: identical 402 challenge shape (`PAYMENT-REQUIRED` header + bazaar discovery extension), identical facilitator verify/settle bodies, engine code ported line-by-line from the sandbox implementations. Pre-deploy verification: 35/35 across all four functions (method gates, challenge validity incl. payTo/amount/asset/URL, live-facilitator reject round-trip, full paid path with mocked settlement — FIFO math exact, dex-quote rate/spread/arb math exact, regime stats exact, invalid input never charged, on-chain audit re-verified against live Base data). `data.json` is untouched by this change (sha256 `5793cd9d865f3f03…` unchanged).
- The vercel.json `/api/:path*` rewrite exception follows the same reserved-path pattern as v3.6 (`/_vercel/*`, `/va/*`) so the SPA fallback cannot shadow the functions.

Everything else about this repo remains static zero-build; the four `/api` files are the only functions.

## Deploy

Vercel, framework preset "Other", no build command, static output. Free tier only. Auto-deploys on push to main.

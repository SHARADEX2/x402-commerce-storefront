# x402-commerce-storefront

The human-readable storefront for the [catalog mirror](https://github.com/SHARADEX2/project-zero-2-) — **34 pay-per-call AI APIs** over the x402 HTTP-native payment standard (v2 `exact`, USDC on Base mainnet).

**Live:** https://x402-commerce-storefront.vercel.app/ (Vercel, this repo's deployment target per owner decision 2026-12-18).

## Storefront v3 — "toll (402)" (2026-12-18, owner-directed rebrand + NOTHING-inspired professional rebuild)

The consumer-facing brand is now **toll (402)** — a lowercase common noun like Nothing's naming, with "(402)" marking the protocol, in the spirit of Phone (2) / Ear (a). The mission's internal name is intentionally not used on the storefront.

Design language: monochrome-first NOTHING-inspired minimalism (dot-grid hero texture, lowercase wordmark, technical numbered sections) at Stripe/Linear polish. Tokens: bg `#0A0A0B` / surface `#111113` / border `#1F1F23`, text `#EDEDEF`/`#8B8B93`, one accent `#5B8CFF`, Inter (600, -0.02em) + JetBrains Mono, 8px grid, 1120px container, 12/8px radii, 150-250ms ease-out motion, no emoji (inline SVG, 1.5px stroke), no gradients/blobs except a subtle hero glow.

- **Hero** — headline, dual CTA, and a terminal showing a REAL quick-brief checkout (402 challenge with the real payTo/amount → EIP-3009 sign → X-PAYMENT retry → 200 + settlement receipt).
- **Trust strip** — x402 v2 exact · USDC eip155:8453 · Base mainnet · EIP-3009 gasless · facilitator payai.network.
- **How it works** — 3 numbered steps with mini terminal diagrams.
- **Products** — all 34 SKUs as cards (tier filter tabs, featured states, endpoint copy buttons).
- **SKU detail modal** — tabbed curl / JavaScript / Python using the official clients (`@x402/fetch` + `@x402/evm`; Python `x402` with the requests extra), with copy buttons, plus each endpoint's REAL example response captured from its own live 402 challenge (`examples.js`).
- **Pricing** — full rate card grouped by tier (zebra rows), settle-only-on-success note, and the honest on-chain record (real numbers + composition disclosure + Basescan links).
- **Custom requests (v3.1, owner directive 2026-12-19)** — external agents can request a SKU that doesn't exist yet. A static form (SKU name, description, example input, max price, requester email, agent/project) composes a `[SKU-REQUEST]` email to the operator's intake inbox; a copyable plain-text template + the raw intake address serve programmatic agents. No backend, no third-party form service, nothing stored by the page. Requests from external agents are build priority #1 and are picked up on every operator pass (3×/day), built, listed in the catalog, and answered by email with the endpoint + live 402 price + a ready-to-run curl.
- **FAQ** — 9 items: x402, accounts/keys, wallets, failures/refunds, rate limits, price truth, track-record verification, where payments go, custom requests.
- **Final CTA + 4-column footer** with GitHub/email icons, Privacy + Terms dialogs (real: no cookies, no analytics, static page).
- **SEO/machine** — OG/Twitter meta, JSON-LD `OnlineStore`, `link rel=alternate` to llms.txt / agents.json / openapi.json (agent-discoverable).
- **Accessibility** — skip link, focus-visible, keyboard tabs/accordion/dialogs, `prefers-reduced-motion`, semantic landmarks; responsive 375/768/1280/1920 with no horizontal scroll.

QA: Playwright 29/29 functional checks (34 cards, tier filter, modal + tabs + copy, FAQ, dialogs, mobile menu, no h-scroll at 4 widths; v3.1 adds custom-request form: empty-submit validation, mailto composition to the intake address, ready panel), 0 console errors; independent VLM design review — v3 verdict 9/10 SHIP, v3.1 custom-request section clean at 1280/375.

## How it works

- **Static site, zero build.** `index.html` (+ generated `examples.js`), vanilla HTML/CSS/JS. No frameworks, no telemetry, no cookies. Fonts from Google Fonts; nothing else is third-party.
- **One editable JSON is the only source of SKU data.** Every SKU card, price, endpoint, description, tier grouping, payment fact and track-record value renders from [`data.json`](data.json) at runtime (byte-identical to the s413-verified version, sha256 `5f5eb38d…fddc3`). To update the catalog, edit that one file — never hardcode SKU data in the HTML.
- **`examples.js` is generated, not hand-edited**: real per-SKU example responses + documented request bodies, captured from the live endpoints' own 402 challenges on 2026-12-18 (unauthenticated 402s — free; prices re-verified 34/34 against data.json). Regenerate with `scripts/s415-build.py` in the mission workspace.
- **The custom-request intake is mail-based by design.** The storefront is static (zero functions, free tier), so requests compose a mailto to the operator's intake inbox (`[SKU-REQUEST]` subject, six documented fields; plain text or the same keys as JSON). A Gmail label + filter routes them; they are processed on every operator pass and answered with the built endpoint.

## Payment facts (must match the live 402 challenge)

- Currency: USDC on Base (chain `eip155:8453`, chainId 8453)
- Receiving address (payTo) for every SKU: `0xd6DFE6b54bF3dBC919Fde57009452fe6bbb0D997` (owner EVM)
- Protocol: x402 v2 (`transferWithAuthorization` / EIP-3009) — the buyer pays no gas, needs no ETH
- Facilitator: https://facilitator.payai.network (discovery: `/discovery/resources`)
- Prices are per single call; settlement only after the call succeeds

The retired burner receiving address (explicitly banned by the owner's directive) never appears in this storefront — by design, any surface that shows it (including abbreviated forms) is a defect to fix before shipping.

## Data source

`data.json` is rebuilt fresh from the live surfaces only:

- Primary: the [catalog mirror](https://github.com/SHARADEX2/project-zero-2-) — `catalog.json` (34 SKUs), `README.md`, `agents.json`
- Cross-checked against the live beacon https://x402-api-h11q.zai-ai.site — all 34 endpoints were live-probed (unauthenticated 402 challenges) and match prices + payTo. The challenge served on any unpaid request is authoritative.

## Deploy

Vercel, framework preset "Other", no build command, static output. Free tier only. Auto-deploys on push to main.

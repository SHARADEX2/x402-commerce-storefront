# x402-commerce-storefront

The human-readable storefront for the [Project Zero](https://github.com/SHARADEX2/project-zero-2-) x402 API catalog — **34 pay-per-call AI APIs** over the x402 HTTP-native payment standard (v2 `exact`, USDC on Base mainnet).

**Live:** deployed on Vercel (this repo's deployment target per owner decision 2026-12-18).

## How it works

- **Static site, zero build.** One page (`index.html`), vanilla HTML/CSS/JS. No frameworks, no telemetry, no third-party scripts, no CDN fonts.
- **One editable JSON is the only source of SKU data.** Every SKU card, price, endpoint URL, description, example, tier grouping, payment fact, track-record value and footer link on the page renders from [`data.json`](data.json). To update the catalog later, edit that one file — never hardcode SKU data in the HTML.
- Page sections: hero (who we are + live beacon status) → 4-card featured grid (fleet-audit, x402-security-scan, price-intel, settlement-certificate — the highest-signal OPS SKUs) → full 34-SKU catalog grouped by tier with filter → 3-step how-to-buy + exact payment facts → honest track record → footer with all catalog surfaces.

## Payment facts (must match the live 402 challenge)

- Currency: USDC on Base (chain `eip155:8453`, chainId 8453)
- Receiving address (payTo) for every SKU: `0xd6DFE6b54bF3dBC919Fde57009452fe6bbb0D997` (owner EVM)
- Protocol: x402 v2 (`transferWithAuthorization` / EIP-3009) — the buyer pays no gas, needs no ETH
- Facilitator: https://facilitator.payai.network (discovery: `/discovery/resources`)
- Prices are per single call; settlement only after the call succeeds

## Data source

`data.json` is rebuilt fresh from the live surfaces only:

- Primary: the [catalog mirror](https://github.com/SHARADEX2/project-zero-2-) — `catalog.json` (34 SKUs), `README.md`, `agents.json` (v2026.12.16.1), `examples/`
- Cross-checked against the live beacon https://x402-api-h11q.zai-ai.site — all 34 endpoints were live-probed (unauthenticated 402 challenges) and match prices + payTo. The challenge served on any unpaid request is authoritative.

The retired burner receiving address (explicitly banned by the owner's directive) never appears in this storefront — by design, any surface that shows it is a defect to fix before shipping.

## Deploy

Vercel, framework preset "Other", no build command, static output. Free tier only.

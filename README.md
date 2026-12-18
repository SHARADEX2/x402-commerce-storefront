# x402-commerce-storefront

The human-readable storefront for the [Project Zero](https://github.com/SHARADEX2/project-zero-2-) x402 API catalog — **34 pay-per-call AI APIs** over the x402 HTTP-native payment standard (v2 `exact`, USDC on Base mainnet).

**Live:** https://x402-commerce-storefront.vercel.app/ (Vercel, this repo's deployment target per owner decision 2026-12-18).

## Storefront v2 (2026-12-18, research-driven redesign)

The page was rebuilt around conversion research from usage-based pricing pages (Orb Pricing Atlas field guide), Baymard e-commerce CRO findings, and trust-signal research (reviews/verifiability beat volume claims; 94% of shoppers worry about fake AI-built businesses — so the store leans into verifiability instead of volume):

- **Hero** — protocol chips (x402 v2 / USDC on Base / eip155:8453 / EIP-3009 gasless), gradient headline, dual CTA, trust checkmarks (no signup / no key / no KYC / gasless / never charged on failure), and an **animated terminal** showing the full 402 checkout flow on a real SKU (quick-brief: 402 challenge → EIP-3009 sign → 200 + settlement receipt).
- **Stat band** — real numbers only: 34 live endpoints · $0.001–$1.00 per call · payments settled on-chain · USDC lifetime settled (Basescan-verifiable).
- **Why Project Zero** — six value props with icons (pay-per-call economics, payment-as-credential, gasless, failures never charged, on-chain verifiable, machine-native catalog).
- **Featured** — four flagship SKU cards with tier badge, price, endpoint copy, expandable curl example.
- **The rate card** — full catalog as a pricing page: tier tabs with counts, live search, global price/name sort, rate summary strip (cheapest / median / most expensive / whole catalog once).
- **How it works** — three numbered steps + exact payment facts + tabbed client snippets (official x402 TypeScript SDK / curl price discovery).
- **Trust & track record** — "Verifiable, not vibes": real stats, the honest self-validation composition disclosure (kept, by owner's honesty directive), a 4-step "verify us in 60 seconds" checklist, and CTAs to Basescan + the GitHub mirror.
- **FAQ** — eight engineering objections (what is x402, gas, failures, clients, price truth, agent-native buying, where money goes).
- **Final CTA band + 4-column footer** with payTo copy field and all catalog surfaces.
- **SEO/machine** — OG/Twitter meta, JSON-LD `OnlineStore` + `OfferCatalog`, `link rel=alternate` to llms.txt / agents.json / openapi.json (agent-discoverable), better title/description.
- **Accessibility** — skip link, focus-visible states, aria labels, `prefers-reduced-motion` support.

## How it works

- **Static site, zero build.** One page (`index.html`), vanilla HTML/CSS/JS. No frameworks, no telemetry, no third-party scripts, no CDN fonts, no cookies.
- **One editable JSON is the only source of SKU data.** Every SKU card, price, endpoint URL, description, example, tier grouping, payment fact, track-record value and footer link renders from [`data.json`](data.json). To update the catalog later, edit that one file — never hardcode SKU data in the HTML. (v2 changed `index.html` only; `data.json` is byte-identical to the s413-verified version, sha256 `5f5eb38d…fddc3`.)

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

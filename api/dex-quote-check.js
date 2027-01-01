/**
 * x402-protected serverless function: DEX Quote Check (24/7 edition).
 *
 *   POST https://x402-commerce-storefront.vercel.app/api/dex-quote-check
 *   Content-Type: application/json
 *   Body: { "base_asset": "ETH", "quote_asset": "USDC", "trade_size": 1.5,
 *           "default_side"?: "buy"|"sell" (default buy),
 *           "quotes": [ { "venue": "uniswap-v3", "side"?: "buy"|"sell",
 *                         "base_amount": 1.0, "quote_amount": 3000.5,
 *                         "fee_pct"?: 0.3, "gas_usd"?: 0.45,
 *                         "pool_or_pair"?: "0x…" }, ... ] }   (2..40 quotes)
 *
 * Returns a ranked venue comparison: every quote normalized to a
 * fee-adjusted quote-per-base rate, effective all-in rate at the requested
 * trade_size, deviation from the median, best/worst venue + cross-venue
 * spread, and — when both buy-side and sell-side quotes are present — a
 * cross-venue arbitrage-edge REPORT (best bid − best ask, net of
 * buyer-supplied fees/gas/extra costs) plus a markdown summary.
 *
 * PURE computation on the buyer's own submitted quotes: no external calls,
 * no wallets, no live prices, no oracle, no key material. Deterministic
 * output; an honesty assumptions block ships in every response.
 *
 * PROVENANCE: vercel-24/7 port of the sandbox SKU built s407 (NA-191
 * earn-capital SKU 3, mission/trading/04-capital-plan.md candidate #2, owner
 * SCALE-UP standing order s406); engine identical to src/lib/dex-quotes.ts
 * in the operator workspace; price identical. Every sale settles to the
 * trading-float worker wallet below — the operator's own earning wallet
 * behind all of its x402 SKUs (NOT the storefront catalog's owner-EVM
 * payTo; restored 2027-01-02 — the 12-29 reroute was made in error, the
 * wallet was misdescribed as a retired burner when it is the live earning
 * wallet on the operator's ledger). Settlement happens ONLY after this
 * handler returns success, so invalid input is never charged.
 *
 * Wire protocol parity: challenge body / PAYMENT-REQUIRED header / facilitator
 * verify+settle bodies replicate the @x402 SDK exactly (captured live from
 * the proven sandbox endpoint). Self-contained by design — zero npm
 * dependencies, no build step.
 */

/* ---------------- x402 seller configuration ---------------- */

const PAY_TO = "0x40560Fa6E0908932Ab8F7bf8B2AFA18533e044Cc";
const FACILITATOR = "https://facilitator.payai.network";
const PRICE_UNITS = "50000"; // $0.05 in USDC atomic units (6 decimals)
const RESOURCE_URL =
  "https://x402-commerce-storefront.vercel.app/api/dex-quote-check";
const SERVICE_NAME = "DEX Quote Check";
const DESCRIPTION =
  "Submit DEX quotes you already fetched for one pair (2..40, any venues/pools) and get them normalized to fee-adjusted rates, ranked by all-in cost at your trade size, with cross-venue spread, deviation from median, and a cross-venue arbitrage-edge REPORT net of your supplied fees/gas/costs. Pure computation on YOUR quotes — no live prices, no oracle, no wallets. No API key, no signup — x402 per-call payment only.";
const TAGS = ["trading", "dex", "quotes", "arbitrage", "defi"];

const PAYMENT_REQUIREMENTS = {
  scheme: "exact",
  network: "eip155:8453",
  amount: PRICE_UNITS,
  asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // canonical USDC on Base
  payTo: PAY_TO,
  maxTimeoutSeconds: 300,
  extra: { name: "USD Coin", version: "2" },
};

/** Verified track record — facts only, all on-chain-verifiable. */
const TRACK_RECORD = {
  settled_sales: 49,
  total_usdc_settled: "1.369",
  repeat_buyer: true,
  note: "Ledger-true (txid-verified settlements, mission ledger): 49 settled x402 sales, 1.369 USDC settled on x402 rails (marketplace re-verification clusters included; TaskMarket rail and unattributed inflows excluded). Lifetime across ALL rails incl. TaskMarket: 1.83964 USDC.",
  first_settled_sale: "2026-10-16",
  settlement_txs: [
    "0x25da45482f20f0afc4c7e68963038bfac1dfa733b8a767b4cc849c1fbb17efac",
    "0xd6078de42f0490114529f0ca50cff124aacbff0ea2017b0024015a1d91c3840c",
    "0x97947b53eb5fe5519a2db59e7dc8763cf883635408f8c8dcc162cbf3c29dc083",
    "0xf1ff29ffd156baf3cdc6b25c5226652e3dda3e6b03412bf138d533062b35611d",
    "0x3e2f841414d88927b897be79889aad1d481febf915532d08d489b0754c98a582",
    "0x9a4c9e877f58299bb00672cae472ea56b87d45964f2e661315a793f0ae525408",
  ],
  guarantee:
    "Failures, timeouts, and invalid input are never charged — settlement happens only after the handler returns a successful 200 response.",
};

const BAZAAR_INFO = {
  input: {
    type: "http",
    method: "POST",
    bodyType: "json",
    body: {
      base_asset: "ETH",
      quote_asset: "USDC",
      trade_size: 1.0,
      default_side: "buy",
      quotes: [
        {
          venue: "uniswap-v3",
          side: "buy",
          base_amount: 1.0,
          quote_amount: 3000.5,
          fee_pct: 0.3,
          gas_usd: 0.45,
          pool_or_pair: "0x88e6A0c2dDD26FEEb64F039a2c41296FcB3f5640",
        },
        { venue: "aerodrome", side: "buy", base_amount: 1.0, quote_amount: 3002.1, fee_pct: 0.2, gas_usd: 0.3 },
        { venue: "uniswap-v3", side: "sell", base_amount: 1.0, quote_amount: 2999.0, fee_pct: 0.3, gas_usd: 0.45 },
      ],
    },
  },
  output: {
    type: "json",
    example: {
      ok: true,
      pair: { base: "ETH", quote: "USDC" },
      trade_size: 1.0,
      quote_count: 3,
      best_quote: { venue: "aerodrome", side: "buy", rate_per_base: 3008.1, effective_rate_per_base: 3008.4 },
      spread: { best_venue: "aerodrome", worst_venue: "uniswap-v3", spread_pct: 0.02 },
      median_rate_per_base: 3009.5,
      arbitrage: { present: true, net_edge_positive: false },
      summary_markdown: "# DEX Quote Check — ETH/USDC …",
      generated_at: "2026-12-27T00:00:00.000Z",
    },
  },
};

const MAX_BODY_BYTES = 65536;

/* ---------------- x402 transport (SDK wire parity) ---------------- */

function b64encode(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

function challengeBody(note) {
  return {
    x402Version: 2,
    error: note ? `Payment required (${note})` : "Payment required",
    resource: {
      url: RESOURCE_URL,
      description: DESCRIPTION,
      mimeType: "application/json",
      serviceName: SERVICE_NAME,
      tags: TAGS,
    },
    accepts: [PAYMENT_REQUIREMENTS],
    extensions: { bazaar: { info: BAZAAR_INFO } },
  };
}

function sendPaymentRequired(res, note) {
  const challenge = challengeBody(note);
  res.statusCode = 402;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Payment-Required", b64encode(challenge));
  res.end(
    JSON.stringify(
      Object.assign(
        {
          error: "payment_required",
          service: "dex-quote-check",
          price: "$0.05",
          how_to_pay:
            "Send an x402 v2 exact payment per the Payment-Required header (see https://x402.org). Input: POST JSON body {base_asset, quote_asset, trade_size>0, default_side?:'buy'|'sell', quotes:[{venue, side?, base_amount>0, quote_amount>0, fee_pct?, gas_usd?, pool_or_pair?}, …] (2..40), extra_costs_usd?:{approval?,bridge?,other?}}.",
          track_record: TRACK_RECORD,
        },
        note ? { payment_note: note } : {},
      ),
    ),
  );
}

/**
 * POST to the facilitator — body replicates @x402/core HTTPFacilitatorClient:
 * { x402Version, paymentPayload, paymentRequirements }.
 */
async function facilitatorCall(path, paymentPayload) {
  let res;
  try {
    res = await fetch(`${FACILITATOR}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        x402Version: paymentPayload.x402Version,
        paymentPayload: paymentPayload,
        paymentRequirements: PAYMENT_REQUIREMENTS,
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (e) {
    throw Object.assign(new Error(`facilitator ${path} unreachable: ${String(e && e.message ? e.message : e)}`), {
      facilitatorDown: true,
    });
  }
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw Object.assign(new Error(`facilitator ${path} HTTP ${res.status}: ${text.slice(0, 200)}`), {
      facilitatorError: true,
    });
  }
  if (!res.ok) {
    if (data && typeof data === "object" && "isValid" in data) {
      // Facilitator verdict on an invalid payment (PayAI answers HTTP 400 with a
      // valid {isValid:false,...} body) — surface as invalid payment (-> 402).
      return data;
    }
    throw Object.assign(
      new Error(
        (data && (data.invalidReason || data.errorReason || data.errorMessage)) || `facilitator ${path} HTTP ${res.status}`,
      ),
      { facilitatorError: true, data: data },
    );
  }
  return data;
}

/* ---------------- engine: dex quote check (vanilla port of the sandbox lib) ---------------- */

const MAX_QUOTES = 40;
const MIN_QUOTES = 2;
const SCALE_WARN_RATIO = 10;

function asString(v, cap, required, path) {
  if (v === undefined || v === null) {
    if (required) fail(path, "is required");
    return "";
  }
  if (typeof v !== "string") fail(path, "must be a string");
  const s = v.trim();
  if (!s && required) fail(path, "must be a non-empty string");
  if (s.length > cap) fail(path, `exceeds ${cap} characters`);
  return s;
}

function asNumber(v, path) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  fail(path, "must be a finite number");
}

function fail(path, problem) {
  const e = new Error(`${path}: ${problem}`);
  e.status = 400;
  throw e;
}

/** Full pipeline: validate -> normalize -> rank -> arb report. Throws (status=400) on invalid input. */
function checkDexQuotes(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) fail("body", "must be a JSON object");

  const base = asString(body.base_asset, 16, true, "body.base_asset").toUpperCase();
  const quoteAsset = asString(body.quote_asset, 16, true, "body.quote_asset").toUpperCase();
  if (base === quoteAsset) fail("body.quote_asset", "must differ from base_asset");

  const tradeSize = asNumber(body.trade_size, "body.trade_size");
  if (tradeSize <= 0) fail("body.trade_size", "must be > 0");

  const defaultSideRaw = asString(body.default_side, 8, false, "body.default_side").toLowerCase();
  const defaultSide = defaultSideRaw === "" ? "buy" : defaultSideRaw;
  if (defaultSide !== "buy" && defaultSide !== "sell") {
    fail("body.default_side", 'must be "buy" or "sell"');
  }

  const rawQuotes = body.quotes;
  if (!Array.isArray(rawQuotes)) fail("body.quotes", "must be an array of quote objects");
  if (rawQuotes.length < MIN_QUOTES) {
    fail("body.quotes", `needs at least ${MIN_QUOTES} quotes to compare (got ${rawQuotes.length})`);
  }
  if (rawQuotes.length > MAX_QUOTES) fail("body.quotes", `exceeds ${MAX_QUOTES} quotes`);

  const extraRaw = body.extra_costs_usd || {};
  if (typeof extraRaw !== "object" || Array.isArray(extraRaw)) fail("body.extra_costs_usd", "must be an object");
  const extraCosts = {
    approval: extraRaw.approval === undefined || extraRaw.approval === null ? 0 : asNumber(extraRaw.approval, "body.extra_costs_usd.approval"),
    bridge: extraRaw.bridge === undefined || extraRaw.bridge === null ? 0 : asNumber(extraRaw.bridge, "body.extra_costs_usd.bridge"),
    other: extraRaw.other === undefined || extraRaw.other === null ? 0 : asNumber(extraRaw.other, "body.extra_costs_usd.other"),
  };
  for (const k of Object.keys(extraCosts)) {
    if (extraCosts[k] < 0) fail(`body.extra_costs_usd.${k}`, "must be >= 0");
  }
  const extraTotal = extraCosts.approval + extraCosts.bridge + extraCosts.other;

  const quotes = [];
  rawQuotes.forEach(function (item, i) {
    const p = `body.quotes[${i}]`;
    if (!item || typeof item !== "object" || Array.isArray(item)) fail(p, "must be an object");
    const q = item;

    const venue = asString(q.venue, 40, true, `${p}.venue`);
    const sideRaw = asString(q.side, 8, false, `${p}.side`).toLowerCase();
    const side = sideRaw === "" ? defaultSide : sideRaw;
    if (side !== "buy" && side !== "sell") fail(`${p}.side`, 'must be "buy" or "sell"');

    const baseAmount = asNumber(q.base_amount, `${p}.base_amount`);
    if (baseAmount <= 0) fail(`${p}.base_amount`, "must be > 0");
    const quoteAmount = asNumber(q.quote_amount, `${p}.quote_amount`);
    if (quoteAmount <= 0) fail(`${p}.quote_amount`, "must be > 0");

    const fee = q.fee_pct === undefined || q.fee_pct === null ? 0 : asNumber(q.fee_pct, `${p}.fee_pct`);
    if (fee < 0 || fee > 100) fail(`${p}.fee_pct`, "must be between 0 and 100");
    const gas = q.gas_usd === undefined || q.gas_usd === null ? 0 : asNumber(q.gas_usd, `${p}.gas_usd`);
    if (gas < 0) fail(`${p}.gas_usd`, "must be >= 0");
    const pool = asString(q.pool_or_pair, 64, false, `${p}.pool_or_pair`) || null;

    // fee-adjusted marginal rate: buys pay more, sells receive less.
    const feeMul = side === "buy" ? 1 + fee / 100 : 1 - fee / 100;
    const ratePerBase = (quoteAmount / baseAmount) * feeMul;
    if (ratePerBase <= 0) fail(`${p}.fee_pct`, "wipes out the quote rate (100% fee on a sell)");

    const scale = tradeSize / baseAmount;
    const scaled = Math.abs(scale - 1) > 1e-9;
    const notionalAtSize = quoteAmount * scale * feeMul;
    const totalAtSize = side === "buy" ? notionalAtSize + gas : notionalAtSize - gas;

    quotes.push({
      index: i,
      venue: venue,
      side: side,
      pool_or_pair: pool,
      base_amount: baseAmount,
      quote_amount: quoteAmount,
      rate_per_base: ratePerBase,
      fee_pct: fee,
      gas_usd: gas,
      total_at_size: totalAtSize,
      effective_rate_per_base: totalAtSize / tradeSize,
      scaled: scaled,
      deviation_from_median_pct: null,
    });
  });

  /* median + deviation */
  const sortedRates = quotes.map(function (q) { return q.rate_per_base; }).sort(function (a, b) { return a - b; });
  const mid = Math.floor(sortedRates.length / 2);
  const medianRate = sortedRates.length % 2 === 1 ? sortedRates[mid] : (sortedRates[mid - 1] + sortedRates[mid]) / 2;
  for (const q of quotes) {
    q.deviation_from_median_pct = medianRate > 0 ? ((q.rate_per_base - medianRate) / medianRate) * 100 : null;
  }

  /* ranking on the default side (buy: cheapest wins; sell: richest wins) */
  const primary = quotes.filter(function (q) { return q.side === defaultSide; });
  const byEffective = primary.slice().sort(function (a, b) {
    return defaultSide === "buy" ? a.effective_rate_per_base - b.effective_rate_per_base : b.effective_rate_per_base - a.effective_rate_per_base;
  });
  const best = byEffective[0] || null;
  const worst = byEffective[byEffective.length - 1] || null;
  const bestRate = best ? best.effective_rate_per_base : null;
  const worstRate = worst ? worst.effective_rate_per_base : null;
  const spreadPct =
    bestRate !== null && worstRate !== null && bestRate > 0
      ? (Math.abs(worstRate - bestRate) / bestRate) * 100
      : null;
  const gapAtSize = best && worst ? Math.abs(worst.total_at_size - best.total_at_size) : null;

  /* cross-venue arbitrage edge (best ask vs best bid, net of costs) */
  const buys = quotes.filter(function (q) { return q.side === "buy"; });
  const sells = quotes.filter(function (q) { return q.side === "sell"; });
  const bestAsk = buys.slice().sort(function (a, b) { return a.rate_per_base - b.rate_per_base; })[0] || null;
  const bestBid = sells.slice().sort(function (a, b) { return b.rate_per_base - a.rate_per_base; })[0] || null;

  let arb;
  if (!bestAsk || !bestBid) {
    arb = {
      present: false,
      reason:
        'arbitrage scan needs at least one buy-side AND one sell-side quote — add quotes with side "buy" and "sell" (cross-venue edge = best bid − best ask)',
      buy_venue: null,
      sell_venue: null,
      best_ask_rate: null,
      best_bid_rate: null,
      gross_edge_per_base: null,
      gross_edge_pct: null,
      net_edge_at_size: null,
      net_edge_positive: false,
      costs_applied: { buy_gas: 0, sell_gas: 0, extra: extraTotal },
    };
  } else {
    const grossPerBase = bestBid.rate_per_base - bestAsk.rate_per_base;
    const grossPct = bestAsk.rate_per_base > 0 ? (grossPerBase / bestAsk.rate_per_base) * 100 : null;
    const grossAtSize = grossPerBase * tradeSize;
    const netAtSize = grossAtSize - bestAsk.gas_usd - bestBid.gas_usd - extraTotal;
    arb = {
      present: true,
      reason:
        grossPerBase <= 0
          ? "no gross edge: the best bid is at or below the best ask (crossed market absent)"
          : "gross edge exists between the best bid and best ask — see net_edge_at_size after supplied costs",
      buy_venue: bestAsk.venue,
      sell_venue: bestBid.venue,
      best_ask_rate: bestAsk.rate_per_base,
      best_bid_rate: bestBid.rate_per_base,
      gross_edge_per_base: grossPerBase,
      gross_edge_pct: grossPct,
      net_edge_at_size: netAtSize,
      net_edge_positive: netAtSize > 0,
      costs_applied: { buy_gas: bestAsk.gas_usd, sell_gas: bestBid.gas_usd, extra: extraTotal },
    };
  }

  /* assumptions (always shipped — honesty block) */
  const assumptions = [
    "All rates are computed ONLY from the quotes you submitted — no live prices, no oracle, no on-chain reads.",
    "Quotes were scaled LINEARLY to trade_size where base_amount differs; AMM pricing is non-linear, so treat scaled quotes as indicative only (refresh quotes at your exact size before executing).",
    "fee_pct is applied to the quote notional (buy: adds cost, sell: reduces proceeds); gas_usd is a fixed per-quote cost added after scaling.",
    "Arbitrage output is a REPORT of your submitted numbers, not a recommendation: staleness, slippage, MEV, inventory and same-block execution risk are NOT modeled.",
  ];
  const unreliable = quotes.filter(function (q) {
    return q.scaled && (tradeSize / q.base_amount > SCALE_WARN_RATIO || q.base_amount / tradeSize > SCALE_WARN_RATIO);
  });
  if (unreliable.length > 0) {
    assumptions.push(
      `${unreliable.length} quote(s) differ from trade_size by more than ${SCALE_WARN_RATIO}x — linear scaling is unreliable for them; refetch at size.`,
    );
  }

  return Object.assign({ ok: true }, {
    pair: { base: base, quote: quoteAsset },
    trade_size: tradeSize,
    quote_count: quotes.length,
    quotes: quotes,
    best_quote: best,
    worst_quote: worst,
    spread: {
      best_venue: best ? best.venue : null,
      worst_venue: worst ? worst.venue : null,
      spread_pct: spreadPct,
      gap_at_size: gapAtSize,
    },
    median_rate_per_base: medianRate,
    arbitrage: arb,
    assumptions: assumptions,
    summary_markdown: renderMarkdown(base, quoteAsset, tradeSize, defaultSide, quotes, best, spreadPct, arb, assumptions),
  });
}

function fmt(n, digits) {
  if (digits === undefined) digits = 6;
  if (n === null || !Number.isFinite(n)) return "n/a";
  const abs = Math.abs(n);
  const d = abs !== 0 && (abs < 0.001 || abs >= 1e9) ? digits : Math.min(digits, Math.max(2, digits - 2));
  return n.toFixed(d);
}

function renderMarkdown(base, quoteAsset, tradeSize, side, quotes, best, spreadPct, arb, assumptions) {
  const L = [];
  L.push(`# DEX Quote Check — ${base}/${quoteAsset} (${side} ${tradeSize} ${base})`);
  L.push("");
  L.push("| # | venue | side | rate (quote per 1 base) | eff. all-in rate | fee % | gas $ | vs median % | scaled |");
  L.push("|---|-------|------|--------------------------|------------------|-------|-------|-------------|--------|");
  for (const q of quotes) {
    L.push(
      `| ${q.index + 1} | ${q.venue} | ${q.side} | ${fmt(q.rate_per_base)} | ${fmt(q.effective_rate_per_base)} | ${q.fee_pct} | ${q.gas_usd} | ${fmt(q.deviation_from_median_pct, 3)}% | ${q.scaled ? "yes" : "no"} |`,
    );
  }
  L.push("");
  if (best) {
    L.push(
      `- Best venue for your ${side}: **${best.venue}** at **${fmt(best.effective_rate_per_base)} ${quoteAsset} per ${base}** (all-in at size: ${fmt(best.total_at_size)} ${quoteAsset})`,
    );
  }
  if (spreadPct !== null) {
    L.push(`- Cross-venue spread (best vs worst, all-in rate): **${fmt(spreadPct, 3)}%**`);
  }
  L.push("");
  if (arb.present) {
    if (arb.gross_edge_per_base !== null && arb.gross_edge_per_base > 0) {
      L.push(
        `- Arbitrage REPORT: best ask ${arb.buy_venue} ${fmt(arb.best_ask_rate)} vs best bid ${arb.sell_venue} ${fmt(arb.best_bid_rate)} → gross **+${fmt(arb.gross_edge_per_base)} ${quoteAsset}/${base}** (${fmt(arb.gross_edge_pct, 3)}%); net at size after supplied costs: **${fmt(arb.net_edge_at_size)} ${quoteAsset}** → ${arb.net_edge_positive ? "NET POSITIVE on submitted numbers" : "net negative after costs"}`,
      );
    } else {
      L.push(`- Arbitrage scan: no cross-venue edge on submitted quotes (${arb.reason}).`);
    }
  } else {
    L.push(`- Arbitrage scan: not run — ${arb.reason}.`);
  }
  L.push("");
  L.push("## Assumptions & limits");
  for (const a of assumptions) L.push(`- ${a}`);
  return L.join("\n");
}

/* ---------------- light in-memory rate limiting (best-effort, per warm instance) ---------------- */

const hits = new Map();
function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const rec = hits.get(key);
  if (!rec || now - rec.start > windowMs) {
    hits.set(key, { start: now, count: 1 });
    return null;
  }
  rec.count += 1;
  if (rec.count > limit) return Math.ceil((rec.start + windowMs - now) / 1000);
  return null;
}

/* ---------------- handler ---------------- */

function jsonError(res, status, body, retryAfter) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  if (retryAfter !== undefined) res.setHeader("Retry-After", String(retryAfter));
  res.end(JSON.stringify(body));
}

/** Read the request body with a hard cap. Rejects with {tooLarge:true} past the cap. */
function readBody(req, cap) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on("data", function (c) {
      size += c.length;
      if (size > cap) {
        reject({ tooLarge: true });
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
    req.on("error", reject);
  });
}

async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Allow", "POST");
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "method_not_allowed", hint: "POST only — send JSON body {base_asset, quote_asset, trade_size, quotes:[…]}" }));
      return;
    }

    /* -------- 1. x402 gate: header -> decode -> verify (invalid input is never charged) -------- */
    const paymentHeader = req.headers["x-payment"];
    if (!paymentHeader) {
      sendPaymentRequired(res, "X-PAYMENT header is required");
      return;
    }
    let paymentPayload;
    try {
      paymentPayload = JSON.parse(Buffer.from(String(paymentHeader), "base64").toString("utf8"));
      if (!paymentPayload || typeof paymentPayload !== "object" || !("x402Version" in paymentPayload)) {
        throw new Error("not a x402 payment payload");
      }
    } catch {
      sendPaymentRequired(res, "invalid X-PAYMENT header — must be base64-encoded x402 v2 payment JSON");
      return;
    }

    let verify;
    try {
      verify = await facilitatorCall("verify", paymentPayload);
    } catch (e) {
      jsonError(res, 502, { error: "facilitator_unreachable", detail: String(e.message).slice(0, 200) });
      return;
    }
    if (!verify || verify.isValid !== true) {
      sendPaymentRequired(res, (verify && (verify.invalidReason || verify.invalidMessage)) || "payment verification failed");
      return;
    }

    /* -------- 2. body size + parse + rate limiting -------- */
    const contentLength = Number(req.headers["content-length"] || "0");
    if (contentLength > MAX_BODY_BYTES) {
      jsonError(res, 413, { error: "body_too_large", max_bytes: MAX_BODY_BYTES });
      return;
    }
    let body = {};
    try {
      const raw = await readBody(req, MAX_BODY_BYTES);
      body = raw ? JSON.parse(raw) : {};
    } catch (e) {
      if (e && e.tooLarge) {
        jsonError(res, 413, { error: "body_too_large", max_bytes: MAX_BODY_BYTES });
      } else {
        jsonError(res, 400, { error: "invalid_json" });
      }
      return;
    }

    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
    const perMin = rateLimited(`dq:ip:${ip}`, 20, 60000);
    if (perMin) {
      jsonError(res, 429, { error: "rate_limited", retry_after_seconds: perMin }, perMin);
      return;
    }
    const globalHour = rateLimited("dq:global", 120, 3600000);
    if (globalHour) {
      jsonError(res, 503, { error: "capacity", retry_after_seconds: globalHour }, globalHour);
      return;
    }

    /* -------- 3. compute (pure, deterministic; 400 on invalid input — NEVER charged) -------- */
    const started = Date.now();
    let result;
    try {
      result = checkDexQuotes(body);
    } catch (e) {
      jsonError(res, e && e.status === 400 ? 400 : 500, {
        error: e && e.status === 400 ? "invalid_quotes" : "check_failed",
        detail: String(e.message).slice(0, 300),
      });
      return;
    }

    /* -------- 4. settle — only after a successful computation -------- */
    let settle;
    try {
      settle = await facilitatorCall("settle", paymentPayload);
    } catch (e) {
      jsonError(res, 502, { error: "settlement_failed", detail: String(e.message).slice(0, 200), note: "no funds moved — retry with a fresh payment" });
      return;
    }
    if (!settle || settle.success !== true) {
      jsonError(res, 502, {
        error: "settlement_failed",
        detail: (settle && (settle.errorReason || settle.errorMessage)) || "facilitator rejected settlement",
        note: "no funds moved — retry with a fresh payment",
      });
      return;
    }

    /* -------- 5. success: resource + settlement receipt -------- */
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Payment-Response",
      b64encode({
        success: true,
        transaction: settle.transaction,
        network: settle.network,
        payer: settle.payer,
        ...(settle.amount !== undefined && settle.amount !== null ? { amount: settle.amount } : {}),
      }),
    );
    res.end(
      JSON.stringify(
        Object.assign({}, result, {
          generated_at: new Date().toISOString(),
          compute_ms: Date.now() - started,
          payment: { settled: true, transaction: settle.transaction, network: settle.network, payer: settle.payer },
        }),
      ),
    );
  } catch (e) {
    jsonError(res, 500, { error: "internal_error", detail: String((e && e.message) || e).slice(0, 200) });
  }
}

module.exports = handler;

/**
 * x402-protected serverless function: Trading Journal Generator (24/7 edition).
 *
 *   POST https://x402-commerce-storefront.vercel.app/api/trading-journal-generator
 *   Content-Type: application/json
 *   Body: { "trades": [ { "side": "buy"|"sell", "asset": "ETH", "qty": >0,
 *           "price": >=0, "quote_asset"?: "USDC", "fee"?: >=0,
 *           "gas_cost_usd"?: >=0, "timestamp"?: ISO|epoch, "venue"?: string,
 *           "note"?: string, "id"?: string }, ... ] }   (1..500 records)
 *
 * Returns a formatted markdown trading journal + JSON analytics: FIFO lot
 * matching per asset, realized P&L per close, open inventory at cost basis,
 * unmatched sells flagged EXCLUDED from P&L (no invented cost basis), fees
 * and gas as separate cost lines, win rate, per-asset breakdown.
 *
 * PURE computation on the buyer's own submitted data: no external calls, no
 * wallets, no live prices, no key material. Deterministic output.
 *
 * PROVENANCE: this is the vercel-24/7 port of the sandbox SKU built s389
 * (NA-191 earn-capital SKU 1; engine identical to src/lib/trading-journal.ts
 * in the operator workspace; prices + payTo identical). Deployed here by the
 * owner's 2026-12-25 directive ("cant you just use the vercel for to make
 * your SKUs also 24/7"). Every sale settles to the trading-float worker
 * wallet payTo below — NOT the storefront catalog's owner-EVM payTo (this is
 * an operator trading-lane SKU, priced per mission/trading/04-capital-plan
 * candidate #3). Settlement happens ONLY after this handler returns <400,
 * so invalid input is never charged.
 *
 * Wire protocol parity: challenge body / PAYMENT-REQUIRED header / facilitator
 * verify+settle bodies replicate the @x402 SDK exactly (captured live from
 * the proven sandbox endpoint 2026-12-25). Self-contained by design — zero
 * npm dependencies, no build step.
 */

/* ---------------- x402 seller configuration ---------------- */

const PAY_TO = "0x40560Fa6E0908932Ab8F7bf8B2AFA18533e044Cc";
const FACILITATOR = "https://facilitator.payai.network";
const PRICE_UNITS = "30000"; // $0.03 in USDC atomic units (6 decimals)
const RESOURCE_URL =
  "https://x402-commerce-storefront.vercel.app/api/trading-journal-generator";
const SERVICE_NAME = "Trading Journal Generator";
const DESCRIPTION =
  "Post your own trade records and get back a formatted trading journal with FIFO realized P&L, open inventory at cost basis, unmatched-sell honesty flags, fees/gas cost lines, win rate and per-asset breakdown. Pure computation on YOUR data — no wallets, no live price fetching. No API key, no signup — x402 per-call payment only.";
const TAGS = ["trading", "journal", "pnl", "fifo", "portfolio"];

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
      trades: [
        {
          side: "buy",
          asset: "ETH",
          qty: 1,
          price: 100,
          quote_asset: "USDC",
          fee: 1,
          gas_cost_usd: 0.5,
          timestamp: "2026-12-20T00:00:00Z",
          venue: "uniswap-base",
          note: "Ledger-true (txid-verified settlements, mission ledger): 49 settled x402 sales, 1.369 USDC settled on x402 rails (marketplace re-verification clusters included; TaskMarket rail and unattributed inflows excluded). Lifetime across ALL rails incl. TaskMarket: 1.83964 USDC.",
        },
        { side: "sell", asset: "ETH", qty: 1, price: 150, fee: 1.5, timestamp: "2026-12-21T00:00:00Z" },
      ],
    },
  },
  output: {
    type: "json",
    example: {
      ok: true,
      trade_count: 2,
      closes: [{ asset: "ETH", qty: 1, buy_price: 100, sell_price: 150, pnl: 50, pnl_pct: 50 }],
      open_lots: [],
      unmatched_sells: [],
      summary: {
        buys: 1,
        sells: 1,
        realized_pnl: 50,
        total_costs: 3,
        net_pnl: 47,
        win_rate_pct: 100,
      },
      journal_markdown: "# Trading Journal …",
      generated_at: "2026-12-21T00:00:00.000Z",
    },
  },
};

const MAX_BODY_BYTES = 65536; // 500 trades with notes fits well under this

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
          service: "trading-journal-generator",
          price: "$0.03",
          how_to_pay:
            "Send an x402 v2 exact payment per the Payment-Required header (see https://x402.org). Input: POST JSON body {trades:[{side:'buy'|'sell', asset, qty>0, price>=0, quote_asset?, fee?, gas_cost_usd?, timestamp?, venue?, note?, id?}, …]} (1..500 records).",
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
      // valid {isValid:false,...} body) — same as the SDK's VerifyError path:
      // surface it as an invalid payment (-> 402), never as a facilitator 502.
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

/* ---------------- engine: FIFO journal (vanilla port of the sandbox lib) ---------------- */

const MAX_TRADES = 500;
const MAX_STR = 120;

function asString(v, cap) {
  if (cap === undefined) cap = MAX_STR;
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s) return null;
  return s.slice(0, cap);
}

function asNumber(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function parseTs(v) {
  if (typeof v === "number" && Number.isFinite(v)) {
    const ms = v > 1e12 ? v : v * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
    return null;
  }
  return null;
}

function normalizeTrades(raw) {
  const errors = [];
  if (!Array.isArray(raw)) {
    return { trades: [], errors: [{ index: -1, problem: "body.trades must be an array of trade objects" }] };
  }
  if (raw.length === 0) {
    return { trades: [], errors: [{ index: -1, problem: "body.trades is empty — nothing to journal" }] };
  }
  if (raw.length > MAX_TRADES) {
    return { trades: [], errors: [{ index: -1, problem: `body.trades exceeds ${MAX_TRADES} records` }] };
  }
  const trades = [];
  raw.forEach(function (item, i) {
    if (typeof item !== "object" || item === null) {
      errors.push({ index: i, problem: "trade is not an object" });
      return;
    }
    const t = item;
    const side = typeof t.side === "string" ? t.side.trim().toLowerCase() : "";
    if (side !== "buy" && side !== "sell") {
      errors.push({ index: i, problem: 'side must be "buy" or "sell"' });
      return;
    }
    const asset = asString(t.asset, 24);
    const assetUp = asset ? asset.toUpperCase() : null;
    if (!assetUp) {
      errors.push({ index: i, problem: "asset is required (e.g. ETH)" });
      return;
    }
    const qty = asNumber(t.qty);
    if (qty === null || qty <= 0) {
      errors.push({ index: i, problem: "qty must be a positive finite number" });
      return;
    }
    const price = asNumber(t.price);
    if (price === null || price < 0) {
      errors.push({ index: i, problem: "price must be a finite number >= 0" });
      return;
    }
    const feeNum = asNumber(t.fee);
    const fee = feeNum === null ? 0 : feeNum;
    if (fee < 0) {
      errors.push({ index: i, problem: "fee must be >= 0 if provided" });
      return;
    }
    const gasNum = asNumber(t.gas_cost_usd);
    const gas = gasNum === null ? 0 : gasNum;
    if (gas < 0) {
      errors.push({ index: i, problem: "gas_cost_usd must be >= 0 if provided" });
      return;
    }
    trades.push({
      id: asString(t.id, 40) || `t${String(i + 1).padStart(3, "0")}`,
      side: side,
      asset: assetUp,
      quote_asset: (asString(t.quote_asset, 12) || "USDC").toUpperCase(),
      qty: qty,
      price: price,
      fee: fee,
      gas_cost_usd: gas,
      timestamp: parseTs(t.timestamp),
      venue: asString(t.venue, 40),
      note: asString(t.note, 200),
    });
  });
  return { trades: trades, errors: errors };
}

function matchFifo(trades) {
  const closes = [];
  const open_lots = [];
  const unmatched_sells = [];

  const byAsset = new Map();
  for (const t of trades) {
    const arr = byAsset.get(t.asset) || [];
    arr.push(t);
    byAsset.set(t.asset, arr);
  }

  for (const entry of byAsset) {
    const asset = entry[0];
    const list = entry[1];
    const sorted = list.slice().sort(function (a, b) {
      if (a.timestamp && b.timestamp) return a.timestamp.localeCompare(b.timestamp);
      if (a.timestamp) return -1;
      if (b.timestamp) return 1;
      return 0;
    });
    const lots = [];
    for (const t of sorted) {
      if (t.side === "buy") {
        lots.push({ id: t.id, qty: t.qty, price: t.price, ts: t.timestamp });
        continue;
      }
      let remaining = t.qty;
      while (remaining > 1e-12 && lots.length > 0) {
        const lot = lots[0];
        const take = Math.min(lot.qty, remaining);
        const costBasis = take * lot.price;
        const proceeds = take * t.price;
        const pnl = proceeds - costBasis;
        closes.push({
          asset: asset,
          sell_id: t.id,
          buy_id: lot.id,
          qty: take,
          buy_price: lot.price,
          sell_price: t.price,
          cost_basis: costBasis,
          proceeds: proceeds,
          pnl: pnl,
          pnl_pct: costBasis > 0 ? (pnl / costBasis) * 100 : 0,
          sell_timestamp: t.timestamp,
        });
        lot.qty -= take;
        remaining -= take;
        if (lot.qty <= 1e-12) lots.shift();
      }
      if (remaining > 1e-12) {
        unmatched_sells.push({ asset: asset, sell_id: t.id, qty: remaining, price: t.price });
      }
    }
    for (const lot of lots) {
      open_lots.push({
        asset: asset,
        buy_id: lot.id,
        qty: lot.qty,
        price: lot.price,
        cost_basis: lot.qty * lot.price,
        buy_timestamp: lot.ts,
      });
    }
  }
  return { closes: closes, open_lots: open_lots, unmatched_sells: unmatched_sells };
}

function buildJournal(trades, closes, open_lots) {
  const buys = trades.filter(function (t) { return t.side === "buy"; });
  const sells = trades.filter(function (t) { return t.side === "sell"; });
  const realized = closes.reduce(function (s, c) { return s + c.pnl; }, 0);
  const fees = trades.reduce(function (s, t) { return s + t.fee; }, 0);
  const gas = trades.reduce(function (s, t) { return s + t.gas_cost_usd; }, 0);
  const wins = closes.filter(function (c) { return c.pnl > 0; }).length;
  const losses = closes.filter(function (c) { return c.pnl < 0; }).length;
  const pnls = closes.map(function (c) { return c.pnl; });
  const per_asset = {};
  for (const t of trades) {
    let a = per_asset[t.asset];
    if (!a) a = per_asset[t.asset] = { buys: 0, sells: 0, realized_pnl: 0, open_qty: 0, open_cost_basis: 0 };
    if (t.side === "buy") a.buys += 1;
    else a.sells += 1;
  }
  for (const c of closes) per_asset[c.asset].realized_pnl += c.pnl;
  for (const l of open_lots) {
    per_asset[l.asset].open_qty += l.qty;
    per_asset[l.asset].open_cost_basis += l.cost_basis;
  }
  return {
    summary: {
      buys: buys.length,
      sells: sells.length,
      volume_quote_buys: buys.reduce(function (s, t) { return s + t.qty * t.price; }, 0),
      volume_quote_sells: sells.reduce(function (s, t) { return s + t.qty * t.price; }, 0),
      total_fees: fees,
      total_gas_usd: gas,
      realized_pnl: realized,
      total_costs: fees + gas,
      net_pnl: realized - fees - gas,
      closed_pairs: closes.length,
      winning_closes: wins,
      losing_closes: losses,
      win_rate_pct: closes.length > 0 ? (wins / closes.length) * 100 : 0,
      best_close_pnl: pnls.length ? Math.max.apply(null, pnls) : null,
      worst_close_pnl: pnls.length ? Math.min.apply(null, pnls) : null,
      open_lot_cost_basis: open_lots.reduce(function (s, l) { return s + l.cost_basis; }, 0),
    },
    per_asset: per_asset,
  };
}

function fmt(n, dp) {
  if (dp === undefined) dp = 4;
  const v = Number(n.toFixed(dp));
  return Object.is(v, -0) ? "0" : String(v);
}

function renderMarkdown(result) {
  const trades = result.trades, closes = result.closes, open_lots = result.open_lots;
  const unmatched_sells = result.unmatched_sells, summary = result.summary, per_asset = result.per_asset;
  const L = [];
  L.push(`# Trading Journal (generated ${new Date().toISOString()})`);
  L.push("");
  L.push(`${trades.length} trades · ${closes.length} closed lots · ${open_lots.length} open lots · ${unmatched_sells.length} unmatched sells`);
  L.push("");
  L.push("## Trades");
  L.push("");
  L.push("| # | id | side | asset | qty | price | quote | fee | gas USD | timestamp | venue |");
  L.push("|---|----|------|-------|-----|-------|-------|-----|---------|-----------|-------|");
  trades.forEach(function (t, i) {
    L.push(`| ${i + 1} | ${t.id} | ${t.side} | ${t.asset} | ${fmt(t.qty)} | ${fmt(t.price)} | ${t.quote_asset} | ${fmt(t.fee)} | ${fmt(t.gas_cost_usd)} | ${t.timestamp || "—"} | ${t.venue || "—"} |`);
  });
  L.push("");
  if (closes.length > 0) {
    L.push("## Closed lots (FIFO)");
    L.push("");
    L.push("| asset | sell | buy | qty | buy px | sell px | cost | proceeds | P&L | P&L % |");
    L.push("|-------|------|-----|-----|--------|---------|------|----------|-----|-------|");
    for (const c of closes) {
      L.push(`| ${c.asset} | ${c.sell_id} | ${c.buy_id} | ${fmt(c.qty)} | ${fmt(c.buy_price)} | ${fmt(c.sell_price)} | ${fmt(c.cost_basis)} | ${fmt(c.proceeds)} | ${fmt(c.pnl)} | ${fmt(c.pnl_pct, 2)}% |`);
    }
    L.push("");
  }
  if (open_lots.length > 0) {
    L.push("## Open lots (inventory, cost basis only — no live valuation)");
    L.push("");
    L.push("| asset | buy | qty | price | cost basis | since |");
    L.push("|-------|-----|-----|-------|------------|-------|");
    for (const l of open_lots) {
      L.push(`| ${l.asset} | ${l.buy_id} | ${fmt(l.qty)} | ${fmt(l.price)} | ${fmt(l.cost_basis)} | ${l.buy_timestamp || "—"} |`);
    }
    L.push("");
  }
  if (unmatched_sells.length > 0) {
    L.push("## Unmatched sells (no prior lot — excluded from realized P&L)");
    L.push("");
    L.push("| asset | sell | qty | price |");
    L.push("|-------|------|-----|-------|");
    for (const u of unmatched_sells) {
      L.push(`| ${u.asset} | ${u.sell_id} | ${fmt(u.qty)} | ${fmt(u.price)} |`);
    }
    L.push("");
  }
  L.push("## Summary");
  L.push("");
  L.push(`- Buys: ${summary.buys} (${fmt(summary.volume_quote_buys, 2)} quote volume)`);
  L.push(`- Sells: ${summary.sells} (${fmt(summary.volume_quote_sells, 2)} quote volume)`);
  L.push(`- Fees: ${fmt(summary.total_fees)} · Gas: ${fmt(summary.total_gas_usd)} USD`);
  L.push(`- Realized P&L (closed lots): ${fmt(summary.realized_pnl)}`);
  L.push(`- Net P&L (realized − fees − gas): ${fmt(summary.net_pnl)}`);
  L.push(`- Win rate: ${fmt(summary.win_rate_pct, 1)}% (${summary.winning_closes}W / ${summary.losing_closes}L of ${summary.closed_pairs} closes)`);
  L.push(`- Best close: ${summary.best_close_pnl === null ? "—" : fmt(summary.best_close_pnl)} · Worst close: ${summary.worst_close_pnl === null ? "—" : fmt(summary.worst_close_pnl)}`);
  L.push(`- Open inventory cost basis: ${fmt(summary.open_lot_cost_basis)}`);
  L.push("");
  L.push("## Per asset");
  L.push("");
  L.push("| asset | buys | sells | realized P&L | open qty | open cost basis |");
  L.push("|-------|------|-------|--------------|----------|-----------------|");
  for (const entry of Object.entries(per_asset)) {
    L.push(`| ${entry[0]} | ${entry[1].buys} | ${entry[1].sells} | ${fmt(entry[1].realized_pnl)} | ${fmt(entry[1].open_qty)} | ${fmt(entry[1].open_cost_basis)} |`);
  }
  L.push("");
  L.push("_Method: FIFO lot matching on your own submitted trade data. Unmatched sells are excluded from realized P&L (no invented cost basis). This report does not fetch live prices._");
  return L.join("\n");
}

/** Full pipeline: validate -> match -> summarize -> render. Throws (status=400) on invalid input. */
function generateJournal(rawTrades) {
  const normalized = normalizeTrades(rawTrades);
  if (normalized.errors.length > 0) {
    const e = new Error(
      `invalid trades: ${normalized.errors.slice(0, 5).map(function (x) { return `#${x.index} ${x.problem}`; }).join("; ")}${normalized.errors.length > 5 ? ` (+${normalized.errors.length - 5} more)` : ""}`,
    );
    e.status = 400;
    throw e;
  }
  const matched = matchFifo(normalized.trades);
  const built = buildJournal(normalized.trades, matched.closes, matched.open_lots);
  const result = {
    trade_count: normalized.trades.length,
    trades: normalized.trades,
    closes: matched.closes,
    open_lots: matched.open_lots,
    unmatched_sells: matched.unmatched_sells,
    summary: built.summary,
    per_asset: built.per_asset,
  };
  return Object.assign({ ok: true }, result, { journal_markdown: renderMarkdown(result) });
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
      res.end(JSON.stringify({ error: "method_not_allowed", hint: "POST only — send JSON body {trades:[…]}" }));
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
    const perMin = rateLimited(`tj:ip:${ip}`, 20, 60000);
    if (perMin) {
      jsonError(res, 429, { error: "rate_limited", retry_after_seconds: perMin }, perMin);
      return;
    }
    const globalHour = rateLimited("tj:global", 120, 3600000);
    if (globalHour) {
      jsonError(res, 503, { error: "capacity", retry_after_seconds: globalHour }, globalHour);
      return;
    }

    /* -------- 3. generate (pure, deterministic; 400 on invalid input — NEVER charged) -------- */
    const started = Date.now();
    let result;
    try {
      result = generateJournal(body.trades);
    } catch (e) {
      jsonError(res, e && e.status === 400 ? 400 : 500, {
        error: e && e.status === 400 ? "invalid_trades" : "generation_failed",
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

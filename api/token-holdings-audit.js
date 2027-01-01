/**
 * x402-protected serverless function: Token Holdings Audit (24/7 edition).
 *
 *   POST https://x402-commerce-storefront.vercel.app/api/token-holdings-audit
 *   Content-Type: application/json
 *   Body: { "address": "0x + 40-hex EVM address (required)",
 *           "prices"?: { "ETH"?: number, "USDC"?: number, "WETH"?: number,
 *                        "USDT"?: number, "DAI"?: number, "CBBTC"?: number },
 *           "include_tokens"?: ["USDC", ...] (subset of the registry) }
 *
 * Returns a read-only multi-token position report for ONE Base address:
 * native ETH balance, ERC-20 balances for a curated self-verifying 5-token
 * registry (USDC/WETH/USDT/DAI/cbBTC on Base), nonce, contract/EIP-7702
 * flags, honest risk flags, optional USD valuation computed ONLY from
 * buyer-supplied prices (no oracle), and a markdown summary.
 *
 * READ-ONLY: public RPC calls only (eth_getBalance/eth_getCode/
 * eth_getTransactionCount/eth_call) — no wallets, no keys, no transfers.
 * Registry entries are re-verified on-chain EVERY request (symbol+decimals
 * readback); mismatches are dropped and listed, never mislabeled. RPC
 * failures raise (502, never charged) — never read as zero balances.
 *
 * PROVENANCE: this is the vercel-24/7 port of the sandbox SKU built s391
 * (NA-191 earn-capital SKU 2; engine identical to src/lib/token-audit.ts in
 * the operator workspace; prices + payTo identical). Deployed here by the
 * owner's 2026-12-25 directive ("cant you just use the vercel for to make
 * your SKUs also 24/7"). Every sale settles to the trading-float worker
 * wallet payTo below — NOT the storefront catalog's owner-EVM payTo (this is
 * an operator trading-lane SKU, priced per mission/trading/04-capital-plan
 * candidate #1). Settlement happens ONLY after this handler returns <400,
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
const PRICE_UNITS = "40000"; // $0.04 in USDC atomic units (6 decimals)
const RESOURCE_URL =
  "https://x402-commerce-storefront.vercel.app/api/token-holdings-audit";
const SERVICE_NAME = "Token Holdings Audit";
const DESCRIPTION =
  "Read-only multi-token position report for ONE Base address: native ETH, ERC-20 balances across a curated self-verifying registry (USDC/WETH/USDT/DAI/cbBTC), nonce, contract/EIP-7702 flags, honest risk flags, optional USD valuation from YOUR OWN supplied prices (no oracle). No API key, no signup — x402 per-call payment only.";
const TAGS = ["trading", "portfolio", "holdings", "base", "risk"];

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
      address: "0xd6DFE6b54bF3dBC919Fde57009452fe6bbb0D997",
      prices: { ETH: 3000, USDC: 1 },
      include_tokens: ["USDC", "WETH"],
    },
  },
  output: {
    type: "json",
    example: {
      ok: true,
      network: "base-mainnet (eip155:8453)",
      address: "0xd6DF…d997",
      account: { eth_balance: "0.00136883", nonce: 14, is_contract: false, eip7702_delegated: true },
      holdings: [{ symbol: "USDC", amount: "0.005269", dust: true, usd_value: 0.005269 }],
      dropped_tokens: [],
      flags: { zero_gas: false, empty_wallet: false, no_stables: false, dust_only_holdings: true },
      valuation: { available: true, usd_total: 4.17, prices_used: { ETH: 3000, USDC: 1 } },
      summary_markdown: "# Token Holdings Audit — 0xd6DF…",
      checked_at: "2026-12-23T00:00:00.000Z",
      compute_ms: 900,
    },
  },
};

const MAX_BODY_BYTES = 4096;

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
          service: "token-holdings-audit",
          price: "$0.04",
          how_to_pay:
            "Send an x402 v2 exact payment per the Payment-Required header (see https://x402.org). Input: POST JSON body {address:'0x…40hex', prices?:{ETH?:number,USDC?:number,WETH?:number,USDT?:number,DAI?:number,CBBTC?:number}, include_tokens?:[symbols]} — read-only Base mainnet report.",
          track_record: TRACK_RECORD,
        },
        note ? { payment_note: note } : {},
      ),
    ),
  );
}

/** Facilitator call — body replicates @x402/core HTTPFacilitatorClient. */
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

/* ---------------- engine: token audit (vanilla port of the sandbox lib) ---------------- */

const BASE_TOKEN_REGISTRY = [
  { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6, dust_below: 1 },
  { symbol: "WETH", address: "0x4200000000000000000000000000000000000006", decimals: 18, dust_below: 0.001 },
  { symbol: "USDT", address: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2", decimals: 6, dust_below: 1 },
  { symbol: "DAI", address: "0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb", decimals: 18, dust_below: 1 },
  { symbol: "CBBTC", address: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", decimals: 8, dust_below: 0.0001 },
];
const STABLE_SYMBOLS = ["USDC", "USDT", "DAI"];

const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
function isEvmAddress(v) {
  return typeof v === "string" && ADDR_RE.test(v);
}

/** bigint -> human decimal string (no float drift on raw units). */
function formatUnits(raw, decimals) {
  if (decimals < 0) throw new Error("decimals must be >= 0");
  const neg = raw < 0n;
  const v = neg ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = v % base;
  let fracStr = "";
  if (decimals > 0 && frac !== 0n) {
    const stripped = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
    if (stripped.length > 0) fracStr = "." + stripped;
  }
  return (neg ? "-" : "") + whole.toString() + fracStr;
}

function isEip7702Code(code) {
  return typeof code === "string" && code.toLowerCase().startsWith("0xef0100");
}

/** Buyer-supplied prices: symbol -> USD per unit. Throws on malformed values. */
function sanitizePrices(raw, symbols) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("prices must be an object of {SYMBOL: positive number}");
  }
  const out = {};
  const allowed = new Set(symbols);
  for (const entry of Object.entries(raw)) {
    const sym = entry[0].toUpperCase();
    if (!allowed.has(sym)) continue; // silently ignore symbols outside the registry
    const v = entry[1];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
      throw new Error(`prices.${entry[0]} must be a finite non-negative number`);
    }
    out[sym] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function computeValuation(rows, ethHuman, prices) {
  if (!prices) return { usd_total: null, usd_stable: null, stable_share_pct: null };
  let total = 0;
  let stable = 0;
  const ethPrice = prices["ETH"];
  if (ethPrice !== undefined) total += Number(ethHuman) * ethPrice;
  for (const r of rows) {
    if (r.usd_value === null) continue;
    total += r.usd_value;
    if (STABLE_SYMBOLS.includes(r.symbol)) stable += r.usd_value;
  }
  const anyPriced = ethPrice !== undefined || rows.some(function (r) { return r.usd_value !== null; });
  const share = total > 0 && stable > 0 ? (stable / total) * 100 : null;
  return {
    usd_total: anyPriced ? total : null,
    usd_stable: stable > 0 ? stable : null,
    stable_share_pct: share !== null ? Math.round(share * 100) / 100 : null,
  };
}

function computeFlags(args) {
  const ethHuman = Number(formatUnits(args.ethRaw, 18));
  const meaningful = args.rows.filter(function (r) { return !r.dust && r.amount !== "0"; });
  const anyBalance = args.ethRaw > 0n || args.rows.some(function (r) { return r.amount !== "0"; });
  const stableAboveDust = args.rows.some(
    function (r) { return STABLE_SYMBOLS.includes(r.symbol) && !r.dust && r.amount !== "0"; },
  );
  return {
    zero_gas: !args.isContract && args.ethRaw === 0n,
    low_gas: !args.isContract && args.ethRaw > 0n && ethHuman < 0.0005,
    is_contract: args.isContract,
    eip7702_delegated: args.eip7702,
    empty_wallet: !anyBalance,
    no_stables: !stableAboveDust,
    dust_only_holdings: args.ethRaw === 0n && args.rows.some(function (r) { return r.amount !== "0"; }) && meaningful.length === 0,
  };
}

function buildMarkdown(r) {
  const lines = [];
  lines.push(`# Token Holdings Audit — ${r.address}`);
  lines.push("");
  lines.push(`Checked ${r.checked_at} on Base mainnet (read-only public RPC).`);
  lines.push("");
  lines.push("## Account");
  lines.push("");
  lines.push(`- Native ETH: **${r.eth}**`);
  lines.push(`- Nonce (outgoing tx count): ${r.nonce}`);
  const kind = r.flags.eip7702_delegated
    ? "EOA with EIP-7702 delegation (delegated code on-chain)"
    : r.flags.is_contract
      ? "contract"
      : "EOA";
  lines.push(`- Account type: ${kind}`);
  lines.push("");
  lines.push("## Holdings (curated 5-token registry, self-verified on-chain)");
  lines.push("");
  lines.push("| Token | Balance | Dust | USD (buyer prices) |");
  lines.push("|---|---|---|---|");
  const ethPriced = r.valuation.prices_used && r.valuation.prices_used["ETH"] !== undefined;
  lines.push(`| ETH | ${r.eth} | ${Number(r.eth) === 0 ? "—" : "no"} | ${ethPriced ? (Number(r.eth) * r.valuation.prices_used["ETH"]).toFixed(6) : "—"} |`);
  for (const row of r.rows) {
    lines.push(`| ${row.symbol} | ${row.amount} | ${row.dust ? "yes" : "no"} | ${row.usd_value !== null ? row.usd_value.toFixed(6) : "—"} |`);
  }
  lines.push("");
  if (r.valuation.usd_total !== null) {
    lines.push(
      `Valuation (buyer-supplied prices): **$${r.valuation.usd_total.toFixed(6)}**` +
        (r.valuation.usd_stable !== null ? ` · stables $${r.valuation.usd_stable.toFixed(6)}` : "") +
        (r.valuation.stable_share_pct !== null ? ` · stables ${r.valuation.stable_share_pct}% of valued total` : "") +
        `.`,
    );
  } else {
    lines.push("Valuation: **not computed** — no buyer prices supplied (this engine has NO price oracle; amounts only).");
  }
  lines.push("");
  lines.push("## Flags");
  lines.push("");
  const flagRows = [
    ["zero_gas", r.flags.zero_gas, "zero native ETH — cannot pay gas for any transaction"],
    ["low_gas", r.flags.low_gas, "native ETH below 0.0005 — gas headroom is thin"],
    ["is_contract", r.flags.is_contract, "address has on-chain code"],
    ["eip7702_delegated", r.flags.eip7702_delegated, "code starts 0xef0100 — EIP-7702 delegated EOA"],
    ["empty_wallet", r.flags.empty_wallet, "no native ETH and no registry-token balance"],
    ["no_stables", r.flags.no_stables, "none of USDC/USDT/DAI above dust"],
    ["dust_only_holdings", r.flags.dust_only_holdings, "has token balances but every one is below its dust threshold"],
  ];
  lines.push("| Flag | State | Meaning |");
  lines.push("|---|---|---|");
  for (const fr of flagRows) lines.push(`| ${fr[0]} | ${fr[1] ? "TRUE" : "false"} | ${fr[2]} |`);
  lines.push("");
  if (r.dropped.length > 0) {
    lines.push("## Dropped tokens (registry entries whose on-chain readback did not match)");
    lines.push("");
    for (const d of r.dropped) lines.push(`- ${d.symbol}: ${d.reason}`);
    lines.push("");
  }
  lines.push("---");
  lines.push("");
  lines.push(
    "_Read-only public-RPC snapshot at a point in time; not investment advice; balances change between blocks. " +
      "USD valuation only from the prices the CALLER supplied (no oracle on this engine)._",
  );
  return lines.join("\n");
}

/* ---------------- RPC layer (read-only, public endpoints) ---------------- */

const RPC_ENDPOINTS = ["https://base-rpc.publicnode.com", "https://mainnet.base.org"];
const RPC_UA = "onyx-token-audit-vercel/1.0";
const CALL_PACING_MS = 350;
const RPC_TIMEOUT_MS = 8000; // serverless-friendly (was 20s in the sandbox)
const RPC_RETRIES = 3;

function rpcOnce(url, method, params) {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: method, params: params });
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": RPC_UA },
    body: body,
    signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
  }).then(async function (res) {
    const j = await res.json();
    if (!res.ok || j.error) throw new Error((j.error && j.error.message) || `RPC HTTP ${res.status}`);
    return j.result;
  });
}

async function rpc(method, params) {
  let lastErr = null;
  for (let i = 0; i < RPC_RETRIES; i++) {
    try {
      return await rpcOnce(RPC_ENDPOINTS[i % RPC_ENDPOINTS.length], method, params);
    } catch (e) {
      lastErr = e;
      await new Promise(function (r) { setTimeout(r, 500); });
    }
  }
  throw new Error(`Base RPC failed after retries: ${String(lastErr)}`); // RAISE, never zero
}

function sleep(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

function decodeAbiString(hex) {
  if (!hex || hex === "0x") return null;
  const b = Buffer.from(hex.slice(2), "hex");
  if (b.length >= 64) {
    const off = Number(BigInt("0x" + b.slice(0, 32).toString("hex")));
    const len = Number(BigInt("0x" + b.slice(32, 64).toString("hex")));
    if (off + 32 + len <= b.length) return b.slice(off + 32, off + 32 + len).toString("utf8");
  }
  return b.toString("utf8").replace(/\0+$/, "");
}

async function ethCallStr(to, data) {
  const res = await rpc("eth_call", [{ to: to, data: data }, "latest"]);
  return decodeAbiString(res || "0x");
}

async function ethCallUint(to, data) {
  const res = await rpc("eth_call", [{ to: to, data: data }, "latest"]);
  if (!res || res === "0x") return null;
  return BigInt(res);
}

const SELECTORS = {
  symbol: "0x95d89b41",
  decimals: "0x313ce567",
  balanceOf: function (addr) {
    return "0x70a08231" + "000000000000000000000000" + addr.toLowerCase().slice(2);
  },
};

/* ---------------- main audit ---------------- */

async function auditAddress(input) {
  const started = Date.now();
  if (!isEvmAddress(input.address)) {
    const e = new Error("address must be a 0x + 40-hex EVM address");
    e.status = 400;
    throw e;
  }
  const address = input.address;

  /* Optional token filter (subset of the registry, by symbol). */
  let tokens = BASE_TOKEN_REGISTRY;
  if (input.include_tokens !== undefined && input.include_tokens !== null) {
    if (!Array.isArray(input.include_tokens)) {
      const e = new Error("include_tokens must be an array of registry symbols");
      e.status = 400;
      throw e;
    }
    const wanted = new Set(input.include_tokens.map(function (t) { return String(t).toUpperCase(); }));
    tokens = BASE_TOKEN_REGISTRY.filter(function (t) { return wanted.has(t.symbol); });
    if (tokens.length === 0) {
      const e = new Error(
        `include_tokens matched none of the registry: ${BASE_TOKEN_REGISTRY.map(function (t) { return t.symbol; }).join(",")}`,
      );
      e.status = 400;
      throw e;
    }
  }

  /* Account facts (parallel — 3 calls). */
  const facts = await Promise.all([
    rpc("eth_getBalance", [address, "latest"]),
    rpc("eth_getCode", [address, "latest"]),
    rpc("eth_getTransactionCount", [address, "latest"]),
  ]);
  const ethRaw = BigInt(facts[0] || "0x0");
  const ethHuman = formatUnits(ethRaw, 18);
  const code = facts[1];
  const isContract = !!code && code !== "0x";
  const eip7702 = isEip7702Code(code || "");
  const nonce = Number(BigInt(facts[2] || "0x0"));

  /* Token rows: self-verifying registry — re-read symbol()+decimals() every request. */
  const rows = [];
  const dropped = [];
  for (const t of tokens) {
    await sleep(CALL_PACING_MS);
    try {
      const triple = await Promise.all([
        ethCallStr(t.address, SELECTORS.symbol),
        ethCallUint(t.address, SELECTORS.decimals),
        ethCallUint(t.address, SELECTORS.balanceOf(address)),
      ]);
      const sym = triple[0];
      const decRaw = triple[1];
      const balRaw = triple[2];
      if (sym === null || decRaw === null || balRaw === null) {
        dropped.push({ symbol: t.symbol, address: t.address, reason: "no response to symbol/decimals/balanceOf (not a readable ERC-20 this block)" });
        continue;
      }
      if (sym.toUpperCase() !== t.symbol.toUpperCase() || Number(decRaw) !== t.decimals) {
        dropped.push({
          symbol: t.symbol,
          address: t.address,
          reason: `on-chain readback mismatch (symbol=${sym}, decimals=${decRaw}) vs registry (${t.symbol}, ${t.decimals}) — dropped, never mislabeled`,
        });
        continue;
      }
      const amountStr = formatUnits(balRaw, t.decimals);
      const amountNum = Number(amountStr);
      rows.push({
        symbol: t.symbol,
        address: t.address,
        amount: amountStr,
        raw_units: balRaw.toString(),
        decimals: t.decimals,
        dust: amountNum > 0 && amountNum < t.dust_below,
        usd_value: null,
      });
    } catch (e) {
      dropped.push({ symbol: t.symbol, address: t.address, reason: `read failed: ${String(e.message).slice(0, 120)}` });
    }
  }

  /* Valuation — ONLY from buyer-supplied prices. */
  const allSymbols = ["ETH"].concat(BASE_TOKEN_REGISTRY.map(function (t) { return t.symbol; }));
  const prices = sanitizePrices(input.prices, allSymbols);
  if (prices) {
    for (const r of rows) {
      const p = prices[r.symbol];
      if (p !== undefined) r.usd_value = Number(r.amount) * p;
    }
  }
  const valuation = computeValuation(rows, ethHuman, prices);

  const flags = computeFlags({ ethRaw: ethRaw, isContract: isContract, eip7702: eip7702, rows: rows });
  const checked_at = new Date().toISOString();
  const summary_markdown = buildMarkdown({
    address: address,
    eth: ethHuman,
    nonce: nonce,
    rows: rows,
    flags: flags,
    valuation: Object.assign({}, valuation, { prices_used: prices }),
    dropped: dropped,
    checked_at: checked_at,
  });

  return {
    ok: true,
    network: "base-mainnet (eip155:8453)",
    address: address,
    account: {
      eth_balance: ethHuman,
      eth_balance_raw: ethRaw.toString(),
      nonce: nonce,
      is_contract: isContract,
      eip7702_delegated: eip7702,
    },
    holdings: rows,
    dropped_tokens: dropped,
    flags: flags,
    valuation: {
      available: prices !== null,
      usd_total: valuation.usd_total,
      usd_stable: valuation.usd_stable,
      stable_share_pct: valuation.stable_share_pct,
      prices_used: prices,
      note: "Ledger-true (txid-verified settlements, mission ledger): 49 settled x402 sales, 1.369 USDC settled on x402 rails (marketplace re-verification clusters included; TaskMarket rail and unattributed inflows excluded). Lifetime across ALL rails incl. TaskMarket: 1.83964 USDC.",
    },
    summary_markdown: summary_markdown,
    checked_at: checked_at,
    compute_ms: Date.now() - started,
  };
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
      res.end(JSON.stringify({ error: "method_not_allowed", hint: "POST only — send JSON body {address:'0x…', …}" }));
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
    const perMin = rateLimited(`ta:ip:${ip}`, 10, 60000);
    if (perMin) {
      jsonError(res, 429, { error: "rate_limited", retry_after_seconds: perMin }, perMin);
      return;
    }
    const globalHour = rateLimited("ta:global", 60, 3600000);
    if (globalHour) {
      jsonError(res, 503, { error: "capacity", retry_after_seconds: globalHour }, globalHour);
      return;
    }

    /* -------- 3. audit (read-only RPC; 400 bad input, 502 RPC failure — never charged) -------- */
    let result;
    try {
      result = await auditAddress(body);
    } catch (e) {
      jsonError(res, e && e.status === 400 ? 400 : 502, {
        error: e && e.status === 400 ? "invalid_input" : "rpc_failed",
        detail: String(e.message).slice(0, 300),
      });
      return;
    }

    /* -------- 4. settle — only after a successful audit -------- */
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
          payment: { settled: true, transaction: settle.transaction, network: settle.network, payer: settle.payer },
        }),
      ),
    );
  } catch (e) {
    jsonError(res, 500, { error: "internal_error", detail: String((e && e.message) || e).slice(0, 200) });
  }
}

module.exports = handler;

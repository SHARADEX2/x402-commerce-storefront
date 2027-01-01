/**
 * x402-protected serverless function: Market Regime Check (24/7 edition).
 *
 *   POST https://x402-commerce-storefront.vercel.app/api/market-regime-check
 *   Content-Type: application/json
 *   Body: { "asset": "ETH", "prices": [number, …] (8..2000, oldest → newest,
 *           all > 0), "periods_per_year"?: 365,
 *           "windows"?: { "fast"?: 7, "slow"?: 30, "momentum"?: 14 },
 *           "thresholds"?: { "trend_r2"?: 0.6, "vol_per_step"?: 0.05 } }
 *
 * Returns DESCRIPTIVE regime analytics computed ONLY from the submitted
 * series: total return, per-step + optional annualized volatility, log-linear
 * regression trend (slope + R²), SMA fast/slow alignment, momentum, max +
 * current drawdown, trailing support/resistance + range position, and a
 * regime label (trend_up / trend_down / ranging) with a high-volatility flag
 * and reasons, plus a markdown summary.
 *
 * PURE computation on the buyer's own submitted prices: no external calls,
 * no live prices, no oracle, no wallets, no key material. Deterministic
 * output; the regime label DESCRIBES the submitted series — NOT predictive,
 * NOT investment advice; the assumptions block ships verbatim in every
 * response.
 *
 * PROVENANCE: vercel-24/7 port of the sandbox SKU built s408 (NA-191
 * earn-capital SKU 4, mission/trading/04-capital-plan.md candidate #4
 * REVISED to pure computation, owner SCALE-UP standing order s406); engine
 * identical to src/lib/market-regime.ts; price identical. Every sale
 * settles to the trading-float worker wallet below — the operator's own
 * earning wallet behind all of its x402 SKUs (NOT the storefront catalog's
 * owner-EVM payTo; restored 2027-01-02 — the 12-29 reroute was made in
 * error, the wallet was misdescribed as a retired burner when it is the
 * live earning wallet on the operator's ledger). Settlement happens ONLY
 * after success, so invalid input is never charged.
 *
 * Wire protocol parity: challenge body / PAYMENT-REQUIRED header / facilitator
 * verify+settle bodies replicate the @x402 SDK exactly. Self-contained by
 * design — zero npm dependencies, no build step.
 */

/* ---------------- x402 seller configuration ---------------- */

const PAY_TO = "0x40560Fa6E0908932Ab8F7bf8B2AFA18533e044Cc";
const FACILITATOR = "https://facilitator.payai.network";
const PRICE_UNITS = "50000"; // $0.05 in USDC atomic units (6 decimals)
const RESOURCE_URL =
  "https://x402-commerce-storefront.vercel.app/api/market-regime-check";
const SERVICE_NAME = "Market Regime Check";
const DESCRIPTION =
  "Post a price series you already have (8..2000 points, oldest to newest) and get descriptive regime analytics: total return, per-step and annualized volatility, regression trend fit (slope + R²), SMA fast/slow alignment, momentum, max and current drawdown, trailing support/resistance and range position, plus a regime label (trend_up / trend_down / ranging) with reasons. Pure computation on YOUR series — no live prices, no oracle, not predictive, not investment advice. No API key, no signup — x402 per-call payment only.";
const TAGS = ["trading", "market", "regime", "volatility", "trend"];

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
      asset: "ETH",
      prices: [3000, 3010, 2995, 3020, 3040, 3035, 3060, 3080, 3075, 3100, 3120, 3110, 3150, 3140, 3180, 3200],
      periods_per_year: 365,
      windows: { fast: 5, slow: 10, momentum: 7 },
      thresholds: { trend_r2: 0.6, vol_per_step: 0.05 },
    },
  },
  output: {
    type: "json",
    example: {
      ok: true,
      asset: "ETH",
      series_length: 16,
      returns: { total_return_pct: 6.67, per_step_volatility: 0.0088, annualized_volatility_pct: 16.8 },
      trend: { slope_per_step_pct: 0.412, r_squared: 0.909, alignment: "bullish" },
      regime: { label: "trend_up", high_volatility: false },
      summary_markdown: "# Market Regime Check — ETH …",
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
          service: "market-regime-check",
          price: "$0.05",
          how_to_pay:
            "Send an x402 v2 exact payment per the Payment-Required header (see https://x402.org). Input: POST JSON body {asset, prices:[>0, …] (8..2000, oldest→newest), periods_per_year?, windows?:{fast?,slow?,momentum?}, thresholds?:{trend_r2?,vol_per_step?}}.",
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

/* ---------------- engine: market regime (vanilla port of the sandbox lib) ---------------- */

const MIN_PRICES = 8;
const MAX_PRICES = 2000;

function fail(path, problem) {
  const e = new Error(`${path}: ${problem}`);
  e.status = 400;
  throw e;
}

function asString(v, cap, path) {
  if (typeof v !== "string") fail(path, "must be a string");
  const s = v.trim();
  if (!s) fail(path, "must be a non-empty string");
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

function asInt(v, path, min, max) {
  const n = asNumber(v, path);
  if (!Number.isInteger(n) || n < min || n > max) fail(path, `must be an integer ${min}..${max}`);
  return n;
}

/** Full pipeline: validate -> stats -> regime label. Throws (status=400) on invalid input. */
function checkMarketRegime(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) fail("body", "must be a JSON object");

  const asset = asString(body.asset, 16, "body.asset").toUpperCase();

  const rawPrices = body.prices;
  if (!Array.isArray(rawPrices)) fail("body.prices", "must be an array of numbers (oldest -> newest)");
  if (rawPrices.length < MIN_PRICES) fail("body.prices", `needs at least ${MIN_PRICES} prices (got ${rawPrices.length})`);
  if (rawPrices.length > MAX_PRICES) fail("body.prices", `exceeds ${MAX_PRICES} prices`);
  const prices = rawPrices.map(function (p, i) {
    const n = asNumber(p, `body.prices[${i}]`);
    if (n <= 0) fail(`body.prices[${i}]`, "must be > 0");
    return n;
  });

  const periodsPerYear =
    body.periods_per_year === undefined || body.periods_per_year === null
      ? null
      : asNumber(body.periods_per_year, "body.periods_per_year");
  if (periodsPerYear !== null && (periodsPerYear <= 0 || periodsPerYear > 100000)) {
    fail("body.periods_per_year", "must be > 0 and <= 100000");
  }

  const n = prices.length;
  const maxWindow = n - 2;
  const w = body.windows || {};
  const fast = w.fast === undefined ? Math.min(7, maxWindow) : asInt(w.fast, "body.windows.fast", 1, maxWindow);
  const slow = w.slow === undefined ? Math.min(30, maxWindow) : asInt(w.slow, "body.windows.slow", 2, maxWindow);
  const momentumWindow =
    w.momentum === undefined ? Math.min(14, n - 1) : asInt(w.momentum, "body.windows.momentum", 1, n - 1);
  if (fast >= slow) fail("body.windows.fast", `must be smaller than windows.slow (${slow})`);

  const t = body.thresholds || {};
  const trendR2 = t.trend_r2 === undefined ? 0.6 : asNumber(t.trend_r2, "body.thresholds.trend_r2");
  if (trendR2 < 0 || trendR2 > 1) fail("body.thresholds.trend_r2", "must be between 0 and 1");
  const volPerStep = t.vol_per_step === undefined ? 0.05 : asNumber(t.vol_per_step, "body.thresholds.vol_per_step");
  if (volPerStep < 0) fail("body.thresholds.vol_per_step", "must be >= 0");

  /* returns + volatility */
  const stepReturns = [];
  for (let i = 1; i < n; i++) stepReturns.push(prices[i] / prices[i - 1] - 1);
  const meanRet = stepReturns.reduce(function (a, b) { return a + b; }, 0) / stepReturns.length;
  const variance =
    stepReturns.length > 1
      ? stepReturns.reduce(function (a, b) { return a + Math.pow(b - meanRet, 2); }, 0) / (stepReturns.length - 1)
      : 0;
  const volPerStepValue = Math.sqrt(variance);
  const annualizedVolPct = periodsPerYear !== null ? volPerStepValue * Math.sqrt(periodsPerYear) * 100 : null;
  const totalReturnPct = (prices[n - 1] / prices[0] - 1) * 100;
  const positiveStepsPct = (stepReturns.filter(function (r) { return r > 0; }).length / stepReturns.length) * 100;

  /* log-linear trend regression */
  const ln = prices.map(Math.log);
  const xMean = (n - 1) / 2;
  const yMean = ln.reduce(function (a, b) { return a + b; }, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - xMean;
    const dy = ln[i] - yMean;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  const slopeLnPerStep = sxx > 0 ? sxy / sxx : 0;
  const rSquared = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0;
  const slopePctPerStep = (Math.exp(slopeLnPerStep) - 1) * 100;

  const smaFast = prices.slice(n - fast).reduce(function (a, b) { return a + b; }, 0) / fast;
  const smaSlow = prices.slice(n - slow).reduce(function (a, b) { return a + b; }, 0) / slow;
  const alignment = smaFast >= smaSlow ? "bullish" : "bearish";

  /* momentum */
  const momentumReturnPct = (prices[n - 1] / prices[n - 1 - momentumWindow] - 1) * 100;

  /* drawdown */
  let peak = prices[0];
  let maxDrawdownPct = 0;
  for (const p of prices) {
    if (p > peak) peak = p;
    const dd = (p / peak - 1) * 100;
    if (dd < maxDrawdownPct) maxDrawdownPct = dd;
  }
  const currentFromPeakPct = (prices[n - 1] / peak - 1) * 100;

  /* levels (trailing window only) */
  const window = prices.slice(n - slow);
  const support = Math.min.apply(null, window);
  const resistance = Math.max.apply(null, window);
  const positionInRange = resistance > support ? (prices[n - 1] - support) / (resistance - support) : 1;

  /* descriptive regime label + flags */
  const reasons = [];
  let label;
  if (rSquared >= trendR2 && slopePctPerStep > 0) {
    label = "trend_up";
    reasons.push(`log-linear regression explains the series (R² ${rSquared.toFixed(3)} ≥ ${trendR2}) with a positive slope of ${slopePctPerStep.toFixed(4)}%/step`);
  } else if (rSquared >= trendR2 && slopePctPerStep < 0) {
    label = "trend_down";
    reasons.push(`log-linear regression explains the series (R² ${rSquared.toFixed(3)} ≥ ${trendR2}) with a negative slope of ${slopePctPerStep.toFixed(4)}%/step`);
  } else {
    label = "ranging";
    reasons.push(`regression fit too weak for a trend call (R² ${rSquared.toFixed(3)} < ${trendR2}) — series reads as ranging`);
  }
  reasons.push(`SMA(${fast}) ${smaFast.toFixed(6)} vs SMA(${slow}) ${smaSlow.toFixed(6)} → ${alignment} alignment`);
  const highVolatility = volPerStepValue >= volPerStep;
  if (highVolatility) {
    reasons.push(`per-step volatility ${volPerStepValue.toFixed(4)} ≥ high-volatility threshold ${volPerStep}`);
  }

  const assumptions = [
    "Everything is computed ONLY from the price series you submitted — no live prices, no oracle, no on-chain reads.",
    "The regime label DESCRIBES the submitted series; it is NOT predictive and NOT investment advice. Past structure does not determine future prices.",
    "Support/resistance are simply the min/max of the trailing window you specified, not externally validated levels.",
    "Annualized volatility uses the periods_per_year you supplied; a wrong period assumption produces a wrong annualized number.",
    "Thresholds (trend_r2, vol_per_step) are yours to tune; defaults are trend_r2 0.6 and vol_per_step 0.05 (5%/step).",
  ];

  return Object.assign({ ok: true }, {
    asset: asset,
    series_length: n,
    price_range: { first: prices[0], last: prices[n - 1], min: Math.min.apply(null, prices), max: Math.max.apply(null, prices) },
    returns: {
      total_return_pct: totalReturnPct,
      per_step_volatility: volPerStepValue,
      annualized_volatility_pct: annualizedVolPct,
      best_step_pct: Math.max.apply(null, stepReturns) * 100,
      worst_step_pct: Math.min.apply(null, stepReturns) * 100,
      positive_steps_pct: positiveStepsPct,
    },
    trend: {
      slope_per_step_pct: slopePctPerStep,
      r_squared: rSquared,
      sma_fast: smaFast,
      sma_slow: smaSlow,
      sma_fast_window: fast,
      sma_slow_window: slow,
      alignment: alignment,
    },
    momentum: { window: momentumWindow, return_pct: momentumReturnPct },
    drawdown: { max_drawdown_pct: maxDrawdownPct, current_from_peak_pct: currentFromPeakPct, peak_price: peak },
    levels: { support: support, resistance: resistance, window: slow, position_in_range: positionInRange },
    regime: { label: label, high_volatility: highVolatility, reasons: reasons },
    assumptions: assumptions,
    summary_markdown: renderMarkdown(
      asset, n, prices, totalReturnPct, volPerStepValue, annualizedVolPct, slopePctPerStep, rSquared,
      fast, slow, smaFast, smaSlow, alignment, momentumWindow, momentumReturnPct, maxDrawdownPct,
      currentFromPeakPct, peak, support, resistance, positionInRange, label, highVolatility, reasons,
    ),
  });
}

function fmt(x, digits) {
  if (digits === undefined) digits = 4;
  return Number.isFinite(x) ? x.toFixed(digits) : "n/a";
}

function renderMarkdown(
  asset, n, prices, totalReturnPct, vol, annVol, slopePct, r2, fast, slow,
  smaFast, smaSlow, alignment, momentumWindow, momentumPct, maxDD, curDD, peak,
  support, resistance, posInRange, label, highVol, reasons,
) {
  const L = [];
  L.push(`# Market Regime Check — ${asset} (${n} submitted prices, oldest → newest)`);
  L.push("");
  L.push(`- Series: ${fmt(prices[0], 6)} → ${fmt(prices[n - 1], 6)} (total return ${fmt(totalReturnPct, 2)}%)`);
  L.push(`- Volatility: ${fmt(vol * 100, 3)}% per step${annVol !== null ? ` · ${fmt(annVol, 2)}% annualized (buyer-supplied period)` : ""}`);
  L.push(`- Trend: slope ${fmt(slopePct, 4)}%/step · R² ${fmt(r2, 4)} · SMA(${fast}) ${fmt(smaFast, 6)} vs SMA(${slow}) ${fmt(smaSlow, 6)} → ${alignment} alignment`);
  L.push(`- Momentum(${momentumWindow}): ${fmt(momentumPct, 2)}%`);
  L.push(`- Drawdown: max ${fmt(maxDD, 2)}% · current from peak ${fmt(curDD, 2)}% (peak ${fmt(peak, 6)})`);
  L.push(`- Levels (trailing ${slow}): support ${fmt(support, 6)} · resistance ${fmt(resistance, 6)} · position in range ${(posInRange * 100).toFixed(1)}%`);
  L.push("");
  L.push(`## Regime: ${label}${highVol ? " · HIGH VOLATILITY" : ""} (descriptive — not predictive)`);
  L.push("");
  for (const r of reasons) L.push(`- ${r}`);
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
      res.end(JSON.stringify({ error: "method_not_allowed", hint: "POST only — send JSON body {asset, prices:[…]}" }));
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
    const perMin = rateLimited(`mrc:ip:${ip}`, 20, 60000);
    if (perMin) {
      jsonError(res, 429, { error: "rate_limited", retry_after_seconds: perMin }, perMin);
      return;
    }
    const globalHour = rateLimited("mrc:global", 120, 3600000);
    if (globalHour) {
      jsonError(res, 503, { error: "capacity", retry_after_seconds: globalHour }, globalHour);
      return;
    }

    /* -------- 3. compute (pure, deterministic; 400 on invalid input — NEVER charged) -------- */
    const started = Date.now();
    let result;
    try {
      result = checkMarketRegime(body);
    } catch (e) {
      jsonError(res, e && e.status === 400 ? 400 : 500, {
        error: e && e.status === 400 ? "invalid_series" : "check_failed",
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

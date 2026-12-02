/**
 * Black-Scholes option pricing and Greeks computation.
 *
 * Implements the Black-Scholes-Merton model for European options:
 * - Call/Put pricing
 * - First-order Greeks: delta, gamma, theta, vega, rho
 * - Cumulative normal distribution via rational approximation
 */

/** Standard normal CDF (Abramowitz & Stegun approximation, |error| < 7.5e-8) */
function normCdf(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * x);
  const y =
    1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return 0.5 * (1.0 + sign * y);
}

/** Standard normal PDF */
function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export interface OptionInputs {
  S: number; // Spot price
  K: number; // Strike price
  T: number; // Time to expiry (years)
  r: number; // Risk-free rate (decimal, e.g. 0.05)
  sigma: number; // Volatility (decimal, e.g. 0.20)
}

export interface PricingResult {
  callPrice: number;
  putPrice: number;
  d1: number;
  d2: number;
}

export interface Greeks {
  delta: number;
  gamma: number;
  theta: number; // per calendar day
  vega: number; // per 1% vol move
  rho: number; // per 1% rate move
}

function computeD1D2(inputs: OptionInputs): { d1: number; d2: number } {
  const { S, K, T, r, sigma } = inputs;
  const d1 =
    (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  return { d1, d2 };
}

export function price(inputs: OptionInputs): PricingResult {
  const { S, K, T, r } = inputs;

  if (T <= 0) {
    return {
      callPrice: Math.max(S - K, 0),
      putPrice: Math.max(K - S, 0),
      d1: 0,
      d2: 0,
    };
  }

  const { d1, d2 } = computeD1D2(inputs);
  const discount = Math.exp(-r * T);

  const callPrice = S * normCdf(d1) - K * discount * normCdf(d2);
  const putPrice = K * discount * normCdf(-d2) - S * normCdf(-d1);

  return { callPrice, putPrice, d1, d2 };
}

export function greeks(
  inputs: OptionInputs,
  optionType: "call" | "put"
): Greeks {
  const { S, K, T, r, sigma } = inputs;

  if (T <= 0) {
    const intrinsic =
      optionType === "call" ? (S > K ? 1 : 0) : S < K ? -1 : 0;
    return { delta: intrinsic, gamma: 0, theta: 0, vega: 0, rho: 0 };
  }

  const { d1, d2 } = computeD1D2(inputs);
  const sqrtT = Math.sqrt(T);
  const discount = Math.exp(-r * T);
  const pdf_d1 = normPdf(d1);

  const gamma = pdf_d1 / (S * sigma * sqrtT);
  const vega = (S * pdf_d1 * sqrtT) / 100; // per 1% vol move

  let delta: number;
  let theta: number;
  let rho: number;

  if (optionType === "call") {
    delta = normCdf(d1);
    theta =
      ((-S * pdf_d1 * sigma) / (2 * sqrtT) - r * K * discount * normCdf(d2)) /
      365;
    rho = (K * T * discount * normCdf(d2)) / 100;
  } else {
    delta = normCdf(d1) - 1;
    theta =
      ((-S * pdf_d1 * sigma) / (2 * sqrtT) +
        r * K * discount * normCdf(-d2)) /
      365;
    rho = (-K * T * discount * normCdf(-d2)) / 100;
  }

  return { delta, gamma, theta, vega, rho };
}

/** Compute payoff at expiration for a single leg */
export interface OptionLeg {
  type: "call" | "put";
  strike: number;
  premium: number; // price paid (positive) or received (negative)
  quantity: number; // positive = long, negative = short
}

export function payoffAtExpiry(
  legs: OptionLeg[],
  spotPrice: number
): number {
  let total = 0;
  for (const leg of legs) {
    const intrinsic =
      leg.type === "call"
        ? Math.max(spotPrice - leg.strike, 0)
        : Math.max(leg.strike - spotPrice, 0);
    total += leg.quantity * (intrinsic - leg.premium);
  }
  return total;
}

/**
 * Value a position at any point before expiration using BS pricing.
 * This is what powers the Risk Profile — P&L at different dates.
 */
export function positionValueAtTime(
  legs: OptionLeg[],
  spotPrice: number,
  timeRemaining: number, // years remaining to expiry
  r: number,
  sigma: number
): number {
  let total = 0;
  for (const leg of legs) {
    if (timeRemaining <= 0) {
      // At expiry — intrinsic value only
      const intrinsic =
        leg.type === "call"
          ? Math.max(spotPrice - leg.strike, 0)
          : Math.max(leg.strike - spotPrice, 0);
      total += leg.quantity * (intrinsic - leg.premium);
    } else {
      // Before expiry — BS theoretical value
      const inputs: OptionInputs = {
        S: spotPrice,
        K: leg.strike,
        T: timeRemaining,
        r,
        sigma,
      };
      const result = price(inputs);
      const optionValue =
        leg.type === "call" ? result.callPrice : result.putPrice;
      total += leg.quantity * (optionValue - leg.premium);
    }
  }
  return total;
}

/**
 * Probability of profit at expiration using BS model.
 * Returns probability that the position has positive P&L at expiry.
 */
export function probabilityOfProfit(
  legs: OptionLeg[],
  inputs: OptionInputs,
  steps: number = 500
): number {
  // Simulate a range of terminal prices using lognormal distribution
  // and count what fraction result in positive P&L
  const range = inputs.S * 0.6;
  const minSpot = Math.max(inputs.S - range, 0.01);
  const maxSpot = inputs.S + range;
  const step = (maxSpot - minSpot) / steps;

  let profitableWeight = 0;
  let totalWeight = 0;

  for (let s = minSpot; s <= maxSpot; s += step) {
    const pnl = payoffAtExpiry(legs, s);
    // Lognormal probability density at this price
    const logReturn = Math.log(s / inputs.S);
    const drift = (inputs.r - 0.5 * inputs.sigma ** 2) * inputs.T;
    const vol = inputs.sigma * Math.sqrt(inputs.T);
    const z = (logReturn - drift) / vol;
    const density = Math.exp(-0.5 * z * z) / (s * vol * Math.sqrt(2 * Math.PI));

    totalWeight += density;
    if (pnl > 0) profitableWeight += density;
  }

  return totalWeight > 0 ? profitableWeight / totalWeight : 0;
}

/**
 * Aggregate Greeks for a multi-leg position.
 */
export function positionGreeks(
  legs: OptionLeg[],
  inputs: OptionInputs
): Greeks {
  const result: Greeks = { delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 };

  for (const leg of legs) {
    const legInputs: OptionInputs = { ...inputs, K: leg.strike };
    const g = greeks(legInputs, leg.type);
    result.delta += leg.quantity * g.delta;
    result.gamma += leg.quantity * g.gamma;
    result.theta += leg.quantity * g.theta;
    result.vega += leg.quantity * g.vega;
    result.rho += leg.quantity * g.rho;
  }

  return result;
}

/** Pre-built strategy templates */
export type StrategyName =
  | "long-call"
  | "long-put"
  | "bull-call-spread"
  | "bear-put-spread"
  | "long-straddle"
  | "iron-condor"
  | "butterfly";

export function buildStrategy(
  name: StrategyName,
  baseStrike: number,
  spread: number,
  inputs: OptionInputs
): OptionLeg[] {
  const p = (K: number, type: "call" | "put") =>
    price({ ...inputs, K })[type === "call" ? "callPrice" : "putPrice"];

  switch (name) {
    case "long-call":
      return [{ type: "call", strike: baseStrike, premium: p(baseStrike, "call"), quantity: 1 }];
    case "long-put":
      return [{ type: "put", strike: baseStrike, premium: p(baseStrike, "put"), quantity: 1 }];
    case "bull-call-spread":
      return [
        { type: "call", strike: baseStrike, premium: p(baseStrike, "call"), quantity: 1 },
        { type: "call", strike: baseStrike + spread, premium: p(baseStrike + spread, "call"), quantity: -1 },
      ];
    case "bear-put-spread":
      return [
        { type: "put", strike: baseStrike, premium: p(baseStrike, "put"), quantity: 1 },
        { type: "put", strike: baseStrike - spread, premium: p(baseStrike - spread, "put"), quantity: -1 },
      ];
    case "long-straddle":
      return [
        { type: "call", strike: baseStrike, premium: p(baseStrike, "call"), quantity: 1 },
        { type: "put", strike: baseStrike, premium: p(baseStrike, "put"), quantity: 1 },
      ];
    case "iron-condor":
      return [
        { type: "put", strike: baseStrike - spread * 2, premium: p(baseStrike - spread * 2, "put"), quantity: 1 },
        { type: "put", strike: baseStrike - spread, premium: p(baseStrike - spread, "put"), quantity: -1 },
        { type: "call", strike: baseStrike + spread, premium: p(baseStrike + spread, "call"), quantity: -1 },
        { type: "call", strike: baseStrike + spread * 2, premium: p(baseStrike + spread * 2, "call"), quantity: 1 },
      ];
    case "butterfly":
      return [
        { type: "call", strike: baseStrike - spread, premium: p(baseStrike - spread, "call"), quantity: 1 },
        { type: "call", strike: baseStrike, premium: p(baseStrike, "call"), quantity: -2 },
        { type: "call", strike: baseStrike + spread, premium: p(baseStrike + spread, "call"), quantity: 1 },
      ];
  }
}

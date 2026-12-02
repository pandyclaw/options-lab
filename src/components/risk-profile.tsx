"use client";

import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from "recharts";
import { Slider } from "@/components/ui/slider";
import {
  buildStrategy,
  positionValueAtTime,
  positionGreeks,
  probabilityOfProfit,
  payoffAtExpiry,
  type OptionInputs,
  type StrategyName,
} from "@/lib/black-scholes";

const mono = "font-[family-name:var(--font-jetbrains)]";

const STRATEGIES: { value: StrategyName; label: string }[] = [
  { value: "long-call", label: "Long Call" },
  { value: "long-put", label: "Long Put" },
  { value: "bull-call-spread", label: "Bull Call Spread" },
  { value: "bear-put-spread", label: "Bear Put Spread" },
  { value: "long-straddle", label: "Long Straddle" },
  { value: "iron-condor", label: "Iron Condor" },
  { value: "butterfly", label: "Butterfly" },
];

export default function RiskProfile() {
  const [strategy, setStrategy] = useState<StrategyName>("bull-call-spread");
  const [baseStrike, setBaseStrike] = useState(100);
  const [spread, setSpread] = useState(10);
  const [daysToExpiry, setDaysToExpiry] = useState(90);
  const [volAdjust, setVolAdjust] = useState(0); // % adjustment to base vol
  const [daySlider, setDaySlider] = useState(0); // 0 = today, daysToExpiry = expiration

  const inputs: OptionInputs = {
    S: 100,
    K: baseStrike,
    T: daysToExpiry / 365,
    r: 0.05,
    sigma: 0.2 + volAdjust / 100,
  };

  const legs = useMemo(
    () => buildStrategy(strategy, baseStrike, spread, inputs),
    [strategy, baseStrike, spread, inputs.T, inputs.sigma]
  );

  // Risk profile data: P&L at current time slice + at expiry
  const profileData = useMemo(() => {
    const range = Math.max(spread * 4, 30);
    const minSpot = baseStrike - range;
    const maxSpot = baseStrike + range;
    const points: {
      spot: number;
      pnlNow: number;
      pnlExpiry: number;
      pnlSlider: number;
    }[] = [];

    const timeNow = inputs.T;
    const timeSlider = Math.max((daysToExpiry - daySlider) / 365, 0);

    for (let s = minSpot; s <= maxSpot; s += (maxSpot - minSpot) / 150) {
      points.push({
        spot: parseFloat(s.toFixed(2)),
        pnlNow: parseFloat(
          positionValueAtTime(legs, s, timeNow, inputs.r, inputs.sigma).toFixed(2)
        ),
        pnlExpiry: parseFloat(payoffAtExpiry(legs, s).toFixed(2)),
        pnlSlider: parseFloat(
          positionValueAtTime(legs, s, timeSlider, inputs.r, inputs.sigma).toFixed(2)
        ),
      });
    }
    return points;
  }, [legs, baseStrike, spread, daySlider, daysToExpiry, inputs.r, inputs.sigma, inputs.T]);

  // Position Greeks
  const posGreeks = useMemo(() => positionGreeks(legs, inputs), [legs, inputs]);

  // Probability of profit
  const pop = useMemo(() => probabilityOfProfit(legs, inputs), [legs, inputs]);

  // Key metrics
  const { maxProfit, maxLoss } = useMemo(() => {
    const expiry = profileData.map((p) => p.pnlExpiry);
    return {
      maxProfit: Math.max(...expiry),
      maxLoss: Math.min(...expiry),
    };
  }, [profileData]);

  const netPremium = legs.reduce((sum, l) => sum + l.quantity * l.premium, 0);

  return (
    <div className="space-y-4">
      {/* Controls row */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
        <div className="flex gap-6 flex-wrap items-start">
          {/* Strategy */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">
              Strategy
            </div>
            <div className="flex gap-1 flex-wrap">
              {STRATEGIES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStrategy(s.value)}
                  className={`px-2 py-1 rounded text-[10px] border transition-colors ${
                    strategy === s.value
                      ? "bg-blue-600/20 border-blue-600/50 text-blue-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Numeric inputs */}
          <div className="flex gap-2">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Strike
              </label>
              <input
                type="number"
                value={baseStrike}
                onChange={(e) => setBaseStrike(parseFloat(e.target.value) || 100)}
                className={`w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} focus:border-blue-600 focus:outline-none`}
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                Width
              </label>
              <input
                type="number"
                value={spread}
                onChange={(e) => setSpread(parseFloat(e.target.value) || 5)}
                className={`w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} focus:border-blue-600 focus:outline-none`}
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                DTE
              </label>
              <input
                type="number"
                value={daysToExpiry}
                onChange={(e) => setDaysToExpiry(parseFloat(e.target.value) || 30)}
                className={`w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} focus:border-blue-600 focus:outline-none`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">
              Time Slice
            </span>
            <span className={`text-[11px] ${mono} text-blue-400`}>
              Day {daySlider} / {daysToExpiry} ({daysToExpiry - daySlider}d remaining)
            </span>
          </div>
          <Slider
            value={[daySlider]}
            onValueChange={(v) => setDaySlider(Array.isArray(v) ? v[0] : v)}
            min={0}
            max={daysToExpiry}
            step={1}
            className="w-full"
          />
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">
              Vol Adjustment
            </span>
            <span
              className={`text-[11px] ${mono} ${volAdjust > 0 ? "text-rose-400" : volAdjust < 0 ? "text-emerald-400" : "text-zinc-500"}`}
            >
              {volAdjust > 0 ? "+" : ""}
              {volAdjust}% → σ={((0.2 + volAdjust / 100) * 100).toFixed(0)}%
            </span>
          </div>
          <Slider
            value={[volAdjust]}
            onValueChange={(v) => setVolAdjust(Array.isArray(v) ? v[0] : v)}
            min={-15}
            max={15}
            step={1}
            className="w-full"
          />
        </div>
      </div>

      {/* Risk Profile Chart */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-3">
          Risk Profile — P&L by Underlying Price
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={profileData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <CartesianGrid stroke="#1a1a1e" />
            <XAxis
              dataKey="spot"
              stroke="#333"
              fontSize={9}
              fontFamily="var(--font-jetbrains)"
              tickFormatter={(v) => `$${Math.round(v)}`}
              tick={{ fill: "#555" }}
              interval="preserveStartEnd"
              tickCount={8}
            />
            <YAxis
              stroke="#333"
              fontSize={9}
              fontFamily="var(--font-jetbrains)"
              tickFormatter={(v) => `$${v}`}
              tick={{ fill: "#555" }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0a0a0f",
                border: "1px solid #222",
                borderRadius: "4px",
                fontSize: "11px",
                fontFamily: "var(--font-jetbrains)",
              }}
              formatter={(value, name) => {
                const label =
                  name === "pnlExpiry"
                    ? "At Expiry"
                    : name === "pnlNow"
                      ? "Today"
                      : `Day ${daySlider}`;
                return [`$${Number(value).toFixed(2)}`, label];
              }}
              labelFormatter={(label) => `Spot: $${label}`}
            />
            <ReferenceLine y={0} stroke="#333" />
            <ReferenceLine
              x={inputs.S}
              stroke="#3b82f6"
              strokeDasharray="4 4"
              strokeOpacity={0.3}
            />

            {/* Expiry P&L — dashed */}
            <Line
              type="monotone"
              dataKey="pnlExpiry"
              stroke="#555"
              strokeWidth={1}
              strokeDasharray="4 4"
              dot={false}
              name="pnlExpiry"
            />

            {/* Today's P&L — solid blue */}
            <Line
              type="monotone"
              dataKey="pnlNow"
              stroke="#3b82f6"
              strokeWidth={1.5}
              dot={false}
              name="pnlNow"
            />

            {/* Slider date P&L — solid green (the interactive one) */}
            <Line
              type="monotone"
              dataKey="pnlSlider"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              name="pnlSlider"
            />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-[9px] text-zinc-600">
          <span>
            <span className="inline-block w-3 h-[2px] bg-[#3b82f6] mr-1 align-middle" />
            Today
          </span>
          <span>
            <span className="inline-block w-3 h-[2px] bg-[#10b981] mr-1 align-middle" />
            Day {daySlider}
          </span>
          <span>
            <span
              className="inline-block w-3 h-[2px] mr-1 align-middle"
              style={{ borderTop: "2px dashed #555" }}
            />
            At Expiry
          </span>
        </div>
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <MetricCard
          label="PROB. OF PROFIT"
          value={`${(pop * 100).toFixed(1)}%`}
          color={pop > 0.5 ? "emerald" : "rose"}
        />
        <MetricCard
          label="MAX PROFIT"
          value={maxProfit > 500 ? "UNLIMITED" : `$${maxProfit.toFixed(2)}`}
          color="emerald"
        />
        <MetricCard
          label="MAX LOSS"
          value={`$${maxLoss.toFixed(2)}`}
          color="rose"
        />
        <MetricCard
          label="NET PREMIUM"
          value={`$${Math.abs(netPremium).toFixed(2)} ${netPremium >= 0 ? "DR" : "CR"}`}
          color="blue"
        />
        <MetricCard
          label="POS. DELTA"
          value={posGreeks.delta >= 0 ? `+${posGreeks.delta.toFixed(3)}` : posGreeks.delta.toFixed(3)}
          color={posGreeks.delta >= 0 ? "emerald" : "rose"}
        />
      </div>

      {/* Position Greeks */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md overflow-hidden">
        <div className="grid grid-cols-6 text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
          <div className="px-3 py-1.5">Position Greeks</div>
          <div className="px-3 py-1.5 text-right">Delta</div>
          <div className="px-3 py-1.5 text-right">Gamma</div>
          <div className="px-3 py-1.5 text-right">Theta</div>
          <div className="px-3 py-1.5 text-right">Vega</div>
          <div className="px-3 py-1.5 text-right">Rho</div>
        </div>
        <div className="grid grid-cols-6 text-[11px]">
          <div className="px-3 py-1.5 text-zinc-400">Aggregate</div>
          {(["delta", "gamma", "theta", "vega", "rho"] as const).map((g) => {
            const val = posGreeks[g];
            const color =
              val > 0 ? "text-emerald-400" : val < 0 ? "text-rose-400" : "text-zinc-500";
            return (
              <div key={g} className={`px-3 py-1.5 text-right ${mono} tabular-nums ${color}`}>
                {val >= 0 ? "+" : ""}
                {val.toFixed(4)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: "emerald" | "rose" | "blue";
}) {
  const colorMap = {
    emerald: "text-emerald-400",
    rose: "text-rose-400",
    blue: "text-blue-400",
  };
  const borderMap = {
    emerald: "border-emerald-900/40",
    rose: "border-rose-900/40",
    blue: "border-blue-900/40",
  };

  return (
    <div className={`bg-zinc-900/80 border ${borderMap[color]} rounded-md px-3 py-2`}>
      <div className="text-[8px] uppercase tracking-widest text-zinc-600">{label}</div>
      <div className={`text-sm ${mono} tabular-nums ${colorMap[color]}`}>{value}</div>
    </div>
  );
}

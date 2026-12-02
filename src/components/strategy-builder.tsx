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
import {
  buildStrategy,
  payoffAtExpiry,
  type OptionInputs,
  type StrategyName,
  type OptionLeg,
} from "@/lib/black-scholes";

const mono = "font-[family-name:var(--font-jetbrains)]";

const STRATEGIES: { value: StrategyName; label: string; desc: string }[] = [
  { value: "long-call", label: "Long Call", desc: "Bullish" },
  { value: "long-put", label: "Long Put", desc: "Bearish" },
  { value: "bull-call-spread", label: "Bull Call Spread", desc: "Mod. bullish" },
  { value: "bear-put-spread", label: "Bear Put Spread", desc: "Mod. bearish" },
  { value: "long-straddle", label: "Long Straddle", desc: "Vol play" },
  { value: "iron-condor", label: "Iron Condor", desc: "Neutral" },
  { value: "butterfly", label: "Butterfly", desc: "Pin strike" },
];

export default function StrategyBuilder() {
  const [strategy, setStrategy] = useState<StrategyName>("bull-call-spread");
  const [baseStrike, setBaseStrike] = useState(100);
  const [spread, setSpread] = useState(10);
  const [inputs] = useState<OptionInputs>({
    S: 100,
    K: 100,
    T: 0.25,
    r: 0.05,
    sigma: 0.2,
  });

  const legs = useMemo(
    () => buildStrategy(strategy, baseStrike, spread, inputs),
    [strategy, baseStrike, spread, inputs]
  );

  const payoffData = useMemo(() => {
    const range = Math.max(spread * 4, 30);
    const minSpot = baseStrike - range;
    const maxSpot = baseStrike + range;
    const points: { spot: number; payoff: number; profit: number; loss: number }[] = [];

    for (let s = minSpot; s <= maxSpot; s += (maxSpot - minSpot) / 150) {
      const pnl = payoffAtExpiry(legs, s);
      points.push({
        spot: parseFloat(s.toFixed(2)),
        payoff: parseFloat(pnl.toFixed(2)),
        profit: pnl > 0 ? parseFloat(pnl.toFixed(2)) : 0,
        loss: pnl < 0 ? parseFloat(pnl.toFixed(2)) : 0,
      });
    }
    return points;
  }, [legs, baseStrike, spread]);

  const { maxProfit, maxLoss, breakevens, netPremium } = useMemo(() => {
    const payoffs = payoffData.map((p) => p.payoff);
    const maxP = Math.max(...payoffs);
    const maxL = Math.min(...payoffs);

    const brkevens: number[] = [];
    for (let i = 1; i < payoffData.length; i++) {
      if (
        (payoffData[i - 1].payoff <= 0 && payoffData[i].payoff > 0) ||
        (payoffData[i - 1].payoff >= 0 && payoffData[i].payoff < 0)
      ) {
        brkevens.push(payoffData[i].spot);
      }
    }

    const net = legs.reduce((sum, l) => sum + l.quantity * l.premium, 0);

    return { maxProfit: maxP, maxLoss: maxL, breakevens: brkevens, netPremium: net };
  }, [payoffData, legs]);

  return (
    <div className="space-y-4">
      {/* Strategy selector */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-2">Strategy</div>
        <div className="flex gap-1.5 flex-wrap">
          {STRATEGIES.map((s) => (
            <button
              key={s.value}
              onClick={() => setStrategy(s.value)}
              className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                strategy === s.value
                  ? "bg-blue-600/20 border-blue-600/50 text-blue-300"
                  : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Parameters row */}
        <div className="flex gap-3 mt-3">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Base Strike
            </label>
            <input
              type="number"
              value={baseStrike}
              onChange={(e) => setBaseStrike(parseFloat(e.target.value) || 100)}
              className={`w-24 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} focus:border-blue-600 focus:outline-none`}
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
              Spread Width
            </label>
            <input
              type="number"
              value={spread}
              onChange={(e) => setSpread(parseFloat(e.target.value) || 5)}
              className={`w-24 bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} focus:border-blue-600 focus:outline-none`}
            />
          </div>
        </div>
      </div>

      {/* Legs table + metrics side by side */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
        {/* Legs */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] text-[10px] uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
            <div className="px-3 py-1.5">#</div>
            <div className="px-3 py-1.5">Type</div>
            <div className="px-3 py-1.5 text-right">Strike</div>
            <div className="px-3 py-1.5 text-right">Premium</div>
            <div className="px-3 py-1.5 text-right">Qty</div>
          </div>
          {legs.map((leg, i) => (
            <div
              key={i}
              className="grid grid-cols-[auto_1fr_auto_auto_auto] border-b border-zinc-800/50 text-[11px] hover:bg-zinc-800/30"
            >
              <div className="px-3 py-1.5 text-zinc-600">{i + 1}</div>
              <div className="px-3 py-1.5">
                <span className={leg.quantity > 0 ? "text-emerald-400" : "text-rose-400"}>
                  {leg.quantity > 0 ? "LONG" : "SHORT"}
                </span>
                <span className="text-zinc-400 ml-1.5">{leg.type.toUpperCase()}</span>
              </div>
              <div className={`px-3 py-1.5 text-right ${mono} tabular-nums text-zinc-200`}>
                ${leg.strike}
              </div>
              <div className={`px-3 py-1.5 text-right ${mono} tabular-nums text-zinc-300`}>
                ${leg.premium.toFixed(2)}
              </div>
              <div className={`px-3 py-1.5 text-right ${mono} tabular-nums text-zinc-400`}>
                {leg.quantity > 0 ? "+" : ""}
                {leg.quantity}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] text-[11px] border-t border-zinc-700 bg-zinc-950/50">
            <div className="px-3 py-1.5"></div>
            <div className="px-3 py-1.5 text-zinc-400">Net</div>
            <div className="px-3 py-1.5"></div>
            <div
              className={`px-3 py-1.5 text-right ${mono} tabular-nums ${netPremium >= 0 ? "text-rose-400" : "text-emerald-400"}`}
            >
              ${Math.abs(netPremium).toFixed(2)} {netPremium >= 0 ? "DR" : "CR"}
            </div>
            <div className="px-3 py-1.5"></div>
          </div>
        </div>

        {/* Key metrics */}
        <div className="flex flex-col gap-2 min-w-[140px]">
          <MetricCard label="MAX PROFIT" value={maxProfit > 500 ? "UNLIMITED" : `$${maxProfit.toFixed(2)}`} color="emerald" />
          <MetricCard label="MAX LOSS" value={`$${maxLoss.toFixed(2)}`} color="rose" />
          <MetricCard
            label="BREAKEVEN"
            value={breakevens.length > 0 ? breakevens.map((b) => `$${b.toFixed(0)}`).join(" / ") : "—"}
            color="blue"
          />
        </div>
      </div>

      {/* Payoff chart */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-3">
          P&L at Expiration
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={payoffData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <CartesianGrid stroke="#1a1a1e" strokeDasharray="none" />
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
              fontSize={10}
              fontFamily="var(--font-jetbrains)"
              tickFormatter={(v) => `${v}`}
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
              formatter={(value) => [`$${Number(value).toFixed(2)}`, "P&L"]}
              labelFormatter={(label) => `Spot: $${label}`}
            />
            <ReferenceLine y={0} stroke="#333" />
            <ReferenceLine
              x={inputs.S}
              stroke="#3b82f6"
              strokeDasharray="4 4"
              strokeOpacity={0.4}
            />
            <Area type="monotone" dataKey="profit" fill="#10b98120" stroke="none" />
            <Area type="monotone" dataKey="loss" fill="#f8514920" stroke="none" />
            <Line type="monotone" dataKey="payoff" stroke="#10b981" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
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
    emerald: "text-emerald-400 border-emerald-900/40",
    rose: "text-rose-400 border-rose-900/40",
    blue: "text-blue-400 border-blue-900/40",
  };

  return (
    <div className={`bg-zinc-900/80 border ${colorMap[color].split(" ")[1]} rounded-md px-3 py-2`}>
      <div className="text-[9px] uppercase tracking-widest text-zinc-600">{label}</div>
      <div className={`text-sm ${mono} tabular-nums ${colorMap[color].split(" ")[0]}`}>
        {value}
      </div>
    </div>
  );
}

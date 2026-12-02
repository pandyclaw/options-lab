"use client";

import { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { price, type OptionInputs } from "@/lib/black-scholes";

const mono = "font-[family-name:var(--font-jetbrains)]";

export default function ThetaDecay() {
  const [optionType, setOptionType] = useState<"call" | "put">("call");
  const [moneyness, setMoneyness] = useState<"ITM" | "ATM" | "OTM">("ATM");

  const baseInputs: OptionInputs = {
    S: 100,
    K: moneyness === "ATM" ? 100 : moneyness === "ITM" ? 95 : 105,
    T: 0.25,
    r: 0.05,
    sigma: 0.2,
  };

  // Generate theta decay curve: option value at each day before expiry
  const decayData = useMemo(() => {
    const totalDays = Math.round(baseInputs.T * 365);
    const points: { day: number; value: number; intrinsic: number; timeValue: number }[] = [];

    for (let d = totalDays; d >= 0; d--) {
      const T = d / 365;
      const inputs = { ...baseInputs, T };
      const result = price(inputs);
      const optVal = optionType === "call" ? result.callPrice : result.putPrice;
      const intrinsic =
        optionType === "call"
          ? Math.max(baseInputs.S - baseInputs.K, 0)
          : Math.max(baseInputs.K - baseInputs.S, 0);
      const timeVal = Math.max(optVal - intrinsic, 0);

      points.push({
        day: totalDays - d,
        value: parseFloat(optVal.toFixed(4)),
        intrinsic: parseFloat(intrinsic.toFixed(4)),
        timeValue: parseFloat(timeVal.toFixed(4)),
      });
    }

    return points;
  }, [optionType, moneyness, baseInputs.K, baseInputs.T, baseInputs.S]);

  const initialValue = decayData[0]?.value || 0;
  const finalValue = decayData[decayData.length - 1]?.value || 0;
  const totalDecay = initialValue - finalValue;
  const totalDays = decayData.length - 1;

  // Find the "acceleration point" — where theta decay accelerates
  const halfValueDay = decayData.findIndex(
    (p) => p.timeValue < decayData[0].timeValue * 0.5
  );

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
        <div className="flex gap-6">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">Type</div>
            <div className="flex gap-1">
              {(["call", "put"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOptionType(t)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                    optionType === t
                      ? t === "call"
                        ? "bg-emerald-600/20 border-emerald-600/50 text-emerald-300"
                        : "bg-rose-600/20 border-rose-600/50 text-rose-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">
              Moneyness
            </div>
            <div className="flex gap-1">
              {(["ITM", "ATM", "OTM"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMoneyness(m)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                    moneyness === m
                      ? "bg-blue-600/20 border-blue-600/50 text-blue-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-3">
          Theta Decay — {optionType.toUpperCase()} {moneyness} (S=${baseInputs.S}, K=$
          {baseInputs.K}, σ={baseInputs.sigma})
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={decayData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <CartesianGrid stroke="#1a1a1e" />
            <XAxis
              dataKey="day"
              stroke="#333"
              fontSize={9}
              fontFamily="var(--font-jetbrains)"
              tickFormatter={(v) => `D${v}`}
              tick={{ fill: "#555" }}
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
              formatter={(value) => [`$${Number(value).toFixed(4)}`, ""]}
              labelFormatter={(label) => `Day ${label} (${totalDays - Number(label)}d remaining)`}
            />

            {/* Intrinsic value baseline */}
            <ReferenceLine
              y={decayData[0]?.intrinsic || 0}
              stroke="#555"
              strokeDasharray="4 4"
              label={{
                value: "Intrinsic",
                fill: "#555",
                fontSize: 9,
                position: "right",
              }}
            />

            {/* Time value area */}
            <Line
              type="monotone"
              dataKey="timeValue"
              stroke="#d29922"
              strokeWidth={1}
              dot={false}
              strokeDasharray="3 3"
              name="Time Value"
            />

            {/* Total option value */}
            <Line
              type="monotone"
              dataKey="value"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              name="Option Value"
            />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-2 text-[9px] text-zinc-600">
          <span>
            <span className="inline-block w-3 h-[2px] bg-[#10b981] mr-1 align-middle" />
            Option Value
          </span>
          <span>
            <span
              className="inline-block w-3 h-[2px] mr-1 align-middle"
              style={{ borderTop: "2px dashed #d29922" }}
            />
            Time Value
          </span>
          <span>
            <span
              className="inline-block w-3 h-[2px] mr-1 align-middle"
              style={{ borderTop: "2px dashed #555" }}
            />
            Intrinsic
          </span>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2">
          <div className="text-[8px] uppercase tracking-widest text-zinc-600">Initial Value</div>
          <div className={`text-sm ${mono} tabular-nums text-emerald-400`}>
            ${initialValue.toFixed(4)}
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-md px-3 py-2">
          <div className="text-[8px] uppercase tracking-widest text-zinc-600">At Expiry</div>
          <div className={`text-sm ${mono} tabular-nums text-zinc-300`}>
            ${finalValue.toFixed(4)}
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-rose-900/40 rounded-md px-3 py-2">
          <div className="text-[8px] uppercase tracking-widest text-zinc-600">Total Decay</div>
          <div className={`text-sm ${mono} tabular-nums text-rose-400`}>
            -${totalDecay.toFixed(4)}
          </div>
        </div>
        <div className="bg-zinc-900/80 border border-blue-900/40 rounded-md px-3 py-2">
          <div className="text-[8px] uppercase tracking-widest text-zinc-600">50% Decay Day</div>
          <div className={`text-sm ${mono} tabular-nums text-blue-400`}>
            {halfValueDay > 0 ? `Day ${halfValueDay}` : "—"}
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="text-[10px] text-zinc-600 leading-relaxed">
        Theta decay accelerates as expiration approaches — the curve is convex. An ATM option loses
        roughly half its time value in the last third of its life. This is why short-dated options
        are dangerous for buyers and profitable for sellers.
      </div>
    </div>
  );
}

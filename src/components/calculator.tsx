"use client";

import { useState } from "react";
import { price, greeks, type OptionInputs } from "@/lib/black-scholes";

const mono = "font-[family-name:var(--font-jetbrains)]";

const defaultInputs: OptionInputs = {
  S: 100,
  K: 100,
  T: 0.25,
  r: 0.05,
  sigma: 0.2,
};

const fields: {
  key: keyof OptionInputs;
  label: string;
  unit: string;
  step: number;
  min: number;
  max: number;
}[] = [
  { key: "S", label: "Spot", unit: "$", step: 1, min: 1, max: 10000 },
  { key: "K", label: "Strike", unit: "$", step: 1, min: 1, max: 10000 },
  { key: "T", label: "Expiry", unit: "yr", step: 0.01, min: 0.01, max: 5 },
  { key: "r", label: "Rate", unit: "%", step: 0.005, min: 0, max: 0.5 },
  { key: "sigma", label: "Vol", unit: "σ", step: 0.01, min: 0.01, max: 2 },
];

export default function Calculator() {
  const [inputs, setInputs] = useState<OptionInputs>(defaultInputs);

  const result = price(inputs);
  const callGreeks = greeks(inputs, "call");
  const putGreeks = greeks(inputs, "put");

  const updateInput = (key: keyof OptionInputs, value: string) => {
    const num = parseFloat(value);
    if (!isNaN(num)) {
      setInputs((prev) => ({ ...prev, [key]: num }));
    }
  };

  return (
    <div className="space-y-4">
      {/* Input row — dense, terminal-style */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
        <div className="flex gap-3 items-end flex-wrap">
          {fields.map(({ key, label, unit, step, min, max }) => (
            <div key={key} className="flex-1 min-w-[100px]">
              <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
                {label}
                <span className="text-zinc-600 ml-1">{unit}</span>
              </label>
              <input
                type="number"
                step={step}
                min={min}
                max={max}
                value={inputs[key]}
                onChange={(e) => updateInput(key, e.target.value)}
                className={`w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1.5 text-sm ${mono} text-zinc-100 focus:border-blue-600 focus:outline-none transition-colors`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Price cards */}
      <div className="grid grid-cols-2 gap-3">
        <PriceCard label="CALL" value={result.callPrice} color="emerald" />
        <PriceCard label="PUT" value={result.putPrice} color="rose" />
      </div>

      {/* Greeks grid — Bloomberg-dense */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_auto_auto] text-[11px] border-b border-zinc-800">
          <div className="px-3 py-1.5 text-zinc-500 uppercase tracking-wider">Greek</div>
          <div className="px-4 py-1.5 text-zinc-500 uppercase tracking-wider text-right">Call</div>
          <div className="px-4 py-1.5 text-zinc-500 uppercase tracking-wider text-right">Put</div>
          <div className="px-3 py-1.5 text-zinc-600 hidden md:block">Description</div>
        </div>
        <GreekRow name="Delta" sym="Δ" call={callGreeks.delta} put={putGreeks.delta} desc="$/move" />
        <GreekRow name="Gamma" sym="Γ" call={callGreeks.gamma} put={putGreeks.gamma} desc="Δ/move" />
        <GreekRow name="Theta" sym="Θ" call={callGreeks.theta} put={putGreeks.theta} desc="$/day" />
        <GreekRow name="Vega" sym="ν" call={callGreeks.vega} put={putGreeks.vega} desc="$/1% vol" />
        <GreekRow name="Rho" sym="ρ" call={callGreeks.rho} put={putGreeks.rho} desc="$/1% rate" />
      </div>

      {/* d1/d2 footer */}
      <div className={`flex gap-6 text-[10px] text-zinc-600 ${mono}`}>
        <span>d1 = {result.d1.toFixed(6)}</span>
        <span>d2 = {result.d2.toFixed(6)}</span>
        <span>discount = {Math.exp(-inputs.r * inputs.T).toFixed(6)}</span>
      </div>
    </div>
  );
}

function PriceCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "emerald" | "rose";
}) {
  const colorClass = color === "emerald" ? "text-emerald-400" : "text-rose-400";
  const borderClass =
    color === "emerald" ? "border-emerald-900/50" : "border-rose-900/50";

  return (
    <div
      className={`bg-zinc-900/80 border ${borderClass} rounded-md px-4 py-3`}
    >
      <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-0.5">
        {label} Price
      </div>
      <div
        className={`text-2xl ${mono} ${colorClass} tabular-nums`}
      >
        ${value.toFixed(4)}
      </div>
    </div>
  );
}

function GreekRow({
  name,
  sym,
  call,
  put,
  desc,
}: {
  name: string;
  sym: string;
  call: number;
  put: number;
  desc: string;
}) {
  const fmt = (v: number) => {
    const s = v >= 0 ? `+${v.toFixed(4)}` : v.toFixed(4);
    const c = v > 0 ? "text-emerald-400" : v < 0 ? "text-rose-400" : "text-zinc-500";
    return <span className={`${mono} ${c} tabular-nums`}>{s}</span>;
  };

  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
      <div className="px-3 py-1.5 text-[11px]">
        <span className="text-zinc-300">{name}</span>
        <span className="text-zinc-600 ml-1">({sym})</span>
      </div>
      <div className="px-4 py-1.5 text-right text-[11px]">{fmt(call)}</div>
      <div className="px-4 py-1.5 text-right text-[11px]">{fmt(put)}</div>
      <div className="px-3 py-1.5 text-[10px] text-zinc-600 hidden md:block">
        {desc}
      </div>
    </div>
  );
}

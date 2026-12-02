"use client";

import { useState, useMemo } from "react";
import { greeks, type OptionInputs } from "@/lib/black-scholes";

const mono = "font-[family-name:var(--font-jetbrains)]";

type GreekName = "delta" | "gamma" | "theta" | "vega";

const GREEK_OPTIONS: { value: GreekName; label: string; desc: string }[] = [
  { value: "delta", label: "Delta (Δ)", desc: "Direction" },
  { value: "gamma", label: "Gamma (Γ)", desc: "Convexity" },
  { value: "theta", label: "Theta (Θ)", desc: "Time decay" },
  { value: "vega", label: "Vega (ν)", desc: "Vol sensitivity" },
];

export default function GreeksHeatmap() {
  const [selectedGreek, setSelectedGreek] = useState<GreekName>("delta");
  const [optionType, setOptionType] = useState<"call" | "put">("call");

  const baseInputs: OptionInputs = {
    S: 100,
    K: 100,
    T: 0.25,
    r: 0.05,
    sigma: 0.2,
  };

  const spotSteps = 25;
  const timeSteps = 12;

  const { data, spotRange, timeRange, minVal, maxVal } = useMemo(() => {
    const spots = Array.from({ length: spotSteps }, (_, i) => baseInputs.S * (0.8 + (i / (spotSteps - 1)) * 0.4));
    const times = Array.from({ length: timeSteps }, (_, i) => 0.01 + (i / (timeSteps - 1)) * 0.49);

    const grid: { spot: number; time: number; value: number }[] = [];
    let lo = Infinity;
    let hi = -Infinity;

    for (const time of times) {
      for (const spot of spots) {
        const g = greeks({ ...baseInputs, S: spot, T: time }, optionType);
        const val = g[selectedGreek];
        grid.push({ spot, time, value: val });
        lo = Math.min(lo, val);
        hi = Math.max(hi, val);
      }
    }

    return { data: grid, spotRange: spots, timeRange: times, minVal: lo, maxVal: hi };
  }, [selectedGreek, optionType]);

  const getColor = (value: number): string => {
    const range = maxVal - minVal || 1;
    const t = (value - minVal) / range;

    if (selectedGreek === "theta") {
      // Red scale for theta (mostly negative)
      return `rgb(${Math.round(40 + t * 180)}, ${Math.round(10 + t * 20)}, ${Math.round(10 + t * 15)})`;
    }
    // Blue → green → white scale
    const r = Math.round(10 + t * 60);
    const g = Math.round(30 + t * 200);
    const b = Math.round(60 + (1 - t) * 140);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const cellW = 100 / spotSteps;
  const cellH = 100 / timeSteps;

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-3">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1.5">Greek</div>
            <div className="flex gap-1">
              {GREEK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setSelectedGreek(opt.value)}
                  className={`px-2.5 py-1 rounded text-[11px] border transition-colors ${
                    selectedGreek === opt.value
                      ? "bg-blue-600/20 border-blue-600/50 text-blue-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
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
        </div>
      </div>

      {/* Heatmap */}
      <div className="bg-zinc-900/80 border border-zinc-800 rounded-md p-4">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-3">
          {optionType.toUpperCase()} {selectedGreek.toUpperCase()} &mdash; Spot Price vs Time to Expiry
        </div>

        <div className="relative ml-8 mb-6">
          {/* Y-axis label */}
          <div className={`absolute -left-8 top-0 bottom-0 flex flex-col justify-between text-[9px] ${mono} text-zinc-600 py-0.5`}>
            <span>{timeRange[timeRange.length - 1].toFixed(2)}</span>
            <span className="text-[8px] text-zinc-700 -rotate-90 origin-center">Time (yr)</span>
            <span>{timeRange[0].toFixed(2)}</span>
          </div>

          {/* SVG Heatmap */}
          <div style={{ aspectRatio: `${spotSteps / timeSteps}` }}>
            <svg viewBox={`0 0 ${spotSteps} ${timeSteps}`} className="w-full h-full rounded-sm" preserveAspectRatio="none">
              {data.map((d, i) => {
                const xi = spotRange.indexOf(d.spot);
                const yi = timeRange.indexOf(d.time);
                return (
                  <rect
                    key={i}
                    x={xi}
                    y={timeSteps - 1 - yi}
                    width={1.02}
                    height={1.02}
                    fill={getColor(d.value)}
                  />
                );
              })}
            </svg>
          </div>

          {/* X-axis label */}
          <div className={`flex justify-between mt-1 text-[9px] ${mono} text-zinc-600`}>
            <span>${spotRange[0].toFixed(0)}</span>
            <span className="text-zinc-700">Spot Price ($)</span>
            <span>${spotRange[spotRange.length - 1].toFixed(0)}</span>
          </div>
        </div>

        {/* Color legend */}
        <div className="flex items-center gap-2 text-[9px] text-zinc-600">
          <span className={mono}>{minVal.toFixed(4)}</span>
          <div
            className="flex-1 h-2 rounded-sm"
            style={{
              background:
                selectedGreek === "theta"
                  ? "linear-gradient(to right, rgb(40,10,10), rgb(220,30,25))"
                  : "linear-gradient(to right, rgb(10,30,200), rgb(30,130,100), rgb(70,230,60))",
            }}
          />
          <span className={mono}>{maxVal.toFixed(4)}</span>
        </div>
      </div>
    </div>
  );
}

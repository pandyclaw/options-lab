"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Calculator from "@/components/calculator";
import GreeksHeatmap from "@/components/greeks-heatmap";
import RiskProfile from "@/components/risk-profile";
import StrategyBuilder from "@/components/strategy-builder";
import ThetaDecay from "@/components/theta-decay";

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <header className="mb-6 flex items-baseline justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Options Lab
          </h1>
          <p className="text-xs text-zinc-500">
            Black-Scholes pricing &middot; Greeks &middot; Strategies &middot; Risk Profile
          </p>
        </div>
        <a
          href="https://github.com/pandyclaw/options-lab"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          GitHub &rarr;
        </a>
      </header>

      {/* Main content */}
      <Tabs defaultValue="pricing" className="space-y-6">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="pricing" className="data-[state=active]:bg-zinc-800 text-xs">
            Pricing
          </TabsTrigger>
          <TabsTrigger value="greeks" className="data-[state=active]:bg-zinc-800 text-xs">
            Greeks Surface
          </TabsTrigger>
          <TabsTrigger value="strategies" className="data-[state=active]:bg-zinc-800 text-xs">
            Strategy Builder
          </TabsTrigger>
          <TabsTrigger value="risk" className="data-[state=active]:bg-zinc-800 text-xs">
            Risk Profile
          </TabsTrigger>
          <TabsTrigger value="theta" className="data-[state=active]:bg-zinc-800 text-xs">
            Theta Decay
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pricing">
          <Calculator />
        </TabsContent>

        <TabsContent value="greeks">
          <GreeksHeatmap />
        </TabsContent>

        <TabsContent value="strategies">
          <StrategyBuilder />
        </TabsContent>

        <TabsContent value="risk">
          <RiskProfile />
        </TabsContent>

        <TabsContent value="theta">
          <ThetaDecay />
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <footer className="mt-12 pt-4 border-t border-zinc-800 text-[11px] text-zinc-600">
        Black-Scholes-Merton model for European options. Not investment advice.
        Built by{" "}
        <a
          href="https://github.com/pandyclaw"
          className="text-zinc-500 hover:text-zinc-300"
        >
          Anthony Shi
        </a>
        .
      </footer>
    </div>
  );
}

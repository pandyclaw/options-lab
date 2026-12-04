# Options Lab

![CI](https://github.com/pandyclaw/options-lab/actions/workflows/ci.yml/badge.svg)

**[Live Demo →](https://options-lab-phi.vercel.app)**

![Options Lab Screenshot](docs/screenshot.png)

Interactive options pricing dashboard built on the Black-Scholes-Merton model. Five tools:

**Pricing** — Black-Scholes call/put prices with full Greeks table (delta, gamma, theta, vega, rho) for both calls and puts. Monospace numerics, color-coded signs, live computation.

**Greeks Surface** — Heatmap showing how any Greek varies across spot price and time to expiry. Toggle between delta, gamma, theta, vega and call/put perspectives.

**Strategy Builder** — Select from 7 multi-leg strategies (bull call spread, iron condor, butterfly, straddle, etc.), adjust strikes, and see the payoff-at-expiration diagram with shaded profit/loss regions, breakevens, and max P&L.

## Run locally

```bash
git clone https://github.com/pandyclaw/options-lab.git
cd options-lab
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000).

## Architecture

```
src/
  lib/black-scholes.ts    # BSM pricing, Greeks, payoff engine, strategy templates
  components/
    calculator.tsx         # Pricing tab — inputs, prices, Greeks table
    greeks-heatmap.tsx     # Heatmap tab — spot x time Greek surface
    strategy-builder.tsx   # Strategy tab — leg table, payoff chart, metrics
  app/page.tsx             # Tab layout
```

The Black-Scholes implementation includes:
- Abramowitz & Stegun normal CDF approximation (|error| < 7.5e-8)
- All five first-order Greeks computed analytically
- Multi-leg payoff calculator supporting arbitrary option combinations
- 7 pre-built strategies with auto-computed premiums

## Built with

Next.js 16 · React 19 · TypeScript · Tailwind CSS · shadcn/ui · Recharts · JetBrains Mono

## License

MIT

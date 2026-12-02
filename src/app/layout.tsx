import type { Metadata } from "next";
import { JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Options Lab — Black-Scholes Pricing & Strategy Builder",
  description:
    "Interactive options pricing dashboard with Greeks visualization and multi-leg strategy payoff analysis. Built with the Black-Scholes-Merton model.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#09090b] text-zinc-100 font-[family-name:var(--font-inter)]">
        {children}
      </body>
    </html>
  );
}

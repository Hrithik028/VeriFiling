import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VeriFiling — Multimodal Financial & Corporate Filing Visual Audit Agent",
  description:
    "Audit tables, charts, and footnotes in SEC filings with NVIDIA Nemotron 3.5 Super VL on Nebius Token Factory, live Tavily verification, and Composio actions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}

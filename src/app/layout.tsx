import NextTopLoader from "nextjs-toploader";
import { Navigation } from "@/components/navigation";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Metadata } from "next";

import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const display = localFont({
  src: "../fonts/SpaceGrotesk-Latin.woff2",
  weight: "500 700",
  variable: "--aeris-display",
});

const sans = localFont({
  src: [
    {
      path: "../fonts/EudoxusSans-Regular-BF659b6cb1d4714.woff2",
      weight: "400",
    },
    {
      path: "../fonts/EudoxusSans-Medium-BF659b6cb1c14cb.woff2",
      weight: "500",
    },
    { path: "../fonts/EudoxusSans-Bold-BF659b6cb1408e5.woff2", weight: "700" },
  ],
  variable: "--aeris-sans",
});

const geistMono = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: {
    default: "Aeris | Prakiraan PM2.5 Indonesia",
    template: "%s | Aeris",
  },
  description: "Pantau prakiraan PM2.5 di 48 kota Indonesia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${display.variable} ${sans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextTopLoader
          color="#047857"
          crawl
          crawlSpeed={200}
          easing="ease"
          height={3}
          initialPosition={0.08}
          shadow="0 0 8px rgba(4, 120, 87, 0.35)"
          showSpinner={false}
          speed={300}
          zIndex={50}
        />
        <a className="skip-link" href="#main-content">
          Langsung ke konten
        </a>
        <header className="site-header">
          <div className="shell-nav">
            <Link className="wordmark" href="/" aria-label="Beranda Aeris">
              aeris.
            </Link>
            <Navigation />
          </div>
        </header>
        <main className="shell flex-1" id="main-content">
          <TooltipProvider>{children}</TooltipProvider>
        </main>
        <footer className="site-footer">
          <div className="shell footer-content">
            <div>
              <p>Aeris oleh hmnnanxiety</p>
              <p>Open-Meteo · Copernicus CAMS &amp; ECMWF ERA5 Reanalysis</p>
            </div>

            <span className="metric">aeris-id-spatiotemporal-v3</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

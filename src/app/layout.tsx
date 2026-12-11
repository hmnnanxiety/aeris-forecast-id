import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--aeris-display", display: "swap" });

const sans = localFont({
  src: [{ path: "../fonts/EudoxusSans-Regular-BF659b6cb1d4714.woff2", weight: "400" }, { path: "../fonts/EudoxusSans-Medium-BF659b6cb1c14cb.woff2", weight: "500" }, { path: "../fonts/EudoxusSans-Bold-BF659b6cb1408e5.woff2", weight: "700" }],
  variable: "--aeris-sans",
});

const geistMono = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: { default: "Aeris | PM2.5 Estimator", template: "%s | Aeris" },
  description: "Jelajahi cuaca Beijing dan hitung estimasi PM2.5 per jam.",
};

const navigation = [
  { label: "Beranda", href: "/" },
  { label: "Cek Udara", href: "/estimator" },
  { label: "Data 2014", href: "/analytics" },
  { label: "Di Balik Layar", href: "/methodology" },
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${display.variable} ${sans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a className="skip-link" href="#main-content">Langsung ke konten</a>
        <header className="site-header">
          <nav className="shell shell-nav" aria-label="Navigasi utama">
            <Link className="wordmark" href="/" aria-label="Beranda Aeris">aeris.</Link>
            <ul className="nav-links">
              {navigation.map(({ label, href }) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
            <Link className="estimation-link" href="/estimator">Cek Sekarang</Link>
          </nav>
        </header>
        <main className="shell flex-1" id="main-content">{children}</main>
        <footer className="site-footer">
          <div className="shell footer-content">
            <div>
              <p>Aeris oleh hmnnanxiety</p>
              <p>Simulasi PM2.5 per jam untuk belajar dari catatan cuaca dan polusi Beijing, 2010–2014.</p>
            </div>
            <a href="https://github.com/hmnnanxiety/PM2.5-Estimator">Repositori GitHub</a>
            <span className="metric">v1.0.0</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import AnalyticsDashboard from "./dashboard";

export const metadata: Metadata = { title: "Data 2014" };

export default function Analytics() {
  return (
    <div className="py-9 sm:py-14">
      <header className="mb-8">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">Data 2014</h1>
        <p className="mt-3 text-text-secondary sm:text-lg">Bedah performa historis model pada catatan cuaca Beijing sepanjang 2014.</p>
      </header>
      <AnalyticsDashboard />
    </div>
  );
}

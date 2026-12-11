"use client";
import { useState, useSyncExternalStore } from "react";
import catalog from "@/lib/forecast-catalog.json";
import { LoaderCircle } from "lucide-react";
import {
  AnalyticsKpiGridSkeleton,
  AnalyticsChartCardSkeleton,
  NationalBenchmarkSkeleton,
  SkeletonRegion,
} from "@/components/ui/page-skeletons";
import { CityPicker } from "@/components/city-picker";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plot, useData } from "../data-view";
type Data = {
  cities: string[];
  metrics: Record<
    string,
    {
      r2: number;
      urban_r2: number;
      mae: number;
      persistence_mae: number;
      improvement_pct: number;
    }
  >;
  summary: {
    mae: number | null;
    persistence_mae: number | null;
    count: number;
  };
  series: { time: string; actual: number | null; predicted: number | null }[];
};
function readWindow() {
  return window.matchMedia("(max-width:639px)").matches ? 72 : 168;
}

function subscribeWindow(notify: () => void) {
  const query = window.matchMedia("(max-width:639px)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

export default function Analytics() {
  const [city, setCity] = useState("ALL"),
    [h, setH] = useState("1"),
    [retry, setRetry] = useState(0);
  const { data, pending, error } = useData<Data>(
    `/api/analytics?city=${encodeURIComponent(city)}&horizon=${h}&retry=${retry}`,
  );
  const [selectedWindow, setWindowHours] = useState<number>();
  const defaultWindow = useSyncExternalStore(subscribeWindow, readWindow, () => 168);
  const windowHours = selectedWindow ?? defaultWindow;
  const number = (v: number | null | undefined, digits = 2) =>
    v == null
      ? "—"
      : v.toLocaleString("id-ID", { maximumFractionDigits: digits });
  const mae = data?.summary.mae,
    baseline = data?.summary.persistence_mae;
  const gain = mae != null && baseline ? 100 * (1 - mae / baseline) : null;
  const [exporting, setExporting] = useState(false);
  async function download() {
    if (!data) return;
    setExporting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const blob = new Blob(
        [
          [
            "time,actual,predicted",
            ...data.series.map((r) =>
              [r.time, r.actual, r.predicted].join(","),
            ),
          ].join("\n"),
        ],
        { type: "text/csv" },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `aeris-${city}-h${h}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setExporting(false);
    }
  }
  return (
    <article className="analytics-page">
      <p className="eyebrow">Data uji / 2026</p>
      <h1>Bukti Akurasi Model.</h1>
      <p className="hero-lead">
        Rapor pengujian buta Aeris pada 30 hari data historis di 48 kota yang
        belum pernah dilihat model selama proses pelatihan.
      </p>
      <div className="explainers">
        {[
          [
            "01 · Ujian Buta 30 Hari",
            "Model menebak kadar PM2.5 dari data cuaca masa lalu tanpa bocoran angka polusi berikutnya.",
          ],
          [
            "02 · Adu Akurasi vs Tebakan Polos",
            "Membandingkan tebakan AI dengan cara tebak konvensional (menganggap udara nanti sama dengan sekarang).",
          ],
          [
            "03 · Transparansi Penuh",
            "Pilih kota mana saja untuk mencocokkan kurva tebakan Aeris dengan kejadian aslinya.",
          ],
        ].map(([title, copy]) => (
          <div key={title}>
            <h2>{title}</h2>
            <p>{copy}</p>
          </div>
        ))}
      </div>
      <div className="controls">
        <CityPicker
          cities={[{ city: "Semua kota" }, ...catalog.cities]}
          value={city === "ALL" ? "Semua kota" : city}
          onChange={(v) => setCity(v === "Semua kota" ? "ALL" : v)}
        />
        <Tabs value={h} onValueChange={setH}>
          <TabsList aria-label="Horizon">
            {[1, 6, 24].map((v) => (
              <TabsTrigger key={v} value={String(v)}>
                +{v} Jam
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <span role="status">
          {pending && <span className="source-pill">Memuat data uji…</span>}
        </span>
      </div>
      {error ? (
        <button onClick={() => setRetry(retry + 1)}>{error}</button>
      ) : (
        <>
          {pending || !data ? (
            <SkeletonRegion>
              <AnalyticsKpiGridSkeleton />
            </SkeletonRegion>
          ) : (
            <div className="strip kpis">
              {[
                [
                  "Kecocokan Pola (+1 Jam)",
                  "Global R² " +
                    number(data.metrics["1"].r2, 4) +
                    " · Kecocokan pola nasional.",
                  number(data.metrics["1"].r2 * 100, 1) + "%",
                ],
                [
                  "Rata-rata Melenceng",
                  "Model MAE · Selisih rata-rata tebakan Aeris dari kejadian nyata.",
                  "±" + number(mae) + " µg/m³",
                ],
                [
                  "Selisih Tebakan Polos",
                  "Persistence Baseline · Jika mengira udara nanti sama dengan sekarang.",
                  "±" + number(baseline) + " µg/m³",
                ],
                [
                  "Keunggulan Akurasi",
                  "Pengurangan kesalahan prediksi dibanding tebakan polos.",
                  gain == null
                    ? "—"
                    : (gain >= 0 ? "+" : "") + number(gain, 1) + "%",
                ],
              ].map(([title, hint, value]) => (
                <div key={title}>
                  <span>
                    {title}
                    <small>{hint}</small>
                  </span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          )}
          <section className="comparison">
            <h2>Kejadian nyata dan tebakan Aeris</h2>
            <Tabs
              value={String(windowHours)}
              onValueChange={(v) => setWindowHours(Number(v))}
            >
              <TabsList aria-label="Rentang waktu grafik">
                {[
                  [24, "24 Jam"],
                  [72, "3 Hari"],
                  [168, "7 Hari"],
                ].map(([v, l]) => (
                  <TabsTrigger key={v} value={String(v)}>
                    {l}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {pending || !data ? (
              <AnalyticsChartCardSkeleton />
            ) : (
              <>
                <p className="city-summary">{`Untuk ${city === "ALL" ? "seluruh kota" : city}, tebakan Aeris ${h} jam ke depan rata-rata melenceng ${number(mae)} µg/m³. Jika kadar udara dianggap tetap, selisihnya ${number(baseline)} µg/m³.`}</p>
                <Plot
                  rows={data.series
                    .slice(-windowHours)
                    .map((r) => ({ ...r, x: Date.parse(r.time) }))}
                />
              </>
            )}
            <button
              disabled={pending || !data || exporting}
              aria-busy={exporting}
              onClick={download}
            >
              {exporting ? (
                <>
                  <LoaderCircle className="spin" />
                  Menyiapkan CSV…
                </>
              ) : (
                "Unduh CSV"
              )}
            </button>
          </section>
          {pending || !data ? (
            <SkeletonRegion>
              <NationalBenchmarkSkeleton />
            </SkeletonRegion>
          ) : (
            <>
              <h2>Tolok ukur nasional</h2>
              <div className="benchmark-mobile">
                {Object.entries(data.metrics).map(([h, m]) => (
                  <div key={h}>
                    <header>
                      <strong>+{h} Jam</strong>
                      <span>+{number(m.improvement_pct, 1)}% Lebih Tepat</span>
                    </header>
                    <dl>
                      {[
                        ["Kecocokan R²", number(m.r2, 4)],
                        ["Selisih Aeris", number(m.mae)],
                        ["Tebakan Polos", number(m.persistence_mae)],
                      ].map(([l, v]) => (
                        <div key={l}>
                          <dt>{l}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <div
                className="table-wrap"
                role="region"
                aria-label="Tolok ukur nasional"
                tabIndex={0}
              >
                <table>
                  <thead>
                    <tr>
                      {[
                        "Horizon",
                        "R² global",
                        "R² Perkotaan",
                        "MAE Aeris (µg/m³)",
                        "MAE Tebakan Polos",
                        "Peningkatan Akurasi",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(data.metrics).map(([h, m]) => (
                      <tr key={h}>
                        <td>+{h}j</td>
                        <td>{m.r2.toFixed(4)}</td>
                        <td>{m.urban_r2.toFixed(4)}</td>
                        <td>{number(m.mae)}</td>
                        <td>{number(m.persistence_mae)}</td>
                        <td>{m.improvement_pct.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </article>
  );
}

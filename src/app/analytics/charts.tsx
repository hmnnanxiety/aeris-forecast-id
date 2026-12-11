import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { unit, type Row } from "./analytics-data";
import styles from "./analytics.module.css";

const actual = "var(--chart-actual)";
const estimated = "var(--chart-estimated)";
const grid = "var(--chart-grid)";
const reference = "var(--border-strong)";
const axis = { fill: "var(--text-secondary)", fontSize: 11 };
const margin = { top: 12, right: 16, bottom: 4, left: 0 };
const tooltip = { border: "1px solid var(--border-strong)", background: "var(--surface)", fontSize: 12, borderRadius: 4 };
const series = [["actual_pm25", "Aktual", actual], ["estimated_pm25", "Estimasi", estimated]] as const;

function HourlyChart({ rows, visible, residual = false }: {
  rows: Row[];
  visible?: Record<(typeof series)[number][0], boolean>;
  residual?: boolean;
}) {
  const oneDay = rows.length <= 24;
  return (
    <div className={residual ? styles.diagnosticChart : styles.primaryChart}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={rows} margin={margin} accessibilityLayer
          aria-label={residual ? "Hourly residuals" : "Hourly actual and estimated PM2.5"}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis dataKey="timestamp" tick={axis} minTickGap={28}
            tickFormatter={(stamp: string) => oneDay ? stamp.slice(11, 16) : stamp.slice(5, 10)} />
          <YAxis width={48} tick={axis} domain={["auto", "auto"]} includeHidden />
          <Tooltip filterNull={false} contentStyle={tooltip} isAnimationActive={false}
            formatter={(value) => value == null ? "Data kosong" : `${value} ${unit}`} />
          {residual ? (
            <>
              <ReferenceLine y={0} stroke={reference} ifOverflow="extendDomain" />
              <Line dataKey="residual" name="Residual" stroke={actual} dot={false} connectNulls={false} isAnimationActive={false} />
            </>
          ) : series.map(([key, name, stroke]) => (
            <Line key={key} dataKey={key} name={name} stroke={stroke} strokeWidth={2}
              strokeDasharray={key === "estimated_pm25" ? "6 4" : undefined}
              dot={false} hide={!visible?.[key]} connectNulls={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonChart({ rows }: { rows: Row[] }) {
  const [visible, setVisible] = useState({ actual_pm25: true, estimated_pm25: true });
  return (
    <section className={styles.section} aria-labelledby="hourly-comparison">
      <div className={styles.heading}>
        <h2 id="hourly-comparison">Pengamatan vs estimasi PM2.5</h2>
        <div className={styles.modes} role="group" aria-label="Visible series">
          {series.map(([key, name]) => (
            <button key={key} type="button" aria-pressed={visible[key]}
              onClick={() => setVisible((current) => ({ ...current, [key]: !current[key] }))}>
              <span className={key === "actual_pm25" ? styles.solid : styles.dashed} aria-hidden="true" />{name}
            </button>
          ))}
        </div>
      </div>
      <p className={styles.chartNote}>{unit} · Waktu Beijing (UTC+8). Garis terputus saat data kosong. Fokuskan grafik dan pakai tombol panah untuk membaca nilainya.</p>
      {!rows.some((row) => row.actual_pm25 !== null) && <p className={styles.status}>Tidak ada pengamatan valid dalam periode ini.</p>}
      <HourlyChart rows={rows} visible={visible} />
    </section>
  );
}

function histogram(values: number[]) {
  const extent = Math.max(1, ...values.map(Math.abs));
  const width = Math.ceil(extent / 6);
  const bins = Array.from({ length: 12 }, (_, index) => {
    const low = (index - 6) * width;
    return { interval: `${low} sampai ${low + width}`, negative: 0, positive: 0 };
  });
  for (const value of values) {
    const index = Math.min(11, 6 + Math.floor(value / width));
    bins[index][value < 0 ? "negative" : "positive"]++;
  }
  return bins;
}

export function Diagnostics({ rows }: { rows: Row[] }) {
  const valid = useMemo(() => rows.filter(
    (row): row is Row & { actual_pm25: number; estimated_pm25: number; residual: number } =>
      row.actual_pm25 !== null && row.estimated_pm25 !== null && row.residual !== null,
  ), [rows]);
  const bins = useMemo(() => histogram(valid.map((row) => row.residual)), [valid]);
  const values = valid.flatMap((row) => [row.actual_pm25, row.estimated_pm25]);
  const low = Math.floor(Math.min(0, ...values));
  const high = Math.ceil(Math.max(1, ...values));
  const domain: [number, number] = [low, high];
  return (
    <section className={styles.section} aria-labelledby="residual-diagnostics">
      <h2 id="residual-diagnostics">Diagnostik residual</h2>
      <p className={styles.chartNote}>Residual = aktual − estimasi. Nilai positif berarti perkiraan model terlalu rendah.</p>
      {valid.length === 0 ? <p className={styles.status}>Diagnostik membutuhkan pengamatan valid.</p> : (
        <>
          <figure className={styles.figure}>
            <figcaption>Sebaran residual <small>({unit}, jumlah per rentang)</small></figcaption>
            <div className={styles.diagnosticChart}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={bins} margin={margin} accessibilityLayer aria-label="Sebaran residual">
                  <CartesianGrid stroke={grid} vertical={false} />
                  <XAxis dataKey="interval" tick={axis} minTickGap={20} />
                  <YAxis width={48} tick={axis} allowDecimals={false} />
                  <Tooltip contentStyle={tooltip} labelFormatter={(label) => `${label} ${unit}`} />
                  <Bar dataKey="negative" name="Residual negatif" stackId="counts" fill="var(--chart-residual-negative)" isAnimationActive={false} />
                  <Bar dataKey="positive" name="Residual nol dan positif" stackId="counts" fill="var(--chart-residual-positive)" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>
          <figure className={styles.figure}>
            <figcaption>Residual per jam <small>({unit})</small></figcaption>
            <HourlyChart rows={rows} residual />
          </figure>
          <figure className={styles.figure}>
            <figcaption>Sebaran aktual dan estimasi <small>({unit})</small></figcaption>
            <p className={styles.chartNote}>Sumbu mendatar menunjukkan pengamatan, sumbu tegak menunjukkan estimasi. Garis diagonal menandai nilai yang sama.</p>
            <div className={styles.scatterChart}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ScatterChart margin={margin} aria-label="Actual versus estimated scatter">
                  <CartesianGrid stroke={grid} />
                  <XAxis type="number" dataKey="actual_pm25" name="Aktual" domain={domain} tick={axis} allowDataOverflow />
                  <YAxis type="number" width={48} dataKey="estimated_pm25" name="Estimasi" domain={domain} tick={axis} allowDataOverflow />
                  <ReferenceLine segment={[{ x: low, y: low }, { x: high, y: high }]} stroke={reference} strokeDasharray="5 4" />
                  <Tooltip contentStyle={tooltip} formatter={(value) => `${value} ${unit}`} />
                  <Scatter name="Catatan per jam" data={valid} fill={actual} fillOpacity={0.6} isAnimationActive={false} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </figure>
        </>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { columns, exportRecords, firstDay, lastDay, measures, rangeError, unit, weekFrom, type Analytics, type Range } from "./analytics-data";
import { ComparisonChart, Diagnostics } from "./charts";
import styles from "./analytics.module.css";

type Mode = "day" | "week" | "custom";
const modes = [["day", "Satu hari"], ["week", "7 Hari"], ["custom", "Pilih rentang"]] as const;
const headings = ["Waktu (UTC+8)", "Aktual", "Estimasi", "Residual", "Selisih absolut"];
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export default function AnalyticsDashboard() {
  const [mode, setMode] = useState<Mode>("day");
  const [draft, setDraft] = useState<Range>();
  const [query, setQuery] = useState<{ range?: Range }>({});
  const [response, setResponse] = useState<{ query: typeof query; data?: Analytics; error?: string }>();
  const [tableOpen, setTableOpen] = useState(false);
  const loading = response?.query !== query;
  const data = loading ? undefined : response?.data;
  const displayed = draft ?? data ?? query.range;
  const range = displayed ?? { start: "", end: "" };
  const validation = mode === "custom" ? rangeError(range) : "";

  useEffect(() => {
    const controller = new AbortController();
    const params = query.range ? "?" + new URLSearchParams(query.range) : "";
    async function load() {
      try {
        const result = await fetch("/api/analytics" + params, { signal: controller.signal });
        const body = await result.json().catch(() => null);
        if (!result.ok) throw new Error(body?.error ?? "Catatan historis belum bisa dimuat.");
        if (!Array.isArray(body?.rows) || !body.metrics || typeof body.start !== "string" || typeof body.end !== "string") {
          throw new Error("Data yang diterima belum lengkap.");
        }
        if (!controller.signal.aborted) setResponse({ query, data: body });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({ query, error: error instanceof Error ? error.message : "Catatan historis belum bisa dimuat." });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [query]);

  function selectMode(next: Mode) {
    const start = range.start || firstDay;
    const selected = next === "week" ? weekFrom(start) : { start, end: next === "custom" ? range.end || start : start };
    setMode(next);
    setDraft(selected);
    if (next !== "custom") setQuery({ range: selected });
  }

  return (
    <>
      <form className={styles.toolbar} onSubmit={(event) => {
        event.preventDefault();
        if (mode === "custom" && !validation) setQuery({ range });
      }}>
        <div className={styles.modes} aria-label="Pilihan periode" role="group">
          {modes.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => selectMode(value)}>{label}</button>
          ))}
        </div>
        {mode === "week" ? (
          <p className="metric text-sm">{range.start} sampai {range.end}</p>
        ) : (
          <div className={styles.dates}>
            <label>{mode === "day" ? "Tanggal" : "Mulai"}
              <input type="date" required min={firstDay} max={lastDay} value={range.start}
                onChange={(event) => {
                  const start = event.target.value;
                  const next = { start, end: mode === "day" ? start : range.end };
                  setDraft(next);
                  if (mode === "day" && !rangeError(next)) setQuery({ range: next });
                }} />
            </label>
            {mode === "custom" && (
              <>
                <label>Sampai
                  <input type="date" required min={range.start || firstDay} max={lastDay} value={range.end}
                    aria-describedby={validation ? "range-error" : undefined}
                    onChange={(event) => setDraft({ ...range, end: event.target.value })} />
                </label>
                <button className={styles.action} type="submit" disabled={!!validation}>Terapkan</button>
              </>
            )}
          </div>
        )}
        {validation && <p id="range-error" role="status" className={styles.error}>{validation}</p>}
      </form>

      {loading && <p className={styles.status} role="status">Memuat catatan Beijing…</p>}
      {!loading && response?.error && (
        <div className={styles.status}>
          <p role="alert" className={styles.error}>{response.error}</p>
          <button className={styles.action} type="button" onClick={() => setQuery({ ...query })}>Coba lagi</button>
        </div>
      )}
      {data && (
        <>
          <section aria-labelledby="selection-summary" className={styles.section}>
            <h2 id="selection-summary">Ringkasan periode</h2>
            <p className="metric text-sm text-text-secondary" role="status">
              {data.start}{data.end !== data.start && ` sampai ${data.end}`} (UTC+8)
            </p>
            <dl className={styles.metrics}>
              {measures.map(([key, label]) => (
                <div key={key}><dt>{label}</dt><small>{({mae:"Rata-rata meleset",rmse:"Galat kuadrat rata-rata berakar",r2:"Kecocokan pola",count:"Jam dengan data lengkap",mean_actual:"Rerata pengamatan",mean_estimated:"Rerata model",max_actual:"Pengamatan tertinggi",mean_residual:"Bias rata-rata"})[key]}</small><dd className="metric">
                  {data.metrics[key] === null ? "N/A" : number.format(data.metrics[key])}
                  {data.metrics[key] !== null && key !== "count" && key !== "r2" && <small> {unit}</small>}
                </dd></div>
              ))}
            </dl>
          </section>
          <ComparisonChart rows={data.rows} />
          <details className="my-8 rounded-2xl border border-border bg-surface p-5"><summary className="font-semibold">Diagnostik Residual Lanjutan</summary><Diagnostics rows={data.rows} /></details>
          <section className={styles.section} aria-labelledby="historical-records">
            <div className={styles.heading}>
              <h2 id="historical-records">Catatan per jam</h2>
              <button className={styles.action} type="button" onClick={() => exportRecords(data)}>Unduh CSV</button>
            </div>
            <details onToggle={(event) => setTableOpen(event.currentTarget.open)}>
              <summary>Buka tabel ({number.format(data.rows.length)} jam)</summary>
              {tableOpen && <div className={styles.tableFrame} role="region" aria-label="Catatan historis per jam" tabIndex={0}>
                <table>
                  <thead><tr>{headings.map((heading, index) => <th key={heading} scope="col">{heading}{index > 0 && ` (${unit})`}</th>)}</tr></thead>
                  <tbody>{data.rows.map((row) => (
                    <tr key={row.timestamp}>{columns.map((key) => <td key={key}>{row[key] ?? "N/A"}</td>)}</tr>
                  ))}</tbody>
                </table>
              </div>}
            </details>
          </section>
        </>
      )}
    </>
  );
}

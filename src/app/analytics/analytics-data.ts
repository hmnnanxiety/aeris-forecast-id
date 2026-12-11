export const columns = ["timestamp", "actual_pm25", "estimated_pm25", "residual", "absolute_error"] as const;
export type Row = Record<Exclude<(typeof columns)[number], "timestamp">, number | null> & { timestamp: string };

export const measures = [
  ["mae", "MAE"], ["rmse", "RMSE"], ["r2", "R²"], ["count", "Observasi valid"],
  ["mean_actual", "Rata-rata aktual"], ["mean_estimated", "Rata-rata estimasi"],
  ["max_actual", "Aktual tertinggi"], ["mean_residual", "Rata-rata residual"],
] as const;

export type Range = { start: string; end: string };
export type Analytics = Range & {
  rows: Row[];
  metrics: Record<(typeof measures)[number][0], number | null>;
};

export const unit = "µg/m³";
export const firstDay = "2014-01-01";
export const lastDay = "2014-12-31";
const dayMs = 86_400_000;

export function weekFrom(day: string): Range {
  const end = Math.min(Date.parse(day) + 6 * dayMs, Date.parse(lastDay));
  return { start: new Date(end - 6 * dayMs).toISOString().slice(0, 10), end: new Date(end).toISOString().slice(0, 10) };
}

export function rangeError({ start, end }: Range) {
  if (!start || !end || start < firstDay || end > lastDay || end < start) {
    return "Pilih rentang berurutan di tahun 2014.";
  }
  if (Date.parse(end) - Date.parse(start) >= 31 * dayMs) return "Pilih maksimal 31 hari, termasuk tanggal awal dan akhir.";
  return "";
}

export function exportRecords({ start, end, rows }: Analytics) {
  const csv = [columns.join(","), ...rows.map((row) => columns.map((key) => row[key] ?? "").join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `aeris-beijing-${start}-${end}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

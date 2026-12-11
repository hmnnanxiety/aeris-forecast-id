"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";

const data = [
  { feature: "PM_2.5_Lag_1", increase: 114.724 },
  { feature: "PM_2.5_Lag_3", increase: 2.886 },
  { feature: "Titik embun", increase: 2.245 },
  { feature: "Suhu udara", increase: 2.026 },
  { feature: "Kosinus bulan", increase: 0.476 },
];

export default function ImportanceChart() {
  return (
    <figure className="mt-4 bg-surface pt-3">
      <figcaption className="px-3 text-sm font-semibold text-primary">Kenaikan RMSE setelah fitur diacak (µg/m³)</figcaption>
      <div className="metric h-64 min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={data} layout="vertical" margin={{ top: 8, bottom: 8, right: 20, left: 0 }}
            aria-label={data.map(({ feature, increase }) => `${feature}: ${increase} µg/m³`).join("; ")}>
            <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
            <XAxis type="number" domain={[0, 150]} tickCount={4} tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
            <YAxis type="category" dataKey="feature" width={94} tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
            <Bar dataKey="increase" fill="var(--chart-actual)" barSize={20} isAnimationActive={false}>
              <LabelList dataKey="increase" position="right" fontSize={10} fill="var(--foreground)" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

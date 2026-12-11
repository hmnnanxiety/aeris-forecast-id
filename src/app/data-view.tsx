"use client";
import {
  useReducedMotion,
  CardTopProgress,
} from "@/components/ui/telemetry-loader";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,

} from "recharts";

export function useData<T>(url: string, body?: string, delay = 0) {
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>();
  const key = url + (body ?? "");
  useEffect(() => {
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      fetch(url, {
        signal: ctl.signal,
        ...(body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body,
            }
          : {}),
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          return (await r.json()) as T;
        })
        .then((data) => setResult({ key, data }))
        .catch(() => {
          if (!ctl.signal.aborted)
            setResult({ key, error: "Data belum tersedia. Coba lagi." });
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [url, body, key, delay]);
  return {
    data: result?.data,
    pending: key !== result?.key,
    error: result?.key === key ? result.error : undefined,
  };
}

export function Plot({
  rows,
  hours = false,
  busy = false,
}: {
  rows: { x: number; actual: number | null; predicted: number | null; time_label?:string; delta_from_now?:number|null }[];
  hours?: boolean;
  busy?: boolean;
}) {
  const reduced = useReducedMotion();
  const [selected,setSelected]=useState<number|null>(null);
  const point=rows.find(r=>r.x===selected)??rows.at(-1);
  function inspect(state:{activeTooltipIndex?:string|number|null}){const row=rows[Number(state.activeTooltipIndex)];if(state.activeTooltipIndex!=null&&row)setSelected(row.x)}
  const format=(v:number|null|undefined)=>v==null?"—":v.toLocaleString("id-ID",{maximumFractionDigits:2});
  const label = (n: number) =>
    hours
      ? n===0?"Kini":(n > 0 ? "+" + n : n) + "j"
      : new Date(n).toLocaleString("id-ID", {
          timeZone: "UTC",
          day: "2-digit",
          month: "short",
        });
  return (
    <div
      className="plot"
      role="group"
      aria-label={
        hours
          ? "Lintasan PM2.5 dari 12 jam lalu hingga 24 jam ke depan, dalam mikrogram per meter kubik"
          : "Konsentrasi PM2.5 aktual dan prediksi per jam dalam mikrogram per meter kubik"
      }
      aria-busy={busy}
    >
      <CardTopProgress active={busy} />
      <div className="plot-key"><span>Garis putus-putus · Kejadian nyata</span><span>Garis {hours?"solid":"hijau"} · Tebakan Aeris</span><b>Satuan: µg/m³</b></div>
      {point&&<dl className="inspection">{[["Waktu",point.time_label?point.time_label+" lokal":new Date(point.x).toLocaleString("id-ID",{timeZone:"UTC",dateStyle:"short",timeStyle:"short"})+" UTC"],[hours?"Historis":"Aktual",format(point.actual)],["Tebakan Aeris",format(point.predicted)],[hours?"Selisih dari kini":"Selisih",format(hours?point.delta_from_now:point.actual!=null&&point.predicted!=null?point.predicted-point.actual:null)]].map(([l,v])=><div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
      <div className="chart-canvas"><ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} onMouseMove={inspect} onClick={inspect} onTouchMove={inspect} margin={{ left: -14, right: 16, top: 12, bottom:4 }}>
          <CartesianGrid vertical={false} stroke="#dce3dd" />
          <XAxis
            tick={{ fill: "#334155", fontSize: 12 }}
            dataKey="x"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={label}
            ticks={hours?[-12,-6,0,6,12,24]:undefined} interval="preserveStartEnd" padding={{left:8,right:14}} minTickGap={40}
          />
          <YAxis tick={{ fill: "#334155", fontSize: 12 }} width={40} />
          <Tooltip
            labelFormatter={(v) => label(Number(v))}
            content={
              hours
                ? ({ active, payload }) => {
                    const d = payload?.[0]?.payload;
                    if (!active || !d) return null;
                    return (
                      <div className="chart-tip">
                        <b>{d.time_label} lokal</b>
                        <div>{(d.predicted ?? d.actual)?.toFixed(1)} µg/m³</div>
                        <div>
                          Perubahan {d.delta_from_now?.toFixed(1)} µg/m³
                        </div>
                        {d.fc_temp != null && (
                          <small>
                            {d.fc_temp} °C · {d.fc_precip} mm · {d.fc_wind}{" "}
                            km/jam
                          </small>
                        )}
                      </div>
                    );
                  }
                : undefined
            }
          />

          {[15,55].map((y, i) => (
              <ReferenceLine
                key={y}
                y={y}
                ifOverflow="extendDomain"
                stroke="#64748b"
                strokeDasharray="3 5"
                label={{
                  value: ["Batas Baik", "Batas Sensitif"][i],
                  position: "insideTopLeft",
                  fontSize: 12,
                  fill: "#0f172a",
                  stroke: "white",
                  strokeWidth: 3,
                  paintOrder: "stroke",
                }}
              />
            ))}
          {hours && (
            <ReferenceLine
              x={0}
              stroke="#59676c"
              strokeDasharray="4 3"
              label={{ value: "Sekarang", position: "insideTopRight" }}
            />
          )}
          <defs>
            <linearGradient id="prediction-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="linear"
            dataKey="actual"
            name={hours ? "Riwayat" : "Aktual"}
            fill="#e8f7ea"
            stroke="#334155"
            strokeDasharray="5 4"
            connectNulls={false}
            isAnimationActive={!reduced}
            animationDuration={450}
            animationEasing="ease-out"
          />
          {hours && (
            <Area
              name="Prakiraan"
              dataKey="predicted"
              fill="url(#prediction-fill)"
              stroke="none"
              tooltipType="none"
              legendType="none"
              connectNulls={false}
              isAnimationActive={!reduced}
              animationDuration={450}
              animationEasing="ease-out"
            />
          )}
          <Line
            type="linear"
            dataKey="predicted"
            name="Prakiraan"
            stroke={hours ? "var(--accent)" : "#047857"}
            strokeWidth={2.5}
            dot={hours}
            connectNulls={false}
            isAnimationActive={!reduced}
            animationDuration={450}
            animationEasing="ease-out"
          />
        </ComposedChart>
      </ResponsiveContainer></div>
    </div>
  );
}

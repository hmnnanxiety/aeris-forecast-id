"use client";
import { useState } from "react";
import catalog from "@/lib/forecast-catalog.json";
import { Reading } from "@/components/ui/telemetry-loader";
import { Check, LoaderCircle } from "lucide-react";
import { CityPicker } from "@/components/city-picker";
import {
  ForecastPanelsSkeleton,
  SimulatorWorkbenchSkeleton,
} from "@/components/ui/page-skeletons";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Wind,
  CloudRain,
  Thermometer,
  Network,
  Crosshair,
  ArrowUp,
  CloudFog,
} from "lucide-react";
import { Plot, useData } from "../data-view";

type City = { city: string; province: string };
type Option = { id: string; label: string; hint?: string; deg?: number };
type Forecast = {
  cities: City[];
  meta: City & { local_time_label: string; source: string };
  current: {
    pm25: number;
    category_label: string;
    category_tone: string;
    [key: string]: number | string | null;
  };
  history_12h: { offset_h: number; time_label: string; pm25: number | null }[];
  forecast: {
    horizon_h: number;
    pm25: number;
    time_label: string;
    delta_from_now: number;
    fc_temp: number;
    fc_wind: number;
    fc_precip: number;
  }[];
  narrative_summary: string;
  ui_presets: Record<string, Option[]>;
};
const groups = [
  ["baseline_pm25", "Kondisi Debu Awal", "baseline_id"],
  ["wind", "Kecepatan Angin", "wind_id"],
  ["rain", "Curah Hujan", "rain_id"],
  ["thermal", "Suhu & Lembap", "thermal_id"],
] as const;
const compassGroup = ["compass", "Arah Angin", "compass_id"] as const;
const fields = [
  ["wind_speed_10m", "Kecepatan angin (km/j)"],
  ["precipitation", "Hujan (mm)"],
  ["temperature_2m", "Suhu (°C)"],
  ["relative_humidity_2m", "Kelembapan (%)"],
  ["wind_direction_10m", "Asal angin (°)"],
  ["pm25_now", "PM2.5 awal (µg/m³)"],
];
export default function Estimator() {
  const [location, setLocation] = useState("city=Jakarta"),
    [geo, setGeo] = useState(""),
    [retry, setRetry] = useState(0);
  const [action, setAction] = useState("");
  const [choices, setChoices] = useState<Record<string, string>>({}),
    [custom, setCustom] = useState<Record<string, string>>({}),
    [precise, setPrecise] = useState(false);
  const numbers = Object.fromEntries(
    Object.entries(custom)
      .filter(([, v]) => v !== "")
      .map(([k, v]) => [k, Number(v)]),
  );
  const simulated =
    Object.keys(choices).length > 0 ||
    (precise && Object.keys(numbers).length > 0);
  const body = simulated
    ? JSON.stringify({
        simulation: { ...choices, custom: precise ? numbers : {} },
      })
    : undefined;
  const { data, pending, error } = useData<Forecast>(
    "/api/forecast?" + location + (retry ? "&retry=" + retry : ""),
    body,
    precise && simulated ? 250 : 0,
  );
  function reset() {
    setChoices({});
    setCustom({});
    setPrecise(false);
  }
  function locate() {
    if (!navigator.geolocation) {
      setGeo("Lokasi tidak tersedia.");
      return;
    }
    setGeo("Mendeteksi koordinat…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setAction("lokasi");
        reset();
        setRetry((v) => v + 1);
        setLocation(
          `latitude=${p.coords.latitude}&longitude=${p.coords.longitude}`,
        );
        setGeo("");
      },
      () => setGeo("Lokasi belum tersedia. Pilih kota secara manual."),
      { timeout: 10000 },
    );
  }
  const pm = data?.current.pm25 ?? 0;
  const severity =
    pm <= 15 ? "baik" : pm <= 35 ? "sedang" : pm <= 55 ? "sensitif" : "buruk";
  const status = {
    baik: "Baik",
    sedang: "Sedang",
    sensitif: "Sensitif",
    buruk: "Tidak Sehat",
  }[severity];
  const best = data?.forecast.reduce((a, b) => (a.pm25 < b.pm25 ? a : b));
  const direction = data?.current.wind_direction_10m;
  const compass = [
    "Utara",
    "Timur laut",
    "Timur",
    "Tenggara",
    "Selatan",
    "Barat daya",
    "Barat",
    "Barat laut",
  ];
  const limits = [
    [0, 120],
    [0, 100],
    [-10, 55],
    [0, 100],
    [0, 360],
    [0, 500],
  ];
  const presets: Record<string, Option[]> = data?.ui_presets ?? catalog.presets;
  const selectedDirection = presets.compass.find(
    (option) => option.id === choices.compass_id,
  );
  const bearing =
    selectedDirection?.deg ??
    (typeof direction === "number" ? direction : null);
  const bearingLabel =
    selectedDirection?.label ??
    (bearing == null ? null : compass[Math.round(bearing / 45) % 8]);

  function renderGroup([group, title, key]: readonly [string, string, string]) {
    return (
      <fieldset
        key={key}
        role="radiogroup"
        aria-label={title}
        className={group === "compass" ? "compass-card" : undefined}
      >
        {group === "compass" ? (
          <header className="compass-heading">
            <h3>{title}</h3>
            <Badge>
              {bearing == null
                ? "Belum tersedia"
                : `${bearingLabel} · ${bearing}°`}
            </Badge>
          </header>
        ) : (
          <legend>{title}</legend>
        )}
        <div className={group === "compass" ? "compass-grid" : "pills"}>
          {group === "compass" && (
            <span className="compass-center" aria-hidden="true">
              <span>U</span>
              <span>T</span>
              <span>S</span>
              <span>B</span>
              {bearing != null && (
                <ArrowUp
                  style={{
                    transform: "rotate(" + bearing + "deg)",
                  }}
                />
              )}
            </span>
          )}
          {(data?.ui_presets ?? (catalog.presets as Record<string, Option[]>))[
            group
          ].map((o) => (
            <button
              key={o.id}
              role="radio"
              aria-checked={choices[key] === o.id}
              tabIndex={
                choices[key] === o.id ||
                (!choices[key] &&
                  o ===
                    (data?.ui_presets ??
                      (catalog.presets as Record<string, Option[]>))[group][0])
                  ? 0
                  : -1
              }
              onKeyDown={(e) => {
                const keys = [
                  "ArrowLeft",
                  "ArrowUp",
                  "ArrowRight",
                  "ArrowDown",
                ];
                if (!keys.includes(e.key)) return;
                e.preventDefault();
                const nodes = Array.from(
                  e.currentTarget.parentElement!.querySelectorAll("button"),
                );
                const next =
                  nodes[
                    (nodes.indexOf(e.currentTarget) +
                      (keys.indexOf(e.key) < 2 ? -1 : 1) +
                      nodes.length) %
                      nodes.length
                  ];
                next.focus();
                next.click();
              }}
              onClick={() => {
                setAction(key);
                setChoices({ ...choices, [key]: o.id });
              }}
              data-updating={pending && action === key && choices[key] === o.id}
            >
              {group === "wind" ? (
                <Wind />
              ) : group === "rain" ? (
                <CloudRain />
              ) : group === "thermal" ? (
                <Thermometer />
              ) : group === "compass" ? (
                <ArrowUp
                  aria-hidden
                  style={{ transform: `rotate(${o.deg}deg)` }}
                />
              ) : (
                <CloudFog />
              )}
              <span className="preset-copy">
                <strong>{o.label}</strong>
                {o.hint && <small>{o.hint}</small>}
              </span>
              {group !== "compass" && (
                <span className="preset-marker" aria-hidden="true">
                  {choices[key] === o.id && <Check size={14} />}
                </span>
              )}
            </button>
          ))}
        </div>
        {group === "compass" && (
          <p className="compass-note">
            {bearingLabel
              ? `Angin dari ${bearingLabel} dapat membawa partikel dari kota tetangga dalam radius 400 km.`
              : "Pilih arah asal angin untuk menyimulasikan kiriman partikel dari kota tetangga dalam radius 400 km."}
          </p>
        )}
      </fieldset>
    );
  }

  return (
    <article data-severity={severity}>
      <div className="forecast-eyebrow">
        <p className="eyebrow">Prakiraan kota</p>
        <Badge role="status" className="source-pill">
          {pending
            ? action === "reset"
              ? "Memulihkan live…"
              : simulated
                ? precise
                  ? "Menghitung…"
                  : "Mensimulasikan cuaca…"
                : action === "lokasi"
                  ? "Memuat kota terdekat…"
                  : "Memperbarui prakiraan…"
            : simulated
              ? "Mode Simulasi"
              : data?.meta.source === "fallback_cache"
                ? "Arsip data uji"
                : error
                  ? "Data belum tersedia"
                  : "Live Open-Meteo"}
        </Badge>
      </div>
      <h1>Udara di sekitar Anda.</h1>
      <div className="controls forecast-toolbar">
        <CityPicker
          cities={data?.cities ?? catalog.cities}
          value={
            new URLSearchParams(location).get("city") ??
            data?.meta.city ??
            "Lokasi saya"
          }
          onChange={(v) => {
            setAction("");
            reset();
            setLocation("city=" + encodeURIComponent(v));
          }}
        />
        <Button
          variant="outline"
          disabled={geo === "Mendeteksi koordinat…"}
          aria-busy={geo === "Mendeteksi koordinat…"}
          onClick={locate}
        >
          {geo === "Mendeteksi koordinat…" ? (
            <>
              <LoaderCircle className="spin" />
              Mendeteksi koordinat…
            </>
          ) : (
            <>
              <Crosshair />
              Lokasi Saya
            </>
          )}
        </Button>
      </div>
      {geo && geo !== "Mendeteksi koordinat…" && (
        <span className="geo-message" role="status">
          {geo}
        </span>
      )}
      {error ? (
        <button onClick={() => setRetry(retry + 1)}>{error}</button>
      ) : pending || !data ? (
        <ForecastPanelsSkeleton />
      ) : (
        <>
          <div className="weather-grid">
            <Card className="status-card">
              <header className="forecast-card-heading">
                <div>
                  <h2>{data.meta.city}</h2>
                  <p>{data.meta.province}</p>
                </div>
                <Badge>{status}</Badge>
              </header>
              <div className="forecast-reading">
                <div className="forecast-reading-value">
                  <Reading value={pm} />
                  <span>µg/m³</span>
                </div>
                <time>
                  {data.meta.local_time_label} lokal ·{" "}
                  {data.meta.source === "fallback_cache"
                    ? "Arsip"
                    : "Open-Meteo"}
                </time>
              </div>
              <p className="summary">{data.narrative_summary}</p>
              <div className="guides">
                <div>
                  <b>Aktivitas luar</b>
                  <span>
                    {pm > 35
                      ? "Kurangi aktivitas berat"
                      : "Pantau kondisi sekitar"}
                  </span>
                </div>
                <div>
                  <b>Masker</b>
                  <span>
                    {pm > 35
                      ? "Pertimbangkan KN95/KF94"
                      : "Sesuaikan dengan paparan"}
                  </span>
                </div>
                <div>
                  <b>Jam terbaik</b>
                  <span>
                    {best?.time_label} · {best?.pm25.toFixed(1)} µg/m³
                  </span>
                </div>
              </div>
            </Card>
            <div className="context">
              <Card>
                <Wind />
                <h3>Angin</h3>
                <b>{data.current.wind_speed_10m} km/jam</b>
                <small>
                  {typeof direction === "number" ? (
                    <>
                      <ArrowUp
                        size={14}
                        style={{ transform: "rotate(" + direction + "deg)" }}
                      />
                      {compass[Math.round(direction / 45) % 8]}
                    </>
                  ) : (
                    "Arah belum tersedia"
                  )}
                </small>
              </Card>
              <Card>
                <CloudRain />
                <h3>Curah hujan</h3>
                <b>{data.current.precipitation} mm/jam</b>
                <small>
                  {Number(data.current.precipitation) > 0 ? "Hujan" : "Kering"}
                </small>
              </Card>
              <Card>
                <Thermometer />
                <h3>Suhu &amp; lembap</h3>
                <b>{data.current.temperature_2m} °C</b>
                <small>{data.current.relative_humidity_2m}% RH</small>
              </Card>
              <Card>
                <Network />
                <h3>Kiriman udara tetangga</h3>
                <b>{Number(data.current.upwind_pm25).toFixed(1)} µg/m³</b>
                <Tooltip>
                  <TooltipTrigger>Apa itu upwind?</TooltipTrigger>
                  <TooltipContent>
                    Kadar partikel dari kota dalam radius 400 km, ditimbang
                    menurut jarak dan arah angin.
                  </TooltipContent>
                </Tooltip>
              </Card>
            </div>
          </div>
          <section>
            <h2>Lintasan PM2.5</h2>
            <p>12 jam terakhir hingga 24 jam ke depan · µg/m³</p>
            <Plot
              busy={pending}
              hours
              rows={[
                ...data.history_12h.map((v) => ({
                  ...v,
                  delta_from_now: v.pm25 === null ? null : v.pm25 - pm,
                  x: v.offset_h,
                  actual: v.pm25,
                  predicted: v.offset_h === 0 ? v.pm25 : null,
                })),
                ...data.forecast.map((v) => ({
                  ...v,
                  x: v.horizon_h,
                  actual: null,
                  predicted: v.pm25,
                })),
              ]}
            />
            <div className="milestones">
              {data.forecast.map((v) => (
                <Card key={v.horizon_h}>
                  <b>+{v.horizon_h} Jam</b>
                  <time>{v.time_label}</time>
                  <strong>{v.pm25.toFixed(1)} µg/m³</strong>
                  <span className={v.delta_from_now > 0 ? "rising" : "falling"}>
                    {v.delta_from_now > 0 ? "↑" : "↓"}{" "}
                    {Math.abs(v.delta_from_now).toFixed(1)}
                  </span>
                  <small>
                    {v.fc_temp} °C · {v.fc_precip} mm
                  </small>
                </Card>
              ))}
            </div>
            <small>
              Data grid Copernicus CAMS dapat berbeda dari sensor jalan. Label
              per jam bersifat indikatif. Pedoman WHO menggunakan rerata 24 jam.
            </small>
          </section>
        </>
      )}
      {!error && pending && (!data || (!simulated && action !== "reset")) ? (
        <SimulatorWorkbenchSkeleton />
      ) : (
        <section id="simulasi" className="simulator-workbench">
          <header className="simulator-heading">
            <h2>Simulasi Perubahan Cuaca</h2>
            <Badge>Kontrol Interaktif · Klik Opsi</Badge>
          </header>
          <p className="simulator-helper">
            Pilih skenario cuaca di bawah untuk menguji dampaknya terhadap
            lintasan PM2.5 24 jam ke depan.
          </p>
          <div className="simulator-toolbar">
            <Tabs
              value={precise ? "angka" : "awam"}
              onValueChange={(v) => setPrecise(v === "angka")}
            >
              <TabsList>
                <TabsTrigger value="awam">Simple Mode</TabsTrigger>
                <TabsTrigger value="angka">Advanced Mode</TabsTrigger>
              </TabsList>
            </Tabs>
            {(simulated || (action === "reset" && pending)) && (
              <Button
                disabled={action === "reset" && pending}
                onClick={() => {
                  setAction("reset");
                  reset();
                }}
              >
                {action === "reset" && pending ? (
                  <>
                    <LoaderCircle className="spin" />
                    Memulihkan live…
                  </>
                ) : (
                  "Reset ke Kondisi Live"
                )}
              </Button>
            )}
          </div>
          {!precise && (
            <div className="simulator-grid">
              <div className="simulator-options">{groups.map(renderGroup)}</div>
              {renderGroup(compassGroup)}
            </div>
          )}
          {precise && (
            <div className="controls">
              {fields.map(([k, l], i) => (
                <label key={k}>
                  {l}
                  <output>
                    {custom[k] ??
                      data?.current[k === "pm25_now" ? "pm25" : k] ??
                      "—"}
                  </output>
                  <Slider
                    aria-label={l}
                    min={limits[i][0]}
                    max={limits[i][1]}
                    step={0.1}
                    value={[
                      Number(
                        custom[k] ??
                          data?.current[k === "pm25_now" ? "pm25" : k] ??
                          0,
                      ),
                    ]}
                    onValueChange={(v) =>
                      setCustom({
                        ...custom,
                        [k]: String(Array.isArray(v) ? v[0] : v),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          )}
        </section>
      )}
    </article>
  );
}

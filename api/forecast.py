import json
import math
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd
import requests

from aeris_data import BUNDLE, CITIES, HOURS, Endpoint, holdout

WEATHER = ["temperature_2m", "relative_humidity_2m", "precipitation", "wind_speed_10m"]
DIR = "wind_direction_10m"
PRESETS = {
    "wind": ("wind", {"speed_kmh": WEATHER[3]}),
    "rain": ("rain", {"precip_mm": WEATHER[2]}),
    "thermal": ("thermal", {"temp_c": WEATHER[0], "rh_pct": WEATHER[1]}),
    "baseline": ("baseline_pm25", {"pm25": "pm25_now"}),
    "compass": ("compass", {"deg": DIR}),
}


def number(value, low, high):
    n = float(value)
    if not low <= n <= high:
        raise ValueError("Angka di luar rentang.")
    return n


def geometry(lat, lon, city):
    a, b = map(math.radians, [lat, city["latitude"]])
    dl = math.radians(city["longitude"] - lon)
    hav = math.sin((b-a)/2)**2 + math.cos(a)*math.cos(b)*math.sin(dl/2)**2
    bearing = math.atan2(math.sin(dl)*math.cos(b), math.cos(a)*math.sin(b)-math.sin(a)*math.cos(b)*math.cos(dl))
    return 12742 * math.asin(min(1, math.sqrt(hav))), bearing


def target(args):
    if "latitude" in args or "longitude" in args:
        lat = number(args.get("latitude"), -90, 90)
        lon = number(args.get("longitude"), -180, 180)
        city = min(CITIES, key=lambda c: geometry(lat, lon, c)[0])
        return dict(city, latitude=lat, longitude=lon,
                    elevation=number(args.get("elevation", city["elevation"]), -500, 9000))
    for c in CITIES:
        if c["city"] == args.get("city", "Jakarta"):
            return c
    raise ValueError("Kota tidak ditemukan.")


def scenario(raw):
    if isinstance(raw, str):
        raw = json.loads(raw)
    if not isinstance(raw, dict):
        raise ValueError("Simulasi tidak valid.")
    result = {}
    for key, (group, fields) in PRESETS.items():
        if key+"_id" in raw:
            option = next((o for o in BUNDLE["ui_presets"][group] if o["id"] == raw[key+"_id"]), None)
            if option is None:
                raise ValueError("Pilihan simulasi tidak valid.")
            result.update({field: option[k] for k, field in fields.items()})
    bounds = dict(zip(WEATHER + [DIR, "pm25_now"], [(-90, 65), (0, 100), (0, 2000), (0, 500), (0, 360), (0, 10000)]))
    custom = raw.get("custom", {})
    if not isinstance(custom, dict) or custom.keys() - bounds.keys():
        raise ValueError("Parameter simulasi tidak valid.")
    result.update({k: number(v, *bounds[k]) for k, v in custom.items()})
    return result


def fetch(host, path, fields, locations, *, past_days=3, forecast_days=2, timeout=(3, 6)):
    params = {k: ",".join(str(c[k]) for c in locations) for k in ("latitude", "longitude")}
    params.update(hourly=",".join(fields), timezone="UTC", past_days=past_days, forecast_days=forecast_days)
    response = requests.get(f"https://{host}.open-meteo.com/v1/{path}", params=params, timeout=timeout)
    response.raise_for_status()
    data = response.json()
    frames = []
    for item in data if isinstance(data, list) else [data]:
        frame = pd.DataFrame(item["hourly"]).set_index("time")
        frame.index = pd.to_datetime(frame.index, utc=True)
        frames.append(frame)
    if len(frames) != len(locations):
        raise ValueError("Data lokasi belum lengkap.")
    return frames


def snapshot(city, neighbors):
    with ThreadPoolExecutor(max_workers=2) as pool:
        weather = pool.submit(fetch, "api", "forecast", WEATHER+[DIR], [city]+[c for c, _, _ in neighbors])
        air = fetch("air-quality-api", "air-quality", ["pm2_5"], [city]+[c for c, _, _ in neighbors])
        w = weather.result()[0]
    t = pd.Timestamp.now(tz="UTC").floor("h")
    times = pd.date_range(end=t, periods=72, freq="h")
    hist = air[0].pm2_5.reindex(times)
    needed = [t]+[t+pd.Timedelta(hours=h) for h in HOURS]
    if hist.isna().any() or w.loc[needed, WEATHER].isna().any().any() or pd.isna(w.at[t, DIR]):
        raise ValueError("Data jam ini belum lengkap.")
    nearby = [f.pm2_5.get(t, np.nan) for f in air[1:]]
    return t, hist, w, nearby, "live_open_meteo"


def cached(city, neighbors):
    frame = holdout()
    w = frame[frame.city == city["city"]].set_index("time")
    t = w.index.max()-pd.Timedelta(hours=24)
    hist = w.pm25_now.reindex(pd.date_range(end=t, periods=72, freq="h"))
    nearby = frame[frame.time == t].set_index("city").pm25_now
    return t, hist, w, [nearby.get(c["city"], np.nan) for c, _, _ in neighbors], "fallback_cache"


def category(pm):
    for bound, label, tone in [(15.0, "Baik", "green"), (25.0, "Sedang", "amber"),
                               (37.5, "Tidak Sehat untuk Kelompok Sensitif", "amber")]:
        if pm <= bound:
            return label, tone
    return "Tidak Sehat", "red"


def neighbors_for(city):
    neighbors = []
    for c in CITIES:
        dist, bearing = geometry(city["latitude"], city["longitude"], c)
        if 0 < dist <= BUNDLE["radius_km"]:
            neighbors.append((c, dist, bearing))
    return neighbors


def forecast(args):
    city = target(args)
    overrides = scenario(args.get("simulation", {}))
    neighbors = neighbors_for(city)
    try:
        t, hist, weather, nearby, source = snapshot(city, neighbors)
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError):
        t, hist, weather, nearby, source = cached(city, neighbors)
    return infer(city, neighbors, overrides, (t, hist, weather, nearby, source))


def infer(city, neighbors, overrides, inputs):
    t, hist, weather, nearby, source = inputs
    local = t + pd.Timedelta(hours=round(city["longitude"]/15))
    row = {k: city[k] for k in ("latitude", "longitude", "elevation", "city_id")}
    row.update(weather.loc[t, WEATHER].to_dict())
    original = float(hist.iloc[-1])
    pm = overrides.get("pm25_now", original)
    factor = pm/max(original, 1) if "pm25_now" in overrides else 1
    angle = overrides.get(DIR, weather.loc[t].get(DIR, np.nan))
    row.update(overrides)
    rad = np.deg2rad(angle)
    speed = row[WEATHER[3]]
    weights = [(max(0, math.cos(rad-b))/max(d, 10), v) for (_, d, b), v in zip(neighbors, nearby)
               if np.isfinite(v) and np.isfinite(rad)]
    total = sum(w for w, _ in weights)
    upwind = sum(w*v for w, v in weights)/total if total else pm
    if not np.isfinite(angle):
        upwind = weather.at[t, "upwind_pm25"]
    row.update(pm25_now=pm, wind_u=speed*np.cos(rad), wind_v=speed*np.sin(rad),
               upwind_pm25=upwind, upwind_advection_flux=speed*(upwind-pm), is_weekend=float(local.dayofweek>=5))
    for key, phase in [("hour", local.hour/24), ("month", local.month/12)]:
        row[key+"_sin"], row[key+"_cos"] = np.sin(2*np.pi*phase), np.cos(2*np.pi*phase)
    for lag in [1, 3, 6, 24]:
        row[f"pm25_lag_{lag}"] = hist.iloc[-1-lag]*factor
    for n in [24, 72]:
        trend = hist.tail(n).mean()*factor
        row[f"trend_{n}h"], row[f"seasonal_{n}h"] = trend, pm-trend
    predictions = []
    for h in HOURS:
        fc = {k: overrides.get(k, weather.at[t+pd.Timedelta(hours=h), k]) for k in WEATHER}
        row.update({f"fc_{k}_h{h}": v for k, v in fc.items()})
        model = BUNDLE["models"][h]
        x = pd.DataFrame([row], columns=model["features"])
        x["city_id"] = x.city_id.astype("category")
        delta = model["model"].predict(x)[0]
        value = max(0., float(np.expm1(np.log1p(max(0., pm))+delta)))
        predictions.append(dict(horizon_h=h, time_label=(local+pd.Timedelta(hours=h)).strftime("%H:%M"),
                                pm25=value, delta_from_now=value-pm, category_label=category(value)[0],
                                **dict(zip(["fc_temp","fc_rh","fc_precip","fc_wind"], fc.values()))))
    label, tone = category(pm)
    change = predictions[-1]["delta_from_now"]
    verb = "naik" if change >= 0 else "turun"
    context = ("Prakiraan mencatat hujan dalam 24 jam ke depan." if any(f["fc_precip"] > 0 for f in predictions) else "Prakiraan cuaca menunjukkan kondisi kering pada kelima horizon.")
    return dict(meta=dict(**city, timestamp_utc=t.isoformat(), local_time_label=local.strftime("%d/%m %H:%M"),
                          source=source, model_version=BUNDLE["version"]),
                current=dict(pm25=pm, category_label=label, category_tone=tone, wind_direction_10m=angle,
                             upwind_pm25=upwind, **{k: row[k] for k in WEATHER}),
                history_12h=[dict(offset_h=i, time_label=(local+pd.Timedelta(hours=i)).strftime("%H:%M"),
                                  pm25=pm if i==0 else hist.iloc[i-1]) for i in range(-12,1)],
                forecast=predictions, narrative_summary=f"Dalam 24 jam, PM2.5 di {city['city']} diperkirakan {verb} {abs(change):.1f} µg/m³. {context}",
                ui_presets=BUNDLE["ui_presets"], cities=CITIES)


class handler(Endpoint):
    def do_GET(self):
        self.respond(forecast)

    def do_POST(self):
        self.respond(forecast, body=True)

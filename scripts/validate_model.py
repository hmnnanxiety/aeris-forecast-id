"""Backtest production inference against recent Open-Meteo model data."""
import json
import math
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys

os.environ.setdefault("OMP_NUM_THREADS", "1")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import numpy as np
import pandas as pd

from aeris_data import BUNDLE, HOURS, clean
from api.forecast import DIR, WEATHER, fetch, infer, neighbors_for, scenario, target

CITIES = ("Jakarta", "Bandung", "Yogyakarta", "Surabaya", "Medan",
          "Palembang", "Pontianak", "Makassar", "Denpasar", "Jayapura")
THRESHOLDS = (35, 55)


def recent_data(targets, neighbors):
    locations = {c["city"]: c for c in targets}
    for group in neighbors.values():
        locations.update((c["city"], c) for c, _, _ in group)
    options = dict(past_days=14, forecast_days=1, timeout=(8, 60))

    def download(host, path, fields, cities):
        result = {}
        for start in range(0, len(cities), 10):
            batch = cities[start:start + 10]
            frames = fetch(host, path, fields, batch, **options)
            result.update((c["city"], frame) for c, frame in zip(batch, frames))
        return result

    with ThreadPoolExecutor(max_workers=2) as pool:
        air = pool.submit(download, "air-quality-api", "air-quality", ["pm2_5"], list(locations.values()))
        weather = download("api", "forecast", WEATHER + [DIR], targets)
        return air.result(), weather


def metric(rows):
    pred, actual, baseline = (rows[column].to_numpy() for column in ("pred", "actual", "baseline"))
    error = pred - actual
    mae = np.abs(error).mean()
    persistence = np.abs(baseline - actual).mean()
    events = {}
    for threshold in THRESHOLDS:
        observed, estimated = actual > threshold, pred > threshold
        tp = np.sum(observed & estimated)
        fp = np.sum(~observed & estimated)
        fn = np.sum(observed & ~estimated)
        events[threshold] = dict(accuracy=np.mean(observed == estimated),
                                 precision=tp / (tp + fp) if tp + fp else None,
                                 recall=tp / (tp + fn) if tp + fn else None,
                                 f1=2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else None,
                                 positives=int(observed.sum()), predicted_positives=int(estimated.sum()))
    return dict(n=len(rows), mae=mae, rmse=np.sqrt(np.mean(error**2)), bias=error.mean(),
                persistence_mae=persistence, skill_pct=100 * (1 - mae / persistence) if persistence else None,
                events=events)


def backtest(targets, neighbors, air, weather, start, end):
    samples, contexts = [], {}
    for city in targets:
        name = city["city"]
        print(f"Backtesting {name}", flush=True)
        w = weather[name]
        pm = air[name]["pm2_5"]
        group = neighbors[name]
        for origin in pd.date_range(start, end, freq="h", inclusive="left"):
            history = pm.reindex(pd.date_range(end=origin, periods=72, freq="h"))
            valid_times = [origin + pd.Timedelta(hours=h) for h in HOURS]
            if history.isna().any() or w.reindex([origin])[WEATHER + [DIR]].isna().any().any():
                continue
            if w.reindex(valid_times)[WEATHER].isna().any().any():
                continue
            nearby = [air[c["city"]]["pm2_5"].get(origin, np.nan) for c, _, _ in group]
            inputs = origin, history, w, nearby, "historical_open_meteo"
            observations = pm.reindex(valid_times).where(lambda series: series.index < end)
            if observations.isna().all():
                continue
            predictions = infer(city, group, {}, inputs)["forecast"]
            for point, timestamp, actual in zip(predictions, valid_times, observations):
                if pd.isna(actual):
                    continue
                local = timestamp + pd.Timedelta(hours=round(city["longitude"] / 15))
                samples.append(dict(city=name, horizon=point["horizon_h"], local_hour=local.hour,
                                    origin_utc=origin.isoformat(), valid_utc=timestamp.isoformat(),
                                    pred=point["pm25"], actual=actual, baseline=history.iloc[-1]))
            contexts[name] = city, group, inputs
    return pd.DataFrame(samples), contexts


def stress(contexts):
    checks = []
    for name, (city, group, inputs) in contexts.items():
        def prediction(neighbors, snapshot, **custom):
            result = infer(city, neighbors, scenario({"custom": custom}), snapshot)
            return [p["pm25"] for p in result["forecast"]]

        def record(test, first, second, predicate):
            for horizon, a, b in zip(HOURS, first, second):
                checks.append(dict(test=test, city=name, horizon=horizon, reference=a, counterfactual=b,
                                   status="PASS" if predicate(a, b) else "FAIL"))

        dry = prediction(group, inputs, precipitation=0)
        wet = prediction(group, inputs, precipitation=15)
        record("Rain washout", dry, wet, lambda a, b: b <= a + 1e-9)
        if group:
            neighbor = min(group, key=lambda item: item[1])
            angle = math.degrees(neighbor[2]) % 360
            synthetic = (*inputs[:3], [120.], inputs[4])
            away = prediction([neighbor], synthetic, pm25_now=20, wind_speed_10m=25, wind_direction_10m=(angle + 180) % 360)
            toward = prediction([neighbor], synthetic, pm25_now=20, wind_speed_10m=25, wind_direction_10m=angle)
            record("Upwind advection", away, toward, lambda a, b: b > a + 1e-9)
        else:
            checks.append(dict(test="Upwind advection", city=name, status="SKIP", reason="No modeled neighbor within 400 km"))
        clean_air = prediction(group, inputs, pm25_now=0, precipitation=0, wind_speed_10m=0)
        storm = prediction(group, inputs, pm25_now=0, precipitation=150, wind_speed_10m=120, relative_humidity_2m=100)
        record("Finite and non-negative", clean_air, storm, lambda a, b: all(math.isfinite(v) and v >= 0 for v in (a, b)))
    return checks


def markdown(report):
    lines = ["# Aeris model validation", "", report["method"], "",
             f"Window (UTC) {report['start_utc']} to {report['end_utc']}, end exclusive",
             f"Model {report['model_version']}", "",
             "| Horizon | Samples | MAE | RMSE | Bias | Persistence MAE | Skill |",
             "|---|---:|---:|---:|---:|---:|---:|"]
    for horizon, row in report["horizons"].items():
        skill = f"{row['skill_pct']:.1f}%" if row["skill_pct"] is not None else "N/A"
        lines.append(f"| +{horizon}h | {row['n']} | {row['mae']:.2f} | {row['rmse']:.2f} | {row['bias']:+.2f} | {row['persistence_mae']:.2f} | {skill} |")
    lines += ["", "## Pollution threshold detection", "",
              "| Horizon | Threshold | Accuracy | Precision | Recall | F1 |",
              "|---|---:|---:|---:|---:|---:|"]
    for horizon, row in report["horizons"].items():
        for threshold, scores in row["events"].items():
            values = ["N/A" if scores[key] is None else f"{scores[key]:.3f}" for key in ("accuracy", "precision", "recall", "f1")]
            lines.append(f"| +{horizon}h | > {threshold} | " + " | ".join(values) + " |")
    lines += ["", "## Stress checks", "", "| Test | Pass | Fail | Skip |", "|---|---:|---:|---:|"]
    for test in dict.fromkeys(check["test"] for check in report["stress"]):
        counts = [sum(c["test"] == test and c["status"] == result for c in report["stress"]) for result in ("PASS", "FAIL", "SKIP")]
        lines.append(f"| {test} | {counts[0]} | {counts[1]} | {counts[2]} |")
    lines += ["", "## City and local-hour detail", "",
              "The companion JSON contains per-city, per-horizon metrics, local valid-hour bias profiles, sample coverage, and each counterfactual result."]
    return "\n".join(lines) + "\n"


def main():
    targets = [target({"city": name}) for name in CITIES]
    neighbors = {c["city"]: neighbors_for(c) for c in targets}
    end = pd.Timestamp.now(tz="UTC").floor("h")
    start = end - pd.Timedelta(days=10)
    air, weather = recent_data(targets, neighbors)
    samples, contexts = backtest(targets, neighbors, air, weather, start, end)
    if samples.empty or set(samples.city) != set(CITIES) or set(samples.horizon) != set(HOURS):
        raise RuntimeError("Open-Meteo returned insufficient data for the requested cities and horizons.")
    report = clean(dict(
        method="Rolling-origin retrospective backtest using Open-Meteo CAMS modeled PM2.5 and historical weather valid at each target hour. Target-hour weather approximates known weather, so scores omit forecast-weather error. CAMS is a modeled reference. Threshold metrics use strict exceedance.",
        start_utc=start.isoformat(), end_utc=end.isoformat(), model_version=BUNDLE["version"],
        horizons={h: metric(rows) for h, rows in samples.groupby("horizon")},
        cities={city: {h: metric(rows) for h, rows in group.groupby("horizon")} for city, group in samples.groupby("city")},
        hourly={city: {h: {f"{hour:02}:00": metric(rows) for hour, rows in group.groupby("local_hour")}
                       for h, group in city_rows.groupby("horizon")}
                for city, city_rows in samples.groupby("city")},
        stress=stress(contexts),
    ))
    output = ROOT / "reports"
    output.mkdir(exist_ok=True)
    (output / "model_validation_metrics.json").write_text(json.dumps(report, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    summary = markdown(report)
    (output / "model_validation_report.md").write_text(summary, encoding="utf-8")
    print(summary)


if __name__ == "__main__":
    main()

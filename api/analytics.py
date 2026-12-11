from datetime import timedelta
from functools import lru_cache
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import numpy as np
import pandas as pd

from aeris_api import BEIJING_TIME, InputError, JsonHandler, get_model, parse_date
from model_utils import DIRECTIONS, NONNEG, RAW, predict

DATA = Path(__file__).resolve().parent.parent / "artifacts" / "test_2014.csv"


@lru_cache(maxsize=1)
def load_observations():
    data = pd.read_csv(DATA)
    numeric = [field for field in [*RAW, "Actual"] if field != "cbwd"]
    data[numeric] = data[numeric].apply(pd.to_numeric, errors="coerce")
    timestamps = pd.to_datetime(data[["year", "month", "day", "hour"]], errors="coerce")
    ints = ["year", "month", "day", "hour", "Is", "Ir"]
    valid = (
        np.isfinite(data[numeric]).all(axis=1)
        & (data[ints] % 1 == 0).all(axis=1)
        & data["hour"].between(0, 23)
        & (data[[*NONNEG, "Actual"]] >= 0).all(axis=1)
        & (data["PRES"] > 0)
        & data["cbwd"].isin(DIRECTIONS)
        & timestamps.dt.year.eq(2014)
    )
    observations = data.loc[valid].set_index(pd.DatetimeIndex(timestamps[valid]))
    return observations.sort_index()


def summarize(actual, estimated):
    residual = actual - estimated
    count = len(actual)
    squared_error = np.square(residual)
    variance_sum = np.square(actual - actual.mean()).sum() if count else 0
    return {
        "mae": float(np.abs(residual).mean()) if count else None,
        "rmse": float(np.sqrt(squared_error.mean())) if count else None,
        "r2": float(1 - squared_error.sum() / variance_sum) if count >= 2 and variance_sum else None,
        "count": count,
        "mean_actual": float(actual.mean()) if count else None,
        "mean_estimated": float(estimated.mean()) if count else None,
        "max_actual": float(actual.max()) if count else None,
        "mean_residual": float(residual.mean()) if count else None,
    }


def analyze(start=None, end=None):
    if start is not None:
        start = parse_date(start, "start")
    if end is not None:
        end = parse_date(end, "end")
    if any(day.year != 2014 for day in (start, end) if day is not None):
        raise InputError("Analytics dates must be in 2014.")
    observations = load_observations()
    start = start or end or observations.index.min().date()
    end = end or start
    if not 0 <= (end - start).days < 31:
        raise InputError("Choose an ordered date range of up to 31 days, inclusive.")

    hours = pd.date_range(start, end + timedelta(days=1), freq="h", inclusive="left")
    selected = observations.loc[hours[0]:hours[-1]]
    actual = selected["Actual"].to_numpy()
    estimated = predict(get_model(), selected).to_numpy() if len(selected) else np.array([])
    residual = actual - estimated
    columns = ["actual_pm25", "estimated_pm25", "residual", "absolute_error"]
    series = pd.DataFrame(
        dict(zip(columns, [actual, estimated, residual, np.abs(residual)])),
        index=selected.index,
    ).reindex(hours)
    series.insert(0, "timestamp", [hour.isoformat() for hour in hours.tz_localize(BEIJING_TIME)])
    rows = series.astype(object).where(series.notna(), None).to_dict("records")
    return {
        "start": start.isoformat(),
        "end": end.isoformat(),
        "metrics": summarize(actual, estimated),
        "rows": rows,
    }


class handler(JsonHandler):
    def do_GET(self):
        self.respond(self.analytics_from_query)

    def analytics_from_query(self):
        query = parse_qs(urlsplit(self.path).query, keep_blank_values=True)
        dates = {}
        for key in ("start", "end"):
            if key in query:
                if len(query[key]) != 1:
                    raise InputError(f"Specify {key} only once.")
                dates[key] = query[key][0]
        return analyze(**dates)

import json
import math
from functools import lru_cache
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent / "artifacts"
BUNDLE = joblib.load(ROOT / "indonesia_pm25_forecaster.joblib")
CITIES = BUNDLE["city_meta"]
HOURS = BUNDLE["horizons"]


@lru_cache(maxsize=1)
def holdout():
    frame = pd.read_csv(ROOT / "test_indonesia_2026.csv")
    frame["time"] = pd.to_datetime(frame["time"], utc=True)
    return frame.sort_values("time")


def clean(value):
    if isinstance(value, dict):
        return {str(k): clean(v) for k, v in value.items()}
    if isinstance(value, (tuple, list)):
        return [clean(v) for v in value]
    if isinstance(value, np.generic):
        return clean(value.item())
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


class Endpoint(BaseHTTPRequestHandler):
    def respond(self, function, body=False):
        try:
            params = dict(parse_qsl(urlsplit(self.path).query))
            if body:
                size = int(self.headers.get("Content-Length", 0))
                if not 0 < size <= 16384:
                    raise ValueError("Ukuran permintaan tidak valid.")
                data = json.loads(self.rfile.read(size))
                if not isinstance(data, dict):
                    raise ValueError("Gunakan objek JSON.")
                params.update(data)
            payload, status = function(params), 200
        except (ValueError, TypeError) as exc:
            payload, status = {"error": str(exc)}, 400
        except Exception:
            self.log_error("Gagal memuat data Aeris")
            payload, status = {"error": "Data belum tersedia."}, 503
        encoded = json.dumps(clean(payload), allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

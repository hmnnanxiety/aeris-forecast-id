import json
import math
import sys

import pandas as pd

from aeris_api import InputError, JsonHandler, get_model, parse_date
from model_utils import DIRECTIONS, FEATURES, NONNEG, encode, predict_encoded


def estimate(payload):
    if not isinstance(payload, dict):
        raise InputError("The request body must be a JSON object.")

    observation_date = parse_date(payload.get("date"), "date")
    # The encoder uses the year only for its index. A leap year keeps every
    # valid month/day within pandas' timestamp bounds.
    raw = {"year": 2000, "month": observation_date.month, "day": observation_date.day}
    for field in ["hour", *FEATURES[:9]]:
        value = payload.get(field)
        if (
            type(value) not in (int, float)
            or abs(value) > sys.float_info.max
            or not math.isfinite(value)
        ):
            raise InputError(f"{field} must be a finite number.")
        if field in ("hour", "Is", "Ir") and value != int(value):
            raise InputError(f"{field} must be an integer.")
        if field == "hour" and not 0 <= value <= 23:
            raise InputError("hour must be between 0 and 23.")
        if field in NONNEG and value < 0:
            raise InputError(f"{field} must be non-negative.")
        if field == "PRES" and value <= 0:
            raise InputError("PRES must be greater than zero.")
        raw[field] = int(value) if field == "hour" else float(value)

    raw["cbwd"] = payload.get("cbwd")
    if raw["cbwd"] not in DIRECTIONS:
        raise InputError("cbwd must be NE, NW, SE, or cv.")

    features = encode(pd.DataFrame([raw]))
    bundle = get_model()
    prediction = float(predict_encoded(bundle, features).iloc[0])
    warnings = []
    if raw["DEWP"] > raw["TEMP"]:
        warnings.append("Dew point exceeds air temperature.")
    if not 2010 <= observation_date.year <= 2014:
        warnings.append("Date is outside the model's 2010–2014 data period.")
    if prediction < 0:
        warnings.append("The model returned a negative PM2.5 estimate.")
    return {
        "prediction": prediction,
        "engineered_features": features.iloc[0].to_dict(),
        "warnings": warnings,
        "model_meta": {
            "name": bundle["name"],
            "sklearn_version": bundle["sklearn_version"],
            "timezone": "UTC+08:00",
        },
    }


class handler(JsonHandler):
    def do_POST(self):
        self.respond(self.predict_from_body)

    def predict_from_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 16384:
                raise ValueError
            payload = json.loads(self.rfile.read(length))
        except (ValueError, RecursionError):
            raise InputError("Send a valid JSON body of up to 16 KiB.") from None
        return estimate(payload)

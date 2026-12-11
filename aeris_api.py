import json
import logging
import re
from datetime import date, timedelta, timezone
from functools import lru_cache
from http.server import BaseHTTPRequestHandler

from model_utils import load_bundle

BEIJING_TIME = timezone(timedelta(hours=8))
get_model = lru_cache(maxsize=1)(load_bundle)


class InputError(ValueError):
    pass


def parse_date(value, field):
    if isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        try:
            return date.fromisoformat(value)
        except ValueError:
            pass
    raise InputError(f"{field} must be a valid date in YYYY-MM-DD format.")


class JsonHandler(BaseHTTPRequestHandler):
    def respond(self, operation):
        try:
            body = json.dumps(operation(), allow_nan=False).encode("utf-8")
            status = 200
        except InputError as error:
            body = json.dumps({"error": str(error)}).encode("utf-8")
            status = 400
        except Exception:
            logging.exception("Aeris request failed")
            body = b'{"error":"The request could not be completed."}'
            status = 500
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

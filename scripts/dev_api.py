import argparse
import subprocess
import sys
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from aeris_data import Endpoint
from api.analytics import handler as AnalyticsHandler
from api.forecast import handler as ForecastHandler

ROUTES = {
    "/api/analytics": AnalyticsHandler,
    "/api/forecast": ForecastHandler,
}


class LocalHandler(Endpoint):
    def dispatch(self):
        handler = ROUTES.get(urlsplit(self.path).path)
        if handler is None:
            self.send_error(404)
            return
        method = getattr(handler, f"do_{self.command}", None)
        if method is None:
            self.send_error(405)
            return
        method(self)

    do_GET = dispatch
    do_POST = dispatch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--with-next", action="store_true")
    args, next_args = parser.parse_known_args()
    if next_args and not args.with_next:
        parser.error("Next.js arguments require --with-next")

    with ThreadingHTTPServer(("127.0.0.1", 8000), LocalHandler) as server:
        print("Aeris API listening on http://127.0.0.1:8000", flush=True)
        if not args.with_next:
            server.serve_forever()
            return 0

        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            return subprocess.call(
                ["node", str(ROOT / "node_modules/next/dist/bin/next"), "dev", *next_args],
                cwd=ROOT,
            )
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)

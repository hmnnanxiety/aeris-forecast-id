from aeris_data import BUNDLE, CITIES, Endpoint, holdout


def analytics(params):
    city = params.get("city", "ALL")
    h = str(params.get("horizon", "1"))
    limit = int(params.get("limit", 168))
    if h not in {"1", "6", "24"} or limit < 1:
        raise ValueError("Horizon atau jumlah jam tidak valid.")
    frame = holdout()
    if city != "ALL":
        frame = frame[frame.city == city]
    if frame.empty:
        raise ValueError("Kota tidak ditemukan.")
    series = frame.groupby("time")[[f"target_h{h}", f"pred_h{h}"]].mean()
    series = series.resample("h").asfreq().tail(limit)
    actual, pred = frame[f"target_h{h}"], frame[f"pred_h{h}"]
    paired = actual.notna() & pred.notna() & frame.pm25_now.notna()
    return {"metrics": BUNDLE["metrics"], "cities": [c["city"] for c in CITIES],
            "summary": {"count": int(paired.sum()), "mae": (actual-pred)[paired].abs().mean(),
                        "persistence_mae": (actual-frame.pm25_now)[paired].abs().mean()},
            "series": [{"time": t.isoformat(), "actual": a, "predicted": p}
                       for t, a, p in series.itertuples()]}


class handler(Endpoint):
    def do_GET(self):
        self.respond(analytics)

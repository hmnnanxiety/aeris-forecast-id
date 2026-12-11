# AGENTS.md — Aeris (PM2.5 Estimator)
- **Architecture:** Next.js App Router (`src/`) + Vercel Python Serverless Functions (`api/`). No DB, no auth.
- **ML Artifacts:** `artifacts/pm25_model.joblib` & `artifacts/test_2014.csv`. NEVER retrain or alter model weights. Maintain strict numerical parity (`<= 1e-6`) with legacy `model_utils.py`.
- **17-Feature Order:** `DEWP`, `TEMP`, `PRES`, `Iws`, `Is`, `Ir`, `PM_2.5_Lag_1`, `PM_2.5_Lag_3`, `PM_2.5_Lag_24`, `hour_sin`, `hour_cos`, `month_sin`, `month_cos`, `cbwd_NE`, `cbwd_NW`, `cbwd_SE`, `cbwd_cv`.
- **Design System:** Editorial Environmental Intelligence (`#183E32` Forest, `#F5F6F2` Canvas, `Geist` + `Geist Mono` with `tabular-nums`). Forbidden: bento grids, glassmorphism, neon gradients, sidebars, emojis, AQI/health labels, or clamping negative predictions to 0.
- **Charts (Recharts):** Use `connectNulls={false}` on time-series to preserve explicit missing-data gaps.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

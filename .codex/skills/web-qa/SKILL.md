---
name: web-qa
description: Run Aeris browser accessibility and layout checks before release.
---

Run npm ci, install the Python requirements into the project virtual environment, and run npx playwright install chromium. Run npm run qa from the project root.

The runner uses the local server on port 3000 or starts one with the Python API. Set QA_PYTHON if dependencies live in a different interpreter. It prints JSON with WCAG 2.1 AA axe results and layout checks for three viewport sizes. Fix failures in source and rerun qa, lint, and build.

# Configuration

FPL.bot works out of the box with no configuration. To customise defaults, copy the template and edit it:

```bash
cp .env.example .env
```

`fplbot.config.settings` (a `pydantic-settings` `Settings` instance) is loaded from `.env` and environment variables (case-insensitive; environment variables override `.env`).

## Settings

| Variable | Default | Used for |
|---|---|---|
| `FPL_API_BASE_URL` | `https://fantasy.premierleague.com/api` | Direct FPL API base URL |
| `DEFAULT_BUDGET` | `100.0` | Default budget for `fplbot draft` / `fplbot transfers` (£m) |
| `DEFAULT_HORIZON` | `3` | Default horizon for multi-gameweek agent plans (gameweeks) |
| `SOLVER` | `cbc` | Solver backend for `mip` |
| `SOLVER_THREADS` | `1` | Solver thread count |
| `SOLVER_TIME_LIMIT` | `60` | Library-level solver time limit (seconds) |
| `ML_ENABLED` | `false` | Reserved ML toggle; `fplbot draft --use-ml` enables ML xP |
| `LOG_LEVEL` | `INFO` | Logging level |
| `DEBUG` | `false` | Debug flag |
| `CLOUDFLARE_API_TOKEN` | empty | Deploy credentials (CI / wrangler) |
| `CLOUDFLARE_ACCOUNT_ID` | empty | Cloudflare account ID for deploys |
| `FPLBOT_API_TOKEN` | empty | Shared secret required for `POST /api/plan` (Worker secret; CLI sends `Authorization: Bearer` automatically) |
| `WORKERS_SERVICE_NAME` | `fplbot-api` | Worker service name |

Paths configured in code: `data/` (`data_dir`), `.cache/` (`cache_dir`), `models/` (`models_dir`).

## Optional: Cloudflare Worker URL

Set `FPLBOT_WORKER_URL` in your environment (or `.env`) to make the Python client query the deployed Worker first:

```bash
export FPLBOT_WORKER_URL="https://fplbot-data-pipeline.fpl-bot.workers.dev"
fplbot draft --budget 100
```

- `fplbot.data.cloudflare.CloudflareClient` tries `${FPLBOT_WORKER_URL}/api/...` and **automatically falls back** to the official FPL API if the Worker is unreachable or returns an error.
- Leave it unset to call the FPL API directly (the default for local use).
- Check Worker health with `GET ${FPLBOT_WORKER_URL}/api/health`.

For the dashboard, set `VITE_WORKER_URL` before building or running the dev server:

```bash
cd dashboard
VITE_WORKER_URL=http://127.0.0.1:8787 npm run dev
```

When unset, the dashboard uses `https://fplbot-data-pipeline.fpl-bot.workers.dev` (defined in `dashboard/src/lib/api.ts`).

## Caching

- **Python disk cache:** `FPLClient` writes fetched JSON to `.cache/` with a 1-hour TTL (`bootstrap-static.json`, `fixtures.json`, `element-summary_<id>.json`). Delete files in `.cache/` to refresh immediately, or call `FPLClient().refresh_bootstrap()`.
- **Worker KV cache:** `FPL_KV` stores `bootstrap`, `fixtures`, and `understat` with a 3600s TTL, refreshed by the daily scheduled agent run and `price_snapshot` for price-change detection (see `wrangler.jsonc` and `src/index.ts`). No Worker cron triggers are configured; scheduling is external (local cron or `.github/workflows/scheduler.yml`).

## .gitignore reminders

`.env`, `.cache/`, `models/*.pkl`, `models/*.onnx`, `node_modules/`, and `dashboard/dist/` are ignored. Do not commit secrets or generated artifacts.

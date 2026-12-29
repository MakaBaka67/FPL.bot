# Deployment

FPL.bot is designed to run on Cloudflare's free tier:

| Component | Platform | Free-tier allowance |
|---|---|---|
| Data API | Cloudflare Workers | 100,000 requests/day |
| Cache | Workers KV | 1 GB storage |
| Dashboard | Cloudflare Workers (static assets) | Workers free tier |
| ML inference | Local Python (scikit-learn / ONNX) | No API cost |

You can use the Python CLI without deploying anything. Deployment is only needed if you want your own hosted data API and dashboard.

## 1. Prerequisites

- Node.js 20+ and npm
- A Cloudflare account
- Authenticate Wrangler: `npx wrangler login`

## 2. Create your own KV namespace

`wrangler.jsonc` binds `FPL_KV` to a namespace ID from the project's Cloudflare account. If you deploy to **your own** account, create a namespace and update the `id` (and `preview_id`) in `wrangler.jsonc`:

```bash
npx wrangler kv namespace create FPL_KV
npx wrangler kv namespace create FPL_KV --preview
```

Copy the returned IDs into `wrangler.jsonc` under `kv_namespaces`.

Scheduling is not configured via `wrangler.jsonc` (no cron triggers are
defined there). The agent runs on a schedule through one of:

| Schedule | How |
|---|---|
| Local machine | A cron entry running `fplbot agent plan --gameweek <GW> --confirm` (see [runbook](runbook.md)) |
| GitHub Actions | `.github/workflows/scheduler.yml` — daily at 09:00 UTC plus manual `workflow_dispatch` |

## 3. Deploy the Worker

```bash
npm install
npx wrangler dev          # local preview at http://127.0.0.1:8787
npx wrangler deploy       # uses wrangler.jsonc
```

Verify: `curl https://<your-worker>.<your-subdomain>.workers.dev/api/health`.

Available routes are listed in [Architecture](architecture.md#cloudflare-worker-src).

## 4. Deploy the dashboard

The dashboard is a Workers Static Assets site (`dashboard/wrangler.jsonc`):

```bash
cd dashboard
npm install
VITE_WORKER_URL=https://<your-worker>.<your-subdomain>.workers.dev npm run build
npx wrangler deploy   # uses dashboard/wrangler.jsonc
```

If `VITE_WORKER_URL` is omitted, `dashboard/src/lib/api.ts` defaults to the project's deployed Worker. For local development against your local Worker:

```bash
cd dashboard
VITE_WORKER_URL=http://127.0.0.1:8787 npm run dev
```

## 5. Optional: point the Python client at your Worker

```bash
export FPLBOT_WORKER_URL="https://<your-worker>.<your-subdomain>.workers.dev"
fplbot draft --budget 100
```

If the Worker is unreachable, `CloudflareClient` falls back automatically to the direct FPL API. See [Configuration](configuration.md).

## Troubleshooting

- **KV binding errors on deploy:** create your own `FPL_KV` namespace and update `wrangler.jsonc`.
- **Dashboard health check fails:** verify `VITE_WORKER_URL`, confirm `/api/health` responds, and check CORS (handled in `src/index.ts`).
- **Stale data:** the Worker caches FPL data with a 3600s TTL. Force a refresh
  by redeploying or by calling the Worker's scheduled refresh locally; data is
  also refreshed by the daily scheduled agent run.

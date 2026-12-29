# Live-Check Issues — Resolved

Both live-check issues from Day 21 are now fixed and verified.

## Live URLs

| Service | URL | Status |
|---|---|---|
| Agent site | https://fplbot-dashboard.fpl-bot.workers.dev/agent | ✅ 200 |
| Agent descriptor | https://fplbot-dashboard.fpl-bot.workers.dev/agent-network.json | ✅ 200 |
| Worker API | https://fplbot-data-pipeline.fpl-bot.workers.dev | ✅ 200 |
| Worker health | https://fplbot-data-pipeline.fpl-bot.workers.dev/api/health | ✅ 200 (`kv: true`) |
| Latest plan | https://fplbot-data-pipeline.fpl-bot.workers.dev/api/plan | ✅ 200 (published) |

## What was wrong and how it was fixed

### 1. Dashboard hostname not resolving
- **Original issue:** `fplbot-dashboard.pages.dev/agent` returned 000.
- **Fix:** Deployed as Workers Static Assets (`dashboard/wrangler.jsonc`,
  `assets.directory = ./dist`, `not_found_handling = single-page-application`)
  at `https://fplbot-dashboard.fpl-bot.workers.dev`.
- SPA routing is handled by `not_found_handling: single-page-application`.
- `agent-network.json` is published at the site root so the Agent page can load
  the descriptor.

### 2. Worker `/api/plan` 404
- **Original issue:** `GET https://fplbot-data-pipeline.fpl-bot.workers.dev/api/plan` returned 404.
- **Fix:**
  1. Removed imports of missing modules (`./kv`, `./understat`, `./schema`) and
     inlined the cache/Understat helpers in `src/index.ts`.
  2. Added a real KV namespace (`FPL_KV`, id `12da7de6a3c143159b4fb2b0486c21c1`)
     to `wrangler.jsonc` so cache, plan and run state persist across isolates
     (in-memory fallback remains when unbound).
  3. Allowed `POST` in CORS preflight so the dashboard can publish/run.
  4. Removed the cron trigger block that failed on the free plan (0 cron
     triggers allowed); scheduling is handled by the runbook cron / GitHub
     Actions.
  5. Deployed the Worker and published `data/plan.json` via authenticated
     `POST /api/plan` (`Authorization: Bearer $FPLBOT_API_TOKEN`; without the
     token the endpoint returns 401).

## Verification commands

```bash
curl -s https://fplbot-data-pipeline.fpl-bot.workers.dev/api/health
curl -s https://fplbot-data-pipeline.fpl-bot.workers.dev/api/plan
curl -s -o /dev/null -w '%{http_code}\n' \
  -X POST https://fplbot-data-pipeline.fpl-bot.workers.dev/api/plan \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $FPLBOT_API_TOKEN" \
  --data-binary @data/plan.json
curl -s https://fplbot-dashboard.fpl-bot.workers.dev/agent-network.json
```

## Deployment commands (reproducible)

Requires `CLOUDFLARE_API_TOKEN` (deploy credentials) and `FPLBOT_API_TOKEN`
(shared secret for `POST /api/plan`), set as environment variables or
repository secrets:

```bash
export CLOUDFLARE_API_TOKEN="..."
export FPLBOT_API_TOKEN="..."

# Worker
cd <repo-root>
npx wrangler secret put FPLBOT_API_TOKEN   # value from $FPLBOT_API_TOKEN
npx wrangler deploy

# Dashboard (Workers Static Assets)
cd dashboard
npm run build
npx wrangler deploy
```

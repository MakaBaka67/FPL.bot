# PATCHES — operational fixes in dependency order

Companion to REVIEW.md. Each section is self-contained: what to change, where, and how to verify in production.

## §1. Nav: make the agent reachable (P0-3)

`dashboard/src/components/Layout.jsx` — add one entry to `navItems` and one import:

```diff
-import { Home, User, Search, TrendingUp, BarChart2, ArrowRight } from 'lucide-react';
+import { Home, User, Search, TrendingUp, BarChart2, ArrowRight, Bot } from 'lucide-react';

 const navItems = [
   { path: '/', label: 'Home', icon: Home },
+  { path: '/agent', label: 'Agent', icon: Bot },
   { path: '/squad', label: 'Squad Optimizer', icon: User },
```

Place it second so the challenge centerpiece is one glance from the logo. The `/agent` route already exists in `App.jsx`; no routing change is needed.

Optional (same file): drop the standalone "Optimize Squad" button or rename it — it is a third label for the optimizer alongside "Squad Optimizer" and the Quick Actions panel that the rewritten Home removes.

## §2. Publisher invariant: a skip must never overwrite a substantive plan (P0-1)

**Behavior to implement** (the publisher lives under `fplbot/agent/` per the descriptor's publisher agent; locate the module that POSTs to `/api/plan`):

1. Classify each run result at the orchestrator/publisher boundary:
   - `substantive` — the run produced a decision (any of: captain set, transfers non-empty, chip set, or an explicit hold decision computed from live data).
   - `skip` — the idempotency guard short-circuited the run ("gameweek already processed", unchanged data).
2. Publication rule:
   - `substantive` → write `plan.json` / `plan.md`, POST to `/api/plan`.
   - `skip` → append to `state/journal.md` only. **Do not POST.** The previously published plan stays live.
3. If you also want skips visible on the site, publish them to a separate endpoint or field (`{"type": "skip"}`) and have `GET /api/plan` return the last substantive plan — do not replace it.

Pseudocode for the guard:

```python
def publish(run_result):
    if run_result.kind == "skip":
        journal.append(
            f"GW{run_result.gameweek}: skipped (already processed); public plan unchanged"
        )
        return
    write_artifacts(run_result)  # plan.json / plan.md
    worker.post_plan(run_result.plan)  # POST /api/plan
```

Add a regression test: publish a substantive plan for GW N, rerun GW N (expect skip), assert `GET /api/plan` (or the local plan store) still returns the substantive plan.

## §3. Redeploy the dashboard and verify in production (P0-2)

The live bundle still renders "Trigger agent run" while the repo renders "Request a plan run" — the deployed asset predates c558569.

```bash
cd dashboard && npm run build && npx wrangler deploy
```

Then verify the deployed bundle, not the repo:

```bash
BUNDLE=$(curl -s https://fplbot-dashboard.fpl-bot.workers.dev/ | grep -o 'assets/index-[^"]*\.js' | head -1)
curl -s "https://fplbot-dashboard.fpl-bot.workers.dev/$BUNDLE" | grep -c "Request a plan run"
# expect: >= 1
```

A grep of the served bundle is the only deployment check that counts; a local build or a smoke test on a stale bundle proves nothing.

## §4. Republish a substantive GW17 plan (P0-1, after §2)

GW17 is already journaled, so any rerun skips by design. Two clean options:

- **Reset the idempotency key for GW17 once, then rerun** (keeps idempotency logic intact):

```bash
# inspect first — do not blind-delete
cat state/last_run.json
# remove or edit the GW17 key, then:
fplbot agent plan --gameweek 17 --entry-id 1 --confirm
```

- **Or let the scheduler publish GW18** after the Saturday deadline — but do this only if GW17's deadline has passed and a GW18 preview is the honest next plan.

Verify the public artifact afterwards:

```bash
curl -s https://fplbot-data-pipeline.fpl-bot.workers.dev/api/plan | python3 -m json.tool
# expect: captain set, or explicit hold with a data-derived rationale — not "idempotent skip"
```

## §5. Commit order

1. §1 nav + rewritten `Home.jsx` / `Agent.jsx` (one commit: "Make agent reachable from home; honest home and agent pages")
2. §2 publisher invariant + regression test ("Never publish skip summaries over substantive plans")
3. §4 republish GW17
4. §3 redeploy + bundle verification
5. Docs: replace README.md, README_competition.md, SUBMISSION_CHECKLIST.md, docs/index.md ("Docs: single source of truth per file, remove stale claims")
6. P2 cleanup (separate commit): delete or archive `docs/live-check-issues.md`, `docs/progress-log.md`; add an agent section to `docs/cli-reference.md`; fix the plan.md "Hold in gameweek n/a" formatting.

## §6. Residual P2 list

- `docs/cli-reference.md`: add `fplbot agent plan|run|status` with the same table format.
- `docs/quickstart.md`: "34 tests" → current count; keep the file, it is the best-written one in docs/.
- `docs/index.md`: replaced in this folder; when regenerating, do not relink CONTRIBUTING.md unless you add the file.
- Six overlapping submission docs (README_competition, SUBMISSION_CHECKLIST, docs/challenge-checklist, docs/devpost-description, docs/video-script): keep `docs/video-script.md` (working asset for recording) and fold the rest into README_competition.md + SUBMISSION_CHECKLIST.md.
- `docs/runbook.md`: replace `/home/kish/...` cron paths with placeholders.

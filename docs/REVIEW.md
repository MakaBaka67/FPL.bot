# Review — FPL.bot dashboard UI and documentation

**Date:** 2026-12-25
**Scope:** live deployment (`fplbot-dashboard.fpl-bot.workers.dev`, `fplbot-data-pipeline.fpl-bot.workers.dev`) and tag `v1.0-agent` (commit c558569), inspected in a headless browser and via curl today.
**Method:** every finding below was verified against rendered pages, source files on the tag, or live HTTP responses. Nothing here is a style opinion without evidence.

## Verdict

The home page is a decoration layer with fabricated state. The agent page undersells the only artifact this challenge is judged on, and two of the three P0 fixes you reported as verified are **not actually true in production right now**: Fix 3's copy is not deployed, and the "real plan artifact" was replaced by an idempotent-skip summary with no captain, no transfers and no chip. The documentation describes two different projects (the pre-agent optimizer and the agent network) in overlapping files, none of them fully accurate.

This is all fixable in a day. The engineering underneath (106 green tests, clean descriptor, working Worker, idempotent orchestrator) is real — the presentation layer is what fails inspection.

---

## Part A — Home page `/`

### A1. The stat cards are props, not data — severity: high (dishonest UI)
`Home.jsx` defines a module-level `statCards` array:

```jsx
const statCards = [
  { title: 'Total Players',  value: '—',         icon: Users,      ... },
  { title: 'Upcoming GWs',   value: '—',         icon: Calendar,   ... },
  { title: 'Price Changes',  value: '—',         icon: TrendingUp, ... },
  { title: 'System Health',  value: 'Checking…', icon: Activity,   ... },
];
```

The component has no `useEffect`, no fetch, and the imported `api` client is unused. "Total Players", "Upcoming GWs" and "Price Changes" render em-dashes permanently; "System Health" renders `Checking…` permanently and never resolves. I waited 4+ seconds on the live page and re-snapshotted: unchanged. A visitor reads "—" as broken; a grader reads the whole panel as decoration.

### A2. The "System Status" panel is fabricated — severity: high
"Worker API / Online", "CBC Solver / Available", "ML Models / Trained" are hardcoded strings. No request is made. Meanwhile the Worker actually exposes `GET /api/health` and returns `200` (verified today), so a real check costs three lines. The fake panel is not just dishonest, it is unnecessary.

### A3. Quick Actions duplicates the navigation one-to-one — severity: medium
The four buttons map exactly to four nav links: Optimize My Squad → Optimize Squad, Browse Players → Players, View Gameweeks → Gameweeks, ML Predictions → ML Predictions. Zero information added. Content-free filler is the most recognizable fingerprint of generated UI.

### A4. The agent is unreachable from the UI — severity: high (submission risk)
The nav has 7 links plus an "Optimize Squad" button. None points to `/agent`. The home page never mentions agents, plans, or the network. A judge landing on the root URL sees a generic FPL optimizer with dead cards and has no path to the agentic site — the single artifact being judged. The descriptor declares `homepage: https://fplbot-dashboard.fpl-bot.workers.dev/agent`; the site itself contradicts its own declaration.

### A5. The tagline describes the pre-agent product — severity: medium
"squad optimization, powered by CBC solver and ML predictions" — nothing about the agent network, the plan, or rationales. Stale positioning on the front door.

### A6. Navigation noise — severity: low
Eight destinations, two of which are near-synonyms ("Squad Optimizer" and "Optimize Squad").

---

## Part B — Agent page `/agent`

### B1. Fix 3 is not deployed — severity: P0
The live page renders the button **"Trigger agent run"** (verified by accessibility snapshot and screenshot). The repo at tag `v1.0-agent` renders `polling ? 'Request queued — scheduler processes ahead of deadline' : 'Request a plan run'`. The deployed bundle is older than c558569. "Rebuilt and deployed" was asserted but not verified against production — the 8-route smoke test would pass identically on the old bundle, which is exactly how this slipped through. A one-line production check is in PATCHES.md §3.

### B2. The public plan is a skip summary — severity: P0
`GET /api/plan` returned this today:

```json
{
  "gameweek": 17,
  "chip": null,
  "captain": null,
  "transfers": [],
  "rationale_summary": "hold: idempotent skip (gameweek already processed)"
}
```

Mechanism (inferred from the runbook's idempotency section and the observed artifact — confirm in the publisher before patching): GW17 was already journaled when your `--confirm` run executed, the orchestrator skipped decision-making, and the publisher pushed the skip summary to the Worker anyway — overwriting the substantive plan, or never being preceded by one. The showcase plan currently shows an agent that decided nothing, carrying an internal scheduling reason as its public rationale.

Required invariant: **a skip must never overwrite a published substantive plan.** Skips belong in the journal, not on the public endpoint. Fix + republish steps in PATCHES.md §2 and §4.

### B3. The plan is rendered as `JSON.stringify` — severity: high
The centerpiece section is a raw JSON dump in monospace, nulls included. The product's actual value — captain choice, transfer reasoning, chip logic — is buried inside it. A `<pre>` of nulls reads as an unfinished feature, not as an agent's decision.

### B4. Errors are swallowed — severity: high
Both the descriptor and plan fetches use `catch(() => setError(null))`. If the Worker is unreachable, the page shows "No plan published yet. Trigger a run or publish one via the local engine." — a wrong cause presented confidently. There is no state in which this page admits a network failure.

### B5. The empty state contradicts the button — severity: medium
"No plan published yet. Trigger a run or publish one via the local engine." — but per Fix 3's own semantics, requesting a run queues it for the daily scheduler and cannot publish a plan. The UI invites an action that cannot deliver the outcome it promises.

### B6. Dead code — severity: low
`fetchRunStatus` — the exact infinite 2-second polling loop Fix 3 removed — is still defined in `Agent.jsx`, never called. The removed behavior survives as a corpse in the component.

### B7. The page speaks to the grader, not the visitor — severity: medium
"Declared in /agent-network.json, runnable and observable in the browser, callable by other agents via the Worker API", "Served from Worker API (https://…)", "Agent Network (descriptor)". Conformance language belongs in the descriptor and the docs, not in headline copy.

### B8. Page title — severity: low
`/agent` serves the same `<title>` as the rest of the SPA ("FPL.bot — Fantasy Premier League Optimizer").

---

## Part C — Documentation

### C1. README.md — right structure, execution has slop and rot
- Two quick-start commands are broken: `fplbot agent plan --gameweek 17 --entry-id` (missing the value; repeated with a double space before `--confirm`). Copy-paste fails on the flagship command.
- "Cloudflare Pages hosts the public agentic site" — stale. Hosting is workers.dev now; the descriptor in the same repo says so. The README contradicts the descriptor.
- The demo-video section states the video "is uploaded to YouTube with a public link" — aspirational present tense. No video exists today.
- Emoji heading, the invented verb "agentifies", bold-saturated marketing cadence ("Rather than a script that crunches numbers, FPL.bot becomes…"). The recognizable LLM register.
- Challenge name and deadline in the README header — homework metadata in a product README.
- ASCII diagram: one row uses `|` where every other row uses `│`; the box edge is broken.

### C2. README_competition.md — describes a different project
- The repository structure lists `fplbot/agents_web/` and `submission/` — neither exists in the tag tree.
- `python -m fplbot.cli agent --gameweek 28 --budget 100` — not the shipped CLI surface.
- "MIT/Apache-2.0 license" — LICENSE is Apache-2.0 only.
- Invented success metrics ("beats random selection by 15%+", "+2 EP per transfer") with no measurement method anywhere in the repo.
- `cd /home/kish/Documents/projects/competitions/fpl-bot-agentic-web-challenge` — the author's local filesystem in public deploy instructions.
- Timeline ("Core features Jan 3–9") contradicts reality (built and frozen 2026-12-24).

### C3. SUBMISSION_CHECKLIST.md — a generated template, not a checklist
Every box is empty although most items shipped yesterday; it references CLI commands that do not exist (`fplbot agent draft/transfers/chips/captain/full`); it says "Demo video or screenshots (if required by challenge)" — the challenge hard-requires a public video under two minutes; and it closes with an "Emergency Contacts" block linking `bootstrap-static`.

### C4. docs/cli-reference.md — the flagship commands are undocumented
Full tables for optimize/players/fixtures/transfers/draft/train-ml/ml-predict; `fplbot agent plan|run|status` — the actual entry point of this entry — appear nowhere.

### C5. docs/index.md — broken link and stale numbers
Links to CONTRIBUTING.md, which does not exist in the tree; quickstart states "34 tests" while the suite is 106; the hub omits every agent document and opens with "Welcome!".

### C6. Scratch committed as docs
`docs/live-check-issues.md` and `docs/progress-log.md` are internal journals, not documentation.

### C7. Six files describe the same submission
README, README_competition, SUBMISSION_CHECKLIST, docs/challenge-checklist, docs/devpost-description, docs/video-script overlap with drifting facts; none is authoritative.

---

## Part D — What the rewrites in this folder do

Principles applied: present tense, verified facts only; aspirational items appear as explicitly unchecked work; commands copied from invocations actually run; one authoritative file per purpose; no emoji, no bold-spam, no invented metrics, no filler panels; UI shows only real fetched state with honest failure modes.

| File | Purpose |
|---|---|
| `README.md` | Replaces root README — product docs, correct commands, verified URLs |
| `README_competition.md` | Replaces competition README — requirement-by-requirement conformance with evidence and honest pending items |
| `SUBMISSION_CHECKLIST.md` | Replaces checklist — current state as of 2026-12-25, ordered remaining work |
| `docs/index.md` | Replaces docs hub — correct links, agent docs promoted, broken links removed |
| `dashboard/src/pages/Home.jsx` | Drop-in honest home: real health check, real plan summary, agent CTA |
| `dashboard/src/pages/Agent.jsx` | Drop-in agent page: readable plan, honest errors, no dead code |
| `PATCHES.md` | Operational fixes: nav link, publisher invariant, redeploy verification, republish steps |

## Part E — Priority order

| # | Fix | Why |
|---|---|---|
| P0-1 | Republish a substantive GW17 plan; enforce skip-never-overwrites (PATCHES §2, §4) | The judged artifact currently shows an empty decision |
| P0-2 | Redeploy dashboard; verify Fix 3 copy in production (PATCHES §3) | Repo and live site disagree |
| P0-3 | Add Agent link to nav (PATCHES §1) | Judges must be able to find the agentic site from the root page |
| P1 | Ship rewritten Home.jsx and Agent.jsx; replace the four docs | Removes fabricated state and the AI-slop register |
| P2 | Delete/archive scratch docs; add agent commands to cli-reference.md; fix plan.md "gameweek n/a" formatting; reconcile the six submission docs | Long-tail rot |

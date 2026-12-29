# Wave A — Crash & Lie Fixes (Issues #9, #11 + #12/#16/#20)

**Completed:** Dec 29 2026

## #9 — guardrails.log_decision TypeError (P0) — FIXED

**File:** `fplbot/agent/guardrails.py:146`

**Problem:** `logger.info("DECISION {gameweek}: {decision}", gameweek=..., decision=...)` — stdlib
`Logger._log()` does not accept arbitrary kwargs, so every run with `LOG_LEVEL=INFO` (the default)
crashed with `TypeError` after computing the plan.

**Fix:** Changed to positional formatting:
```python
logger.info("DECISION %s: %s", gameweek, entry)
```

**Verification:** Regression test `test_log_decision_does_not_raise_at_info_level` added in
`tests/test_guardrails.py`. All 124 tests pass.

**Status:** Fixed — safe to close.

## #11 — Phantom squad + CLI requirements (P0) — PARTIAL

**Files:** `fplbot/cli/main.py`, `fplbot/agent/session_manager.py`, `tests/test_cli.py`

### Done
- `transfers`, `captain`, `full` now require `--entry-id`; exit 2 with `typer.BadParameter` if missing
- `transfers` and `full` resolve the real squad via `_fetch_real_squad()` using an authenticated
  `SessionManager` against `/my-team/{entry_id}/` — no silent `players[:15]` fallback
- If auth/squad resolution fails, `_squad_for_entry` prints a red error and `typer.Exit(1)`
  directing the user to `fplbot agent plan --entry-id X` (which degrades gracefully)
- `session_manager.py`: `_start_browser(headless=...)` now accepts the `headless` parameter; the
  interactive-login path launches a headed browser (fixes `new_context(headless=...)` TypeError)
- Orchestrator logs session failure at WARNING and writes `PLACEHOLDER SQUAD — not your team`
  banner to `plan.md`

### Not yet done
- No `--squad-json` option (help text corrected to "required")
- `--allow-placeholder` gate not added
- `captain` requires `--entry-id` but doesn't use it (accepted as consistent UX)
- `agent plan` terminal output shows placeholder warning only in `plan.md`, not in stdout

**Tests:** `test_fetch_real_squad_resolves_picks`, `test_fetch_real_squad_non_200_raises`,
`test_fetch_real_squad_insufficient_picks_raises`, `test_squad_for_entry_exits_when_auth_fails`
added in `tests/test_cli.py`; `test_start_browser_accepts_headless_param` in
`tests/test_session_manager.py`.

**Status:** Partial — keep open, comment with remaining checklist.

## #12/#16/#20 — NOT FIXED

These were incorrectly described as "formatting compliance" in a prior draft. They are real bugs
and remain open:

| Issue | Problem | Status |
|---|---|---|
| #12 | Fresh install broken: tests fail to collect, make targets wrong, solver spams logs | Open |
| #16 | Players page shows 10× prices (Haaland £159.0m) | Open |
| #20 | Price-changes stat structurally broken — snapshot overwritten by every caller | Open |

Only ruff formatting was applied (formatter churn across ~25 files); none of these three bugs
were addressed.

## Test results

```
$ .venv/bin/python -m pytest tests/ -q
124 passed

$ .venv/bin/python -m ruff check .
All checks passed!

$ .venv/bin/python -m ruff format --check .
93 files already formatted
```

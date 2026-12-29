# Wave B — Engine Correctness & Auth Honesty (Issues #21, #25, #26)

**Completed:** Dec 29 2026

## #21 — Off-by-one: agent plans the already-passed GW (P0/engine) — PARTIAL

**File:** `fplbot/agent/orchestrator.py:507-535`

### Done
Deadline-aware gameweek selection: when no `--gameweek` is given, the orchestrator checks whether
the current gameweek's `deadline_time` has already passed before switching to `next_gw`. If the
current GW is still active, it stays with `current_gw`; only when the deadline has passed does it
plan `next_gw`.

```python
current_gw, next_gw = _current_and_next_gameweek(bootstrap.get("events", []))
if gameweek is not None:
    gw = gameweek
elif next_gw is not None:
    current_event = next((e for e in events if e.get("id") == current_gw), None)
    if current_event and current_event.get("deadline_time"):
        deadline = datetime.fromtimestamp(current_event["deadline_time"], tz=timezone.utc)
        gw = next_gw if deadline < datetime.now(tz=timezone.utc) else current_gw
    else:
        gw = next_gw
else:
    gw = current_gw
```

### Not yet done
- `multi_gw.py:338-342` still forces `transfer_in/out == 0` at horizon GW1 — the MILP half of
  #21 is untouched. `agent plan` picks the right GW but the solver still forbids transfers in GW1.

**Status:** Partial — keep open, comment with remaining checklist.

## #25 — Authenticated state extraction reads wrong fields (P0/auth) — PARTIAL

**File:** `fplbot/agent/orchestrator.py:151-155`

### Done
- `free_transfers` default changed from `2` to `1` (the true FPL default):
  ```python
  free_transfers = int(entry_history.get("free_transfers", 1))
  ```

### Not yet done
- Bank still read from `/my-team/` `entry_history` (issue says it lives on `/entry/{id}/history/`)
- Picks' `selling_price` not used for sell value (still uses `now_cost`)

**Status:** Partial — keep open, comment with remaining checklist.

## #26 — Player eligibility & pairing (P0/engine) — PARTIAL

### #26a — `int(None)` crash on postponed fixtures — FIXED

**Files:** `fplbot/data/fetcher.py:207`, `fplbot/core/models.py:90`

```python
gameweek = int(fx["event"]) if fx.get("event") is not None else None
```
`Fixture.gameweek` is now `int | None`. Regression test
`test_fixture_accepts_none_gameweek` added in `tests/test_fixtures.py`.

### #26b — No status/chance_of_playing filter — PARTIAL

**File:** `fplbot/agent/transfer_agent.py:146-168, 196-225`

- `buy_candidates`: filters out unavailable players (`p.is_available`)
- `sell_candidates`: keeps all squad players but demotes unavailable players' score ×0.5 so they
  rank below fit players (forced moves, not silently deleted)

### Not yet done
- MILP pool/start-XI checks in `multi_gw.py:87-116` still ignore `status`/`chance_of_playing`
- `fplbot/agents/transfer_agent.py:75-79` still pairs outs/ins by sorted index (position-blind)

### #26c — Position-blind OUT/IN pairing — PARTIAL

**File:** `fplbot/agent/optimizer_adapter.py:106-133`

- Groups outs and ins by `element_type` (GK↔GK, DEF↔DEF, MID↔MID, FWD↔FWD), pairs within each
  group, unmatched outs become "hold". Uses `zip(outs, ins, strict=False)`.
- `n_out = len(squad_ids - chosen_ids)` computed correctly for hit_cost.

### Not yet done
- `fplbot/agents/transfer_agent.py` (plural agents stack) still uses position-blind `zip(sorted(...), strict=True)`

**Status:** Partial — keep open, comment with remaining checklist.

## ML circularity (#29) — NOT disabled

Contrary to a prior draft, `use_ml=False` is NOT the default on disk. `draft_agent.py:14`,
`cli/main.py:39` (`draft`) and `cli/main.py:226` (`full`) still default to `use_ml=True`. Only the
orchestrator placeholder and `optimizer_adapter.py` use `use_ml=False`. #29 remains open.

## Test results

```
$ .venv/bin/python -m pytest tests/ -q
124 passed

$ .venv/bin/python -m ruff check .
All checks passed!

$ .venv/bin/python -m ruff format --check .
93 files already formatted
```

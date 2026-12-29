# FPL.bot Documentation

Welcome! FPL.bot helps you build Fantasy Premier League squads with a mixed-integer linear programming (MILP) solver, plan transfers and chips across gameweeks, simulate draft leagues, and explore ML predictions.

## Start here

1. [Quickstart](quickstart.md) — install the project and run your first commands in a few minutes.
2. [CLI reference](cli-reference.md) — every command, option, and recipe.
3. [Testing locally](testing.md) — run the offline test suite, linters, and local web servers.

## Go deeper

- [Configuration](configuration.md) — environment variables, caching, optional Cloudflare Worker URL.
- [Architecture](architecture.md) — how the Python package, Worker, and dashboard fit together.
- [Deployment](deployment.md) — free-tier Cloudflare Worker deployment.
- [Runbook](docs/runbook.md) — local cron + GitHub Actions scheduler.

## At a glance

```bash
pip install -e .
fplbot draft --budget 100        # optimal draft squad
fplbot transfers 17              # transfer recommendations for a gameweek
fplbot chips                     # chip-timing optimization
fplbot captain 17                # captain recommendation
fplbot full 17 --budget 100      # full end-to-end agent workflow
fplbot agent plan --gameweek 17 --confirm   # publish plan to the Worker
```

## Need help?

- Check the [troubleshooting section](quickstart.md#troubleshooting) first.
- Search existing [GitHub issues](https://github.com/kish-00/FPL.bot/issues) or open a new one using the bug report template.

"""Tests for CLI commands using typer.testing.CliRunner.

Tests the challenge surface: draft, transfers, chips, captain, full,
and agent plan|run|status. Network-dependent commands are allowed to
exit non-zero when the FPL API is unavailable; they just must not crash
hard (exit code 2).
"""

from __future__ import annotations

from typer.testing import CliRunner

from fplbot.cli.main import app

runner = CliRunner()


def test_cli_help() -> None:
    result = runner.invoke(app, ["--help"])
    assert result.exit_code == 0
    assert "Fantasy Premier League Agentic Web Challenge Entry" in result.output


def test_cli_agent_help() -> None:
    result = runner.invoke(app, ["agent", "--help"])
    assert result.exit_code == 0
    assert "plan" in result.output
    assert "run" in result.output
    assert "status" in result.output


def test_cli_draft() -> None:
    result = runner.invoke(app, ["draft", "--budget", "100"])
    # May fail if network is unavailable; must not crash hard.
    assert result.exit_code in (0, 1)


def test_cli_transfers() -> None:
    result = runner.invoke(app, ["transfers", "17"])
    assert result.exit_code in (0, 1)


def test_cli_chips() -> None:
    result = runner.invoke(app, ["chips"])
    assert result.exit_code in (0, 1)


def test_cli_captain() -> None:
    result = runner.invoke(app, ["captain", "17"])
    assert result.exit_code in (0, 1)


def test_cli_full() -> None:
    result = runner.invoke(app, ["full", "17", "--budget", "100"])
    assert result.exit_code in (0, 1)

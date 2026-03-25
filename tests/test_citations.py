from __future__ import annotations

import pathlib

import pytest

from siteman.citations import (
    github_branch_url,
    github_permalink_url,
    resolve_code_citation,
    validate_drift,
)


REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]


def test_resolve_symbol_citation_and_urls() -> None:
    raw = {
        "label": "CLI usage help",
        "repository": "turtle261/infotheory",
        "remote": "github",
        "branch": "python",
        "path": "src/main.rs",
        "symbol": "print_usage",
        "permalink_commit": "a32b828b09feb159b3739993bd332a8fa4f28e6c",
    }
    citation, messages = resolve_code_citation("cli_usage", raw, REPO_ROOT)
    assert citation.uses_symbol is True
    assert citation.signature.startswith("sig:print_usage:")
    assert messages == []
    assert github_branch_url(citation).startswith("https://github.com/turtle261/infotheory/blob/python/src/main.rs")
    assert github_permalink_url(citation).startswith(
        "https://github.com/turtle261/infotheory/blob/a32b828b09feb159b3739993bd332a8fa4f28e6c/src/main.rs"
    )


def test_branch_url_uses_python_branch_name() -> None:
    raw = {
        "label": "AIXI mode",
        "repository": "turtle261/infotheory",
        "remote": "github",
        "branch": "python",
        "path": "src/main.rs",
        "symbol": "run_aixi_mode",
    }
    citation, _ = resolve_code_citation("aixi_mode", raw, REPO_ROOT)
    url = github_branch_url(citation)
    assert "/blob/python/src/main.rs" in url


def test_line_fallback_requires_reason_and_generates_notice() -> None:
    raw = {
        "label": "Cargo manifest",
        "repository": "turtle261/infotheory",
        "remote": "github",
        "branch": "python",
        "path": "Cargo.toml",
        "line_start": 1,
        "line_end": 40,
        "fallback_reason": "TOML has no Rust symbols.",
    }
    citation, messages = resolve_code_citation("cargo_manifest", raw, REPO_ROOT)
    assert citation.uses_symbol is False
    assert citation.signature.startswith("sha256:")
    assert len(messages) == 1
    assert messages[0].level == "notice"


def test_line_fallback_without_reason_fails() -> None:
    raw = {
        "label": "Cargo manifest",
        "repository": "turtle261/infotheory",
        "remote": "github",
        "branch": "python",
        "path": "Cargo.toml",
        "line_start": 1,
        "line_end": 40,
    }
    with pytest.raises(ValueError, match="fallback_reason"):
        resolve_code_citation("cargo_manifest", raw, REPO_ROOT)


def test_missing_symbol_fails() -> None:
    raw = {
        "label": "Missing symbol",
        "repository": "turtle261/infotheory",
        "remote": "github",
        "branch": "python",
        "path": "src/main.rs",
        "symbol": "this_symbol_should_not_exist_12345",
    }
    with pytest.raises(ValueError, match="symbol"):
        resolve_code_citation("missing_symbol", raw, REPO_ROOT)


def test_validate_drift_notice_emitted() -> None:
    drift = validate_drift("workspace", "cli_usage", "sig:new", "sig:old")
    assert len(drift) == 1
    assert drift[0].level == "notice"
    assert "Re-verification required" in drift[0].message


def test_validate_drift_no_notice_when_unchanged() -> None:
    drift = validate_drift("workspace", "cli_usage", "sig:same", "sig:same")
    assert drift == []

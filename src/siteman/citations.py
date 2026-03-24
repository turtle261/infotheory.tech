from __future__ import annotations

import dataclasses
import hashlib
import json
import pathlib
import re
import subprocess
from typing import Any, Literal


CitationSeverity = Literal["error", "warning", "notice"]


@dataclasses.dataclass(slots=True)
class CitationMessage:
    level: CitationSeverity
    page_slug: str
    citation_id: str
    message: str


@dataclasses.dataclass(slots=True)
class CodeCitation:
    id: str
    label: str
    repository: str
    remote: str
    branch: str
    path: str
    symbol: str | None
    line_start: int | None
    line_end: int | None
    fallback_reason: str | None
    signature: str
    permalink_commit: str | None

    @property
    def uses_symbol(self) -> bool:
        return self.symbol is not None


def _run_git(repo_root: pathlib.Path, args: list[str]) -> str:
    result = subprocess.run(
        ["git", *args],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout


def _resolve_symbol_signature(content: str, symbol: str) -> tuple[str, int, int] | None:
    symbol_tail = symbol.split("::")[-1]
    lines = content.splitlines()
    patterns = [
        rf"^\s*(pub\s+)?(async\s+)?fn\s+{re.escape(symbol_tail)}\b.*$",
        rf"^\s*(pub\s+)?struct\s+{re.escape(symbol_tail)}\b.*$",
        rf"^\s*(pub\s+)?enum\s+{re.escape(symbol_tail)}\b.*$",
        rf"^\s*(pub\s+)?trait\s+{re.escape(symbol_tail)}\b.*$",
        rf"^\s*(pub\s+)?type\s+{re.escape(symbol_tail)}\b.*$",
    ]

    for idx, line in enumerate(lines, start=1):
        if any(re.match(pat, line) for pat in patterns):
            sig_line = " ".join(line.strip().split())
            digest = hashlib.sha256(sig_line.encode("utf-8")).hexdigest()[:24]
            signature = f"sig:{symbol_tail}:{digest}"
            return signature, idx, idx
    return None


def _resolve_line_signature(content: str, line_start: int, line_end: int) -> str:
    lines = content.splitlines()
    start = max(1, line_start)
    end = min(len(lines), line_end)
    chunk = "\n".join(lines[start - 1 : end])
    digest = hashlib.sha256(chunk.encode("utf-8")).hexdigest()[:24]
    return f"sha256:{digest}"


def resolve_code_citation(citation_id: str, raw: dict[str, Any], repo_root: pathlib.Path) -> tuple[CodeCitation, list[CitationMessage]]:
    required = ["repository", "remote", "branch", "path", "label"]
    for key in required:
        if key not in raw:
            raise ValueError(f"code citation '{citation_id}' missing required key '{key}'")

    branch = str(raw["branch"])
    rel_path = str(raw["path"])
    object_ref = f"{branch}:{rel_path}"

    try:
        content = _run_git(repo_root, ["show", object_ref])
    except subprocess.CalledProcessError as exc:
        stderr = (exc.stderr or "").strip()
        raise ValueError(f"code citation '{citation_id}' cannot resolve {object_ref}: {stderr}") from exc

    symbol = raw.get("symbol")
    line_start = raw.get("line_start")
    line_end = raw.get("line_end")
    fallback_reason = raw.get("fallback_reason")
    permalink_commit = str(raw.get("permalink_commit")) if raw.get("permalink_commit") else None

    messages: list[CitationMessage] = []

    if symbol:
        resolved = _resolve_symbol_signature(content, str(symbol))
        if not resolved:
            raise ValueError(
                f"code citation '{citation_id}' symbol '{symbol}' not found in {object_ref}; use fallback only when symbol resolution is impossible"
            )
        signature, line_a, line_b = resolved
    else:
        if line_start is None or line_end is None:
            raise ValueError(f"code citation '{citation_id}' requires symbol or line_start/line_end")
        if not fallback_reason:
            raise ValueError(f"code citation '{citation_id}' line fallback requires fallback_reason")
        line_a = int(line_start)
        line_b = int(line_end)
        if line_a <= 0 or line_b < line_a:
            raise ValueError(f"code citation '{citation_id}' has invalid line range {line_a}-{line_b}")
        signature = _resolve_line_signature(content, line_a, line_b)
        messages.append(
            CitationMessage(
                level="notice",
                page_slug="",
                citation_id=citation_id,
                message=f"Line-range fallback in use ({line_a}-{line_b}): {fallback_reason}",
            )
        )

    citation = CodeCitation(
        id=citation_id,
        label=str(raw["label"]),
        repository=str(raw["repository"]),
        remote=str(raw["remote"]),
        branch=branch,
        path=rel_path,
        symbol=str(symbol) if symbol else None,
        line_start=line_a,
        line_end=line_b,
        fallback_reason=str(fallback_reason) if fallback_reason else None,
        signature=signature,
        permalink_commit=permalink_commit,
    )
    return citation, messages


def github_branch_url(cite: CodeCitation) -> str:
    base = f"https://github.com/{cite.repository}/blob/{cite.branch}/{cite.path}"
    if cite.line_start is not None and cite.line_end is not None:
        if cite.line_start == cite.line_end:
            return f"{base}#L{cite.line_start}"
        return f"{base}#L{cite.line_start}-L{cite.line_end}"
    return base


def github_permalink_url(cite: CodeCitation) -> str:
    if not cite.permalink_commit:
        return github_branch_url(cite)
    base = f"https://github.com/{cite.repository}/blob/{cite.permalink_commit}/{cite.path}"
    if cite.line_start is not None and cite.line_end is not None:
        if cite.line_start == cite.line_end:
            return f"{base}#L{cite.line_start}"
        return f"{base}#L{cite.line_start}-L{cite.line_end}"
    return base


def validate_drift(page_slug: str, citation_id: str, current_signature: str, previous_signature: str | None) -> list[CitationMessage]:
    if previous_signature and previous_signature != current_signature:
        return [
            CitationMessage(
                level="notice",
                page_slug=page_slug,
                citation_id=citation_id,
                message=(
                    f"Citation drift: previous '{previous_signature}' != current '{current_signature}'. "
                    "Re-verification required."
                ),
            )
        ]
    return []


def load_citation_manifest(path: pathlib.Path) -> dict[str, Any]:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def write_citation_manifest(path: pathlib.Path, manifest: dict[str, Any]) -> None:
    path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")

from __future__ import annotations

import pathlib
import tomllib
from typing import Any


def load_toml(path: pathlib.Path) -> dict[str, Any]:
    with path.open("rb") as handle:
        return tomllib.load(handle)


def load_config(config_path: pathlib.Path) -> dict[str, Any]:
    config = load_toml(config_path)
    config["_config_path"] = str(config_path)
    config["_root_dir"] = str(config_path.parent.parent.resolve())

    local_override = config_path.parent / "authoring.local.toml"
    if local_override.exists():
        local = load_toml(local_override)
        if "authoring" in local:
            config.setdefault("authoring", {}).update(local["authoring"])

    return config


def root_dir(config: dict[str, Any]) -> pathlib.Path:
    return pathlib.Path(config["_root_dir"])


def config_dir(config: dict[str, Any]) -> pathlib.Path:
    return pathlib.Path(config["_config_path"]).parent


def resolve_site_path(config: dict[str, Any], value: str) -> pathlib.Path:
    base = root_dir(config)
    candidate = pathlib.Path(value)
    if candidate.is_absolute():
        return candidate
    return (base / candidate).resolve()


def get_path(config: dict[str, Any], key: str, default: str) -> pathlib.Path:
    paths = config.get("paths", {})
    return resolve_site_path(config, str(paths.get(key, default)))


def write_authoring_override(config: dict[str, Any], editor: str, renderer: str, pager: str | None) -> pathlib.Path:
    override = config_dir(config) / "authoring.local.toml"
    lines: list[str] = ["[authoring]\n", f"editor = {editor!r}\n", f"terminal_renderer = {renderer!r}\n"]
    if pager:
        lines.append(f"pager = {pager!r}\n")
    override.write_text("".join(lines), encoding="utf-8")
    return override

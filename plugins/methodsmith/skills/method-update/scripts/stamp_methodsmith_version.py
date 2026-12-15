#!/usr/bin/env python3
"""Stamp stack_profile.methodsmith_version into .methodsmith/config.local.yaml.

Seam used by method-update (and optionally method-setup) so sprint open can
record the installed plugin version. Preserves unrelated config keys.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit(
        "PyYAML is required: run with `uv run --with pyyaml python3 "
        "stamp_methodsmith_version.py ...` or install pyyaml"
    )


def load_config(path: Path) -> dict:
    if not path.exists():
        return {}
    data = yaml.safe_load(path.read_text()) or {}
    if not isinstance(data, dict):
        raise ValueError(f"refusing: {path} is not a mapping")
    return data


def resolve_version(args: argparse.Namespace) -> str:
    if args.version:
        return str(args.version).strip()
    if args.from_plugin_json:
        plugin = Path(args.from_plugin_json)
        if not plugin.exists():
            raise ValueError(f"no such file: {plugin}")
        data = json.loads(plugin.read_text())
        version = data.get("version")
        if not version:
            raise ValueError(f"no version field in {plugin}")
        return str(version).strip()
    raise ValueError("pass --version or --from-plugin-json")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project-root", default=".", help="study repository root")
    parser.add_argument("--version", default=None, help="version string to stamp")
    parser.add_argument(
        "--from-plugin-json",
        default=None,
        help="read version from a plugin.json path",
    )
    args = parser.parse_args(argv)

    try:
        version = resolve_version(args)
        root = Path(args.project_root).resolve()
        methodsmith_dir = root / ".methodsmith"
        methodsmith_dir.mkdir(parents=True, exist_ok=True)
        config_path = methodsmith_dir / "config.local.yaml"

        data = load_config(config_path)
        stack = data.get("stack_profile")
        if not isinstance(stack, dict):
            stack = {}
            data["stack_profile"] = stack
        stack["methodsmith_version"] = version
        config_path.write_text(yaml.safe_dump(data, sort_keys=False, allow_unicode=True))
        print(
            f"__CE_METHODSMITH_VERSION__ action=stamp methodsmith_version={version} "
            f"path={config_path}"
        )
        return 0
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

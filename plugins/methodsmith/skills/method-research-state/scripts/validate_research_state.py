#!/usr/bin/env python3
"""Validate analysis/research-state.yaml for exploratory work."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

try:
    import yaml
except ImportError:  # pragma: no cover
    yaml = None  # type: ignore

ALLOWED_HYP_STATUS = {"pending", "testing", "supported", "rejected"}
SNIPPET_STATUSES = {"verified", "verified_normalized", "mismatch", "unchecked"}


def safe_relative(value: str) -> bool:
    path = Path(value)
    return not path.is_absolute() and ".." not in path.parts


def normalize_snippet(text: str) -> str:
    text = re.sub(r"\s+", " ", text.lower().strip())
    return text.strip(".,;:!?\"'()[]{} ")


def validate_snippet(pmid: str, snippet: str, literature: list) -> str:
    abstract = None
    for row in literature:
        if not isinstance(row, dict):
            continue
        if str(row.get("pmid", "")).strip() == str(pmid).strip():
            abstract = str(row.get("abstract", "") or "")
            break
    if abstract is None or not abstract.strip():
        return "unchecked"
    if not snippet or not normalize_snippet(snippet):
        return "mismatch"
    if snippet in abstract:
        return "verified"
    if normalize_snippet(snippet) in normalize_snippet(abstract):
        return "verified_normalized"
    return "mismatch"


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", default="analysis/research-state.yaml")
    parser.add_argument("--project-root", default=".")
    args = parser.parse_args(argv[1:])

    if yaml is None:
        print("Error: PyYAML required (add pyyaml to the project environment)", file=sys.stderr)
        return 2

    if not safe_relative(args.state):
        print("Error: --state must be project-relative without '..'", file=sys.stderr)
        return 2

    root = Path(args.project_root).resolve()
    state_path = root / args.state
    blockers: list[str] = []
    warnings: list[str] = []

    if not state_path.exists():
        blockers.append(f"Research state file not found: {args.state}")
        data: dict = {}
    else:
        try:
            loaded = yaml.safe_load(state_path.read_text(encoding="utf-8"))
            data = loaded if isinstance(loaded, dict) else {}
        except Exception as exc:
            blockers.append(f"Invalid YAML: {exc}")
            data = {}

    if not blockers:
        config = data.get("config")
        if not isinstance(config, dict):
            blockers.append("Missing or invalid config section.")
        else:
            if not str(config.get("research_question", "")).strip():
                blockers.append("config.research_question is required.")
            max_iter = config.get("max_iterations")
            if not isinstance(max_iter, int) or max_iter < 1:
                blockers.append("config.max_iterations must be an integer >= 1.")

        iteration = data.get("iteration")
        if not isinstance(iteration, int) or iteration < 1:
            blockers.append("iteration must be an integer >= 1.")

    for key in ("hypotheses", "findings", "literature", "analysis_log", "iteration_summaries"):
        if key in data and data[key] is not None and not isinstance(data[key], list):
            blockers.append(f"{key} must be a list when present.")

    hypotheses = data.get("hypotheses", []) if isinstance(data.get("hypotheses"), list) else []
    findings = data.get("findings", []) if isinstance(data.get("findings"), list) else []
    literature = data.get("literature", []) if isinstance(data.get("literature"), list) else []
    analysis_log = data.get("analysis_log", []) if isinstance(data.get("analysis_log"), list) else []

    seen_hyp: set[str] = set()
    for index, hyp in enumerate(hypotheses, start=1):
        if not isinstance(hyp, dict):
            blockers.append(f"hypothesis {index} must be an object.")
            continue
        hid = str(hyp.get("id", f"H-{index}")).strip()
        if hid in seen_hyp:
            blockers.append(f"Duplicate hypothesis id: {hid}")
        seen_hyp.add(hid)
        status = hyp.get("status")
        if status not in ALLOWED_HYP_STATUS:
            blockers.append(f"{hid}: invalid status '{status}'")
        if not str(hyp.get("statement", "")).strip():
            blockers.append(f"{hid}: statement is required.")

    seen_lit_pmids: set[str] = set()
    for index, lit in enumerate(literature, start=1):
        if not isinstance(lit, dict):
            blockers.append(f"literature {index} must be an object.")
            continue
        pmid = str(lit.get("pmid", "")).strip()
        if not pmid:
            blockers.append(f"literature row {index}: pmid is required.")
            continue
        if pmid in seen_lit_pmids:
            warnings.append(f"Duplicate literature pmid: {pmid}")
        seen_lit_pmids.add(pmid)
        if not str(lit.get("abstract", "")).strip():
            warnings.append(f"literature pmid {pmid}: abstract missing (snippet checks will be unchecked).")

    seen_find: set[str] = set()
    snippet_mismatches = 0
    for index, finding in enumerate(findings, start=1):
        if not isinstance(finding, dict):
            blockers.append(f"finding {index} must be an object.")
            continue
        fid = str(finding.get("id", f"F-{index}")).strip()
        if fid in seen_find:
            blockers.append(f"Duplicate finding id: {fid}")
        seen_find.add(fid)
        if not str(finding.get("title", "")).strip() or not str(finding.get("evidence", "")).strip():
            blockers.append(f"{fid}: title and evidence are required.")
        for cite_index, cite in enumerate(finding.get("citations") or [], start=1):
            if not isinstance(cite, dict):
                blockers.append(f"{fid} citation {cite_index} must be an object.")
                continue
            status = validate_snippet(
                str(cite.get("pmid", "")),
                str(cite.get("snippet", "")),
                literature,
            )
            cite["validation_status"] = status
            if status == "mismatch":
                snippet_mismatches += 1
                blockers.append(
                    f"{fid} citation {cite_index}: snippet not found in abstract for PMID {cite.get('pmid')}",
                )
            elif status == "unchecked":
                warnings.append(
                    f"{fid} citation {cite_index}: PMID {cite.get('pmid')} not in literature cache.",
                )

    if findings and not analysis_log:
        warnings.append("Findings recorded but analysis_log is empty.")
    if hypotheses and not analysis_log:
        warnings.append("Hypotheses present but no analysis_log entries.")

    report_path = state_path.parent / "research-state-validation-report.md"
    if blockers:
        result = "BLOCKED"
    elif warnings:
        result = "READY-WITH-REVIEW"
    else:
        result = "READY"

    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(
        "\n".join([
            "# Research State Validation Report",
            "",
            f"Result: {result}",
            "",
            "## Blockers",
            *([f"- {item}" for item in blockers] or ["- None"]),
            "",
            "## Warnings",
            *([f"- {item}" for item in warnings] or ["- None"]),
            "",
            f"Snippet mismatches: {snippet_mismatches}",
        ]) + "\n",
        encoding="utf-8",
    )

    if blockers:
        for blocker in blockers:
            print(f"BLOCK: {blocker}", file=sys.stderr)
        return 1
    print(f"Research state {result.lower().replace('-', ' ')}: {args.state}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
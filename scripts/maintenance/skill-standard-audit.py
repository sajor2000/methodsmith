#!/usr/bin/env python3
"""Audit shipped skills against the writing standard in
.agents/skills/writing-methodsmith-skills. Text heuristics only: a flag is a
place to look, not a verdict. Prints a Markdown report to stdout."""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKILLS = ROOT / "plugins" / "methodsmith" / "skills"
CAP = 16000

STEP = re.compile(r"^#{2,4}\s+(?:Phase\s+|Step\s+)?\d+(?:\.\d+)?[.:)]?\s", re.M)
DONE = re.compile(r"(?im)^\s*(?:[-*]\s*)?\**(?:done when|done:|completion evidence|completion criterion|completion check|complete when|exit criteria|stop when)|\*\*[^*\n]{0,40}\bgate[^*\n]{0,20}:?\*\*|\b(?:do not|never) (?:proceed|continue|move on|advance)\b[^.\n]{0,80}\buntil\b|\bbefore (?:proceeding|continuing|moving on)\b")
PROHIBIT = re.compile(r"\b(?:do not|don't|never|must not|cannot|no longer)\b", re.I)
CAPS = re.compile(r"\b(?:MUST|NEVER|ALWAYS|CRITICAL|IMPORTANT|REQUIRED|MANDATORY)\b")
EFFORT = re.compile(r"\b(?:be thorough|thoroughly|carefully|ensure quality|high[- ]quality|comprehensive(?:ly)?|rigorous(?:ly)?|best practices?|make sure to|robust(?:ly)?)\b", re.I)
UNLESS = re.compile(r"\bunless\b", re.I)
DATED = re.compile(r"\b20\d\d-\d\d-\d\d\b|\b(?:as of|since) (?:January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d", re.I)
EXAMPLE = re.compile(r"(?m)^\s*(?:BAD|GOOD)\s*$|\*\*(?:Bad|Good|Example)[^*]*\*\*|^#{2,4}\s+Examples?\b", re.I)
REF = re.compile(r"`(references/[\w./-]+\.(?:md|yaml|yml|json))`")
BARE_SCRIPT = re.compile(r"(?m)^\s*(?:\"?\$SKILL_DIR/|\./)?scripts/[\w./-]+\.(?:py|sh|R|js|ts)\b")


def body_of(text: str) -> tuple[str, str]:
    parts = text.split("\n---\n", 1)
    return (parts[0], parts[1]) if text.startswith("---") and len(parts) == 2 else ("", text)


def opening(body: str) -> str:
    """Prose that states the skill's idea: between the H1 and the first H2, or
    directly after the Skill Value block. Blockquotes and lists do not count."""
    def prose(block: str) -> str:
        lines = [l for l in block.splitlines()
                 if l.strip() and not l.lstrip().startswith((">", "!", "```", "-", "*", "|", "#", "<"))]
        return " ".join(lines).strip()

    match = re.search(r"(?m)^# .+$", body)
    if not match:
        return ""
    rest = body[match.end():]
    cut = re.search(r"(?m)^## ", rest)
    before = prose(rest[: cut.start()] if cut else rest)
    value = re.search(r"(?ms)^## Skill Value\n(.*?)(?=^## |\Z)", rest)
    after = prose(value.group(1)) if value else ""
    return before if len(before) >= len(after) else after


def audit(skill: Path) -> dict:
    text = (skill / "SKILL.md").read_text()
    front, body = body_of(text)
    words = max(1, len(re.findall(r"\w+", body)))
    desc = re.search(r'(?m)^description:\s*"?(.*?)"?\s*(?:#.*)?$', front)
    description = desc.group(1) if desc else ""
    refs = sorted((skill / "references").glob("*.md")) if (skill / "references").is_dir() else []
    nested = [r.name for r in refs if REF.search(r.read_text())]
    steps = len(STEP.findall(body))
    done = len(DONE.findall(body))
    return {
        "name": skill.name,
        "bytes": len(text.encode()),
        "opening": len(opening(body)),
        "steps": steps,
        "done": done,
        "prohibit_per_k": round(1000 * len(PROHIBIT.findall(body)) / words, 1),
        "caps": len(CAPS.findall(body)),
        "effort": len(EFFORT.findall(body)),
        "unless": len(UNLESS.findall(body)),
        "dated": len(DATED.findall(body)),
        "example": bool(EXAMPLE.search(body)),
        "nested": nested,
        "bare_script": len(BARE_SCRIPT.findall(body)),
        "desc_len": len(description),
        "user_only": "disable-model-invocation: true" in front,
    }


def flags(row: dict) -> list[str]:
    out = []
    if row["opening"] < 80:
        out.append("no opening idea")
    if row["steps"] >= 3 and row["done"] == 0:
        out.append("steps without a done line")
    if row["prohibit_per_k"] >= 12:
        out.append("prohibition-heavy")
    if row["caps"] >= 3:
        out.append("capitalised musts")
    if row["effort"] >= 3:
        out.append("effort words")
    if row["unless"] >= 4:
        out.append("exception clauses")
    if row["dated"]:
        out.append("dated text")
    if row["nested"]:
        out.append("nested references")
    if row["bare_script"]:
        out.append("script without interpreter")
    if row["bytes"] > 0.9 * CAP:
        out.append("near byte cap")
    return out


def main() -> int:
    rows = [audit(d) for d in sorted(SKILLS.iterdir()) if (d / "SKILL.md").is_file()]
    for row in rows:
        row["flags"] = flags(row)
    n = len(rows)
    print(f"Skills audited: {n}\n")
    print("## Flag counts\n")
    print("| Flag | Skills |\n|---|---|")
    counts: dict[str, int] = {}
    for row in rows:
        for flag in row["flags"]:
            counts[flag] = counts.get(flag, 0) + 1
    for flag, count in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"| {flag} | {count} |")
    print(f"| no flags | {sum(1 for r in rows if not r['flags'])} |")
    print("\n## Per skill\n")
    print("| Skill | KB | Steps | Done lines | Prohibitions per 1,000 words | Caps | Effort words | \"unless\" | Flags |")
    print("|---|---|---|---|---|---|---|---|---|")
    for row in sorted(rows, key=lambda r: (-len(r["flags"]), r["name"])):
        print(f"| `{row['name']}` | {row['bytes'] / 1000:.1f} | {row['steps']} | {row['done']} | {row['prohibit_per_k']} | {row['caps']} | {row['effort']} | {row['unless']} | {', '.join(row['flags']) or '-'} |")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Abridged period life tables and Arriaga decomposition for small areas.

Standard library only. Reads aggregate death and population counts by area and
age band; never reads person-level records. Writes result tables to --out-dir
and prints a short summary. Input counts are not echoed.

Life table: Chiang abridged method. The standard error of life expectancy uses
Chiang's variance with the final-interval term from Silcocks et al. (2001)
unless --no-final-term is given.

Decomposition: Arriaga (1984) by age, optionally split by cause in proportion
to each cause's share of the age-specific rate difference.
"""
from __future__ import annotations

import argparse
import csv
import math
import sys
from collections import defaultdict
from pathlib import Path

RADIX = 100000.0
MIN_PERSON_YEARS = 5000.0  # Eayres and Williams 2004; Arias et al. 2018
Z95 = 1.959963984540054


class InputError(Exception):
    pass


def read_counts(path: Path) -> dict[str, list[tuple[float, float, float]]]:
    """Return {area: [(age_start, deaths, population), ...]} sorted by age."""
    areas: dict[str, list[tuple[float, float, float]]] = defaultdict(list)
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        required = {"area", "age_start", "deaths", "population"}
        missing = required - set(reader.fieldnames or [])
        if missing:
            raise InputError(f"{path.name}: missing column(s): {', '.join(sorted(missing))}")
        for line, row in enumerate(reader, start=2):
            try:
                age = float(row["age_start"])
                deaths = float(row["deaths"])
                population = float(row["population"])
            except (TypeError, ValueError):
                raise InputError(f"{path.name} line {line}: age_start, deaths and population must be numbers")
            if deaths < 0 or population <= 0:
                raise InputError(f"{path.name} line {line}: deaths must be >= 0 and population > 0")
            areas[row["area"].strip()].append((age, deaths, population))
    if not areas:
        raise InputError(f"{path.name}: no rows")
    for area, rows in areas.items():
        rows.sort()
        ages = [r[0] for r in rows]
        if len(set(ages)) != len(ages):
            raise InputError(f"area {area!r}: duplicate age_start values")
        if ages[0] != 0:
            raise InputError(f"area {area!r}: the first age band must start at 0")
        if len(rows) < 2:
            raise InputError(f"area {area!r}: need at least two age bands")
    return dict(areas)


def life_table(rows: list[tuple[float, float, float]], infant_a: float, final_term: bool) -> dict:
    """Chiang abridged life table. The last band is treated as open-ended."""
    k = len(rows)
    ages = [r[0] for r in rows]
    deaths = [r[1] for r in rows]
    pops = [r[2] for r in rows]
    widths = [ages[i + 1] - ages[i] for i in range(k - 1)] + [math.inf]
    a = [infant_a if (ages[i] == 0 and widths[i] == 1) else 0.5 for i in range(k)]
    m = [deaths[i] / pops[i] for i in range(k)]
    if m[-1] <= 0:
        raise InputError("zero deaths in the open-ended final age band; widen it or pool years")

    q = []
    for i in range(k - 1):
        n = widths[i]
        q.append(min(1.0, n * m[i] / (1.0 + n * (1.0 - a[i]) * m[i])))
    q.append(1.0)

    l = [RADIX]
    for i in range(k - 1):
        l.append(l[i] * (1.0 - q[i]))
    d = [l[i] * q[i] for i in range(k)]
    big_l = [widths[i] * (l[i + 1] + a[i] * d[i]) for i in range(k - 1)]
    big_l.append(l[-1] / m[-1])
    t = [0.0] * k
    running = 0.0
    for i in range(k - 1, -1, -1):
        running += big_l[i]
        t[i] = running
    e = [t[i] / l[i] if l[i] > 0 else 0.0 for i in range(k)]

    variance = 0.0
    for i in range(k - 1):
        if deaths[i] > 0:
            var_q = q[i] ** 2 * (1.0 - q[i]) / deaths[i]
            variance += l[i] ** 2 * ((1.0 - a[i]) * widths[i] + e[i + 1]) ** 2 * var_q
    if final_term:
        variance += l[-1] ** 2 / (m[-1] ** 2 * deaths[-1])
    variance /= RADIX**2
    se = math.sqrt(variance)

    return {
        "ages": ages, "widths": widths, "m": m, "q": q, "l": l, "L": big_l, "T": t, "e": e,
        "e0": e[0], "se": se, "person_years": sum(pops),
        "zero_death_bands": sum(1 for x in deaths[:-1] if x == 0),
    }


def arriaga(table_a: dict, table_b: dict) -> list[float]:
    """Age contributions to e0(B) - e0(A). They sum to the gap."""
    if table_a["ages"] != table_b["ages"]:
        raise InputError("the two areas must use the same age bands")
    la, lb = table_a["l"], table_b["l"]
    big_a, big_b = table_a["L"], table_b["L"]
    ta, tb = table_a["T"], table_b["T"]
    k = len(la)
    out = []
    for i in range(k - 1):
        direct = (la[i] / RADIX) * (big_b[i] / lb[i] - big_a[i] / la[i])
        rest = (tb[i + 1] / RADIX) * (la[i] / lb[i] - la[i + 1] / lb[i + 1])
        out.append(direct + rest)
    out.append((la[-1] / RADIX) * (tb[-1] / lb[-1] - ta[-1] / la[-1]))
    return out


def read_causes(path: Path) -> dict[str, dict[float, dict[str, float]]]:
    """Return {area: {age_start: {cause: deaths}}}."""
    out: dict[str, dict[float, dict[str, float]]] = defaultdict(lambda: defaultdict(dict))
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        required = {"area", "age_start", "cause", "deaths"}
        missing = required - set(reader.fieldnames or [])
        if missing:
            raise InputError(f"{path.name}: missing column(s): {', '.join(sorted(missing))}")
        for line, row in enumerate(reader, start=2):
            try:
                out[row["area"].strip()][float(row["age_start"])][row["cause"].strip()] = float(row["deaths"])
            except (TypeError, ValueError):
                raise InputError(f"{path.name} line {line}: age_start and deaths must be numbers")
    return out


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)


def cmd_table(args: argparse.Namespace) -> int:
    counts = read_counts(Path(args.counts))
    rows = []
    flagged = 0
    for area in sorted(counts):
        table = life_table(counts[area], args.infant_a, not args.no_final_term)
        small = table["person_years"] < MIN_PERSON_YEARS
        flagged += small
        rows.append([
            area, f"{table['e0']:.2f}", f"{table['se']:.3f}",
            f"{table['e0'] - Z95 * table['se']:.2f}", f"{table['e0'] + Z95 * table['se']:.2f}",
            f"{table['person_years']:.0f}", table["zero_death_bands"],
            "below_5000_person_years" if small else "",
        ])
    out = Path(args.out_dir) / "life-expectancy.csv"
    write_csv(out, ["area", "e0", "se", "ci95_low", "ci95_high", "person_years", "zero_death_bands", "flag"], rows)
    print(f"areas: {len(rows)}")
    print(f"flagged below {MIN_PERSON_YEARS:.0f} person-years: {flagged}")
    print(f"wrote: {out}")
    return 0


def cmd_decompose(args: argparse.Namespace) -> int:
    counts = read_counts(Path(args.counts))
    for name in (args.from_area, args.to_area):
        if name not in counts:
            raise InputError(f"area {name!r} is not in {Path(args.counts).name}")
    final = not args.no_final_term
    table_a = life_table(counts[args.from_area], args.infant_a, final)
    table_b = life_table(counts[args.to_area], args.infant_a, final)
    contributions = arriaga(table_a, table_b)
    gap = table_b["e0"] - table_a["e0"]
    out_dir = Path(args.out_dir)
    age_rows = [[f"{age:g}", f"{c:.4f}", f"{(100 * c / gap) if gap else 0:.1f}"]
                for age, c in zip(table_a["ages"], contributions)]
    age_out = out_dir / "decomposition-by-age.csv"
    write_csv(age_out, ["age_start", "years", "percent_of_gap"], age_rows)
    print(f"e0 {args.from_area}: {table_a['e0']:.2f}")
    print(f"e0 {args.to_area}: {table_b['e0']:.2f}")
    print(f"gap (to - from): {gap:.2f} years")
    print(f"sum of age contributions: {sum(contributions):.2f} years")
    print(f"wrote: {age_out}")

    if args.causes:
        causes = read_causes(Path(args.causes))
        pops_a = {r[0]: r[2] for r in counts[args.from_area]}
        pops_b = {r[0]: r[2] for r in counts[args.to_area]}
        names = sorted({c for area in (args.from_area, args.to_area)
                        for by_age in causes.get(area, {}).values() for c in by_age})
        if not names:
            raise InputError("no cause rows for the two areas")
        totals = defaultdict(float)
        cause_rows = []
        for i, age in enumerate(table_a["ages"]):
            diff_all = table_b["m"][i] - table_a["m"][i]
            assigned = 0.0
            for cause in names:
                rate_a = causes.get(args.from_area, {}).get(age, {}).get(cause, 0.0) / pops_a[age]
                rate_b = causes.get(args.to_area, {}).get(age, {}).get(cause, 0.0) / pops_b[age]
                share = contributions[i] * (rate_b - rate_a) / diff_all if diff_all else 0.0
                assigned += share
                totals[cause] += share
                cause_rows.append([f"{age:g}", cause, f"{share:.4f}"])
            remainder = contributions[i] - assigned
            totals["(all other causes)"] += remainder
            cause_rows.append([f"{age:g}", "(all other causes)", f"{remainder:.4f}"])
        cause_out = out_dir / "decomposition-by-age-and-cause.csv"
        write_csv(cause_out, ["age_start", "cause", "years"], cause_rows)
        total_out = out_dir / "decomposition-by-cause.csv"
        write_csv(total_out, ["cause", "years", "percent_of_gap"],
                  [[c, f"{v:.4f}", f"{(100 * v / gap) if gap else 0:.1f}"]
                   for c, v in sorted(totals.items(), key=lambda kv: kv[1])])
        print(f"wrote: {cause_out}")
        print(f"wrote: {total_out}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = parser.add_subparsers(dest="command", required=True)
    for name, func in (("table", cmd_table), ("decompose", cmd_decompose)):
        p = sub.add_parser(name)
        p.add_argument("--counts", required=True, help="CSV: area, age_start, deaths, population")
        p.add_argument("--out-dir", required=True)
        p.add_argument("--infant-a", type=float, default=0.1,
                       help="fraction of the first year lived by infants who die (default 0.1)")
        p.add_argument("--no-final-term", action="store_true",
                       help="omit the Silcocks final-interval variance term (plain Chiang)")
        p.set_defaults(func=func)
        if name == "decompose":
            p.add_argument("--from", dest="from_area", required=True)
            p.add_argument("--to", dest="to_area", required=True)
            p.add_argument("--causes", help="CSV: area, age_start, cause, deaths")
    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except InputError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())

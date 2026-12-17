#!/usr/bin/env python3
"""Aggregate-only data-QC views: markdown tables on stdout, optional PNG figures.

Every view prints counts and summaries, never rows. The data-boundary mode is
required, so a caller must resolve it before any data is read:

  schema-only  counts below 11 are suppressed ("<11"), minimum and maximum are
               never shown, and rare categories are pooled
  approved     no suppression; minimum, maximum, and rare categories are shown

Identifier-like and free-text columns are never listed in either mode: a column
is hidden when its name looks like an identifier, when its values look like
identifiers (long digit-bearing codes), when the caller classifies it as an
identifier or free text, or when it has too many distinct values. In schema-only
mode `values` also requires --col-class categorical, an explicit statement from
the data dictionary that the column is a low-cardinality category, so a repeated
identifier cannot pass on low cardinality alone.
Requires pandas (and pyarrow for Parquet); matplotlib only for --figure.
"""
import argparse
import os
import re
import sys

SCHEMA_ONLY_FLOOR = 11
MAX_LEVELS = 50
NUMERIC_SENTINELS = [-9999, -999, -99, -9, -1, 0, 99, 999, 9999, 99999]
IDENTIFIER_NAME = re.compile(
    r"(^|[^a-z])(id|mrn|ssn|npi|pid|uuid|guid|name|address|phone|email|dob|zip|zipcode|accession|account|"
    r"patient|person|subject|encounter|visit|hospitalization)($|[^a-z])|_id$|id$",
    re.IGNORECASE,
)
TEXT_SENTINELS = ["", "na", "n/a", "nan", "null", "none", "unknown", "missing", "?", "-", "."]


def die(message):
    print("qc_views: " + message, file=sys.stderr)
    sys.exit(2)


def fmt_count(n, floor):
    n = int(n)
    return "<%d" % floor if 0 < n < floor else str(n)


def fmt_pct(n, total, floor):
    n = int(n)
    if 0 < n < floor or total == 0:
        return "-"
    return "%.1f%%" % (100.0 * n / total)


def fmt_num(value):
    return "%g" % value


def cell(value):
    return str(value).replace("|", "/").replace("\n", " ")


def table(headers, rows):
    lines = ["| " + " | ".join(headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
    lines += ["| " + " | ".join(cell(c) for c in row) + " |" for row in rows]
    return "\n".join(lines)


def load(path, raw=False):
    """Read a table. raw=True keeps text tokens such as N/A and NULL as strings
    (CSV/TSV only) so the sentinel view can count them; every other view uses
    the default null parsing."""
    import pandas as pd

    if not os.path.isfile(path):
        die("file not found: " + path)
    lower = path.lower()
    try:
        if lower.endswith((".parquet", ".pq")):
            return pd.read_parquet(path)
        if lower.endswith((".csv", ".csv.gz")):
            return pd.read_csv(path, low_memory=False, **({"dtype": str, "keep_default_na": False} if raw else {}))
        if lower.endswith((".tsv", ".txt")):
            return pd.read_csv(path, sep="\t", low_memory=False,
                               **({"dtype": str, "keep_default_na": False} if raw else {}))
    except ImportError as error:
        die("could not read %s: %s" % (path, error))
    die("unsupported file type (use CSV, TSV, or Parquet): " + path)


def need_column(frame, name):
    if name not in frame.columns:
        die("column '%s' not found; columns are: %s" % (name, ", ".join(map(str, frame.columns))))
    return frame[name]


def is_blank(series):
    blank = series.isna()
    if series.dtype == object or str(series.dtype).startswith("string"):
        blank = blank | (series.astype("string").str.strip() == "")
    return blank


def save_figure(figure, path):
    path = os.path.abspath(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    figure.tight_layout()
    figure.savefig(path, dpi=150)
    print("figure: " + path)


def new_figure(width=7, height=4):
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("figure skipped: matplotlib is not installed")
        return None, None
    return plt.subplots(figsize=(width, height))


def view_missingness(frame, args, floor):
    total = len(frame)
    rows, plot = [], []
    for name in frame.columns:
        nulls = int(is_blank(frame[name]).sum())
        rows.append((name, nulls))
        plot.append((str(name), 0 if 0 < nulls < floor else 100.0 * nulls / max(total, 1), 0 < nulls < floor))
    rows.sort(key=lambda r: (-r[1], str(r[0])))
    print("## Missingness (%s rows)\n" % fmt_count(total, floor))
    print(table(["column", "nulls", "%"], [(n, fmt_count(c, floor), fmt_pct(c, total, floor)) for n, c in rows]))
    if args.figure:
        figure, axis = new_figure(7, max(2.5, 0.28 * len(plot) + 1))
        if figure:
            ordered = sorted(plot, key=lambda p: p[1])
            axis.barh([p[0] for p in ordered], [p[1] for p in ordered], color="#0072B2")
            for index, item in enumerate(ordered):
                if item[2]:
                    axis.text(0.5, index, "<%d (suppressed)" % floor, va="center", fontsize=7)
            axis.set_xlabel("% missing")
            axis.set_xlim(0, 100)
            axis.set_title("Missingness by column (n=%s rows)" % fmt_count(total, floor))
            save_figure(figure, args.figure)


def looks_like_identifier(name, present):
    """True when the column name or its values look like record identifiers."""
    if IDENTIFIER_NAME.search(str(name)):
        return True
    if len(present) == 0:
        return False
    text = present.astype(str).str.strip()
    longest_digits = text.str.replace(r"\D", "", regex=True).str.len()
    # long digit-bearing codes without spaces (MRNs, accession numbers, UUID-like tokens)
    coded = (text.str.len() >= 6) & (longest_digits >= 4) & ~text.str.contains(r"\s", regex=True)
    return bool(coded.mean() >= 0.9)


def view_values(frame, args, floor, schema_only):
    series = need_column(frame, args.col)
    present = series[~is_blank(series)]
    distinct = int(present.nunique())
    reason = None
    if args.col_class in ("identifier", "free-text"):
        reason = "classified as %s" % args.col_class
    elif schema_only and args.col_class != "categorical":
        reason = "schema-only mode needs --col-class categorical from the data dictionary"
    elif looks_like_identifier(args.col, present):
        reason = "identifier-like name or values"
    elif distinct > MAX_LEVELS or distinct > 0.5 * max(len(present), 1):
        reason = "too many distinct values (identifier-like or free text)"
    if reason:
        print("## Values: %s\n" % args.col)
        print("Column '%s' is not displayed (%s)." % (args.col, reason))
        return
    counts = present.astype(str).value_counts()
    missing = int(is_blank(series).sum())
    total = len(series)
    rows, plot, pooled = [], [], 0
    for value, n in counts.items():
        if 0 < n < floor:
            pooled += int(n)
            continue
        rows.append((value, fmt_count(n, floor), fmt_pct(n, total, floor)))
        plot.append((str(value), int(n)))
    if pooled:
        rows.append(("other (suppressed)", fmt_count(pooled, floor), fmt_pct(pooled, total, floor)))
    rows.append(("(missing)", fmt_count(missing, floor), fmt_pct(missing, total, floor)))
    print("## Values: %s (%s distinct, %s rows)\n" % (args.col, fmt_count(distinct, floor), fmt_count(total, floor)))
    print(table(["value", "n", "%"], rows))
    if args.figure and plot:
        figure, axis = new_figure(7, max(2.5, 0.3 * len(plot) + 1))
        if figure:
            axis.barh([p[0] for p in plot][::-1], [p[1] for p in plot][::-1], color="#0072B2")
            axis.set_xlabel("rows")
            axis.set_title("%s (n=%s rows)" % (args.col, fmt_count(total, floor)))
            save_figure(figure, args.figure)


def view_range(frame, args, floor, schema_only):
    import pandas as pd

    series = pd.to_numeric(need_column(frame, args.col), errors="coerce").dropna()
    n = len(series)
    print("## Range: %s (%s non-missing numeric values)\n" % (args.col, fmt_count(n, floor)))
    if n == 0:
        print("No numeric values.")
        return
    if schema_only and n < 20:
        print("Fewer than 20 observations; summary not displayed.")
        return
    levels = [5, 25, 50, 75, 95] + ([1, 99] if n >= 100 else [])
    rows = []
    if not schema_only:
        rows.append(("min", fmt_num(series.min())))
    for level in sorted(levels):
        rows.append(("p%d" % level, fmt_num(series.quantile(level / 100.0))))
    if not schema_only:
        rows.append(("max", fmt_num(series.max())))
    if args.min is not None:
        rows.append(("below " + fmt_num(args.min), fmt_count((series < args.min).sum(), floor)))
    if args.max is not None:
        rows.append(("above " + fmt_num(args.max), fmt_count((series > args.max).sum(), floor)))
    print(table(["statistic", "value"], rows))
    if args.figure:
        # Draw the plausible range so a placeholder spike cannot flatten the data;
        # rows outside it are counted in the title, not drawn.
        low = args.min if args.min is not None else (series.quantile(0.01) if schema_only else series.min())
        high = args.max if args.max is not None else (series.quantile(0.99) if schema_only else series.max())
        figure, axis = new_figure()
        if figure:
            import numpy as np

            inside = series[(series >= low) & (series <= high)]
            outside = len(series) - len(inside)
            counts, edges = np.histogram(inside, bins=30, range=(low, high))
            counts = np.where((counts > 0) & (counts < floor), 0, counts)
            axis.bar(edges[:-1], counts, width=np.diff(edges), align="edge", color="#0072B2")
            axis.set_xlabel(args.col)
            axis.set_ylabel("rows")
            axis.set_title("%s: %s-%s drawn; %s rows outside; bins under %d omitted"
                           % (args.col, fmt_num(low), fmt_num(high), fmt_count(outside, floor), floor), fontsize=9)
            save_figure(figure, args.figure)


def view_duplicates(frame, args, floor):
    keys = [k.strip() for k in args.key.split(",") if k.strip()]
    for key in keys:
        need_column(frame, key)
    sizes = frame.groupby(keys, dropna=False).size()
    repeated = sizes[sizes > 1]
    rows_total = len(frame)
    print("## Duplicates on key (%s)\n" % ", ".join(keys))
    print(table(["measure", "n"], [
        ("rows", fmt_count(rows_total, floor)),
        ("distinct keys", fmt_count(len(sizes), floor)),
        ("repeated keys", fmt_count(len(repeated), floor)),
        ("rows in repeated keys", fmt_count(repeated.sum(), floor)),
    ]))
    buckets = [("2", int((repeated == 2).sum())), ("3", int((repeated == 3).sum())), ("4 or more", int((repeated >= 4).sum()))]
    if len(repeated):
        print("\n" + table(["group size", "keys"], [(label, fmt_count(n, floor)) for label, n in buckets]))
    if args.figure and len(repeated):
        figure, axis = new_figure()
        if figure:
            axis.bar([b[0] for b in buckets], [0 if 0 < b[1] < floor else b[1] for b in buckets], color="#D55E00")
            axis.set_xlabel("rows sharing one key")
            axis.set_ylabel("keys")
            axis.set_title("Repeated keys by group size")
            save_figure(figure, args.figure)


def view_sentinels(frame, args, floor):
    import pandas as pd

    series = need_column(frame, args.col)
    rows = []
    numeric = pd.to_numeric(series, errors="coerce")
    nonblank = int((~is_blank(series)).sum())
    if nonblank and int(numeric.notna().sum()) >= 0.5 * nonblank:
        for value in NUMERIC_SENTINELS:
            n = int((numeric == value).sum())
            if n:
                rows.append((fmt_num(value) + (" (may be valid)" if value == 0 else ""), fmt_count(n, floor)))
    if not pd.api.types.is_numeric_dtype(series):
        text = series.dropna().astype(str).str.strip().str.lower()
        for value in TEXT_SENTINELS:
            n = int((text == value).sum())
            if n:
                rows.append((value if value else "(empty)", fmt_count(n, floor)))
    print("## Placeholder values: %s\n" % args.col)
    print(table(["value", "n"], rows) if rows else "No common placeholder values found.")


def view_dates(frame, args, floor):
    import pandas as pd

    raw = need_column(frame, args.start)
    # Parse everything as UTC so offset-aware timestamps and plain dates compare with the same bounds.
    start = pd.to_datetime(raw, errors="coerce", utc=True)
    floor_date = pd.Timestamp("1900-01-01", tz="UTC")
    rows = [
        ("missing start", fmt_count(raw.isna().sum(), floor)),
        ("unparseable start", fmt_count((raw.notna() & start.isna()).sum(), floor)),
        ("before 1900", fmt_count((start < floor_date).sum(), floor)),
        ("more than a year in the future", fmt_count((start > pd.Timestamp.now(tz="UTC") + pd.Timedelta(days=366)).sum(), floor)),
    ]
    if args.end:
        end = pd.to_datetime(need_column(frame, args.end), errors="coerce", utc=True)
        rows.append(("end before start", fmt_count((end < start).sum(), floor)))
    print("## Dates: %s%s\n" % (args.start, " -> " + args.end if args.end else ""))
    print(table(["check", "rows"], rows))
    valid = start.dropna()
    valid = valid[valid >= floor_date].dt.tz_localize(None)
    if valid.empty:
        return
    monthly = valid.dt.to_period("M").value_counts().sort_index()
    full = pd.period_range(monthly.index.min(), monthly.index.max(), freq="M")
    monthly = monthly.reindex(full, fill_value=0)
    gaps = int((monthly == 0).sum())
    shown = monthly.tail(120)
    print("\n" + table(["month", "rows"], [(str(p), fmt_count(n, floor)) for p, n in shown.items()]))
    print("\nMonths with no rows between first and last: %s%s" % (fmt_count(gaps, floor), " (last 120 months shown)" if len(monthly) > 120 else ""))
    if args.figure:
        figure, axis = new_figure(8, 3.5)
        if figure:
            axis.bar([str(p) for p in shown.index], [0 if 0 < n < floor else int(n) for n in shown.values], color="#0072B2")
            step = max(1, len(shown) // 12)
            axis.set_xticks(range(0, len(shown), step))
            axis.set_xticklabels([str(p) for p in shown.index][::step], rotation=45, ha="right", fontsize=7)
            axis.set_ylabel("rows")
            axis.set_title("Rows per month by %s" % args.start)
            save_figure(figure, args.figure)


def main():
    parser = argparse.ArgumentParser(description="Aggregate-only data-QC views.")
    parser.add_argument("view", choices=["missingness", "values", "range", "duplicates", "sentinels", "dates"])
    parser.add_argument("path", help="CSV, TSV, or Parquet file")
    parser.add_argument("--mode", required=True, choices=["schema-only", "approved"],
                        help="resolved data-boundary mode; schema-only suppresses small cells and extremes")
    parser.add_argument("--col")
    parser.add_argument("--col-class", choices=["categorical", "identifier", "free-text"],
                        help="classification of --col from the data dictionary; required for values in schema-only mode")
    parser.add_argument("--key", help="comma-separated key columns (duplicates)")
    parser.add_argument("--start")
    parser.add_argument("--end")
    parser.add_argument("--min", type=float, help="plausible minimum (range)")
    parser.add_argument("--max", type=float, help="plausible maximum (range)")
    parser.add_argument("--floor", type=int, default=0, help="disclosure floor; schema-only never goes below 11")
    parser.add_argument("--figure", help="write a PNG here")
    parser.add_argument("--out", help="also write the printed tables to this markdown file")
    args = parser.parse_args()

    needs = {"values": ["col"], "range": ["col"], "sentinels": ["col"], "duplicates": ["key"], "dates": ["start"]}
    for option in needs.get(args.view, []):
        if not getattr(args, option):
            parser.error("--%s is required for %s" % (option, args.view))

    schema_only = args.mode == "schema-only"
    floor = max(args.floor, SCHEMA_ONLY_FLOOR) if schema_only else max(args.floor, 1)
    try:
        import pandas  # noqa: F401
    except ImportError:
        die("pandas is not installed; build the same view in the project's own stack")

    if args.out:
        import io
        from contextlib import redirect_stdout

        buffer = io.StringIO()
        with redirect_stdout(buffer):
            run(args, floor, schema_only)
        text = buffer.getvalue()
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w") as handle:
            handle.write(text)
        print(text, end="")
    else:
        run(args, floor, schema_only)


def run(args, floor, schema_only):
    print("mode: %s%s\n" % (args.mode, " (counts below %d suppressed, extremes hidden)" % floor if schema_only else ""))
    frame = load(args.path, raw=args.view == "sentinels")
    if args.view == "missingness":
        view_missingness(frame, args, floor)
    elif args.view == "values":
        view_values(frame, args, floor, schema_only)
    elif args.view == "range":
        view_range(frame, args, floor, schema_only)
    elif args.view == "duplicates":
        view_duplicates(frame, args, floor)
    elif args.view == "sentinels":
        view_sentinels(frame, args, floor)
    else:
        view_dates(frame, args, floor)


if __name__ == "__main__":
    main()

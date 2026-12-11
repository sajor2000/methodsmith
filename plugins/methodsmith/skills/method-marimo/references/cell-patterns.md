# Marimo Cell Patterns

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

Reactivity is the notebook's state model. Wrong patterns here produce stale outputs that look correct.

## Dependency graph

- Each global name is defined by exactly one cell. Cell order on the page does not set execution order; references do.
- Use an underscore prefix only for a few cell-local scratch names. If most of a cell is underscore-prefixed, give the values proper names instead.
- Mutation across cells is invisible to marimo (`items.append(x)`, `df["c"] = ...` in another cell). Build a new named value in the consuming cell. In-place changes inside the defining cell are fine.

## State

- Widget values (`widget.value`) already drive reactivity; read them in downstream cells. Combine several inputs with `.batch(...).form()` so users submit them together.
- Reach for `mo.state()` only for accumulated callback state or two-way widget sync. Never store `mo.ui` elements inside state, and do not add `on_change` when reading `.value` elsewhere works.
- Keep cells idempotent: the same inputs give the same outputs.

## Rendering and guards

- Only a cell's final top-level expression renders. An indented or conditional expression does not; assign it, then end the cell with the name.
- Do not wrap a cell body in `if value:` to wait for upstream values. The cell does not run until its inputs exist. Use `mo.stop(condition, message)` when a deliberate halt needs a visible message.

## SQL cells

- `mo.sql(f"""...""")` returns a dataframe and queries in-scope dataframes through in-memory DuckDB by default. Pass `engine=` for an external connection.
- Open file-backed or external connections read-only unless the user authorized writes, and take paths from the declared data root, never from a literal in the notebook.
- SQL dialects differ by engine; state which engine a query targets.

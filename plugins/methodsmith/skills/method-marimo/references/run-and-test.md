# Marimo Run Modes, Expensive Cells, and Tests

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

## Run modes

- Interactive: `marimo edit <notebook.py>`. App view: `marimo run <notebook.py>`. Non-interactive script: `python <notebook.py>` (or `uv run`) with parameters after `--`.
- `mo.app_meta().mode == "script"` detects the script run. Keep widgets visible in every mode. Mode may change presentation or take parameters from `mo.cli_args()`; it must never switch to a different or synthetic data source.
- `--sandbox` runs the notebook in an isolated uv environment built from its PEP 723 block, which makes the dependency list testable.

## Expensive work

- Gate costly or side-effecting cells with `mo.stop(...)` and `mo.ui.run_button(...)`, and define dependent values after the gate so downstream cells stay deferred. One mechanism for every mode: in an interactive run the gate waits for the button (`mo.stop(not run_button.value)`); in non-interactive runs the same cell proceeds without a click. Script and scheduled runs are detected with `mo.app_meta().mode == "script"`; `marimo export html`/`pdf`/`session` execute the notebook in an edit-mode session instead, so a notebook that must export results also accepts an explicit flag, for example `mo.cli_args().get("run")`, passed as `marimo export html <nb.py> -o <out.html> -- --run true`. For example `is_batch = mo.app_meta().mode == "script" or bool(mo.cli_args().get("run"))` then `mo.stop(not is_batch and not run_button.value)`. The data gates and the real-source requirement hold in every mode; the flag only replaces the click.
- `@mo.cache` memoizes in memory for the session. `@mo.persistent_cache` writes to disk under the notebook's cache directory; when inputs derive from restricted data, treat that cache as persisted output: declare its location and keep it out of version control.
- `mo.lazy(...)` defers rendering of heavy tables or tabs. Wrap large intermediates in a function so locals are freed.

## Tests

- With `pytest` available, marimo runs cells that contain only `test_` functions, `Test` classes, or fixtures. A cell that mixes in helpers or imports is skipped, so keep test cells pure.
- Fixtures work only from the setup cell, from `conftest.py`, or in the same cell as the tests.
- Run `pytest <notebook.py>` from the command line. Test against the real validated extract or a registered, labeled non-study fixture; never against invented study data.

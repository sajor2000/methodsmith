# Marimo Run Modes, Expensive Cells, and Tests

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

## Run modes

- Interactive: `marimo edit <notebook.py>`. App view: `marimo run <notebook.py>`. Non-interactive script: `python <notebook.py>` (or `uv run`) with parameters after `--`.
- `mo.app_meta().mode == "script"` detects the script run. Keep widgets visible in every mode. Mode may change presentation or take parameters from `mo.cli_args()`; it must never switch to a different or synthetic data source.
- `--sandbox` runs the notebook in an isolated uv environment built from its PEP 723 block, which makes the dependency list testable.

## Expensive work

- Gate costly or side-effecting cells with `mo.stop(...)` and `mo.ui.run_button(...)`, and define dependent values after the gate so downstream cells stay deferred. One mechanism for every mode: in an interactive run the gate waits for the button (`mo.stop(not run_button.value)`); in script or scheduled runs (`mo.app_meta().mode == "script"`) the same cell proceeds without a click, for example `is_script = mo.app_meta().mode == "script"` then `mo.stop(not is_script and not run_button.value)`. The data gates and the real-source requirement hold in both.
- `@mo.cache` memoizes in memory for the session. `@mo.persistent_cache` writes to disk under the notebook's cache directory; when inputs derive from restricted data, treat that cache as persisted output: declare its location and keep it out of version control.
- `mo.lazy(...)` defers rendering of heavy tables or tabs. Wrap large intermediates in a function so locals are freed.

## Tests

- With `pytest` available, marimo runs cells that contain only `test_` functions, `Test` classes, or fixtures. A cell that mixes in helpers or imports is skipped, so keep test cells pure.
- Fixtures work only from the setup cell, from `conftest.py`, or in the same cell as the tests.
- Run `pytest <notebook.py>` from the command line. Test against the real validated extract or a registered, labeled non-study fixture; never against invented study data.

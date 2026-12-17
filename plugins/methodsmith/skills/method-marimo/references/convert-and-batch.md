# Converting Jupyter Notebooks and Parameterizing Runs

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

## Convert only on request

Convert when the user explicitly asks for a Jupyter-to-marimo conversion. Never convert as a side effect of an edit, and never delete or overwrite the source `.ipynb`.

1. Before converting, inspect the source `.ipynb` for literal credentials, tokens, and connection strings, and tell the user what you found. If any are present, never let the converter write them to a `.py` file: convert a sanitized temporary copy of the notebook (each credential replaced with an environment lookup) and delete the copy afterward, or stop until the user sanitizes the source. Then run `marimo convert <notebook.ipynb> -o <notebook.py>` through the project runner into a new file. Treat the result as a first draft and leave the original notebook unchanged.
2. Review the draft: package list in the PEP 723 block, leftover install cells, translated magics and any "unsupported magic" comments, `display()` calls, and `input()` or terminal prompts that need a widget or parameter instead.
3. Move the value to render into each cell's final expression. Cell order may differ from the source because references set execution order.
4. Inspect the draft for embedded outputs, cached data, remaining secrets, and generated files before it is saved or shared. Source outputs can carry row-level data.
5. Run `marimo check <notebook.py>`, then run each intended mode. Offer a side-by-side review of source and draft.

## Parameterized and scheduled runs

- Keep the interactive gate (run button or form) for interactive runs, and let non-interactive and scheduled runs reach the analytical cells through parameters instead (see `references/run-and-test.md`). Data gates apply in every mode.
- Declare run parameters once (a small dataclass or Pydantic model with defaults and descriptions), then fill it from a form in interactive mode and from `mo.cli_args()` in script mode: `python notebook.py -- --sample-size 4096`.
- Ask the user which parameters to expose before changing the notebook, and show the proposed list.
- Parameters select settings and declared data sources. They never carry credentials; read secrets from the environment, and never print, log, or persist them.
- A fast, small-settings run is a useful smoke test, but it must read the same real source and pass the same gates as a full run.
- Log enough progress for a scheduled run to be diagnosable from its output alone.

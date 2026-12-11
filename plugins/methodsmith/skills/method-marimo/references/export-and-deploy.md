# Marimo Export and Deployment

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

Every export and deployment publishes what the notebook computed. Apply the persisted-output rules in `SKILL.md` before choosing a format.

| Command | Result | Note |
|---|---|---|
| `marimo export html <nb.py> -o <out.html>` | Runs the notebook, saves rendered output | `--no-include-code` hides source; outputs remain embedded, and there is no outputs-off flag |
| `marimo export ipynb <nb.py>` | Jupyter notebook | No outputs by default; `--include-outputs` runs the notebook and embeds them |
| `marimo export md \| script <nb.py>` | Fenced markdown, or flat script | Carry no outputs |
| `marimo export pdf <nb.py> -o <out.pdf>` | PDF; WebPDF needs `nbformat`, `nbconvert`, Chromium | `--no-include-inputs` hides code; `--no-include-outputs` hides results |
| `marimo export session <nb.py>` | Executes notebooks and writes session snapshots (default `__marimo__/session/<name>.json`) | Snapshots contain outputs; check whether the destination snapshot exists and get approval before replacing it |
| `marimo export html-wasm` | Runs entirely in the viewer's browser | Data the notebook loads or embeds ships to every viewer |

- Common flags: `-o`, `--watch`, `--sandbox`, `-f` (overwrite), and `-- --arg value` to pass notebook parameters. Do not use `-f` or `-y` unless the user approved overwriting the output.
- Output-free formats (`script`, `md`, default `ipynb`) still carry the notebook source. Before sharing one for restricted data, review the source for patient identifiers (for example in SQL filters, literals, or Markdown), credentials, and local paths, and remove them or get the user's confirmation.
- Choose the output format and the intended audience before exporting. For outputs derived from restricted data, prefer a format without outputs (`script`, `md`, default `ipynb`, or `pdf --no-include-outputs`) unless the user confirms the audience may see the results. When HTML is requested but results must stay out, export a script instead; the HTML exporter cannot omit outputs.
- `marimo run --sandbox <notebook-or-folder>` serves notebooks as apps. Serving or hosting a notebook that reads restricted data is a publication step that needs explicit authorization and an access-controlled host.
- Thumbnails (`marimo export thumbnail`) render outputs to images under `__marimo__/`; review them as persisted output and keep that directory out of version control unless intended.

# Marimo Export and Deployment

Adapted from the official marimo agent skills (`marimo-team/skills`, Apache-2.0), paraphrased and constrained by Methodsmith's data gates.

Every export and deployment publishes what the notebook computed. Apply the persisted-output rules in `SKILL.md` before choosing a format.

| Command | Result | Note |
|---|---|---|
| `marimo export html <nb.py> -o <out.html>` | Runs the notebook, saves rendered output | `--no-include-code` hides source; outputs remain embedded |
| `marimo export ipynb \| md \| script` | Jupyter, fenced markdown, or flat script | `script` carries no outputs; `ipynb` may |
| `marimo export pdf <nb.py> -o <out.pdf>` | PDF; WebPDF needs `nbformat`, `nbconvert`, Chromium | `--no-include-outputs` for code only |
| `marimo export session` | Executes notebooks and snapshots sessions | Snapshots contain outputs |
| `marimo export html-wasm` | Runs entirely in the viewer's browser | Data the notebook loads or embeds ships to every viewer |

- Common flags: `-o`, `--watch`, `--sandbox`, `-f` (overwrite), and `-- --arg value` to pass notebook parameters. Do not use `-f` or `-y` unless the user approved overwriting the output.
- Choose the output format and the intended audience before exporting. For outputs derived from restricted data, prefer code-only (`script`, or `--no-include-outputs`) unless the user confirms the audience may see the results.
- `marimo run --sandbox <notebook-or-folder>` serves notebooks as apps. Serving or hosting a notebook that reads restricted data is a publication step that needs explicit authorization and an access-controlled host.
- Thumbnails (`marimo export thumbnail`) render outputs to images under `__marimo__/`; review them as persisted output and keep that directory out of version control unless intended.

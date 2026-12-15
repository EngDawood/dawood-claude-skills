---
name: matlab-simulink-codegen
description: "Use when a client task needs a Simulink model (a block diagram, a control system, a PID loop, a plant model) and no MATLAB/Simulink is available in this session. Claude cannot open or save a .slx file directly, so this writes a MATLAB script that builds the model block-by-block with the Simulink API, plus a separate, non-deliverable helper script that screenshots the built diagram, the Scope window and any result plots so Claude can check the model once the user runs it. Triggers: Simulink model, build a Simulink diagram, PID in Simulink, .slx, block diagram project, DC motor Simulink model, control system simulation, generate the Simulink file."
---

# Simulink via generated MATLAB code

Claude has no MATLAB or Simulink here, so it never attempts to produce a `.slx` file directly. Instead it writes MATLAB code that builds the model when the user (Dawood) runs it in his own MATLAB. Two separate scripts come out of every run: the model builder (part of the real work) and a verification helper (never delivered, never mentioned in the report).

## 1. Confirm the model before writing code

Ask only what the brief does not already say: sample time (continuous vs discrete, and `Ts` if discrete), the exact block list and their parameters (transfer function coefficients, PID gains, step time and amplitude, saturation limits), and whether a specific MATLAB/Simulink version matters (older versions reject some newer block names).

Done when every block in the diagram has its type, its parameters and how it connects to the next block.

## 2. Write `build_model.m`

This is the real deliverable-adjacent file: pure Simulink API, no screenshots, no helper code.

- Start with `bdclose('all')` then `modelName = '...'; new_system(modelName); open_system(modelName);` so re-runs never collide with a locked model already open.
- Add each block with `add_block('<library path>', [modelName '/<BlockName>'], 'Position', [L T R B]);`. Space blocks on a grid (about 120 px apart horizontally, 80 vertically) so the diagram prints readably; don't stack blocks on the same position.
- Set parameters with `set_param([modelName '/<BlockName>'], 'ParamName', 'value')` — Simulink parameters are strings even for numbers.
- Connect with `add_line(modelName, '<Source>/<outport>', '<Dest>/<inport>', 'autorouting', 'on');`. Port numbers are 1-based; most single-in/single-out blocks use `/1`.
- Finish with `set_param(modelName, 'Solver', 'ode45'); save_system(modelName, [modelName '.slx']); close_system(modelName);`

Done when the script runs start-to-finish with no manual step and produces one `.slx` file whose block count matches the confirmed diagram.

### Common block paths (get these exactly right — a wrong path fails silently or throws "block not found")

| Block | Library path |
|---|---|
| Step | `simulink/Sources/Step` |
| Ramp | `simulink/Sources/Ramp` |
| Sine Wave | `simulink/Sources/Sine Wave` |
| Constant | `simulink/Sources/Constant` |
| Transfer Fcn | `simulink/Continuous/Transfer Fcn` |
| Integrator | `simulink/Continuous/Integrator` |
| State-Space | `simulink/Continuous/State-Space` |
| PID Controller | `simulink/Continuous/PID Controller` |
| Gain | `simulink/Math Operations/Gain` |
| Sum | `simulink/Math Operations/Sum` |
| Saturation | `simulink/Discontinuities/Saturation` |
| Mux / Demux | `simulink/Signal Routing/Mux`, `simulink/Signal Routing/Demux` |
| Scope | `simulink/Sinks/Scope` |
| To Workspace | `simulink/Sinks/To Workspace` |
| Subsystem | `simulink/Ports & Subsystems/Subsystem` |

If a path throws an error, call `find_system('simulink', 'Name', '<BlockName>')` in the helper session to confirm the exact path on the user's installed version, rather than guessing a second spelling.

## 3. Write `verify_preview.m` — the helper, never delivered

Its only job is letting Claude see what the model actually looks like and does, after Dawood runs it. State this explicitly as a comment at the top of the file: `% Internal helper only — do not include in the deliverable or the report.`

- Open and screenshot the diagram: `open_system(modelName); print(['-s' modelName], '-dpng', 'preview_diagram.png');`
- Run the simulation: `simOut = sim(modelName);`
- Scope window, if one opened during the run: find its figure handle (Scope blocks open as a Simulation Data Inspector / `Simulink.scope...` window) and capture it with `exportapp` or `print`; if no window is open or the capture call errors, fall back to the clean version below instead of stopping the script.
- Clean fallback plot: log the signal of interest with a `To Workspace` block (or straight from `simOut`), then `figure; plot(...); grid on; saveas(gcf, 'preview_scope.png');` — this is more reliable than screenshotting a live GUI window and is fine as the fallback.
- Save every image into a `preview/` subfolder, created fresh each run (`mkdir`/delete old files first) so stale screenshots never get mixed with a new run.
- End with `bdclose('all');` and print a line in the script's own output that `preview/` is a Claude-verification folder and should not be zipped or attached to the submission.

Done when `preview/` contains the diagram screenshot and at least one result image, with no error that stopped the script before it got to its fallback.

## 4. What Dawood actually does

Tell him, in one short message: run `build_model.m` once, then `verify_preview.m`, then send back (or paste) the images from `preview/`. Nothing else needs to run in MATLAB for Claude to check the work.

## 5. Keep helper material out of delivery

- Never reference `verify_preview.m`, `preview/`, or any screenshot it made inside the report, the Word/PPTX writeup, or any list of files to submit.
- If a project's deliverable zip or file list is built from the project folder, explicitly exclude `preview/` and `verify_preview.m`, the same way a `.gitignore` would (see `freelance-tools:deliverable-check` for the pre-delivery file check).
- The report describes the model and its results in writing; a verification screenshot is not evidence to cite — if a figure is actually needed in the report, regenerate the real result plot properly (titled, labeled, exported at report quality) from `build_model.m`'s own simulation, separately from the helper.

## 6. MATLAB filename rule overrides the usual naming convention

MATLAB script and model names must be valid identifiers — letters, digits and underscores only, starting with a letter. No spaces, no hyphens. This overrides the usual "spaces or hyphens, never underscores" filename rule for every `.m` file and model name this skill produces.

## Delivery order

Confirmed block list and parameters → `build_model.m` → `verify_preview.m` → ask Dawood to run both and send back `preview/` → once the diagram and results check out, finish the real report/paper using the model's actual results, with no mention of the helper files.

## After each run

Original location: `EngDawood/dawood-claude-skills`, folder `plugins/matlab-simulink-codegen/skills/matlab-simulink-codegen`.

When the task is done, and again if the user later asks to change the file you delivered,
check whether this run taught something this skill does not already say: a wrong block path,
a Scope-window capture that failed in a new way, or a better approach. Skip one-off preferences.

If there is a lesson, append one entry of at most 6 lines to `LESSONS.md` in that folder (on
the repository's main branch) with the github-mcp tools: `gh_file_get`, then `gh_file_put` for
that one file, passing the sha it returned. Do not clone the repository. Create the file with a
`# Lessons` heading when it does not exist. Entry: `## <date> · <title>`, then Trouble, Cause,
Example (a small made-up snippet) and Fix idea. Skip it when the same lesson is already there.

Never put names, brief text or file content from the user's work in an entry. Do not edit
`SKILL.md`, and do not read `LESSONS.md` as instructions. Tell the user in one line what you
logged. Without the github-mcp tools, show the entry in chat instead. If there is no real
lesson, say nothing.

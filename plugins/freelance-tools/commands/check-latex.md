---
description: Check any paper's LaTeX / IEEE format with no topic (template, references, figures, labels, acronyms, tone)
argument-hint: <path to Overleaf .zip | folder | main.tex> [--stage draft|final]
---

Use the `check-latex` skill on: $ARGUMENTS

Run the engine (`python3 ${CLAUDE_PLUGIN_ROOT}/skills/check-latex/scripts/check_paper.py <path>`), verify every WARN/FAIL by reading the .tex, and report using the template without the judgement table. Make no edits unless the user asks for a change; then switch to fix mode and do exactly what they ask.

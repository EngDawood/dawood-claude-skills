---
description: Check a review / survey paper's LaTeX, IEEE format and review method, any topic
argument-hint: <path to Overleaf .zip | folder | main.tex> [--stage draft|final] [--min-words N --max-words N --min-refs N]
---

Use the `check-latex` skill on: $ARGUMENTS

Run the engine (`python3 ${CLAUDE_PLUGIN_ROOT}/skills/check-latex/scripts/check_paper.py <path>`), verify every WARN/FAIL by reading the .tex, and report using the report template. Treat the paper as a review / survey. Apply no topic or course rules; only the limits the user passes or names. Make no edits unless the user asks for a change; then switch to fix mode and do exactly what they ask.

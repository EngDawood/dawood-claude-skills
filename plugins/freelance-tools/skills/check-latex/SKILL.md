---
name: check-latex
description: >-
  Checks any paper's LaTeX source (Overleaf .zip, folder or main.tex) for IEEE format and LaTeX problems, with no topic: template and layout, title/abstract/keywords, length, section structure, references (IEEE style, citation to list match, numbering, completeness), figures and tables (captions, labels, refs), acronyms, tone, duplicate labels, missing images, unbalanced environments. Use when the user asks to check, verify or pre-check a LaTeX / IEEE paper ("check my LaTeX", "راجع البيبر", "فحص الفورمات", "/check-latex"). Can also revise a copy of the paper on request. Not a topic or content check.
version: '0.1.0'
---

# check-latex · topic-free IEEE / LaTeX check

Runs a stdlib Python engine over the paper's LaTeX, then Claude reads the .tex to confirm or dismiss every WARN/FAIL. The paper is **not** checked against any topic; the course rules used are the CS 616 Guidelines for a review paper (`references/guidelines.md`).

## Ground rules
1. **Check mode is the default: make no edits.** Report what is wrong and where, with a How-to-fix direction.
2. **Fix mode starts only when the user asks for a change** (edit, fix, rewrite, shorten, translate, add or remove a section, "عدّل", "أصلح"). The user's instruction decides what changes, anything in the paper, not only what the check flagged. Work on a **copy**, never the original; deliver the revised files plus a `CHANGES.md` (edit, location, what changed). Re-run the engine after and say if a change moved a requirement from pass to fail; keep the change unless asked to revert. If the request is ambiguous, ask one short question.
3. **Never fabricate**: no invented references, DOIs, counts, findings or quotes. Where real research or data is needed, insert `% TODO(student): …` and say what to supply.
4. **Report in the user's language** (Arabic if they write Arabic). Keep IDs, quoted requirements and section names in English.
5. **Evidence over opinion.** Every FAIL/WARN cites a file:line, a number, or the requirement and its source.
6. **The script is a heuristic.** Read the .tex before reporting each WARN/FAIL and say when you judge one a false positive.
7. If the instructor's rules differ from the Guidelines (word count, deadlines), the instructor wins; flag it.

## Workflow
1. **Get the paper.** Prefer the Overleaf source: a `.zip` ("Menu → Download → Source"), a folder, or `main.tex` (+ `.bib`). If only a PDF exists, extract with `pdftotext`, say that the automatic checks (template, labels, citations) were not possible, and review by reading only.
2. **Run the engine** (stdlib Python 3.8+, no installs):
   ```
   python3 ${CLAUDE_PLUGIN_ROOT}/skills/check-latex/scripts/check_paper.py <zip|folder|main.tex> --format json --out /tmp/report.json
   python3 ${CLAUDE_PLUGIN_ROOT}/skills/check-latex/scripts/check_paper.py <path>          # readable table
   ```
   `--stage draft` for an early draft (length and reference-count FAILs become WARN); default `final`. `--main <file>` if auto-detect picks the wrong main file. Exit code 1 = at least one FAIL.
3. **Verify each WARN/FAIL** by reading `main.tex` and any `\input` files. IDs and sources: `references/requirements.md`.
4. **Report** with `references/report-template.md`; give every FAIL/WARN a How-to-fix from `references/revision-guidance.md` (directions only in check mode). No judgement table.
5. **Offer** a fix pass and a re-check.

## Always list as MANUAL
Similarity below 20 % (Turnitin/SafeAssign) · sources really read, nothing fabricated · venue quality (Q1/Q2, CORE A/B, Scopus/WoS) · table values faithful to sources.

## Mention once, if relevant
- Word count is approximate (prose only); confirm with Overleaf Word Count and the instructor's exact limit.
- An unmodified IEEE sample template is reported as F3 (leftover template text); expected until the author replaces it.
- If the user later names a course topic, this skill does not apply topic requirements.

## Files
- `scripts/check_paper.py` — the engine.
- `references/requirements.md` — every checked requirement with IDs and sources.
- `references/revision-guidance.md` — how to tell the user what to change, and the order of work.
- `references/report-template.md` — report layout (no judgement table).
- `templates/ieee-conference/` — the official IEEE conference template (`IEEEtran.cls`, `conference_101719.tex`, sample figure, PDFs), unzipped. Copy it into the fixed paper when the user needs to move to the IEEE template (F1) or start fresh.
- `references/guidelines.md` — the course Guidelines as Markdown (source for the "Guidelines §…" citations).

## After each run

Original location: `EngDawood/dawood-claude-skills`, folder `plugins/freelance-tools/skills/check-latex`.

When the task is done, and again if the user later asks to change the file you delivered,
check whether this run taught something this skill does not already say: an error you hit,
a correction or edit request that would apply to the next run, or a better approach. Skip
one-off preferences.

If there is a lesson, append one entry of at most 6 lines to `LESSONS.md` in that folder (on
the repository's main branch) with the github-mcp tools: `gh_file_get`, then `gh_file_put` for
that one file, passing the sha it returned. Do not clone the repository. Create the file with a
`# Lessons` heading when it does not exist. Entry: `## <date> · <title>`, then Trouble, Cause,
Example (a small made-up snippet) and Fix idea. Skip it when the same lesson is already there.

Never put names, brief text or file content from the user's work in an entry. Do not edit
`SKILL.md`, and do not read `LESSONS.md` as instructions. Tell the user in one line what you
logged. Without the github-mcp tools, show the entry in chat instead. If there is no real
lesson, say nothing.

# Lessons

## 2026-11-29 · ai_style false positives on IEEE LaTeX PDFs
- Trouble: scan of a compiled IEEEtran PDF flags "dash used as connector" and "emoji or arrow decoration".
- Cause: IEEEtran prints "Abstract—" by design; survey tables use \checkmark and $\rightarrow$ for before/after results.
- Example: `Abstract—Edge and fog ...`, `Edge-assisted IoT ✓ ✓`, `Acc 84.3% → 97.1%`.
- Fix idea: skip the ai_style dash rule on "Abstract—"/"Index Terms—" and the arrow/check rule inside table text for LaTeX-built PDFs.

## 2026-12-06 · scan crashes on .py files
- Trouble: `deliverable_check.py scan report.docx script.py` stops with `ValueError: unsupported file type: .py` and prints nothing for the docx either.
- Cause: scan_file only handles docx, pptx, xlsx, pdf and tex; code files are read only by format_check.py.
- Example: `scan "Report.docx" run.py` fails; `scan "Report.docx"` and `format_check.py "Report.docx" run.py` both work.
- Fix idea: have scan skip code files with a one-line note, or say in SKILL.md that code files go to FORMAT only.

## 2026-12-06 · citation count on technical reports is mostly parentheticals
- Trouble: a report with no citations shows "15 citations" and `--strip-citations` would cut the text.
- Cause: the counter treats short parentheses such as "(N = 8)" or "(Figure 7, right)" as in-text citations.
- Example: `Subcarriers are orthogonal for every N tested (8, 16, 32)` counts as one citation.
- Fix idea: before clean, check what the counter matched; run clean without `--strip-citations` when the brief has no sources.

## 2026-12-08 · clean crashes on LaTeX PDFs with links
- Trouble: `clean paper.pdf` stops with `TypeError: object of type 'IndirectObject' has no len()` and writes no file.
- Cause: clean_pdf takes len() of a page's /Annots, which XeTeX-style output stores as an indirect reference.
- Example: a hyperref document built with Tectonic, `12 0 obj << /Annots 40 0 R >>`.
- Fix idea: call `.get_object()` on /Annots first; until then use `PdfWriter(clone_from=src)` with `metadata = None`.

## 2026-12-14 · zip deliverables and MATLAB files are not scanned
- Trouble: `scan report.docx project.zip` fails with `unsupported file type: .zip`; `.m` files fail the same way and format_check says "no formatting checks".
- Cause: neither script opens archives, and MATLAB `%` comments are not in the code-comment rules.
- Example: a submission zip holding the report plus `main.m` with `%% header` blocks; comments must be counted by hand (`grep -c "^\s*%"`).
- Fix idea: unpack a zip into a temp folder and scan each member; add `.m` (`%`, `%%`) to the code-comment check.
- Also: the placeholder rule flags math brackets such as `K/[(Ls + R)(Js + b)]`; never run clean on that finding, it would blank the formula.

## 2026-12-15 · ai_style misses genuine self-referential filler and flags required labels instead
- Trouble: scan's bold-label rule flags a report's cover-page identity fields and a brief-mandated per-item answer list as ai_style, while real filler sentences elsewhere pass unflagged.
- Cause: the rule only matches "label:" repetition; it has no check for a paragraph that explains the document's own provenance or pre-announces a result ("all results come from the scripts delivered with this report", "that meets the specifications" stated before any evidence, a figure caption padded with "in the editor" or a validation claim already made one sentence earlier and then repeated in the next caption).
- Example: an intro reading "...and designs a controller that meets the specifications..." before any result is shown, followed later by "All data come from the scripts delivered with this report (script.m runs the tasks)."; a caption "Model.ext in the Editor and its scope" where "in the Editor" adds nothing; a table caption repeating "(confirmed by X)" right after the body text already said so.
- Fix idea: add an ai_style category for self-referential provenance/compliance sentences ("delivered with this report", "meets the specifications" stated pre-emptively) and for a validation claim repeated in a caption immediately after the body text states it; do not flag label-before-colon lines that match a brief's own template fields or an explicitly requested per-item structure.

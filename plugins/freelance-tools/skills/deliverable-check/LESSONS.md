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

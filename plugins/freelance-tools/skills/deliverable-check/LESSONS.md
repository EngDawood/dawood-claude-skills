# Lessons

## 2026-11-29 · ai_style false positives on IEEE LaTeX PDFs
- Trouble: scan of a compiled IEEEtran PDF flags "dash used as connector" and "emoji or arrow decoration".
- Cause: IEEEtran prints "Abstract—" by design; survey tables use \checkmark and $\rightarrow$ for before/after results.
- Example: `Abstract—Edge and fog ...`, `Edge-assisted IoT ✓ ✓`, `Acc 84.3% → 97.1%`.
- Fix idea: skip the ai_style dash rule on "Abstract—"/"Index Terms—" and the arrow/check rule inside table text for LaTeX-built PDFs.

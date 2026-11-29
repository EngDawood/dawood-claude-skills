# Revision guidance (how to tell the user what to change)

Use this for the **"How to fix"** line of every FAIL/WARN, and when the user asks "how do I fix X?".

## Boundary
Check mode gives **directions** (what, where, how to verify). Fix mode (see SKILL) may also **apply** them to a copy of the paper. In both modes never fabricate: no invented references or DOIs, search results, counts, table cells, findings or quotes. If a fix needs real research or data the user has not supplied, leave a `% TODO(author): …` marker and say what is needed. Never overwrite the original files.

## How to phrase one suggestion
`[ID] where (file:line / section) → action → how to verify`. One action per suggestion, imperative, concrete. Say what is *missing or wrong*, not how it should read. Mark effort: quick (<10 min) / medium / heavy (needs more reading or searching).

## Script checks → fix directions

| ID | Fix direction | Effort |
|---|---|---|
| F1 | Start from the official IEEE template for the venue (`\documentclass[conference]{IEEEtran}` or `[journal]`); move the content into it rather than restyling another class. A copy is in `templates/ieee-conference/`. Keep another class only if the venue prescribes it. | medium |
| F2 | Remove margin/spacing/font overrides (`geometry`, `\vspace` tricks, `\setlength`, font packages); fit length by editing content. | quick |
| F3 | Replace every template placeholder (sample author block, sample abstract/keywords, "Lorem", TODO/FIXME) with the paper's own; search the source for each marker the report lists. | quick |
| T1 | Title should be specific and informative, not a generic phrase. | quick |
| A1 | Count words of the abstract only; add or cut content until it is about 150–250 (or the venue's limit). Write it last. | quick |
| A2 | Check the abstract carries the problem, the approach and the main result; add the missing one. | medium |
| A3 | Remove `\cite` from the abstract; the claim stays, the citation moves to the body. | quick |
| K1 | Add or trim `IEEEkeywords` to about 3–8 specific terms (not words already in the title). | quick |
| L1 | Only with a limit: cut repetition, merge overlapping subsections, move detail to tables; or add the missing analysis, not filler. Compile and count pages against the venue's limit. | medium |
| S-intro / S-conclusion | Add the section, or ignore if the paper uses another customary structure and say so. | quick |
| R1 | Use `\bibliographystyle{IEEEtran}` with a `.bib` (or numbered `thebibliography`); no author-year styles. | quick |
| R2 | Only with `--min-refs`: add sources actually read and used; do not pad. | heavy |
| R3 | For each missing key, add the entry to the `.bib` or fix the key typo in `\cite{}`. | quick |
| R4 | Cite each listed reference where it supports a claim, or remove it if unused. | quick |
| R5 | Numbering follows first appearance; with BibTeX this is automatic — check the style is `IEEEtran` and no `\nocite{*}` or manual numbers interfere. | quick |
| R8 | Replace each flagged blog/Wikipedia/forum source with the primary or peer-reviewed source it points to; if none exists, drop the claim. | medium |
| R10 | Complete each flagged entry: authors, title, venue, year, volume/pages, DOI/URL, accessed date for web pages. | medium |
| R11 | Merge duplicate entries into one key and update citations. | quick |
| FT1 | Add a caption (IEEE: figure caption below, table caption above) to each flagged float. | quick |
| FT2 | Add `\label` right after `\caption`, and refer to every float in the text with `\ref`/Fig./Table, saying what the reader should see. | quick |
| FT3 | Fix the `\ref` target name or add the missing `\label`; recompile twice. | quick |
| FT4 | Expand flagged captions so the float is understandable alone. | quick |
| AC1 | Define each acronym at first use (full form + acronym in parentheses), then use it consistently. | quick |
| W2 | Remove contractions yourself. | quick |
| W3 | Re-read each long quoted passage against its source; keep only short, necessary quotes and paraphrase the rest with a citation. | medium |
| LX1 | Rename one of each duplicated `\label` so every key is unique, then recompile twice. | quick |
| LX2 | Upload the missing image or fix the path/extension in `\includegraphics` (check `\graphicspath`). | quick |
| LX3 | Add or remove the unmatched `\begin`/`\end`; the project will not compile cleanly until they balance. | quick |

## Order of work (when proposing a revision plan)
1. Quick blocking FAILs (F1, F3, FT1–FT3, LX1–LX3, R1, R3–R5, A1/A3).
2. Reference quality (R8, R10, R11) and any limit the user set (L1, R2).
3. Front matter polish (T1, K1, A2) and acronyms (AC1).
4. Language (W2, W3), then compile twice, re-run the checker, and do the MANUAL items.

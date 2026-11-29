# Revision guidance (how to tell the user what to change)

Use this for the **"How to fix"** line of every FAIL/WARN, and when the user asks "how do I fix X?".

## Boundary
Check mode gives **directions** (what, where, how to verify). Fix mode (see SKILL) may also **apply** them to a copy of the paper. In both modes never fabricate: no invented references or DOIs, search results, counts, table cells, findings or quotes. If a fix needs real research or data the user has not supplied, leave a `% TODO(author): …` marker and say what is needed. Never overwrite the original files.

## How to phrase one suggestion
`[ID] where (file:line / section) → action → how to verify`. One action per suggestion, imperative, concrete. Say what is *missing or wrong*, not how it should read. Mark effort: quick (<10 min) / medium / heavy (needs more reading or searching).

## Script checks → fix directions

| ID | Fix direction | Effort |
|---|---|---|
| F1 | Start from the official IEEE template for the venue (`\documentclass[conference]{IEEEtran}` or `[journal]`); move the content into it rather than restyling another class. A copy is in `templates/ieee-conference/`. Keep another class only if the venue prescribes it (F1 is a WARN). | medium |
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
| T2 | Optional: let the title signal a review ("A Survey of …", "A Systematic Review of …"). | quick |
| S-* | If the content exists under another title, ignore; otherwise add the missing section (names and order are free). | medium |
| R6 / R7 | Raise the share of recent and/or peer-reviewed sources above 50 %: replace weak or old sources by searching IEEE Xplore, ACM DL, Scopus or Web of Science. Older work is fine for foundations; say so. | heavy |
| M1 | State clear research questions in the Introduction and answer each later. | medium |
| M2 | State the scope (topic, period, what is excluded). | quick |
| M6 | List inclusion and exclusion criteria as separate, testable rules and show they were applied. | medium |
| M7 | Add a PRISMA-style flow figure; every count must add up (identified → screened → eligible → included) and text and figure must agree. | medium |
| M8 | State the final number of included studies and why. | quick |
| M9 | Organise the reviewed work as a taxonomy or themes; do not list papers one by one. | heavy |
| M10 | Add a quality-appraisal step (criteria or rubric) and say how it affected inclusion. | medium |
| M11 | Add open problems / research agenda grounded in the gaps the review shows. | medium |
| M12 | Discuss limitations and bias of the review itself (search coverage, selection, publication bias). | medium |
| M14 | Name the existing surveys on the topic and state what this paper adds beyond them. | heavy |
| FT5 | Build or extend the comparison table (approach, setting, results, limitations); fill each cell from the cited study; explain empty cells. | heavy |
| I1–I3 | Introduction: state objective/RQs, contributions and a one-sentence paper outline. | quick |
| I4 | Move first-time citations or new claims out of the Conclusion into the body. | quick |
| I5 | Add future work / next steps to the Conclusion. | quick |
| W4 | For each long uncited paragraph, cite the source of each non-original idea; mark your own analysis as yours. | medium |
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
2. Method wording (M1, M2, M6–M8, FT5) and structure (S-*).
3. Evidence quality (R6–R8, R10, R11) and any limit the user set (L1, R2) — reading and searching time.
4. Content gaps (M9–M14, I1–I5), front matter (T1, K1, A2) and acronyms (AC1).
5. Language (W2–W4), then compile twice, re-run the checker, and do the MANUAL items.

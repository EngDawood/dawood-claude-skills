# Items checked by check-latex (review / survey paper, any topic)

`ID` = the row id in the checker's report (`scripts/check_paper.py`). **Auto** = measured by the script; **Read** = Claude reads the .tex to confirm or dismiss; **Manual** = only the author can verify.
Nothing here depends on a topic or a course. Defaults reflect common IEEE and review-paper practice; the target venue's or instructor's rules override them. Review-method items are WARN (or INFO for a narrative survey), never FAIL.

## 1. Template & format
| ID | Item | How |
|---|---|---|
| F1 | IEEE template: `IEEEtran` (`[conference]` or `[journal]`), normal two-column layout. Another class = WARN (fine if the venue prescribes it) | Auto |
| F2 | No layout hacks (geometry, fullpage, linespread, negative `\vspace`, font changes) | Auto |
| F3 | No leftover template text, placeholder author block, TODO/FIXME | Auto |

## 2. Front matter
| ID | Item | How |
|---|---|---|
| T1 | A specific, informative title | Auto |
| T2 | Title signals a review/survey (INFO) | Auto |
| A1 | Abstract present; about 150–250 words (WARN outside; missing = FAIL) | Auto |
| A2 | Abstract is self-contained: problem, approach, main result | Read |
| A3 | No `\cite` inside the abstract | Auto |
| K1 | `IEEEkeywords` present, about 3–8 terms | Auto |

## 3. Structure & length
| ID | Item | How |
|---|---|---|
| S-intro, S-related, S-method, S-results, S-conclusion | The content exists under any title; names and order are free (WARN if no section matches) | Auto |
| S-refs | A bibliography is present | Auto |
| L1 | Word count reported as INFO. A limit applies only with `--min-words` / `--max-words`. IEEE venues usually limit pages: compile and count | Auto (approx.) |

## 4. References
| ID | Item | How |
|---|---|---|
| R1 | IEEE numbered style (`\bibliographystyle{IEEEtran}`, biblatex `style=ieee`, or numbered `thebibliography`) | Auto |
| R2 | Reference count reported as INFO. A minimum applies only with `--min-refs` | Auto |
| R3 | Every citation in the text exists in the list | Auto |
| R4 | Every listed reference is cited | Auto |
| R5 | Numbers follow order of first appearance (`thebibliography`) | Auto |
| R6 | Most references peer-reviewed (journal/conference); preprints, theses, web labelled (WARN if not) | Auto (proxy) |
| R7 | Most references recent (last ~5 years; older for foundations) (WARN if not) | Auto |
| R8 | No blogs, Wikipedia, forums, social media as sources (WARN) | Auto |
| R10 | Entries complete: authors, title, venue, year, pages/DOI; web sources with access date | Auto |
| R11 | No duplicate entries | Auto |

## 5. Figures & tables
| ID | Item | How |
|---|---|---|
| FT1 | Numbered and captioned (IEEE: figure caption below, table caption above) | Auto |
| FT2 | Has `\label` and is referred to in the text | Auto |
| FT3 | No dangling `\ref` ("??") | Auto |
| FT4 | Figure captions are not bare labels | Auto |

## 6. Review method & content
| ID | Item | Strictness |
|---|---|---|
| RV0 | Review type detected: systematic (PRISMA / SLR wording) or narrative survey | INFO |
| M1 | Bounded review question / research questions | WARN |
| M2 | Scope (what is in / out) | WARN |
| M6 | Inclusion and exclusion criteria | WARN if systematic, else INFO |
| M7 | Selection flow, PRISMA-style, with counts | WARN if systematic, else INFO |
| M8 | Size of the reviewed corpus stated | WARN if systematic, else INFO |
| M9 | Work organised as a taxonomy / categories / themes | WARN |
| M10 | Quality appraisal of included studies | WARN if systematic, else INFO |
| M11 | Explicit gap analysis and open problems | WARN |
| M12 | Limitations and bias of the review itself | WARN |
| M14 | Existing surveys named; contribution beyond them | WARN |
| FT5 | At least one comparison table (approach / setting / results / limitations) | WARN |
| I1–I3 | Introduction: objective / RQs, contribution, paper organisation | WARN |
| I4, I5 | Conclusion: no first-time citations; future work | WARN |
| W4 | Long paragraphs with no citation (a review is citation-dense) | WARN |

## 7. Writing
| ID | Item | How |
|---|---|---|
| AC1 | Every acronym defined on first use | Auto + Read |
| W1 | First-person wording, INFO only (common in IEEE papers) | Auto |
| W2 | No contractions | Auto |
| W3 | Direct quotes rare and short | Auto |

## 8. LaTeX hygiene
| ID | Item | How |
|---|---|---|
| LX1 | No duplicate `\label` keys | Auto |
| LX2 | Every `\includegraphics` file exists | Auto |
| LX3 | Every `\begin{}` has a matching `\end{}` | Auto |

## 9. Manual
| ID | Item |
|---|---|
| X1 | Similarity / plagiarism check, only if the venue or instructor requires one |
| X5 | Comparison-table values are true to the cited studies (spot-check a few rows) |
| X6 | Original synthesis, not a list of summaries: grouped by theme, compared, critiqued |
| X3 | Sources actually read; no fabricated data or results |
| X4 | Venue quality of cited sources, where the target venue cares |
| X8 | Target-venue rules: page limit, template version, PDF eXpress / embedded fonts, anonymisation |

## Status meanings
**PASS** met · **WARN** probable gap or heuristic doubt, verify · **FAIL** not met · **MANUAL** cannot be machine-checked · **INFO** reported, no judgement.
`--stage draft` turns most FAILs (F3, T1, A1, S-refs, R1, R2, L1) into WARN.

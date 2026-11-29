# Items checked by check-latex (general IEEE, no topic)

`ID` = the row id in the checker's report (`scripts/check_paper.py`). **Auto** = measured by the script; **Read** = Claude reads the .tex to confirm or dismiss; **Manual** = only the author can verify.
Nothing here depends on a topic or a course. Defaults reflect common IEEE practice; the target venue's own rules override them.

## 1. Template & format
| ID | Item | How |
|---|---|---|
| F1 | IEEE template: `IEEEtran` (`[conference]` or `[journal]`), normal two-column layout. Other class = FAIL unless the venue prescribes one | Auto |
| F2 | No layout hacks (geometry, fullpage, linespread, negative `\vspace`, font changes) | Auto |
| F3 | No leftover template text, placeholder author block, TODO/FIXME | Auto |

## 2. Front matter
| ID | Item | How |
|---|---|---|
| T1 | A specific, informative title | Auto |
| A1 | Abstract present; about 150–250 words (WARN outside; missing = FAIL) | Auto |
| A2 | Abstract is self-contained: problem, approach, main result | Read |
| A3 | No `\cite` inside the abstract | Auto |
| K1 | `IEEEkeywords` present, about 3–8 terms | Auto |

## 3. Structure & length
| ID | Item | How |
|---|---|---|
| S-intro, S-conclusion | An Introduction and a Conclusion exist (WARN if not; any other section names and order are free) | Auto |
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
| R6 | Source mix (journal/conference, standards, theses, preprints, web), INFO only | Auto |
| R7 | Recency of references, INFO only | Auto |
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

## 6. Writing
| ID | Item | How |
|---|---|---|
| AC1 | Every acronym defined on first use | Auto + Read |
| W1 | First-person wording, INFO only (common in IEEE papers) | Auto |
| W2 | No contractions | Auto |
| W3 | Direct quotes rare and short | Auto |

## 7. LaTeX hygiene
| ID | Item | How |
|---|---|---|
| LX1 | No duplicate `\label` keys | Auto |
| LX2 | Every `\includegraphics` file exists | Auto |
| LX3 | Every `\begin{}` has a matching `\end{}` | Auto |

## 8. Manual
| ID | Item |
|---|---|
| X1 | Similarity / plagiarism check, only if the venue or instructor requires one |
| X3 | Sources actually read; no fabricated data or results |
| X4 | Venue quality of cited sources, where the target venue cares |
| X8 | Target-venue rules: page limit, template version, PDF eXpress / embedded fonts, anonymisation |

## Status meanings
**PASS** met · **WARN** probable gap or heuristic doubt, verify · **FAIL** not met · **MANUAL** cannot be machine-checked · **INFO** reported, no judgement.
`--stage draft` turns most FAILs (F1, F3, T1, A1, S-refs, R1, R2, L1) into WARN.

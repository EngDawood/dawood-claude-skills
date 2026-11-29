# Report template (review-paper IEEE / LaTeX check)

Write the report in the user's language (Arabic if they write Arabic; keep IDs, section names and requirement quotes in English).
In check mode point to **where** and **what** to fix; edit only in fix mode, and never invent references, numbers or findings.
No topic or course items: say the paper was **not checked against any topic**, and name any limits the user supplied (`--min-words`, `--max-words`, `--min-refs`, venue rules).

```
# LaTeX / IEEE check — <paper title>   (stage: draft | final)

## Verdict
READY / NOT READY (format only) — <one line>.  Counts: FAIL n · WARN n · MANUAL n.

## Blocking (FAIL)
1. [ID] requirement (source) — evidence (file:line / number) — **How to fix** (direction from `revision-guidance.md`, effort quick/medium/heavy).

## Should fix (WARN)
1. [ID] … (say which ones the script flagged but you judged false positives, and why)

## Needs a human check (MANUAL)
Similarity (if required), sources actually read, target-venue rules (page limit, template version, PDF eXpress) …

## What already meets the requirements
Short list of the strongest passes (template, citations match the list, labels …).

## Review method
One line per M-item: detected review type (systematic / narrative) and what is missing.

## Sections (word counts)
| Section | Words | Line |
|---|---:|---|

## Fix order
Per `revision-guidance.md` §Order of work.
```

READY needs zero FAILs. It covers format and LaTeX only, not content quality.

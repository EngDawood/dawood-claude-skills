
## 2026-12-16 · arrow-decoration rule also false-positives on plain-docx math notation
- Trouble: scan's "emoji or arrow decoration" rule flags a bulleted engineering-condition list in an ordinary .docx (not a LaTeX PDF) as ai_style.
- Cause: the existing Nov-29 fix idea scoped the arrow/check exception to LaTeX-built PDFs only; the same logical-implication use of → shows up in plain Word bullets too.
- Example: `Kp < 0.4 -> overdamped`, `delta < 0 -> underdamped` written as normal docx bullets, not in a table or a LaTeX document.
- Fix idea: widen the arrow-decoration exception to any inequality/condition -> result pattern (`X <op> Y -> word`), regardless of file type, not just inside LaTeX tables.

## 2026-12-16 · cover-page fields flagged as bold-label list
- Trouble: ai_style "bold label before a colon repeated down a list" fires on the cover page of every university report.
- Cause: cover fields (Course:, Student:, ID:) are bold labels by design, and the rule does not know which paragraphs belong to the cover section.
- Example: `**Course:** Botany`, `**Student:**`, `**University ID:**` centered on page 1.
- Fix idea: skip paragraphs in the first section when the document has a separate cover section, or when the labels match common cover fields.

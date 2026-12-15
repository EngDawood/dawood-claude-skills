
## 2026-12-16 · arrow-decoration rule also false-positives on plain-docx math notation
- Trouble: scan's "emoji or arrow decoration" rule flags a bulleted engineering-condition list in an ordinary .docx (not a LaTeX PDF) as ai_style.
- Cause: the existing Nov-29 fix idea scoped the arrow/check exception to LaTeX-built PDFs only; the same logical-implication use of → shows up in plain Word bullets too.
- Example: `Kp < 0.4 -> overdamped`, `delta < 0 -> underdamped` written as normal docx bullets, not in a table or a LaTeX document.
- Fix idea: widen the arrow-decoration exception to any inequality/condition -> result pattern (`X <op> Y -> word`), regardless of file type, not just inside LaTeX tables.

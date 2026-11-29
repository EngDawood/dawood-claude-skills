#!/usr/bin/env python3
"""Tests for the check-latex engine for review / survey papers (stdlib only).

Run: python3 tests/test_check_latex.py
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "plugins" / "freelance-tools" / "skills" / "check-latex" / "scripts" / "check_paper.py"
failures = []

REVIEW = r"""\documentclass[conference]{IEEEtran}
\begin{document}
\title{A Systematic Review of Federated Learning for Edge Devices}
\author{\IEEEauthorblockN{A. Author}}
\maketitle
\begin{abstract}
Federated learning (FL) trains models on edge devices. This systematic review examines recent work, screens studies by inclusion and exclusion criteria and reports the main finding that communication cost dominates. We identify gaps and open problems for future research and describe limitations and selection bias of the review itself in the discussion section that follows the analysis of the included studies which are grouped by theme in a taxonomy for readers.
\end{abstract}
\begin{IEEEkeywords}federated learning, edge, survey, taxonomy\end{IEEEkeywords}
\section{Introduction}
The objective of this review is stated in RQ1 and RQ2 (research question). Our contribution is a taxonomy. The remainder of this paper is organised as follows. Existing surveys \cite{a} are narrower.
\section{Methodology}
The scope covers 2020--2025. Inclusion and exclusion criteria were applied; PRISMA flow in Fig.~\ref{f:p}. 42 studies were included. Quality assessment used a rubric.
\begin{figure}\caption{PRISMA selection flow with identified, screened, eligible and included counts.}\label{f:p}\end{figure}
\section{Analysis}
Taxonomy of approaches \cite{b}. Table~\ref{t:c} compares them.
\begin{table}\caption{Approach, dataset, results and limitations}\label{t:c}\begin{tabular}{llll}Approach&Dataset&Results&Limitations\\\end{tabular}\end{table}
\section{Discussion}
Gaps: gap one, gap two, gap three. Limitations and bias are discussed. Open problems remain.
\section{Conclusion}
Future work includes more.
\bibliographystyle{IEEEtran}
\bibliography{refs}
\end{document}
"""


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


def run(path, *extra):
    r = subprocess.run([sys.executable, str(ENGINE), str(path), "--format", "json", *extra], capture_output=True, text=True)
    return json.loads(r.stdout), r.returncode


def write(d, tex, bib=None):
    d.mkdir(parents=True, exist_ok=True)
    (d / "main.tex").write_text(tex)
    if bib:
        (d / "refs.bib").write_text(bib)


def main():
    tmp = Path(tempfile.mkdtemp())
    bad = tmp / "bad"
    write(bad, "\\documentclass{article}\n\\begin{document}\\title{Digital Forensics}\\maketitle\n"
               "\\begin{abstract}Short.\\end{abstract}\\section{Introduction}We think so. TODO. \\cite{a,zz} \\ref{nope}\n\\end{document}")
    d, rc = run(bad)
    ids = {f["id"] for f in d["findings"] if f["status"] == "FAIL"}
    check(rc == 1, "bad paper exits 1")
    for need in ("F3", "R3", "FT3"):
        check(need in ids, "bad paper fails " + need)

    check({f["id"]: f["status"] for f in d["findings"]}["A1"] == "WARN", "short abstract is a WARN, not a FAIL")

    hyg = tmp / "hyg"
    write(hyg, "\\documentclass[conference]{IEEEtran}\n\\begin{document}\\title{A Clear Title}\\maketitle\n"
               "\\section{A}\\label{s:a} \\section{B}\\label{s:a}\n"
               "\\begin{figure}\\includegraphics{missing}\\caption{x}\\label{f:x}\\end{figure}\n\\begin{itemize}\\item x\n\\end{document}")
    d, _ = run(hyg)
    st = {f["id"]: f["status"] for f in d["findings"]}
    for k in ("LX1", "LX2", "LX3"):
        check(st[k] == "FAIL", k + " flags duplicate label / missing image / unbalanced env")
    check(st["T1"] == "PASS", "specific title passes with no topic")
    check(st["F1"] == "PASS", "IEEEtran conference passes F1")

    ids_all = {f["id"] for f in d["findings"]}
    cats = {f["category"] for f in d["findings"]}
    check(not ids_all & {"S-order", "R9"} and "Topic coverage" not in cats, "no course-specific findings (topic, fixed order, vendor list)")
    check(st["L1"] == "INFO" and st["R2"] == "INFO", "no length or reference-count limit unless asked")
    check("topic" not in d["meta"], "no topic in meta")

    other = tmp / "other"
    write(other, "\\documentclass{article}\n\\begin{document}x\n\\end{document}")
    d, _ = run(other)
    check({f["id"]: f["status"] for f in d["findings"]}["F1"] == "WARN", "non-IEEEtran class is a WARN, not a FAIL")

    rv = tmp / "rv"
    write(rv, REVIEW, "@article{a,author={X},title={T one},journal={J},year={2024},pages={1-2}}\n@article{b,author={Y},title={T two},journal={J},year={2023},pages={3-4}}\n")
    d, _ = run(rv)
    st = {f["id"]: f["status"] for f in d["findings"]}
    check(all(st.get(k) == "PASS" for k in ("M1", "M2", "M6", "M7", "M8", "M9", "M10", "M11", "M12", "M14", "FT5", "I1", "I2", "I3", "I5")),
          "a well-formed systematic review passes the review-method checks")
    nar = tmp / "nar"
    write(nar, "\\documentclass[conference]{IEEEtran}\n\\begin{document}\\title{A Survey of X}\\maketitle\n\\section{Introduction}Some text.\n\\end{document}")
    d, _ = run(nar)
    st = {f["id"]: f["status"] for f in d["findings"]}
    check(st["M6"] == "INFO" and st["M7"] == "INFO" and st["M2"] == "WARN", "narrative survey: protocol items INFO, core items WARN")

    z = shutil.make_archive(str(tmp / "z"), "zip", str(hyg))
    d, _ = run(z)
    check(d["meta"]["main_file"] == "main.tex", "zip input works")

    d, _ = run(hyg, "--min-words", "5000")
    check({f["id"]: f["status"] for f in d["findings"]}["L1"] == "FAIL", "--min-words applies a limit when asked")

    d, rc = run(bad, "--stage", "draft")
    check(d["summary"]["FAIL"] > 0, "draft stage still reports FAILs on a broken paper")

    if failures:
        print("\n%d failure(s)" % len(failures))
        sys.exit(1)
    print("\nall passed")


if __name__ == "__main__":
    main()

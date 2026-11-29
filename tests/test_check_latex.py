#!/usr/bin/env python3
"""Tests for the topic-free check-latex engine (stdlib only).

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
    for need in ("F1", "F3", "T1", "A1", "K1", "R3", "FT3"):
        check(need in ids, "bad paper fails " + need)

    hyg = tmp / "hyg"
    write(hyg, "\\documentclass[conference]{IEEEtran}\n\\begin{document}\\title{A Clear Title}\\maketitle\n"
               "\\section{A}\\label{s:a} \\section{B}\\label{s:a}\n"
               "\\begin{figure}\\includegraphics{missing}\\caption{x}\\label{f:x}\\end{figure}\n\\begin{itemize}\\item x\n\\end{document}")
    d, _ = run(hyg)
    st = {f["id"]: f["status"] for f in d["findings"]}
    for k in ("LX1", "LX2", "LX3"):
        check(st[k] == "FAIL", k + " flags duplicate label / missing image / unbalanced env")
    check(st["T1"] == "PASS", "specific title passes with no topic")

    ids_all = {f["id"] for f in d["findings"]}
    cats = {f["category"] for f in d["findings"]}
    check(not ids_all & {"M3", "M4", "M5", "FT6"} and not any(i.startswith("R12.") for i in ids_all) and "Topic coverage" not in cats,
          "no topic-specific findings")
    check("topic" not in d["meta"], "no topic in meta")

    z = shutil.make_archive(str(tmp / "z"), "zip", str(hyg))
    d, _ = run(z)
    check(d["meta"]["main_file"] == "main.tex", "zip input works")

    d, rc = run(bad, "--stage", "draft")
    check(d["summary"]["FAIL"] > 0, "draft stage still reports FAILs on a broken paper")

    if failures:
        print("\n%d failure(s)" % len(failures))
        sys.exit(1)
    print("\nall passed")


if __name__ == "__main__":
    main()

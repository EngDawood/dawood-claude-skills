#!/usr/bin/env python3
"""RTL pass for Arabic .pptx files (step 4 of the arabic-pptx skill).

Sets paragraph direction, alignment, language, complex-script font, text-box
column order and table direction on every Arabic paragraph, then re-reads the
written file and reports what is still wrong. Rules are those in
references/ooxml-rtl.md. Every part it does not change is copied byte for byte.

Usage:
    python3 rtl_pass.py deck.pptx                  # writes deck.rtl.pptx
    python3 rtl_pass.py deck.pptx -o fixed.pptx
    python3 rtl_pass.py deck.pptx --in-place
    python3 rtl_pass.py deck.pptx --check          # read-only, writes nothing

Options:
    --keep-template   leave slide layouts, masters and presentation.xml untouched
    --skip-tables     do not set table direction (columns already reversed by hand)
    --run-rtl         also add <a:rtl val="1"/> to each Arabic run (untested
                      extra; off by default)

Exit code: 0 when the re-check finds 0 issues and 0 warnings, 1 otherwise.
Needs: pip install lxml
"""
import argparse
import re
import sys
import zipfile
from collections import Counter
from pathlib import Path

try:
    from lxml import etree
except ImportError:
    sys.exit("lxml is required: pip install lxml")

A = "http://schemas.openxmlformats.org/drawingml/2006/main"
P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS = {"a": A, "p": P}


def q(ns, tag):
    return "{%s}%s" % (ns, tag)


AR = re.compile("[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]")
LATIN = re.compile("[A-Za-z]")
PRES_FORMS = re.compile("[ﭐ-﷿ﹰ-﻿]")
BIDI_CTRL = re.compile("[\u200e\u200f\u202a-\u202e\u2066-\u2069]")
LEAD_PUNCT = ".،؛:!؟…"  # . ، ؛ : ! ؟ …

SLIDE = re.compile(r"^ppt/slides/[^/]+\.xml$")
TEMPLATE = re.compile(r"^ppt/(slideLayouts|slideMasters)/[^/]+\.xml$")
PRESENTATION = "ppt/presentation.xml"
LVL = ["lvl%dpPr" % i for i in range(1, 10)]


def para_text(p):
    out = []
    for el in p:
        if el.tag in (q(A, "r"), q(A, "fld")):
            out.append("".join(t.text or "" for t in el.findall(q(A, "t"))))
        elif el.tag == q(A, "br"):
            out.append("\n")
    return "".join(out)


class Pass:
    """Applies the rules (apply=True) or only counts what would change."""

    def __init__(self, apply, run_rtl=False, skip_tables=False):
        self.apply = apply
        self.run_rtl = run_rtl
        self.skip_tables = skip_tables
        self.issues = Counter()
        self.warnings = []
        self.dirty = False

    def set_attr(self, el, name, value, rule):
        if el.get(name) != value:
            self.issues[rule] += 1
            if self.apply:
                el.set(name, value)
                self.dirty = True

    # ---- paragraphs ----------------------------------------------------
    def paragraph(self, p, arabic_deck, part):
        text = para_text(p)
        has_ar = bool(AR.search(text))
        if not (has_ar or (arabic_deck and not LATIN.search(text))):
            return
        pPr = p.find(q(A, "pPr"))
        if pPr is None:  # detached in check mode, so both modes count alike
            pPr = etree.Element(q(A, "pPr"))
            if self.apply:
                p.insert(0, pPr)
        self.set_attr(pPr, "rtl", "1", "paragraph direction (rtl=1)")
        algn = pPr.get("algn")
        if algn == "l":
            self.set_attr(pPr, "algn", "r", "paragraph alignment (r)")
        elif algn is None and has_ar and not self.in_placeholder(p):
            self.set_attr(pPr, "algn", "r", "paragraph alignment (r)")
        if has_ar:
            for run in p:
                if run.tag in (q(A, "r"), q(A, "fld")):
                    rt = "".join(t.text or "" for t in run.findall(q(A, "t")))
                    if AR.search(rt):
                        self.run(run)
            self.lint(text, part)

    @staticmethod
    def in_placeholder(p):
        sp = next((a for a in p.iterancestors() if a.tag == q(P, "sp")), None)
        return sp is not None and sp.find(".//p:nvPr/p:ph", NS) is not None

    def run(self, run):
        rPr = run.find(q(A, "rPr"))
        if rPr is None:
            rPr = etree.Element(q(A, "rPr"))
            if self.apply:
                run.insert(0, rPr)
        self.set_attr(rPr, "lang", "ar-SA", "run language (ar-SA)")
        latin = rPr.find(q(A, "latin"))
        if latin is not None:
            face = latin.get("typeface") or ""
            if face and not face.startswith("+"):
                cs = rPr.find(q(A, "cs"))
                if cs is None:
                    self.issues["complex-script font (a:cs)"] += 1
                    if self.apply:
                        cs = etree.Element(q(A, "cs"))
                        anchor = rPr.find(q(A, "ea"))
                        (anchor if anchor is not None else latin).addnext(cs)
                        cs.set("typeface", face)
                        self.dirty = True
                elif cs.get("typeface") != face:
                    self.set_attr(cs, "typeface", face, "complex-script font (a:cs)")
        if self.run_rtl and rPr.find(q(A, "rtl")) is None:
            self.issues["run direction (a:rtl)"] += 1
            if self.apply:
                el = etree.Element(q(A, "rtl"))
                el.set("val", "1")
                ext = rPr.find(q(A, "extLst"))
                if ext is not None:
                    ext.addprevious(el)
                else:
                    rPr.append(el)
                self.dirty = True

    def lint(self, text, part):
        snippet = text.strip().replace("\n", " ")[:40]
        if text.lstrip() and text.lstrip()[0] in LEAD_PUNCT:
            self.warnings.append((part, "starts with punctuation", snippet))
        if BIDI_CTRL.search(text):
            self.warnings.append((part, "bidi control characters", snippet))
        if PRES_FORMS.search(text):
            self.warnings.append((part, "presentation-form letters", snippet))

    # ---- containers ----------------------------------------------------
    def body_and_tables(self, root):
        for txBody in root.iter(q(P, "txBody")):
            if any(AR.search(para_text(p)) for p in txBody.findall(q(A, "p"))):
                bodyPr = txBody.find(q(A, "bodyPr"))
                if bodyPr is not None:
                    self.set_attr(bodyPr, "rtlCol", "1", "text box columns (rtlCol=1)")
        if self.skip_tables:
            return
        for tbl in root.iter(q(A, "tbl")):
            if any(AR.search(para_text(p)) for p in tbl.iter(q(A, "p"))):
                tblPr = tbl.find(q(A, "tblPr"))
                if tblPr is None:
                    tblPr = etree.Element(q(A, "tblPr"))
                    if self.apply:
                        tbl.insert(0, tblPr)
                self.set_attr(tblPr, "rtl", "1", "table direction (rtl=1)")

    def defaults(self, root, part):
        """Level defaults in masters, layouts and presentation.xml."""
        set_missing_algn = part == PRESENTATION or "slideMasters" in part
        for tag in LVL:
            for lvl in root.iter(q(A, tag)):
                self.set_attr(lvl, "rtl", "1", "level defaults (rtl=1)")
                algn = lvl.get("algn")
                if algn == "l":
                    self.set_attr(lvl, "algn", "r", "level defaults (algn=r)")
                elif algn is None and set_missing_algn:
                    self.set_attr(lvl, "algn", "r", "level defaults (algn=r)")


def load(zf, name):
    return etree.fromstring(zf.read(name))


def serialize(root):
    return etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)


def is_arabic_deck(zf, names):
    ar = lat = 0
    for n in names:
        if SLIDE.match(n):
            for p in load(zf, n).iter(q(A, "p")):
                t = para_text(p)
                if AR.search(t):
                    ar += 1
                elif LATIN.search(t):
                    lat += 1
    return ar > 0 and ar >= lat


def run_over(zf, opts, apply, template):
    """Process every part; return (Pass, {name: new_bytes}, is_arabic_deck)."""
    names = zf.namelist()
    arabic_deck = is_arabic_deck(zf, names)
    ps = Pass(apply, opts.run_rtl, opts.skip_tables)
    changed = {}
    for n in names:
        is_slide = bool(SLIDE.match(n))
        is_tpl = template and (TEMPLATE.match(n) or n == PRESENTATION)
        if not (is_slide or is_tpl):
            continue
        root = load(zf, n)
        ps.dirty = False
        for p in root.iter(q(A, "p")):
            ps.paragraph(p, arabic_deck, n)
        ps.body_and_tables(root)
        if is_tpl and arabic_deck:
            ps.defaults(root, n)
        if ps.dirty:
            changed[n] = serialize(root)
    return ps, changed, arabic_deck


def write(src, dst, changed):
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w") as zout:
        for info in zin.infolist():
            data = changed.get(info.filename, None)
            zout.writestr(info, zin.read(info.filename) if data is None else data)


def report(label, ps):
    n = sum(ps.issues.values())
    print("%s: %d issues, %d warnings" % (label, n, len(ps.warnings)))
    for rule, c in sorted(ps.issues.items()):
        print("  %-34s %d" % (rule, c))
    for part, kind, snip in ps.warnings:
        print("  WARNING %s: %s: %r" % (part, kind, snip))
    return n


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("pptx")
    ap.add_argument("-o", "--output")
    ap.add_argument("--in-place", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--keep-template", action="store_true")
    ap.add_argument("--skip-tables", action="store_true")
    ap.add_argument("--run-rtl", action="store_true")
    opts = ap.parse_args()
    src = Path(opts.pptx)
    template = not opts.keep_template

    with zipfile.ZipFile(src) as zf:
        if opts.check:
            ps, _, deck = run_over(zf, opts, False, template)
            print("Arabic deck: %s" % ("yes" if deck else "no"))
            n = report("check", ps)
            sys.exit(0 if n == 0 and not ps.warnings else 1)
        ps, changed, deck = run_over(zf, opts, True, template)
    print("Arabic deck: %s" % ("yes" if deck else "no"))
    report("applied", ps)

    dst = src if opts.in_place else Path(opts.output) if opts.output else src.with_suffix(".rtl.pptx")
    tmp = dst.with_name(dst.name + ".tmp")
    write(src, tmp, changed)
    tmp.replace(dst)
    print("wrote %s" % dst)

    with zipfile.ZipFile(dst) as zf:
        ps2, _, _ = run_over(zf, opts, False, template)
    n = report("re-check", ps2)
    sys.exit(0 if n == 0 and not ps2.warnings else 1)


if __name__ == "__main__":
    main()

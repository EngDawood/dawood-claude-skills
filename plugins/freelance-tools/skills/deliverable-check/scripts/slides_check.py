#!/usr/bin/env python3
"""slides-check: scan a Claude Slides deck directly, with no export.

    slides_check.py scan  DIR [--json] [--find WORD]... [--skip NAME]...
    slides_check.py clean DIR -o OUTDIR [--skip NAME]...

DIR is the folder holding the deck's files as `Artifact read` saved them:
project/deck.json and project/slides/<id>.html (any parent folder works; deck.json is searched for).

Checks (for --skip): speaker-notes, slide-repeat, slide-sources, self-notes, code-comments,
and the deliverable_check categories trap, placeholder, note, residue, ai_style, citations.

  speaker-notes   text in a slide's <aside> (policy: no speaker notes). `clean` removes them.
  slide-repeat    the same text on most slides, or the deck title on more than one slide besides the cover
                  (policy: only slide numbers repeat).
  slide-sources   source lines, image credits, a sources slide, elements with class "source".
  self-notes      notes or assumptions the writer left for his own understanding.
  code-comments   comments inside a code box, <pre> or <code> (policy: none unless the brief asks).
  others          placeholders, trap words, notes to the writer, chatbot residue, machine-style
                  wording and dense citations, through deliverable_check.scan_text.

`clean` writes only the slide files it changed (asides removed) under OUTDIR at their deck paths, ready to
publish with the Artifact tool (`root` = OUTDIR). The deck itself is never edited here.
Not covered: viewer comments (a separate store), project theme colors, picture content.

Dependencies: lxml (and deliverable_check.py, format_check.py next to this file).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import lxml.html

sys.path.insert(0, str(Path(__file__).resolve().parent))
import deliverable_check as dc  # noqa: E402
import format_check as fc  # noqa: E402

LOCAL = ("speaker-notes", "slide-repeat", "slide-sources", "self-notes", "code-comments")
DC_NAMES = ("trap", "placeholder", "note", "residue", "ai_style", "citations")
CHECKS = LOCAL + DC_NAMES
TEXT_TAGS = ("h1", "h2", "h3", "h4", "p", "li", "td", "th", "figcaption")
CODE_COMMENT = re.compile(r"(?:^|\s)(?:--|//|#)\s*\S")
CODE_CLASS = re.compile(r"code|terminal|console|listing|snippet", re.I)


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace("\xa0", " ")).strip()


def load(folder: Path):
    hits = sorted(folder.rglob("project/deck.json")) or sorted(folder.rglob("deck.json"))
    if not hits:
        sys.exit(f"no project/deck.json under {folder}")
    deck_json = hits[0]
    deck = json.loads(deck_json.read_text(encoding="utf-8"))
    slides_dir = deck_json.parent / "slides"
    root = deck_json.parent.parent if deck_json.parent.name == "project" else deck_json.parent
    ids = list(deck.get("order") or [])
    ids += sorted(p.stem for p in slides_dir.glob("*.html") if p.stem not in ids)
    out = []
    for sid in ids:
        f = slides_dir / f"{sid}.html"
        if f.exists():
            out.append((sid, f))
    return deck, out, root


def parse(path: Path):
    return lxml.html.fragment_fromstring(path.read_text(encoding="utf-8"), create_parent="div")


def inside(el, pred) -> bool:
    return any(pred(a) for a in el.iterancestors())


def slide_texts(tree) -> list:
    out = []
    for el in tree.iter(*TEXT_TAGS):
        if inside(el, lambda a: a.tag == "aside"):
            continue
        t = norm(el.text_content())
        if t:
            out.append((el, t))
    return out


def is_code_el(el) -> bool:
    return el.tag in ("pre", "code") or inside(
        el, lambda a: a.tag in ("pre", "code") or bool(CODE_CLASS.search(a.get("class", ""))))


def scan(folder: Path, traps=(), skip=()) -> dict:
    dc.TRAPS[:] = [t for t in traps if t.strip()]
    dc.SKIP.update(s for s in skip if s in DC_NAMES)
    deck, slides, _ = load(folder)
    F: list = []
    paras, notes, sources, comments, words = [], [], [], [], 0
    seen: dict = {}
    title = norm(deck.get("title", "")).lower()
    title_on = []
    for n, (sid, f) in enumerate(slides, 1):
        tree = parse(f)
        where = f"slide {n} ({sid})"
        for a in tree.iter("aside"):
            t = norm(a.text_content())
            if t:
                notes.append(f"{where}: {t[:60]}")
        texts = slide_texts(tree)
        words += sum(len(t.split()) for _, t in texts)
        paras += [(where, t) for el, t in texts if not is_code_el(el)]
        keys = set()
        for el, t in texts:
            if fc.SOURCE_LINE.match(t) or (el.tag in ("h1", "h2", "h3") and fc.SOURCE_TITLE.match(t)):
                sources.append(f"{where}: {t[:60]}")
            if is_code_el(el) and (CODE_COMMENT.search(t) or el.xpath(".//*[contains(@class,'cm') or contains(@class,'comment')]")):
                comments.append(f"{where}: {t[:60]}")
            if not t.replace(" ", "").isdigit() and len(t) > 1:
                keys.add(t.lower())
        for el in tree.iter():
            if "source" in el.get("class", "").split() and not inside(el, lambda a: a.tag == "aside"):
                sources.append(f"{where}: {norm(el.text_content())[:60]}")
        for k in keys:
            seen.setdefault(k, []).append(n)
        if n > 1 and title and any(title == k or (len(title) > 8 and title in k) for k in keys):
            title_on.append(n)
    need = max(3, round(0.6 * len(slides)))
    repeated = [f"{k[:50]} (on {len(v)} of {len(slides)} slides)" for k, v in seen.items() if len(v) >= need]
    if len(title_on) >= 1:
        repeated.append(f"deck title on slides {', '.join(map(str, title_on[:6]))} besides the cover")

    if "speaker-notes" not in skip:
        dc.add(F, "speaker_notes", "speaker notes", "auto", len(notes), notes,
               "Policy: no speaker notes. clean removes the <aside> of each slide.")
    if "slide-repeat" not in skip:
        dc.add(F, "format", "same text repeated on most slides", "manual", len(repeated), repeated,
               "A deck title, topic, section name or author name repeated on the slides. Keep only slide numbers.")
    if "slide-sources" not in skip:
        dc.add(F, "format", "source line or image credit on a slide", "manual", len(sources), sources,
               "Do not put sources or image credits on slides, unless the brief asks for them.")
    if "self-notes" not in skip:
        sn = fc.self_notes(paras)
        dc.add(F, "format", "note or assumption written for the writer's own understanding", "manual", len(sn), sn,
               "Delete it. Keep working notes in the chat, not in the file, unless the brief asks for them.")
    if "code-comments" not in skip:
        dc.add(F, "format", "comments in code on a slide", "manual", len(comments), comments,
               "Policy: no comments in code, unless the brief asks for them.")
    dc.scan_text(F, paras, 3, "manual")
    order = ["trap", "speaker_notes", "placeholder", "note", "residue", "ai_style", "citations", "format"]
    F.sort(key=lambda x: order.index(x["category"]) if x["category"] in order else len(order))
    return {"file": str(folder), "kind": "slides", "stats": {"slides": len(slides), "words": words}, "findings": F}


def clean(folder: Path, out: Path, skip=()) -> int:
    deck, slides, root = load(folder)
    changed = []
    for sid, f in slides:
        text = f.read_text(encoding="utf-8")
        new = re.sub(r"\s*<aside\b[^>]*>.*?</aside>", "", text, flags=re.S | re.I) if "speaker-notes" not in skip else text
        if new != text:
            dest = out / "project" / "slides" / f"{sid}.html"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(new, encoding="utf-8")
            changed.append(sid)
    print(f"{len(changed)} slide file(s) changed: {', '.join(changed) or 'none'}")
    if changed:
        print(f"Publish them with the Artifact tool: root = {out}, each at project/slides/<id>.html.")
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("scan", "clean"):
        p = sub.add_parser(name)
        p.add_argument("folder", type=Path)
        p.add_argument("--skip", action="append", default=[], choices=CHECKS, metavar="NAME")
        if name == "scan":
            p.add_argument("--json", action="store_true")
            p.add_argument("--find", action="append", default=[], metavar="WORD")
        else:
            p.add_argument("-o", "--output", type=Path, required=True)
    a = ap.parse_args(argv)
    if a.skip:
        print(f"skipped checks: {', '.join(sorted(set(a.skip)))}", file=sys.stderr)
    if a.cmd == "clean":
        return clean(a.folder, a.output, a.skip)
    rep = scan(a.folder, a.find, a.skip)
    if a.json:
        print(json.dumps(rep, ensure_ascii=False, indent=2))
    else:
        dc.print_report(rep)
    return 1 if rep["findings"] else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Tests for slides_check.py (direct check of a Claude Slides deck).

Run: python3 tests/test_slides_check.py
"""
import json
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "plugins" / "freelance-tools" / "skills" / "deliverable-check" / "scripts"))
import slides_check as sc  # noqa: E402

failures = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


def deck(tmp, slides, title="Sleep and Memory"):
    (tmp / "project" / "slides").mkdir(parents=True)
    (tmp / "project" / "deck.json").write_text(json.dumps({"title": title, "order": list(slides)}))
    for sid, html in slides.items():
        (tmp / "project" / "slides" / f"{sid}.html").write_text(html)


def has(rep, part):
    return any(part in f["rule"] for f in rep["findings"])


def main():
    tmp = Path(tempfile.mkdtemp())
    foot = '<p class="foot">Sleep and Memory</p>'
    deck(tmp, {
        "a": f'<section id="a"><h1>Sleep and Memory</h1></section>',
        "b": f'<section id="b"><h2>Findings</h2><p>Sleep helps recall.</p>{foot}<aside>say hi</aside></section>',
        "c": f'<section id="c"><h2>Method</h2><p class="source">Source: poll</p><p>I assumed the sample is large.</p>{foot}</section>',
        "d": f'<section id="d"><h2>Code</h2><div class="code-box"><p>x <= y; -- shift</p></div>{foot}</section>',
    })
    rep = sc.scan(tmp)
    check(has(rep, "speaker notes"), "speaker notes found")
    check(has(rep, "repeated on most slides"), "repeated footer / deck title found")
    check(has(rep, "source line"), "source line found")
    check(has(rep, "own understanding"), "self-note found")
    check(has(rep, "comments in code"), "code comment found")
    check(not has(rep, "dash used"), "code comment dashes not reported as ai_style")
    for name in ("speaker-notes", "slide-repeat", "slide-sources", "self-notes", "code-comments"):
        r = sc.scan(tmp, skip=(name,))
        check(len(r["findings"]) < len(rep["findings"]), f"--skip {name} drops its finding")
    out = tmp / "out"
    sc.clean(tmp, out)
    b = (out / "project" / "slides" / "b.html").read_text()
    check("<aside" not in b and "Findings" in b, "clean removes the aside and keeps the slide")
    check(not (out / "project" / "slides" / "a.html").exists(), "clean writes only changed slides")
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"\n{len(failures)} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

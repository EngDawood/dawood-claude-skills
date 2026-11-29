#!/usr/bin/env python3
"""
check_paper.py - deterministic LaTeX / IEEE-format pre-checks for a review / survey paper (any topic).

Input : an Overleaf export (folder or .zip) or a single .tex file (IEEEtran, LaTeX).
Output: a checklist of findings (PASS / WARN / FAIL / MANUAL / INFO) as Markdown or JSON.

This script only *measures and detects*. It never rewrites the paper. Semantic judgement
is left to the reviewer (Claude): those items are emitted as MANUAL or "verify" hints.

Stdlib only. Python 3.8+.
"""
import argparse, datetime, json, os, re, sys, tempfile, zipfile
from collections import OrderedDict


# --------------------------------------------------------------------------- sources
S_TPL = "IEEE template (IEEEtran)"
S_REF = "IEEE reference style"
S_AUTH = "IEEE Author Center / general practice"
S_REV = "review-paper practice (survey / systematic review)"

# ------------------------------------------------------------------------- findings
FINDINGS = []

def add(fid, cat, status, req, evidence="", source="", hint=""):
    FINDINGS.append(OrderedDict(id=fid, category=cat, status=status, requirement=req,
                                evidence=evidence, source=source, hint=hint))

# ------------------------------------------------------------------------ file input
def safe_extract(zpath, dest):
    with zipfile.ZipFile(zpath) as z:
        for m in z.namelist():
            target = os.path.realpath(os.path.join(dest, m))
            if not target.startswith(os.path.realpath(dest) + os.sep) and target != os.path.realpath(dest):
                raise SystemExit("Unsafe path in zip: %s" % m)
        z.extractall(dest)

def find_main_tex(root, main=None):
    if main:
        p = main if os.path.isabs(main) else os.path.join(root, main)
        if os.path.isfile(p): return p
        raise SystemExit("Main file not found: %s" % main)
    cands = []
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if not d.startswith(".") and d != "__MACOSX"]
        for f in fn:
            if f.endswith(".tex"):
                path = os.path.join(dp, f)
                try: txt = open(path, encoding="utf-8", errors="replace").read()
                except OSError: continue
                if re.search(r"\\documentclass", txt) and re.search(r"\\begin\{document\}", txt):
                    cands.append(path)
    if not cands: raise SystemExit("No main .tex (with \\documentclass + \\begin{document}) found under %s" % root)
    cands.sort(key=lambda p: (os.path.basename(p) != "main.tex", len(p)))
    return cands[0]

def strip_comment(line):
    out, i = [], 0
    while i < len(line):
        c = line[i]
        if c == "\\" and i + 1 < len(line): out.append(line[i:i+2]); i += 2; continue
        if c == "%": break
        out.append(c); i += 1
    return "".join(out)

def expand(path, root, seen=None, depth=0):
    """Return list of (file, lineno, text) with \\input/\\include expanded and comments stripped."""
    seen = seen or set()
    rp = os.path.realpath(path)
    if rp in seen or depth > 12: return []
    seen = seen | {rp}
    out = []
    try: lines = open(path, encoding="utf-8", errors="replace").read().split("\n")
    except OSError: return out
    for n, raw in enumerate(lines, 1):
        line = strip_comment(raw)
        m = re.search(r"\\(?:input|include|subfile)\{([^}]+)\}", line)
        if m:
            name = m.group(1).strip()
            cand = [os.path.join(os.path.dirname(path), name), os.path.join(root, name)]
            cand += [c + ".tex" for c in cand]
            f = next((c for c in cand if os.path.isfile(c)), None)
            if f:
                out.extend(expand(f, root, seen, depth + 1)); continue
        out.append((os.path.relpath(path, root), n, line))
    return out

# ---------------------------------------------------------------------------- bib
def _scan_braced(s, i):
    depth, j = 0, i
    while j < len(s):
        c = s[j]
        if c == "\\": j += 2; continue
        if c == "{": depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0: return s[i+1:j], j + 1
        j += 1
    return s[i+1:], len(s)

def parse_bib(text):
    entries = OrderedDict()
    for m in re.finditer(r"@(\w+)\s*\{\s*([^,\s]+)\s*,", text):
        typ = m.group(1).lower()
        if typ in ("comment", "string", "preamble"): continue
        ob = text.index("{", m.start())
        body, _ = _scan_braced(text, ob)
        body = body[body.index(",") + 1:]
        fields, i = {}, 0
        while True:
            fm = re.compile(r"\s*,?\s*([A-Za-z\-]+)\s*=\s*").search(body, i)
            if not fm: break
            i = fm.end()
            if i >= len(body): break
            if body[i] == "{": val, i = _scan_braced(body, i)
            elif body[i] == '"':
                j = i + 1
                while j < len(body) and not (body[j] == '"' and body[j-1] != "\\"): j += 1
                val, i = body[i+1:j], j + 1
            else:
                vm = re.compile(r"[^,]*").match(body, i); val, i = vm.group(0).strip(), vm.end()
            fields[fm.group(1).lower()] = re.sub(r"\s+", " ", val).strip()
        entries[m.group(2)] = dict(type=typ, **fields)
    return entries

WEB_BAD = ["wikipedia.org", "medium.com", "blogspot.", "wordpress.com", "reddit.com", "quora.com",
           "stackoverflow.com", "stackexchange.com", "youtube.com", "youtu.be", "facebook.com", "twitter.com", "x.com/"]
PEER = {"article", "inproceedings", "conference", "incollection", "inbook", "book"}
OFFICIAL = re.compile(r"\b(NIST|ISO/IEC|ISO|IEC|RFC|IEEE Std)\b", re.I)

def classify_ref(e):
    """-> peer | standard | thesis | preprint | web | other"""
    t, blob = e.get("type", ""), " ".join(str(v) for v in e.values()).lower()
    if "arxiv" in blob or e.get("archiveprefix", "").lower() == "arxiv": return "preprint"
    if t in ("phdthesis", "mastersthesis", "thesis"): return "thesis"
    if t in ("techreport", "standard", "manual") or OFFICIAL.search(blob) and t in ("misc", "techreport", "manual", "online", "standard"): return "standard"
    if t in PEER: return "peer"
    if t in ("misc", "online", "electronic", "webpage", "unpublished") or "url" in e or "howpublished" in e: return "web"
    return "other"

# -------------------------------------------------------------------------- text
ENV_DROP = ["figure", "figure*", "table", "table*", "tabular", "tabular*", "tabularx", "longtable", "thebibliography",
            "equation", "equation*", "align", "align*", "eqnarray", "eqnarray*", "lstlisting", "verbatim", "tikzpicture",
            "algorithm", "algorithmic", "IEEEbiography", "IEEEbiographynophoto", "wrapfigure", "abstract", "IEEEkeywords",
            "displaymath", "multline", "gather", "minted"]

def drop_envs(t, names):
    for n in names:
        pat = re.compile(r"\\begin\{%s\}.*?\\end\{%s\}" % (re.escape(n), re.escape(n)), re.S)
        prev = None
        while prev != t:
            prev, t = t, pat.sub(" ", t)
    return t

def to_plain(t):
    t = re.sub(r"\\IEEEPARstart\{(\w)\}\{(\w*)\}", r"\1\2", t)
    t = re.sub(r"\$\$.*?\$\$|\\\[.*?\\\]|\\\(.*?\\\)|\$[^$]*\$", " ", t, flags=re.S)
    t = re.sub(r"\\(?:cite[a-z]*|nocite|ref|eqref|cref|Cref|autoref|pageref|label|url|footnotemark|vspace\*?|hspace\*?)\*?(?:\[[^\]]*\])*\{[^}]*\}", " ", t)
    t = re.sub(r"\\href\{[^}]*\}\{([^}]*)\}", r"\1", t)
    t = re.sub(r"\\(?:begin|end)\{[^}]*\}(?:\[[^\]]*\])?", " ", t)
    t = re.sub(r"\\(?:sub)*section\*?(?:\[[^\]]*\])?\{[^}]*\}", " ", t)
    t = re.sub(r"\\(?:IEEEauthorblock[NA]|author|title|thanks|maketitle|centering|noindent|appendix|appendices|IEEEpeerreviewmaketitle|bibliographystyle|bibliography)\b(\{[^}]*\})?", " ", t)
    t = re.sub(r"\\[a-zA-Z@]+\*?(?:\[[^\]]*\])*", " ", t)
    t = t.replace("~", " ").replace("\\\\", " ").replace("\\&", "&").replace("\\%", "%")
    t = re.sub(r"[{}$^_\\]", " ", t)
    return re.sub(r"\s+", " ", t).strip()

def wcount(plain):
    return sum(1 for tok in plain.split() if re.search(r"\w", tok))

# ---------------------------------------------------------------------- main logic
def classify_section(title):
    t = title.lower()
    if re.search(r"acknowledg|funding", t): return "ack"
    if re.search(r"^\s*references?\s*$|bibliograph", t): return "refs"
    if re.search(r"appendi", t): return "appendix"
    if re.search(r"introduct", t): return "intro"
    if re.search(r"conclu|concluding", t): return "conclusion"
    if re.search(r"background|related|literature|state[- ]of[- ]the[- ]art|preliminar|prior", t): return "related"
    if re.search(r"method|protocol|search strateg|review design|research design|selection", t): return "method"
    if re.search(r"result|discussion|findings|limitation|implication", t): return "results"
    return "other"

def main():
    ap = argparse.ArgumentParser(description="LaTeX / IEEE-format pre-checker for review and survey papers (any topic)")
    ap.add_argument("path", help="Overleaf folder, .zip export, or a .tex file")
    ap.add_argument("--main", help="main .tex file (relative to root) if auto-detect picks the wrong one")
    ap.add_argument("--stage", choices=["draft", "final"], default="final",
                    help="draft downgrades most FAILs to WARN (template leftovers, missing abstract, limits)")
    ap.add_argument("--year", type=int, default=datetime.date.today().year, help="current year for recency (default: today)")
    ap.add_argument("--min-words", type=int, help="optional lower limit for the body word count (none by default)")
    ap.add_argument("--max-words", type=int, help="optional upper limit for the body word count (none by default)")
    ap.add_argument("--min-refs", type=int, help="optional minimum number of references (none by default)")
    ap.add_argument("--format", choices=["md", "json"], default="md")
    ap.add_argument("--out", help="write report to this file instead of stdout")
    a = ap.parse_args()

    tmp = None
    p = os.path.abspath(a.path)
    if p.lower().endswith(".zip"):
        tmp = tempfile.mkdtemp(prefix="checklatex_"); safe_extract(p, tmp); root = tmp
    elif os.path.isfile(p): root = os.path.dirname(p); a.main = a.main or os.path.basename(p)
    else: root = p
    mainf = find_main_tex(root, a.main)
    lines = expand(mainf, root)
    full = "\n".join(l[2] for l in lines)
    soft = (lambda s: "WARN" if (a.stage == "draft" and s == "FAIL") else s)

    def line_of(pos):
        n = full.count("\n", 0, pos); f, ln, _ = lines[min(n, len(lines) - 1)]
        return "%s:%d" % (f, ln)

    bd = re.search(r"\\begin\{document\}", full)
    pre, body = (full[:bd.start()], full[bd.end():]) if bd else ("", full)
    body = re.split(r"\\end\{document\}", body)[0]
    boff = len(pre) + (bd.end() - bd.start() if bd else 0)

    # ---- 1. template / format ------------------------------------------------
    dc = re.search(r"\\documentclass(?:\[([^\]]*)\])?\{([^}]+)\}", pre)
    cls, opts = (dc.group(2), dc.group(1) or "") if dc else ("?", "")
    if cls == "IEEEtran" and re.search(r"onecolumn|draft|peerreview", opts):
        add("F1", "Format", "WARN", "Official IEEE template (IEEEtran) in its normal two-column layout",
            "\\documentclass[%s]{IEEEtran}" % opts, S_TPL,
            "onecolumn / draft / peerreview are fine only if the venue asks for a review copy; otherwise remove the option")
    elif cls == "IEEEtran":
        kind = "conference" if "conference" in opts else ("journal" if "journal" in opts else "other option")
        add("F1", "Format", "PASS", "Official IEEE template (IEEEtran)", "\\documentclass[%s]{IEEEtran} (%s)" % (opts, kind), S_TPL)
    elif cls in ("IEEEconf", "ieeeconf", "IEEEtrans", "ieeetran"):
        add("F1", "Format", "WARN", "Official IEEE template (IEEEtran)", "documentclass = %s (older / non-standard IEEE class)" % cls, S_TPL,
            "Use \\documentclass[conference]{IEEEtran} (or [journal]) unless the venue ships its own class")
    else:
        add("F1", "Format", "WARN", "Official IEEE template (IEEEtran)", "documentclass = %s (not IEEEtran)" % cls, S_TPL,
            "Use the IEEE template for the venue (conference or journal) if IEEE format is required; fine if the venue prescribes another class")
    hacks = [x for x in [r"\\usepackage(\[[^\]]*\])?\{geometry\}", r"\\geometry\{", r"\\usepackage\{fullpage\}",
                         r"\\usepackage\{setspace\}", r"\\linespread", r"\\baselinestretch", r"\\setlength\{\\(?:textwidth|textheight|columnsep|parindent)\}",
                         r"\\fontsize\{", r"\\usepackage(\[[^\]]*\])?\{(?:times|mathptmx|fontspec)\}"] if re.search(x, pre + body)]
    vs = len(re.findall(r"\\vspace\*?\{-", body))
    if hacks or vs > 6:
        add("F2", "Format", "WARN", "No layout hacks that alter the IEEE template (margins, spacing, fonts)",
            "found: %s; negative \\vspace count: %d" % (", ".join(hacks) or "-", vs), S_TPL, "Remove layout overrides; fit length by editing text")
    else:
        add("F2", "Format", "PASS", "No layout hacks that alter the IEEE template", "none detected", S_TPL)

    res_residue = [s for s in ["component, formatting, style, styling, insert", "Given Name Surname", "line 1 (of Affiliation)",
                               "model and instructions for", "Identify applicable funding agency", "email address or ORCID",
                               "Lorem", "lorem", "ipsum", "TODO", "FIXME", "TBD", "XXX", "\\todo", "Your text here",
                               "Enter text", "Heading 1", "Template Heading"] if s in full]
    if res_residue:
        add("F3", "Format", soft("FAIL"), "No leftover template text or draft markers (author block, sample abstract/keywords, TODO)",
            "found: " + "; ".join(res_residue), S_TPL, "Replace/remove all template sample text and TODO markers")
    else:
        add("F3", "Format", "PASS", "No leftover template text or draft markers", "none detected", S_TPL)

    # ---- 2. title / abstract / keywords --------------------------------------
    tm = re.search(r"\\title\{(.*?)\}\s*(?:\\|$)", pre + body, re.S)
    title = to_plain(tm.group(1)) if tm else ""
    if not title:
        add("T1", "Title", soft("FAIL"), "A specific, informative title", "no \\title found", S_AUTH)
    else:
        generic = title.lower().strip(" .:") in ("a survey", "a review", "title", "paper title", "untitled")
        add("T1", "Title", "WARN" if generic else "PASS", "A specific, informative title", "title = “%s”" % title, S_AUTH)
        if not re.search(r"review|survey|systematic|literature|overview|state[- ]of[- ]the[- ]art", title, re.I):
            add("T2", "Title", "INFO", "Title signals a review paper (optional but helpful)", "no review/survey word in title", S_AUTH)
    am = re.search(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", full, re.S)
    if am:
        aw = wcount(to_plain(am.group(1)))
        add("A1", "Abstract", "PASS" if 150 <= aw <= 250 else "WARN", "Abstract of about 150-250 words (typical IEEE range; check the venue)",
            "%d words" % aw, S_AUTH)
        add("A2", "Abstract", "MANUAL", "Abstract is self-contained: the problem, the review approach (sources, period, corpus size) and the main finding", "read the abstract", S_AUTH)
        if re.search(r"\\cite", am.group(1)):
            add("A3", "Abstract", "WARN", "No citations inside the abstract (IEEE convention)", "\\cite found in abstract", S_AUTH)
    else:
        add("A1", "Abstract", soft("FAIL"), "Abstract present", "no abstract environment found", S_AUTH)
    km = re.search(r"\\begin\{IEEEkeywords\}(.*?)\\end\{IEEEkeywords\}", full, re.S) or re.search(r"\\keywords\{(.*?)\}", full, re.S)
    if km:
        terms = [x.strip() for x in re.split(r"[,;]", to_plain(km.group(1))) if x.strip()]
        add("K1", "Keywords", "PASS" if 3 <= len(terms) <= 8 else "WARN", "Index Terms / Keywords: a short list (about 3-8 terms)",
            "%d terms: %s" % (len(terms), "; ".join(terms)), S_AUTH)
    else:
        add("K1", "Keywords", "WARN", "Index Terms / Keywords present (IEEEkeywords)", "no IEEEkeywords environment", S_AUTH)

    # ---- 3. sections and length ----------------------------------------------
    sec_re = re.compile(r"\\section(\*?)(?:\[[^\]]*\])?\{([^}]*)\}")
    ms = list(sec_re.finditer(body))
    secs = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(body)
        title_s = to_plain(m.group(2)); key = classify_section(title_s)
        raw = body[m.end():end]
        if key in ("appendix",) or re.search(r"\\appendix", raw):
            raw = re.split(r"\\appendix", raw)[0]
        plain = to_plain(drop_envs(raw, ENV_DROP))
        secs.append(dict(title=title_s, key=key, words=wcount(plain), raw=raw, plain=plain, line=line_of(boff + m.start())))
    counted = [s for s in secs if s["key"] not in ("refs", "ack", "appendix")]
    abs_plain = to_plain(am.group(1)) if am else ""
    total = sum(s["words"] for s in counted)
    total_with_abs = total + wcount(abs_plain)
    ev = "body = %d words (+abstract = %d). Approximate: counts prose only." % (total, total_with_abs)
    if a.min_words or a.max_words:
        lo, hi = a.min_words or 0, a.max_words or 10 ** 9
        st = "PASS" if lo <= total <= hi or lo <= total_with_abs <= hi else soft("FAIL")
        add("L1", "Length", st, "Body word count within the requested limits (%s-%s)" % (a.min_words or "-", a.max_words or "-"), ev, "your limits",
            "Confirm with Overleaf's Word Count / TeXcount and the venue's page limit")
    else:
        add("L1", "Length", "INFO", "Length (no limit applied; pass --min-words / --max-words to apply one)", ev, S_AUTH,
            "IEEE venues usually limit pages, not words: compile and count pages, then check the call for papers")
    for key, label in (("intro", "Introduction"), ("related", "Background / Related Work"), ("method", "Review methodology"),
                       ("results", "Discussion / Results"), ("conclusion", "Conclusion")):
        hit = [s for s in secs if s["key"] == key]
        add("S-" + key, "Structure", "PASS" if hit else "WARN", "%s section is present (names and order are free)" % label,
            "“%s” (line %s)" % (hit[0]["title"], hit[0]["line"]) if hit else "no section title matches", S_AUTH,
            "" if hit else "If it exists under another name, fine; otherwise consider adding it (a review needs this content somewhere)")
    has_bib = bool(re.search(r"\\bibliography\{|\\begin\{thebibliography|\\printbibliography", full))
    add("S-refs", "Structure", "PASS" if has_bib else soft("FAIL"), "References section present",
        "bibliography command found" if has_bib else "none", S_REF)

    # ---- 4. citations & references ---------------------------------------------
    nobib = re.sub(r"\\begin\{thebibliography\}.*?\\end\{thebibliography\}", " ", body, flags=re.S)
    cite_re = re.compile(r"\\(?:cite[a-z]*|parencite|textcite|autocite|footcite)\*?(?:\[[^\]]*\])*\{([^}]+)\}")
    order_keys, cite_pos = [], {}
    nocite_all = bool(re.search(r"\\nocite\{\*\}", full))
    for m in cite_re.finditer(nobib):
        for k in [x.strip() for x in m.group(1).split(",") if x.strip()]:
            if k not in cite_pos: cite_pos[k] = m.start(); order_keys.append(k)
    bibs = OrderedDict()
    for bf in re.findall(r"\\(?:bibliography|addbibresource)\{([^}]+)\}", full):
        for b in bf.split(","):
            b = b.strip(); b = b if b.endswith(".bib") else b + ".bib"
            for c in (os.path.join(root, b), os.path.join(os.path.dirname(mainf), b)):
                if os.path.isfile(c): bibs.update(parse_bib(open(c, encoding="utf-8", errors="replace").read())); break
    items = OrderedDict()
    tb = re.search(r"\\begin\{thebibliography\}.*?\\end\{thebibliography\}", full, re.S)
    if tb:
        for m in re.finditer(r"\\bibitem(?:\[[^\]]*\])?\{([^}]+)\}(.*?)(?=\\bibitem|\\end\{thebibliography\})", tb.group(0), re.S):
            txt = to_plain(m.group(2)); ym = re.findall(r"\b(19\d\d|20\d\d)\b", txt)
            items[m.group(1)] = dict(type="bibitem", year=ym[-1] if ym else "", title=txt, note=txt,
                                     **({"url": "x"} if re.search(r"http|Online|Available", txt) else {}))
    ref_db = bibs if bibs else items
    style = re.search(r"\\bibliographystyle\{([^}]+)\}", full); bl = re.search(r"\\usepackage(?:\[([^\]]*)\])?\{biblatex\}", full)
    if bibs:
        ok = (style and style.group(1) == "IEEEtran") or (bl and "ieee" in (bl.group(1) or ""))
        add("R1", "References", "PASS" if ok else "FAIL", "IEEE numbered reference style (\\bibliographystyle{IEEEtran} or biblatex style=ieee)",
            "style = %s" % (style.group(1) if style else ("biblatex[%s]" % (bl.group(1) if bl else "") if bl else "none")), S_REF)
    elif items:
        add("R1", "References", "PASS", "IEEE numbered style via thebibliography (numbered by order of \\bibitem)", "%d \\bibitem entries" % len(items), S_REF)
    else:
        add("R1", "References", soft("FAIL"), "A bibliography (.bib or thebibliography)", "none found", S_REF)
    cited_keys = set(order_keys) if not nocite_all else set(ref_db)
    in_list = [k for k in ref_db if (k in cited_keys)] if bibs else list(items)
    n_refs = len(in_list)
    if a.min_refs:
        add("R2", "References", "PASS" if n_refs >= a.min_refs else soft("FAIL"), "At least %d references (your limit)" % a.min_refs,
            "%d references in the list" % n_refs, "your limits")
    else:
        add("R2", "References", "INFO", "Number of references (no minimum applied; pass --min-refs to apply one)",
            "%d references in the list" % n_refs, S_REF)
    missing = [k for k in order_keys if k not in ref_db]
    add("R3", "References", "FAIL" if missing else "PASS", "Every citation in the text appears in the reference list",
        ("undefined keys: " + ", ".join(missing)) if missing else "all %d cited keys resolve" % len(order_keys), S_REF)
    unused = [k for k in ref_db if k not in cited_keys]
    if tb: st = "FAIL" if unused else "PASS"
    else: st = ("FAIL" if nocite_all and unused else ("WARN" if unused else "PASS"))
    add("R4", "References", st, "Every reference in the list is cited in the text",
        ("uncited: " + ", ".join(unused[:20])) if unused else "none uncited", S_REF,
        "Remove uncited entries (BibTeX hides them unless \\nocite{*} is used)" if unused else "")
    if tb:
        want = [k for k in order_keys if k in items]; have = [k for k in items if k in cited_keys]
        add("R5", "References", "PASS" if want == have else "FAIL", "Reference numbering follows order of first appearance (IEEE)",
            "bibitem order %s citation order" % ("matches" if want == have else "differs from"), S_REF)
    cl = OrderedDict()
    for k in in_list:
        cl.setdefault(classify_ref(ref_db[k]), []).append(k)
    if n_refs:
        pct = 100.0 * len(cl.get("peer", [])) / n_refs
        add("R6", "References", "PASS" if pct > 50 else "WARN", "Most references are peer-reviewed (journal/conference); preprints, theses, web pages are labelled and the minority",
            "journal/conference-type %d/%d (%.0f%%); standards %d; theses %d; preprints %d; web/other %d" % (
                len(cl.get("peer", [])), n_refs, pct, len(cl.get("standard", [])),
                len(cl.get("thesis", [])), len(cl.get("preprint", [])), len(cl.get("web", [])) + len(cl.get("other", []))), S_REF,
            "Entry *type* is only a proxy for venue quality - verify venues manually")
        yrs = [int(ref_db[k].get("year", 0) or 0) for k in in_list if str(ref_db[k].get("year", "")).isdigit()]
        recent = [y for y in yrs if y >= a.year - 5]
        rp = 100.0 * len(recent) / max(len(yrs), 1)
        add("R7", "References", "PASS" if rp > 50 else "WARN", "Most references are recent (last ~5 years; older only for foundational work)",
            "%d/%d dated >= %d (%.0f%%); oldest %s; entries without year: %d" % (
                len(recent), len(yrs), a.year - 5, rp, min(yrs) if yrs else "-", n_refs - len(yrs)), S_REF,
            "" if rp > 50 else "Fine if the review deliberately covers an older period; state that in the methodology")
        bad = [k for k in in_list if any(d in " ".join(str(v) for v in ref_db[k].values()).lower() for d in WEB_BAD)]
        add("R8", "References", "WARN" if bad else "PASS", "No blogs / Wikipedia / forums / social media as sources",
            ("flagged: " + ", ".join(bad)) if bad else "none flagged", S_REF,
            "Replace with the primary or peer-reviewed source, or drop the claim" if bad else "")
        incomplete = [k for k in in_list if ref_db[k].get("type") != "bibitem" and not (ref_db[k].get("author") and ref_db[k].get("title") and ref_db[k].get("year"))]
        nodoi = [k for k in in_list if ref_db[k].get("type") in ("article", "inproceedings", "conference") and not (ref_db[k].get("doi") or ref_db[k].get("pages"))]
        undated_web = [k for k in cl.get("web", []) if not (ref_db[k].get("urldate") or ref_db[k].get("note") or ref_db[k].get("urlaccessdate"))]
        add("R10", "References", "WARN" if (incomplete or nodoi or undated_web) else "PASS",
            "IEEE entries complete: authors, title, venue, year, pages/DOI; web sources carry an access date",
            "missing author/title/year: %s | no pages/DOI: %s | web without access date: %s" % (
                ", ".join(incomplete) or "-", ", ".join(nodoi[:15]) or "-", ", ".join(undated_web) or "-"), S_REF)
        seen_t, dups = {}, []
        for k in in_list:
            tt = re.sub(r"\W+", "", str(ref_db[k].get("title", "")).lower())
            if tt and tt in seen_t: dups.append("%s=%s" % (seen_t[tt], k))
            elif tt: seen_t[tt] = k
        if dups: add("R11", "References", "WARN", "No duplicate entries", ", ".join(dups), S_REF)

    # ---- 5. figures / tables ----------------------------------------------------
    envs = []
    for m in re.finditer(r"\\begin\{(figure\*?|table\*?)\}(.*?)\\end\{\1\}", body, re.S):
        cap = re.search(r"\\caption(?:\[[^\]]*\])?\{((?:[^{}]|\{[^{}]*\})*)\}", m.group(2))
        lab = re.search(r"\\label\{([^}]+)\}", m.group(2))
        envs.append(dict(kind=m.group(1).rstrip("*"), caption=to_plain(cap.group(1)) if cap else "", label=lab.group(1) if lab else "",
                         has_img="includegraphics" in m.group(2), raw=m.group(2), line=line_of(boff + m.start())))
    refs_used = set()
    for m in re.finditer(r"\\(?:ref|cref|Cref|autoref|eqref|vref)\*?\{([^}]+)\}", full):
        refs_used.update(x.strip() for x in m.group(1).split(","))
    nocap = [e["line"] for e in envs if not e["caption"]]; nolab = [e["line"] for e in envs if not e["label"]]
    unref = [e["label"] for e in envs if e["label"] and e["label"] not in refs_used]
    add("FT1", "Figures/Tables", "FAIL" if nocap else "PASS", "Every figure/table is numbered and captioned (IEEE: figure caption below, table caption above)",
        "%d floats; without caption at %s" % (len(envs), ", ".join(nocap) or "-"), S_AUTH)
    add("FT2", "Figures/Tables", "FAIL" if (nolab or unref) else "PASS", "Every figure/table has a \\label and is referred to in the text (e.g. “Fig. 2 shows…”)",
        "no label: %s | never referenced: %s" % (", ".join(nolab) or "-", ", ".join(unref) or "-"), S_AUTH)
    defined = set(re.findall(r"\\label\{([^}]+)\}", full))
    dangling = sorted(r for r in refs_used if r not in defined)
    add("FT3", "Figures/Tables", "FAIL" if dangling else "PASS", "No dangling \\ref (would print “??”)", ", ".join(dangling) or "none", "LaTeX")
    short = [e["line"] for e in envs if e["has_img"] and wcount(e["caption"]) < 6]
    if short: add("FT4", "Figures/Tables", "WARN", "Figures are explained (caption is not a bare label)", "short captions at " + ", ".join(short), S_AUTH)

    kw_groups = {
        "approach": r"approach|method|technique|study|framework|model|work|reference",
        "setting": r"dataset|corpus|data\b|benchmark|setting|platform|domain|sample|scenario",
        "results": r"result|finding|outcome|performance|accuracy|effect|metric",
        "limitations": r"limitation|gap|weakness|constraint|threat|caveat|challenge",
    }
    best, tinfo = (0, None), []
    for e in [x for x in envs if x["kind"] == "table"]:
        head = " ".join(e["raw"].split("\\\\")[:3]).lower() + " " + e["caption"].lower()
        g = [n for n, rx in kw_groups.items() if re.search(rx, head)]
        tinfo.append("%s (%d/4)" % (e["line"], len(g)))
        if len(g) > best[0]: best = (len(g), e)
    ntab = len([e for e in envs if e["kind"] == "table"])
    add("FT5", "Review content", "WARN" if ntab == 0 else ("PASS" if best[0] >= 3 else "WARN"),
        "At least one comparison table of the reviewed work (approach vs setting vs results vs limitations)",
        "%d tables; %s" % (ntab, "; ".join(tinfo) or "no tables"), S_REV, "Header/caption should make the compared dimensions visible")

    # ---- 6. acronyms ------------------------------------------------------------
    prose = to_plain(drop_envs(body, [e for e in ENV_DROP if e not in ("abstract",)])) if body else ""
    prose = (abs_plain + " " + prose) if abs_plain else prose
    allow = {"IEEE", "ACM", "USA", "UK", "EU", "II", "III", "IV", "VI", "VII", "VIII", "IX", "XI", "AND", "OR", "NOT", "RQ", "RQ1", "RQ2", "RQ3", "RQ4", "SP"}
    seen, undefined = set(), []
    for m in re.finditer(r"\b([A-Z][A-Z0-9]{1,7}|i[A-Z]{2,}|[A-Z]{1,3}[a-z]?[A-Z]{1,4})s?\b", prose):
        ac = m.group(1)
        if ac in seen or ac in allow or not re.search(r"[A-Z]{2}", ac): continue
        seen.add(ac)
        before, after = prose[max(0, m.start() - 90):m.start()], prose[m.end():m.end() + 80]
        forward = before.rstrip().endswith("(") and len(before.split()) >= 2
        reverse = bool(re.match(r"\s*\(([A-Za-z][^()]{5,70})\)", after)) and len(re.match(r"\s*\(([^()]+)\)", after).group(1).split()) >= 2
        if not (forward or reverse): undefined.append(ac)
    add("AC1", "Acronyms", "PASS" if not undefined else ("WARN" if len(undefined) < 3 else "FAIL"),
        "Every acronym defined on first use (e.g. Internet of Things (IoT))",
        ("first use not a definition: " + ", ".join(undefined)) if undefined else "all acronyms appear defined", S_AUTH,
        "Heuristic - verify each flagged acronym; well-known bodies (IEEE, ACM) and standard units are tolerated" if undefined else "")

    # ---- 7. writing style -------------------------------------------------------
    fp = re.findall(r"\b(I|[Mm]y|[Mm]e|[Ww]e|[Oo]ur|[Uu]s)\b", prose)
    add("W1", "Writing", "INFO", "First-person wording (common in IEEE papers; just keep it consistent)",
        "%d first-person tokens%s" % (len(fp), (": " + ", ".join(sorted(set(fp)))) if fp else ""), S_AUTH)
    cont = re.findall(r"\b\w+n't\b|\b\w+'(?:re|ve|ll)\b", prose)
    if cont: add("W2", "Writing", "WARN", "No informal contractions", "%d found: %s" % (len(cont), ", ".join(sorted(set(cont))[:8])), S_AUTH)
    quotes = re.findall(r"``(.*?)''|\\enquote\{(.*?)\}|(?<![\w\\])\"([^\"]{3,}?)\"", body, re.S)
    qlens = [wcount(to_plain(next(x for x in q if x))) for q in quotes]
    st = "PASS" if (len(qlens) <= 5 and all(l <= 25 for l in qlens)) else "WARN"
    add("W3", "Writing", st, "Direct quotes are rare and short; everything else paraphrased and cited",
        "%d quoted passages, longest %d words" % (len(qlens), max(qlens) if qlens else 0), S_AUTH)

    # ---- 7b. review-paper content ----------------------------------------------
    low = prose.lower()
    sec = lambda k: " ".join(x["plain"] for x in secs if x["key"] == k).lower()
    def has(rx, text=low): return bool(re.search(rx, text, re.I))
    systematic = has(r"systematic (literature )?(review|mapping)|\bslr\b|prisma")
    sysst = "WARN" if systematic else "INFO"       # protocol items: expected for systematic reviews, optional for narrative surveys
    sysnote = "" if systematic else " (matters for systematic reviews; a narrative survey may skip it)"
    def det(fid, req, ok, ev, src, miss_status="WARN", hint=""):
        add(fid, "Review method", "PASS" if ok else miss_status, req + (sysnote if miss_status == "INFO" else ""), ev if ok else "not detected", src, "" if ok else hint)

    add("RV0", "Review method", "INFO", "Review type detected", "systematic review / PRISMA wording found" if systematic else "narrative / survey (no systematic-review wording)", S_REV)
    det("M1", "A bounded review question or research questions (RQ)", has(r"research question|review question|\bRQ\s?\d"), "question wording found", S_REV, hint="State the questions in the Introduction and answer each later")
    det("M2", "Scope stated (what is in / out of the review; eligibility criteria count)", has(r"\bscope\b|in[- ]scope|out[- ]of[- ]scope|scoping|eligibility criteria|inclusion criteria"), "scope wording found", S_REV)
    inc, exc = has(r"\binclusion\b|selection criteria"), has(r"\bexclusion\b|selection criteria")
    det("M6", "Explicit inclusion and exclusion criteria", inc and exc, "inclusion=%s exclusion=%s" % (inc, exc), S_REV, sysst)
    pr = has(r"prisma"); nums = len(set(re.findall(r"\b(?:identified|screened|eligible|included|excluded|retrieved|duplicates?)\b", low + " " + " ".join(e["caption"].lower() for e in envs))))
    flowfig = any(re.search(r"prisma|flow|selection|screening", (e["caption"] + e["raw"]), re.I) for e in envs)
    det("M7", "Selection flow (identified > screened > eligible > included) with counts, PRISMA-style", pr and flowfig and nums >= 3,
        "PRISMA word=%s; flow float=%s; stage words=%d" % (pr, flowfig, nums), S_REV, sysst)
    cs = re.search(r"(\d{1,3})\s+(?:primary\s+)?(?:studies|papers|articles|publications)\s+(?:were\s+)?(?:included|selected|retained|analy[sz]ed|reviewed)|corpus of (\d+)|final (?:set|corpus|sample) (?:of|contains|comprises|includes) (\d+)|(?:retain|retaining|retained|include|including|included) (\d{1,3}) (?:peer-reviewed |primary )?(?:works|studies|papers|articles)", prose, re.I)
    det("M8", "Size of the reviewed corpus stated (number of included studies)", bool(cs), "found: %s" % (cs.group(0) if cs else "none"), S_REV, sysst)
    det("M9", "The reviewed work is organised (taxonomy, categories or themes), not listed one by one", has(r"taxonom|categori[sz]|classif|thematic|themes?\b"), "organising wording found", S_REV)
    det("M10", "Quality appraisal of included studies (criteria / rubric / risk of bias)", has(r"quality (assessment|appraisal|criteria)|critical appraisal|risk of bias|appraisal|rubric|quality score"), "appraisal wording found", S_REV, sysst)
    gaps = len(re.findall(r"\bgaps?\b", low))
    add("M11", "Review content", "PASS" if gaps >= 2 and has(r"open (problems|challenges|questions|issues)|research agenda|future (work|research|directions)") else "WARN",
        "Explicit gap analysis and open problems / future directions", "'gap' x%d; open-problems/agenda wording: %s" % (gaps, has(r"open (problems|challenges|questions|issues)|research agenda|future (work|research|directions)")), S_REV)
    det("M12", "Limitations and bias of the review itself discussed", has(r"limitation") and has(r"bias|threats? to validity|selection bias|publication bias|coverage"), "limitations + bias wording found", S_REV)
    prior = has(r"(previous|prior|existing|earlier|recent|other) (surveys?|reviews?|slr|systematic)")
    det("M14", "Existing surveys named and the contribution beyond them stated", prior, "prior-review wording found", S_REV)
    intro = sec("intro")
    for fid, req, rx in [("I1", "Introduction states the objective(s) / research questions", r"objective|research question|\bRQ|aim of|this (paper|review|survey) (aims|examines|investigates|reviews|presents)"),
                         ("I2", "Introduction states the contribution(s)", r"contribution"),
                         ("I3", "Introduction ends with a sentence on how the paper is organised", r"organi[sz]ed|remainder of|rest of (this|the) paper|section\s+(ii|2)|is structured")]:
        det(fid, req, has(rx, intro), "found in Introduction", S_AUTH, hint="Not found in the Introduction section" if intro else "No Introduction section found")
    concl = next((x for x in secs if x["key"] == "conclusion"), None)
    if concl:
        earlier = body[:body.find(concl["raw"][:60])] if concl["raw"][:60] in body else ""
        before = {k.strip() for m in cite_re.finditer(earlier) for k in m.group(1).split(",")}
        newc = sorted({k.strip() for m in cite_re.finditer(concl["raw"]) for k in m.group(1).split(",")} - before)
        add("I4", "Conclusion", "WARN" if newc else "PASS", "Conclusion adds no new information (no first-time citations)",
            ("first cited in Conclusion: " + ", ".join(newc)) if newc else "none", S_AUTH)
    det("I5", "Conclusion has future work / next steps", has(r"future (work|research|direction)|next steps|should be done|open (problems|challenges)", sec("conclusion")), "future-work wording found", S_AUTH)
    paras = [x for x in re.split(r"\n\s*\n", drop_envs(nobib, ENV_DROP)) if wcount(to_plain(x)) > 90]
    uncited = [x for x in paras if not cite_re.search(x)]
    if uncited:
        add("W4", "Writing", "WARN", "A review is citation-dense: long paragraphs without any citation",
            "%d paragraphs >90 words with no \\cite, e.g. at %s" % (len(uncited), ", ".join(line_of(boff + body.find(x[:40])) for x in uncited[:6])), S_AUTH,
            "Check these paragraphs (your own analysis is fine, but say so)")

    # ---- 8. LaTeX hygiene (topic-independent) -----------------------------------
    labs = re.findall(r"\\label\{([^}]+)\}", full)
    dupl = sorted({l for l in labs if labs.count(l) > 1})
    add("LX1", "LaTeX hygiene", "FAIL" if dupl else "PASS", "No duplicate \\label keys (wrong cross-references)", ", ".join(dupl) or "none", "LaTeX",
        "Rename one of each duplicated label" if dupl else "")
    gp = re.findall(r"\\graphicspath\{((?:\{[^}]*\})+)\}", full)
    gdirs = [""] + [d for g in gp for d in re.findall(r"\{([^}]*)\}", g)]
    miss = []
    for m in re.finditer(r"\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}", full):
        f = m.group(1).strip(); ok = False
        for d in gdirs:
            base = os.path.join(root, d, f)
            if os.path.isfile(base) or any(os.path.isfile(base + e) for e in (".pdf", ".png", ".jpg", ".jpeg", ".eps", ".svg")): ok = True; break
        if not ok: miss.append("%s (%s)" % (f, line_of(m.start())))
    add("LX2", "LaTeX hygiene", "FAIL" if miss else "PASS", "Every \\includegraphics file exists in the project", "; ".join(miss) or "all found", "LaTeX",
        "Upload the missing image or fix the path/extension" if miss else "")
    bal = []
    for nm in sorted(set(re.findall(r"\\begin\{([^}]+)\}", full)) | set(re.findall(r"\\end\{([^}]+)\}", full))):
        b, e = len(re.findall(r"\\begin\{%s\}" % re.escape(nm), full)), len(re.findall(r"\\end\{%s\}" % re.escape(nm), full))
        if b != e: bal.append("%s: %d begin / %d end" % (nm, b, e))
    add("LX3", "LaTeX hygiene", "FAIL" if bal else "PASS", "Every \\begin{} has a matching \\end{}", "; ".join(bal) or "balanced", "LaTeX",
        "Add or remove the unmatched \\begin/\\end (the project will not compile cleanly)" if bal else "")

    # ---- 9. manual items -----------------------------------------------------------
    for fid, req, src in [
        ("X1", "Similarity / plagiarism check, if the venue or instructor requires one (the limit is theirs to set) - cannot be measured here", "venue policy"),
        ("X3", "Sources were actually read (no citing unread papers); no fabricated data or results", S_AUTH),
        ("X4", "Venue quality of cited sources (indexing, no predatory venues) where the target venue cares", S_REF),
        ("X5", "Comparison-table cell values are true to the cited primary studies (spot-check 3-5 rows)", S_REV),
        ("X6", "The paper is an original synthesis, not a list of summaries: grouped by theme, compared, critiqued", S_REV),
        ("X8", "Target-venue rules: page limit, current template version, PDF eXpress / embedded fonts, anonymisation - from the call for papers", "call for papers"),
    ]:
        add(fid, "Manual", "MANUAL", req, "verify by hand", src)

    # ---------------------------------------------------------------------------- output
    summary = OrderedDict((s, sum(1 for f in FINDINGS if f["status"] == s)) for s in ["PASS", "WARN", "FAIL", "MANUAL", "INFO"])
    meta = OrderedDict(main_file=os.path.relpath(mainf, root), stage=a.stage, year=a.year,
                       body_words=total, body_words_with_abstract=total_with_abs, references=n_refs,
                       sections=[OrderedDict(title=s["title"], class_=s["key"], words=s["words"], line=s["line"]) for s in secs])
    if a.format == "json":
        out = json.dumps(OrderedDict(meta=meta, summary=summary, findings=FINDINGS), indent=2, ensure_ascii=False)
    else:
        L = ["# LaTeX / IEEE format check", "", "- main file: `%s` | stage: %s | body words: %d (+abstract %d) | references: %d" % (
            meta["main_file"], a.stage, total, total_with_abs, n_refs),
             "- **%s**" % " | ".join("%s %d" % (k, v) for k, v in summary.items()), "",
             "| Sec. | Words | Line |", "|---|---:|---|"]
        L += ["| %s (%s) | %d | %s |" % (s["title"], s["key"], s["words"], s["line"]) for s in secs]
        cat = None
        for f in FINDINGS:
            if f["category"] != cat: cat = f["category"]; L += ["", "## " + cat, "", "| ID | Status | Requirement | Evidence | Source |", "|---|---|---|---|---|"]
            L.append("| %s | **%s** | %s | %s%s | %s |" % (f["id"], f["status"], f["requirement"], f["evidence"].replace("|", "/"),
                                                         (" - _%s_" % f["hint"]) if f["hint"] else "", f["source"]))
        out = "\n".join(L) + "\n"
    if a.out: open(a.out, "w", encoding="utf-8").write(out)
    else: sys.stdout.write(out)
    sys.exit(1 if summary["FAIL"] else 0)

if __name__ == "__main__":
    main()

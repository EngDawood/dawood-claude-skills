#!/usr/bin/env python3
"""Build a row-style relational schema (.drawio) from a JSON spec.

Usage: python3 build_schema.py spec.json out.drawio

Each relation is drawn as its name above a row of attribute cells. Primary-key
cells are underlined. Every foreign key is an arrow from the FK cell to the
referenced key cell, routed through its own lane in the left gutter so arrows
never overlap. Spec format: see SKILL.md.
"""
import json
import sys
from xml.sax.saxutils import escape

CELL_H = 30
LABEL_H = 20
ROW_GAP = 34          # empty space under a row before its tracks
TRACK_STEP = 10       # vertical spacing of horizontal FK tracks under a row
LANE_STEP = 12        # horizontal spacing of vertical FK lanes in the gutter
CHAR_W = 7.2          # approx width of one 12px Helvetica character


def fail(msg):
    sys.exit(f"spec error: {msg}")


def cell_width(text):
    return max(70, round(len(text) * CHAR_W + 24))


def load(path):
    with open(path, encoding="utf-8") as f:
        spec = json.load(f)
    rels = spec.get("relations") or fail("'relations' is missing or empty")
    names = [r["name"] for r in rels]
    if len(set(names)) != len(names):
        fail("duplicate relation names")
    by_name = {r["name"]: r for r in rels}
    for r in rels:
        attrs = r.get("attributes") or fail(f"{r['name']}: no attributes")
        if len(set(attrs)) != len(attrs):
            fail(f"{r['name']}: duplicate attribute")
        pk = r.get("pk") or fail(f"{r['name']}: no pk")
        for a in pk:
            if a not in attrs:
                fail(f"{r['name']}: pk '{a}' is not an attribute")
        for fk in r.get("fks", []):
            if fk["attr"] not in attrs:
                fail(f"{r['name']}: fk '{fk['attr']}' is not an attribute")
            tgt, _, col = fk["ref"].partition(".")
            if tgt not in by_name:
                fail(f"{r['name']}.{fk['attr']}: unknown relation '{tgt}'")
            if col not in by_name[tgt]["attributes"]:
                fail(f"{r['name']}.{fk['attr']}: '{tgt}' has no attribute '{col}'")
    return spec, rels


def spread(n):
    """entryX/exitX positions for n arrows sharing one cell edge."""
    if n == 1:
        return [0.5]
    return [round(0.25 + 0.5 * i / (n - 1), 3) for i in range(n)]


def build(spec, rels):
    fks = []
    for r in rels:
        for fk in r.get("fks", []):
            tgt, _, col = fk["ref"].partition(".")
            fks.append({"src": r["name"], "sattr": fk["attr"], "tgt": tgt, "tattr": col})

    row_index = {r["name"]: i for i, r in enumerate(rels)}

    # Tracks: every FK uses one horizontal track under its source row and one
    # under its target row.
    tracks = {r["name"]: [] for r in rels}
    for i, e in enumerate(fks):
        tracks[e["src"]].append(("s", i))
        tracks[e["tgt"]].append(("t", i))

    # Lanes: longer spans take outer lanes, so short arrows stay inside them.
    order = sorted(range(len(fks)),
                   key=lambda i: abs(row_index[fks[i]["src"]] - row_index[fks[i]["tgt"]]))
    lane_of = {i: k for k, i in enumerate(order)}
    gutter = 40 + LANE_STEP * len(fks)
    x0 = gutter

    # Row geometry.
    title = spec.get("title")
    y = 70 if title else 20
    geo = {}
    for r in rels:
        x = x0
        cells = {}
        for a in r["attributes"]:
            w = cell_width(a)
            cells[a] = (x, w)
            x += w
        geo[r["name"]] = {"y": y + LABEL_H, "cells": cells}
        n_tracks = len(tracks[r["name"]])
        y += LABEL_H + CELL_H + ROW_GAP + TRACK_STEP * n_tracks

    # Exit/entry offsets along each cell's bottom edge.
    ends = {}
    for i, e in enumerate(fks):
        ends.setdefault((e["src"], e["sattr"]), []).append(("s", i))
        ends.setdefault((e["tgt"], e["tattr"]), []).append(("t", i))
    pos = {}
    for key, users in ends.items():
        for (side, i), px in zip(sorted(users, key=lambda u: lane_of[u[1]]), spread(len(users))):
            pos[(side, i)] = px

    out = []
    add = out.append
    if title:
        add(f'<mxCell id="title" value="{escape(title)}" style="text;html=1;fontSize=20;'
            f'fontStyle=1;align=left;" vertex="1" parent="1"><mxGeometry x="{x0}" y="15" '
            f'width="900" height="35" as="geometry"/></mxCell>')

    # Edges first so cells paint on top of them.
    for i, e in enumerate(fks):
        s, t = geo[e["src"]], geo[e["tgt"]]
        sx0, sw = s["cells"][e["sattr"]]
        tx0, tw = t["cells"][e["tattr"]]
        ex, nx = pos[("s", i)], pos[("t", i)]
        sx, tx = sx0 + sw * ex, tx0 + tw * nx
        sy = s["y"] + CELL_H + ROW_GAP / 2 + TRACK_STEP * tracks[e["src"]].index(("s", i))
        ty = t["y"] + CELL_H + ROW_GAP / 2 + TRACK_STEP * tracks[e["tgt"]].index(("t", i))
        lane = x0 - 25 - LANE_STEP * lane_of[i]
        pts = "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in
                      [(sx, sy), (lane, sy), (lane, ty), (tx, ty)])
        add(f'<mxCell id="fk_{e["src"]}_{e["sattr"]}" style="endArrow=block;endFill=1;html=1;'
            f'rounded=0;jumpStyle=arc;jumpSize=8;strokeWidth=1.2;exitX={ex};exitY=1;'
            f'exitPerimeter=0;entryX={nx};entryY=1;entryPerimeter=0;" edge="1" parent="1" '
            f'source="{e["src"]}.{e["sattr"]}" target="{e["tgt"]}.{e["tattr"]}">'
            f'<mxGeometry relative="1" as="geometry"><Array as="points">{pts}</Array>'
            f'</mxGeometry></mxCell>')

    for r in rels:
        g = geo[r["name"]]
        add(f'<mxCell id="lbl_{r["name"]}" value="{escape(r["name"])}" style="text;html=1;'
            f'fontStyle=1;fontSize=13;align=left;verticalAlign=bottom;" vertex="1" parent="1">'
            f'<mxGeometry x="{x0}" y="{g["y"] - LABEL_H}" width="300" height="{LABEL_H}" '
            f'as="geometry"/></mxCell>')
        for a in r["attributes"]:
            x, w = g["cells"][a]
            style = 4 if a in r["pk"] else 0
            add(f'<mxCell id="{r["name"]}.{a}" value="{escape(a)}" style="rounded=0;'
                f'whiteSpace=wrap;html=1;fontSize=12;fontStyle={style};" vertex="1" '
                f'parent="1"><mxGeometry x="{x}" y="{g["y"]}" width="{w}" height="{CELL_H}" '
                f'as="geometry"/></mxCell>')

    body = "".join(out)
    return ('<mxfile host="app.diagrams.net"><diagram name="Schema" id="schema">'
            '<mxGraphModel grid="0" page="0" math="0" shadow="0"><root>'
            '<mxCell id="0"/><mxCell id="1" parent="0"/>'
            f'{body}</root></mxGraphModel></diagram></mxfile>\n')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    spec, rels = load(sys.argv[1])
    xml = build(spec, rels)
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        f.write(xml)
    n_fk = sum(len(r.get("fks", [])) for r in rels)
    print(f"wrote {sys.argv[2]}: {len(rels)} relations, {n_fk} foreign keys")


if __name__ == "__main__":
    main()

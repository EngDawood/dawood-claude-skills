#!/usr/bin/env python3
"""Build a Chen-notation (Elmasri/Navathe) EER diagram (.drawio) from a JSON spec.

Usage: python3 build_eer.py spec.json out.drawio

The spec places entities, relationships and specialization circles on a grid
("at": [col, row], fractions allowed). Attributes are placed automatically
around their owner, in the directions not used by its connecting lines.
Spec format: see SKILL.md.
"""
import json
import math
import sys
from xml.sax.saxutils import escape

BASE = "whiteSpace=wrap;html=1;fontFamily=Helvetica;strokeColor=#000000;fillColor=#FFFFFF;"
STYLE = {
    "entity": BASE + "rounded=0;fontStyle=1;fontSize=13;",
    "weak": BASE + "shape=ext;double=1;margin=3;rounded=0;fontStyle=1;fontSize=13;",
    "rel": BASE + "rhombus;perimeter=rhombusPerimeter;fontStyle=1;fontSize=12;",
    "idrel": BASE + "shape=rhombus;double=1;perimeter=rhombusPerimeter;fontStyle=1;fontSize=12;",
    "attr": BASE + "ellipse;fontSize=12;",
    "key": BASE + "ellipse;fontSize=12;fontStyle=4;",
    "partial": BASE + "ellipse;fontSize=12;",
    "multi": BASE + "ellipse;shape=doubleEllipse;margin=3;fontSize=12;",
    "derived": BASE + "ellipse;dashed=1;fontSize=12;",
    "circle": BASE + "ellipse;fontStyle=1;fontSize=16;",
}
LINE = "endArrow=none;html=1;rounded=0;fontSize=13;fontStyle=1;labelBackgroundColor=#FFFFFF;strokeColor=#000000;"
DOUBLE = LINE + "shape=link;width=4;"
COND = LINE.replace("fontStyle=1", "fontStyle=2")


def fail(msg):
    sys.exit(f"spec error: {msg}")


class Diagram:
    def __init__(self, spec):
        self.spec = spec
        self.cw, self.rh = spec.get("grid", [260, 200])
        self.cells, self.edges = [], []
        self.nodes = {}      # name -> dict(id, cx, cy, w, h)
        self.links = {}      # name -> list of angles (deg) already used by lines
        self.n = 0
        self.top, self.xs = math.inf, []   # extent of drawn shapes, for the title
        self.boxes, self.segs = [], []     # drawn shapes and straight lines, for clash checks

    def nid(self, prefix):
        self.n += 1
        return f"{prefix}{self.n}"

    # ---------- primitives ----------
    def vertex(self, value, style, cx, cy, w, h, cid=None):
        cid = cid or self.nid("v")
        self.top = min(self.top, cy - h / 2)
        self.xs += [cx - w / 2, cx + w / 2]
        self.boxes.append((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2))
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(value, {chr(34): "&quot;"})}" style="{style}" '
            f'vertex="1" parent="1"><mxGeometry x="{cx - w / 2:.1f}" y="{cy - h / 2:.1f}" '
            f'width="{w}" height="{h}" as="geometry"/></mxCell>')
        return cid

    def edge(self, a, b, style=LINE, label="", points=()):
        pts = ""
        if points:
            pts = "<Array as=\"points\">" + "".join(
                f'<mxPoint x="{x:.1f}" y="{y:.1f}"/>' for x, y in points) + "</Array>"
        self.edges.append(
            f'<mxCell id="{self.nid("e")}" value="{escape(label)}" style="{style}" edge="1" '
            f'parent="1" source="{a}" target="{b}"><mxGeometry relative="1" as="geometry">'
            f'{pts}</mxGeometry></mxCell>')

    def place(self, name, at, w, h, style, value=None):
        if name in self.nodes:
            fail(f"duplicate name '{name}'")
        cx, cy = at[0] * self.cw, at[1] * self.rh
        cid = self.vertex(value or name, style, cx, cy, w, h)
        self.nodes[name] = {"id": cid, "cx": cx, "cy": cy, "w": w, "h": h}
        self.links[name] = []

    def node(self, name, where):
        if name not in self.nodes:
            fail(f"{where}: unknown entity '{name}'")
        return self.nodes[name]

    def angle(self, a, b):
        return math.degrees(math.atan2(b["cy"] - a["cy"], b["cx"] - a["cx"])) % 360

    def connect(self, an, bn, style, label="", points=()):
        a, b = self.nodes[an], self.nodes[bn]
        self.links[an].append(self.angle(a, b) if not points else
                              math.degrees(math.atan2(points[0][1] - a["cy"], points[0][0] - a["cx"])) % 360)
        self.links[bn].append(self.angle(b, a) if not points else
                              math.degrees(math.atan2(points[-1][1] - b["cy"], points[-1][0] - b["cx"])) % 360)
        chain = [(a["cx"], a["cy"]), *points, (b["cx"], b["cy"])]
        self.segs += list(zip(chain, chain[1:]))
        self.edge(a["id"], b["id"], style, label, points)

    # ---------- attributes ----------
    @staticmethod
    def parse_attr(a):
        if isinstance(a, dict):
            return a["name"], a.get("kind", "attr"), a.get("parts", []), a.get("angle")
        marks = {"*": "key", "_": "partial", "/": "derived"}
        if a[:1] in marks:
            return a[1:], marks[a[0]], [], None
        if a.startswith("{") and a.endswith("}"):
            return a[1:-1], "multi", [], None
        return a, "attr", [], None

    @staticmethod
    def ellipse_size(text):
        return max(90, round(len(text) * 7.2 + 34)), 40

    def clash(self, box, src):
        """Count shapes the new box overlaps and lines it sits on or its own line crosses."""
        x1, y1, x2, y2 = box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8
        hits = sum(1 for b in self.boxes if b[0] < x2 and b[2] > x1 and b[1] < y2 and b[3] > y1)
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        own = [(src[0] + (cx - src[0]) * t / 10, src[1] + (cy - src[1]) * t / 10) for t in range(2, 10)]
        crossed = sum(1 for b in self.boxes for px, py in own
                      if b[0] < px < b[2] and b[1] < py < b[3])
        for (ax, ay), (bx, by) in self.segs:
            for t in range(1, 20):
                px, py = ax + (bx - ax) * t / 20, ay + (by - ay) * t / 20
                if x1 < px < x2 and y1 < py < y2:
                    crossed += 1
                    break
        return hits, crossed

    def spot(self, o, w, h, taken, arc, radii, fixed=None):
        """Best (angle, cx, cy) around owner o: no overlaps, then far from other lines."""
        def gap(a, b):
            d = abs(a - b) % 360
            return min(d, 360 - d)
        cands = [fixed] if fixed is not None else list(range(0, 360, 5))
        if arc and fixed is None:
            lo, hi = arc[0] % 360, arc[1] % 360
            cands = [a for a in cands if (lo <= a <= hi if lo <= hi else a >= lo or a <= hi)]
        best = None
        for a in cands:
            for k, r in enumerate(radii):
                rad = math.radians(a)
                # stretch horizontally: ellipses are wider than tall
                cx, cy = o["cx"] + 1.35 * r * math.cos(rad), o["cy"] + r * math.sin(rad)
                hits, crossed = self.clash((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2),
                                           (o["cx"], o["cy"]))
                g = min([gap(a, t) for t in taken] or [180])
                score = (hits, crossed, -min(g, 40), k, -g, gap(a, 270))
                if best is None or score < best[0]:
                    best = (score, a, cx, cy)
        return best[1:]

    def attributes(self, owner, attrs, arc=None):
        o = self.nodes[owner]
        taken = list(self.links[owner])
        base_r = max(o["w"], o["h"]) / 2 + 50
        radii = [base_r, base_r + 35, base_r + 70, base_r + 110]
        for name, kind, parts, ang in (self.parse_attr(a) for a in attrs):
            if kind not in ("attr", "key", "partial", "multi", "derived"):
                fail(f"{owner}.{name}: unknown attribute kind '{kind}'")
            w, h = self.ellipse_size(name)
            ang, cx, cy = self.spot(o, w, h, taken, arc, radii, ang)
            taken.append(ang)
            value = (f'<span style="border-bottom: 1px dashed">{escape(name)}</span>'
                     if kind == "partial" else name)
            aid = self.vertex(value, STYLE[kind], cx, cy, w, h)
            self.segs.append(((o["cx"], o["cy"]), (cx, cy)))
            self.edge(o["id"], aid)
            a_node = {"cx": cx, "cy": cy, "w": w, "h": h}
            p_taken = [(ang + 180) % 360]
            for part in parts:
                pw, ph = self.ellipse_size(part)
                lo = ang - 80
                pa, px, py = self.spot(a_node, pw, ph, p_taken, (lo, ang + 80), [70, 100, 130])
                p_taken.append(pa)
                pid = self.vertex(part, STYLE["attr"], px, py, pw, ph)
                self.segs.append(((cx, cy), (px, py)))
                self.edge(aid, pid)

    # ---------- build ----------
    def build(self):
        s = self.spec
        for e in s.get("entities", []):
            w = max(150, round(len(e["name"]) * 9 + 30))
            self.place(e["name"], e["at"], w, 50, STYLE["weak" if e.get("weak") else "entity"])

        for r in s.get("relationships", []):
            w = max(130, round(len(r["name"]) * 9 + 60))
            self.place(r["name"], r["at"], w, 76, STYLE["idrel" if r.get("identifying") else "rel"])
            ends = r.get("ends") or fail(f"{r['name']}: no ends")
            seen = {}
            for end in ends:
                self.node(end["entity"], r["name"])
                k = seen.get(end["entity"], 0)
                seen[end["entity"]] = k + 1
                pts = ()
                if sum(x["entity"] == end["entity"] for x in ends) > 1:   # recursive
                    pts = self.bend(r["name"], end["entity"], k)
                label = end.get("card", "")
                if end.get("role"):
                    label = f'{end["role"]} ({label})' if label else end["role"]
                self.connect(end["entity"], r["name"], DOUBLE if end.get("total") else LINE,
                             label, pts)

        for sp in s.get("specializations", []):
            sup = sp["super"]
            self.node(sup, "specialization")
            name = sp.get("id", f"spec_{sup}")
            self.place(name, sp["at"], 44, 44, STYLE["circle"], sp.get("kind", "d"))
            self.connect(sup, name, DOUBLE if sp.get("total") else LINE, sp.get("defining_attr", ""))
            for sub in sp["subs"]:
                self.node(sub, f"specialization of {sup}")
                self.connect(name, sub, COND, sp.get("conditions", {}).get(sub, ""))
                self.subset_mark(self.nodes[name], self.nodes[sub])

        # attributes last, so they avoid every line already attached
        for x in s.get("entities", []) + s.get("relationships", []):
            if x.get("attributes"):
                self.attributes(x["name"], x["attributes"], x.get("attr_arc"))

        title = ""
        if s.get("title"):
            mid = (min(self.xs) + max(self.xs)) / 2
            title = (f'<mxCell id="title" value="{escape(s["title"])}" style="text;html=1;'
                     f'fontSize=24;fontStyle=1;align=center;" vertex="1" parent="1"><mxGeometry '
                     f'x="{mid - 450:.0f}" y="{self.top - 70:.0f}" width="900" '
                     f'height="40" as="geometry"/></mxCell>')
        return ('<mxfile host="app.diagrams.net"><diagram name="EER" id="eer"><mxGraphModel '
                'grid="0" page="0" math="0" shadow="0"><root><mxCell id="0"/>'
                '<mxCell id="1" parent="0"/>' + title + "".join(self.edges) +
                "".join(self.cells) + "</root></mxGraphModel></diagram></mxfile>\n")

    def bend(self, rel, ent, k):
        """Waypoint that splits repeated lines between one entity and one relationship."""
        a, b = self.nodes[rel], self.nodes[ent]
        mx, my = (a["cx"] + b["cx"]) / 2, (a["cy"] + b["cy"]) / 2
        dx, dy = b["cx"] - a["cx"], b["cy"] - a["cy"]
        n = math.hypot(dx, dy) or 1
        off = (k - 0.5) * 2 * 60
        return ((mx - dy / n * off, my + dx / n * off),)

    def subset_mark(self, circle, sub):
        """The Elmasri subset symbol on a circle-to-subclass line, opening toward the circle."""
        th = math.degrees(math.atan2(sub["cy"] - circle["cy"], sub["cx"] - circle["cx"]))
        mx = circle["cx"] + (sub["cx"] - circle["cx"]) * 0.28
        my = circle["cy"] + (sub["cy"] - circle["cy"]) * 0.28
        self.cells.append(
            f'<mxCell id="{self.nid("u")}" value="∪" style="text;html=1;align=center;'
            f'verticalAlign=middle;fontSize=22;fontStyle=1;rotation={th - 90:.1f};" vertex="1" '
            f'parent="1"><mxGeometry x="{mx - 15:.1f}" y="{my - 15:.1f}" width="30" height="30" '
            f'as="geometry"/></mxCell>')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as f:
        spec = json.load(f)
    d = Diagram(spec)
    xml = d.build()
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        f.write(xml)
    print(f"wrote {sys.argv[2]}: {len(spec.get('entities', []))} entities, "
          f"{len(spec.get('relationships', []))} relationships, "
          f"{len(spec.get('specializations', []))} specializations")


if __name__ == "__main__":
    main()

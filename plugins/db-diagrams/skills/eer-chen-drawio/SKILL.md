---
name: eer-chen-drawio
description: This skill should be used when the user asks to "draw an ER diagram", "make an EER diagram in draw.io", "Chen notation", "draw entities and relationships", or wants a .drawio diagram from a requirements list or entity/relationship description, including weak entities, specialization/generalization and subclasses. Produces Elmasri/Navathe Chen notation.
---

# EER diagram (Chen notation) in draw.io

Turn a conceptual model into a Chen-notation `.drawio` diagram through a JSON **spec**. The agent decides the model and the coarse layout (a grid position for each entity, relationship and specialization circle). `scripts/build_eer.py` draws the shapes and places every attribute in a free direction around its owner, away from lines and other shapes.

## Steps

### 1. Fix the model

From the user's requirements, list: entities (strong or weak), each one's attributes with their kind, relationships with their participating entities, cardinality ratio and participation, and any specialization. Use exactly the user's names. When the requirements leave a cardinality or participation open, ask; a guessed constraint is a wrong diagram.

Done when every noun the requirements define is an entity or an attribute, and every relationship has a ratio and a participation on each end.

### 2. Write the spec

```json
{
  "title": "Company: EER Diagram",
  "grid": [100, 100],
  "entities": [
    {"name": "EMPLOYEE", "at": [3, 4], "attributes": ["*Ssn", {"name": "Name", "parts": ["Fname", "Lname"]}, "Job_type"]},
    {"name": "DEPARTMENT", "at": [11, 4], "attributes": ["*Number", "{Locations}", "/Number_of_employees"]},
    {"name": "DEPENDENT", "at": [11, 10], "weak": true, "attributes": ["_Name", "Birth_date"]},
    {"name": "SECRETARY", "at": [0, 10], "attributes": ["Typing_speed"]},
    {"name": "ENGINEER", "at": [6, 10], "attributes": ["Eng_type"]}
  ],
  "relationships": [
    {"name": "WORKS_FOR", "at": [7, 4], "ends": [{"entity": "EMPLOYEE", "card": "N", "total": true}, {"entity": "DEPARTMENT", "card": "1"}]},
    {"name": "DEPENDENTS_OF", "at": [8, 7.5], "identifying": true, "ends": [{"entity": "EMPLOYEE", "card": "1"}, {"entity": "DEPENDENT", "card": "N", "total": true}]}
  ],
  "specializations": [
    {"super": "EMPLOYEE", "at": [3, 7], "kind": "d", "total": false, "defining_attr": "Job_type",
     "subs": ["SECRETARY", "ENGINEER"], "conditions": {"SECRETARY": "Secretary", "ENGINEER": "Engineer"}}
  ]
}
```

| Concept | Spec | Drawn as |
|---|---|---|
| Strong / weak entity | entity, `"weak": true` | rectangle / double rectangle |
| Relationship / identifying relationship | relationship, `"identifying": true` | diamond / double diamond |
| Key attribute | `"*Ssn"` | underlined ellipse |
| Partial key (weak entity) | `"_Name"` | ellipse, dashed underline |
| Multivalued | `"{Locations}"` | double ellipse |
| Derived | `"/Age"` | dashed ellipse |
| Composite | `{"name": "Name", "parts": [...]}` | ellipse with child ellipses |
| Relationship attribute | `attributes` on the relationship | ellipse on the diamond |
| Cardinality | `"card"` on an end: `1`, `N`, `M`, or `(0,N)` | label on the line |
| Total / partial participation | `"total": true` / omitted | double line / single line |
| Recursive relationship | two ends on one entity, each with `"role"` | two bent lines with role labels |
| Ternary or higher | three or more `ends` | one line per end |
| Specialization | `kind` `"d"` (disjoint) or `"o"` (overlapping); `total` | circle; double line to the superclass when total |
| Attribute-defined / predicate-defined | `defining_attr` / `conditions` | label on the superclass line / italic label on each subclass line |

Subclass-specific attributes go on the subclass entity. A union type (category) has no spec field; see `references/notation.md`.

**Layout.** With `grid` `[100, 100]`, `at` is the shape's centre in units of 100 px, fractions allowed. Place each relationship between its entities. Keep connected entities 6 to 9 units apart so the attributes have room. Put subclasses 3 to 4 units below their superclass with the circle between them. Shapes that are not connected stay at least 4 units apart. Keep lines short and uncrossed: a crossing shows a placement to change.

Optional per-owner controls: `"attr_arc": [from, to]` limits that owner's attributes to an arc of angles (degrees, 0 = right, 90 = down), and an attribute object can carry `"angle"` to pin it.

### 3. Build

```bash
python3 scripts/build_eer.py spec.json out.drawio
```

A `spec error:` line names the bad reference; fix and rerun.

### 4. Render and inspect

```bash
node scripts/render.cjs out.drawio out.png
```

Read `out.png` and check it **shape by shape**:
- no shape overlaps another, and no line runs through a shape it does not connect;
- every cardinality and role label is readable, next to its own line;
- the notation matches the table above (key underlines, double lines, double borders).

On a fault, move `at` positions, widen gaps, or add `attr_arc` / `angle`, then repeat from step 3. Done when the image passes every check.

`render.cjs` needs Node, Playwright with Chromium, and network access to `viewer.diagrams.net`. If it exits non-zero, skip the visual check, say so, and tell the user to open the file in app.diagrams.net (File, Export as, PNG).

### 5. Deliver

Hand over `out.drawio` and `out.png`. Keep `spec.json` next to them: a later change is a spec edit plus a rebuild, not a hand edit of the XML. A rebuild overwrites hand edits made in draw.io, so say that when handing over.

## Additional resources

- `examples/restaurant.json`: 12 entities, 11 relationships, one disjoint specialization.
- `examples/company.json`: the textbook COMPANY schema, which uses every notation in the table.
- `references/notation.md`: the draw.io style string for each symbol, for hand edits and for constructs the spec does not cover.

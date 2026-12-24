---
name: relational-schema-drawio
description: "This skill should be used when the user asks to \"draw the relational schema\", \"make a schema diagram in draw.io\", \"diagram these tables with foreign keys\", or wants a .drawio file of relations from a mapping document, SQL DDL or table list. Produces the Elmasri/Navathe row style: relation name above a row of attribute cells, primary key underlined, an arrow from each foreign key to the key it references."
---

# Relational schema in draw.io

Turn a set of relations into a row-style `.drawio` diagram through a JSON **spec**. `scripts/build_schema.py` does all geometry: cell widths, row spacing, and a private gutter lane for every foreign-key arrow, so arrows never overlap. The agent's job is a correct spec and a visual check.

## Steps

### 1. Write the spec

Read the source (mapping document, `CREATE TABLE` scripts, a relation list such as `EMPLOYEE(Emp_ID, Name, Branch_ID)`). Write `spec.json`:

```json
{
  "title": "Company: Relational Schema",
  "relations": [
    {"name": "DEPARTMENT", "attributes": ["Dnumber", "Dname"], "pk": ["Dnumber"]},
    {"name": "EMPLOYEE", "attributes": ["Ssn", "Name", "Super_ssn", "Dno"], "pk": ["Ssn"],
     "fks": [{"attr": "Dno", "ref": "DEPARTMENT.Dnumber"},
             {"attr": "Super_ssn", "ref": "EMPLOYEE.Ssn"}]}
  ]
}
```

- `attributes`: column order of the source, key attributes first.
- `pk`: every primary-key attribute; a composite key lists all of them, and each is underlined.
- `fks`: one entry per foreign-key attribute, `ref` is `RELATION.Attribute`. A composite foreign key is one entry per column. A self-reference (`Super_ssn`) works like any other.
- `title` is optional.
- **Order** the relations so each referenced relation sits near and above the relations that reference it (SUPPLIER, then INGREDIENT, then the M:N table using both). Order is the only layout control, and short arrows keep the gutter readable.

Done when every foreign key in the source appears in `fks` and every relation in the source appears once. Count both and compare.

### 2. Build

```bash
python3 scripts/build_schema.py spec.json out.drawio
```

It prints the relation and FK counts. A `spec error:` line names the bad relation or attribute; fix the spec and rerun.

### 3. Render and inspect

```bash
node scripts/render.cjs out.drawio out.png
```

Read `out.png` and check it **cell by cell**:
- every arrow ends on the cell it references, and the arrowhead sits on a key cell;
- every primary-key attribute is underlined, and no other attribute is;
- no attribute text overflows its cell.

On a fault, fix the spec (usually the order of relations or a misspelt `ref`) and repeat from step 2. Done when the image passes every check.

`render.cjs` needs Node, Playwright with Chromium, and network access to `viewer.diagrams.net`. If it exits non-zero, skip the visual check, say so, and tell the user to open the file in app.diagrams.net (File, Export as, PNG).

### 4. Deliver

Hand over `out.drawio` and `out.png`. Keep `spec.json` next to them: a later change is a spec edit plus a rebuild, not a hand edit of the XML.

## Notes

- The output is plain draw.io XML; the user can move or restyle anything in draw.io afterwards. A rebuild from the spec overwrites hand edits, so say that when handing over.
- Cell ids are `RELATION.Attribute`, so a hand-added arrow can target `source="EMPLOYEE.Dno" target="DEPARTMENT.Dnumber"`.
- `examples/restaurant.json` is a full 15-relation, 16-FK spec to copy from.
- Table style (one box per relation, attributes listed vertically) is out of scope for the script; say so if asked, and offer the row style.

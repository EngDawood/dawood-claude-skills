# Chen notation: draw.io styles

Use this file when hand-editing a generated diagram or drawing a construct the spec does not cover. Every shape uses this base style:

`whiteSpace=wrap;html=1;fontFamily=Helvetica;strokeColor=#000000;fillColor=#FFFFFF;`

| Symbol | Style added to the base | Value |
|---|---|---|
| Entity | `rounded=0;fontStyle=1;fontSize=13;` | `NAME` |
| Weak entity | `shape=ext;double=1;margin=3;rounded=0;fontStyle=1;fontSize=13;` | `NAME` |
| Relationship | `rhombus;perimeter=rhombusPerimeter;fontStyle=1;fontSize=12;` | `NAME` |
| Identifying relationship | `shape=rhombus;double=1;perimeter=rhombusPerimeter;fontStyle=1;fontSize=12;` | `NAME` |
| Attribute | `ellipse;fontSize=12;` | `Name` |
| Key attribute | `ellipse;fontSize=12;fontStyle=4;` | `Name` |
| Partial key | `ellipse;fontSize=12;` | `<span style="border-bottom: 1px dashed">Name</span>` |
| Multivalued attribute | `ellipse;shape=doubleEllipse;margin=3;fontSize=12;` | `Name` |
| Derived attribute | `ellipse;dashed=1;fontSize=12;` | `Name` |
| Specialization circle | `ellipse;fontStyle=1;fontSize=16;` (44 x 44) | `d` or `o` |

Lines (`edge="1"`, no arrowheads):

| Line | Style |
|---|---|
| Partial participation, attribute link | `endArrow=none;html=1;rounded=0;fontSize=13;fontStyle=1;labelBackgroundColor=#FFFFFF;strokeColor=#000000;` |
| Total participation | the same plus `shape=link;width=4;` |
| Subclass line with predicate | the partial style with `fontStyle=2` (italic label) |

The edge `value` holds the cardinality (`1`, `N`, `M`, `(min,max)`) or the role name.

## Subset symbol

On each circle-to-subclass line sits a text cell `∪` with style `text;html=1;align=center;verticalAlign=middle;fontSize=22;fontStyle=1;rotation=R;`, placed about 28% of the way from the circle. For a line from the circle to the subclass at screen angle θ (degrees, 0 = right, 90 = down), `R = θ - 90`, which opens the symbol toward the circle.

## Union type (category)

The spec has no field for a category. Draw it by hand: a circle with value `∪` (circle style above) below its superclasses, a line from each superclass to the circle, and one line from the circle to the category entity, carrying a subset symbol. Make the circle-to-category line total (`shape=link;width=4;`) when the category is total.

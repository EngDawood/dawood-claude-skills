# Slide review checklist

Step 5 of the skill. Render the deck, then check every slide image against the
hard rules below, then the Arabic checks. Fix each hit at its source (generator
or XML), regenerate, run `scripts/rtl_pass.py`, and render again.

Adapted from the visual-review rubric of ppt-master (MIT, Hugo He).

```bash
soffice --headless --convert-to pdf deck.rtl.pptx
pdftoppm -png -r 60 deck.rtl.pdf page
```

The renderer is LibreOffice. It does not mirror table columns from
`<a:tblPr rtl="1"/>`; PowerPoint does. Judge table column order from the XML,
not from the LibreOffice image.

## Hard rules (fix every hit)

| # | Check | Fix |
|---|---|---|
| H1 | Nothing sits outside the slide edges | Move or shrink it into the slide |
| H2 | Text stays inside its shape or box | Cut words, lower the size (body stays 18pt or more), or widen the box |
| H3 | No two text boxes overlap | Move or resize one |
| H4 | Contrast is 4.5:1 or more for body text, 3:1 or more for text of 24pt and above | Darken the text or the fill; text on a photo needs a solid or semi-opaque panel under it |
| H5 | Shapes do not collide unless one is meant to sit on the other | Open the spacing |
| H6 | Logo, slide number and any footer from the template are present and inside the slide | Restore them in the declared position |

Arabic lines break in different places than Latin ones, so H2 and H3 fail more
often in Arabic decks. Check them on the rendered image, never from the
character count.

## Arabic checks

| # | Check | Fix |
|---|---|---|
| A1 | The final period sits at the left end of its sentence | Retype the string in logical order |
| A2 | Each multi-level number (1.2) sits to the right of its heading | Same paragraph, number first |
| A3 | The layout matches the mirror table in `SKILL.md`: text right, visual left, first step rightmost, arrows pointing left | Re-lay out the slide |
| A4 | No box, gap or reversed word where a letter should be | See the fault table in `ooxml-rtl.md` |
| A5 | Every font in the deck exists on the audience's machines | Switch to a font from the Typography list |
| A6 | Mixed lines (Arabic with an English term or number) read in the right order | Keep `rtl="1"`; if still wrong, put the Latin piece in its own run |

## Done

Every slide image has been viewed, and every row above holds for every slide.
Report any row you could not verify (for example table direction, which needs
PowerPoint) instead of passing it silently.

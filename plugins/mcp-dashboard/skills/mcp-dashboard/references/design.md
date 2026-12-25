# Changing the dashboard

Plain JavaScript modules without a build step; the browser loads the files as they are.

- **Colours** are the variables at the top of `styles.css`, once for light and twice for dark (the button and the system setting). Change all three. To give a product its own colour, change `--accent` and `--accent-text`; green, amber and red stay reserved for state. `--series-ok` and `--series-failed` were checked for colour blindness: check a new pair too.
- **Building blocks** are in `js/ui.js`: `card`, `table`, `field`, `dialog`, `secret`, `badge`, `empty`, `toast`. Build pages from them. `h()` sets text as text, so service data can never become HTML; keep `innerHTML` out.
- **The home page** is drawn by `src/core/landing.ts` with `landing.css`, from the texts in `src/service/`. Everything placed in its HTML goes through `esc()`.
- **A new page** is a function in `js/views/` that returns `{ title, text, actions, content }`, plus one line in `PAGES` in `js/main.js`, an icon in `ui.js`, and its route in `core/api.ts`.
- **Wide tables** turn into blocks on a phone by themselves. Pass `false` as the third argument of `table` for two or three short columns.
- **The security header** allows only the worker's own files: put fonts and images in `public/app/`. Inline `style="…"` attributes are blocked as well; use a class.
- **Every list needs three states**: empty with the next step, loaded, and failed with the reason.
- **Another language**: texts are in the views. For Arabic, set `lang="ar" dir="rtl"` in `index.html` and `landing.ts`. The layout mostly follows the direction; check the switch, the code blocks and the chart, which are placed by left and right.

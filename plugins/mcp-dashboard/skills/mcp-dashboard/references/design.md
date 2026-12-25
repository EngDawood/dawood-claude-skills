# Changing the dashboard

Plain JavaScript modules without a build step; the browser loads the files as they are.

- **Colours** are the variables in `css/tokens.css`, each as `light-dark(light value, dark value)`. `app.css` and `home.css` list the stylesheets each page loads, one file per part. To give a product its own colour, change `--accent` and `--accent-text`; green, amber and red stay reserved for state. `--series-ok` and `--series-failed` were checked for colour blindness: check a new pair too.
- **Building blocks** are in `js/ui/`, and pages import them from `js/ui.js`: `card`, `table`, `field`, `dialog`, `secret`, `badge`, `empty`, `toast`. Build pages from them. `h()` sets text as text, so service data can never become HTML; keep `innerHTML` out.
- **The home page** is drawn by `src/home/` with `css/home.css`, from the texts in `src/service/`. Everything placed in its HTML goes through `esc()`. Its moving band (`loop.ts`, `css/loop.css`) pauses on hover and tap, and stands still when the system asks for less motion; keep that when changing it.
- **A new page** is a file in `js/pages/` with a function that returns `{ title, text, actions, content }`, plus one line in `js/pages.js`, an icon in `js/ui/icons.js`, and its routes in `src/routes/`. A page that grows becomes a folder with one file per card or dialog.
- **Wide tables** turn into blocks on a phone by themselves. Pass `false` as the third argument of `table` for two or three short columns.
- **The security header** allows only the worker's own files: put fonts and images in `public/app/`. Inline `style="…"` attributes are blocked as well; use a class.
- **Every list needs three states**: empty with the next step, loaded, and failed with the reason.
- **Another language**: texts are in `js/pages/` and `src/home/`. For Arabic, set `lang="ar" dir="rtl"` in `index.html` and `src/home/page.ts`. The layout mostly follows the direction; check the switch, the code blocks and the chart, which are placed by left and right.

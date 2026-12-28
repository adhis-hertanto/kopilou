# Kopilou

The website for Kopilou, a coffee shop in Malaysia. Every drink stands on an endless floor. Drag, scroll or use the arrow keys to wander, zoom with the buttons, and pick a cup to see how it is served.

Live preview: https://adhis-hertanto.github.io/kopilou/

It is plain HTML, CSS and JavaScript. There is no framework, no build step and nothing to install to run it.

## Run it locally

You need Python 3.

```
python3 scripts/serve.py
```

Then open http://localhost:8000/kopilou/. This is the same path as on GitHub Pages. Opening `index.html` directly from a folder does not work, because browsers block modules and data there.

## Add or change a drink

Drinks live in `data/drinks.json`. No JavaScript needs to change.

| Field | Needed | What it does |
| --- | --- | --- |
| `id` | yes | The link to the drink, as in `/kopilou/#kampung-latte`. Lower case letters, numbers and hyphens. |
| `name` | yes | Shown everywhere |
| `group` | yes | The category. A new group appears in the filter and the menu by itself. Groups follow the order of the file. |
| `tint` | yes | Background colour of the drink's page |
| `image` | yes | Path to the picture |
| `description` | no | One short sentence, shown under the name on the drink's page |
| `badge` | no | For example `Top seller` |
| `size` | no | For cups that are really smaller than the standard one. Espresso is `0.78`. |
| `served` | no | The "Served" line on the drink's page |
| `madeWith` | no | The "Made with" line, used by refreshers |
| `extras` | no | List of extras. The menu's Extras section collects them from all drinks. |

Do not put prices in this file. The repository and the site are public.

Pictures go in `assets/cups/` as transparent WebP, about 900px tall, without a shadow. The site draws the shadow itself.

After any change to a drink or a picture, run:

```
pip install pillow
python3 scripts/update-data.py
```

This measures each cup into `data/cups.json` and refreshes the list in `index.html` for visitors without JavaScript. Commit those files too. A deploy stops with a clear message if this step was forgotten, and the live site stays as it was.

## Visit us details

Fill in `data/site.json`. Empty fields stay hidden, and the whole "Visit us" section is hidden while everything is empty.

| Field | Example |
| --- | --- |
| `address` | Text, use `\n` for a new line |
| `mapLink` | A link that starts with `https://` |
| `openingHours` | A list with one line of text per entry |
| `phone` | The number as people should read it |
| `instagram` | The account name or its link |

## Deploy

Every push to `main` deploys through `.github/workflows/pages.yml`. To deploy by hand, open Actions, choose "Deploy to GitHub Pages", then "Run workflow".

This needs one setting, once: Settings > Pages > Source > GitHub Actions.

Only `index.html`, `css`, `js`, `data` and `assets` are published.

## Before the real launch

- Remove the `noindex` line in `index.html`.
- If the address changes, update the two full links in the Open Graph tags in `index.html`.

## Where things are

- `js/floor.js`: the floor, its cups, zoom and hover, and clearing it for one drink
- `js/cursor.js`: the custom cursor for a mouse
- `js/input.js`: drag, wheel and arrow keys
- `js/scroll.js`: how fast and how softly the wheel scrolls
- `js/images.js`: loading, shadows and painting
- `js/router.js`: links, focus and keys in dialogs
- `js/detail.js`, `js/menu.js`: the drink page with its opening and closing motion, and the menu
- `js/main.js`: starts everything and runs the dock and zoom buttons
- `css/tokens.css`: colours, shared shapes and the font

The font is Lato, under the SIL Open Font License in `assets/fonts/OFL.txt`.

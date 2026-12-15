# Beyond the Work · The pop-up atlas

This Three.js prototype opens flat. A river printed across both pages ties the spread together. Hinged mountains, folded trees, a portrait, raised lettering and photo cards rise in sequence. Open [dist/index.html](dist/index.html) in a desktop browser. The images, fonts, JavaScript, type outlines and style sheets are embedded. No server or account is needed. The LinkedIn link opens an external site.

## Try it

- Use the moon and sun switch at the far right of the header. On smaller screens the sun opens light mode and the moon opens dark mode. Use Tab and Space with a keyboard.
- Let the cover open, then move the pointer across the book to see the layers at different depths.
- Select **Orbit view**, then drag horizontally to see the space between layers and vertically to adjust the viewing height. The arrow keys also move the camera in this mode. Choose **Reset view** or press Escape to return to page turning.
- Choose **Get to Know Me** to read About, then open **My journey** or **View résumé**. About is also linked from the footer.
- Drag left or right anywhere on the spread. Release early to cancel. The arrows, dots, navigation, browser history and left or right arrow keys also turn pages.
- With the book in view, press Home or End to jump to the first or last chapter. Escape skips a transition or closes the reader. The circular arrow replays the opening on the current chapter. The book icon opens a text view.
- Scroll down, use the down arrow by **Orbit view**, or press Tab and Enter on **Skip to chapter content**. **Selected work** opens individual project stories. **All work** switches to the Work chapter at reading height. The top and footer navigation return to the 3D book. **Back to top** keeps the active chapter.
- The open book fills the viewport beneath the header. **Scroll to explore** takes you to the chapter content below it.
- The footer shows the current chapter and links to the résumé, the LinkedIn profile, privacy information and accessibility help. The year follows the device clock.
- On portrait phones the book is paired with full-size controls and text. Reduced motion skips automatic movement and page turns. If WebGL 2 is unavailable the text view remains usable.
- Use a chapter fragment such as `#travel`, `#activities` or `#learnings` for direct access. Older `#ideas` and `#reads` links still open Learnings. A plain URL opens the book from the cover.

## Scope

The seven book chapters are Home, Work, Travel, Eats, Activities, Learnings and Contact. Each has a scrollable introduction and a shared footer. The spreads share the alpine scenery and illustrated pages, and all use the same reversible turn. About opens in the text reader from Home and the footer. Travel features a rotating Earth with clouds, terrain and a brass meridian. Its three photo cards cycle through the 41 places in the travel index. Select a card to open the full chapter. Work features a suspension bridge on a processor. Eats pairs a bowl of phở with rotating cards for 13 favorite cuisines and foods. Select a card to read about the dish, choose **View menu** for all the pictures or use **Surprise me** for a random pick. The same dishes are available through the chapter reader. Activities features a die-cut surfing scene above the strength, running and outdoors cards. Learnings has a glass brain rising from an open book and cards for Artificial Intelligence, Books and Videos. The specific book and video selections, trip stories and transition films are future content.

This is a **private design prototype** using a local copy of the portfolio content. It includes unlisted materials for review, including Health and draft notes in Learnings. Any text in an offline HTML can be inspected. Review the content, asset rights and links before public use. No live website, Studio CMS, Firebase project or public routing was changed.

## Edit and rebuild

Node.js 22 or newer and npm are sufficient for the build. The lockfile pins dependencies. This project was tested with Node.js 24.

```sh
npm ci
npm run build
```

The output is a single file at `dist/index.html`. Reopen it after building. To compare two versions, save a copy of the previous HTML before the next build.

| To change                                                                    | Edit                                                     |
| ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| Dark and light colors for both text and 3D artwork                           | `content/themes.json`                                    |
| Default theme for visitors without a saved preference                        | `theme` in `content/site.json`                           |
| Theme control, storage, first paint and book palette                         | `src/theme/`                                             |
| Introduction text, photo, links, section order, project summaries and footer | `content/editorial.json`                                 |
| Travel regions, places and image keys                                        | `content/travel.json` and `assets/travel/`                                    |
| Favorite cuisines and foods                                                   | `content/eats.json`                                      |
| Activities and their detail stories                                           | `content/activities.json`                                |
| Reading components and scoped styles                                         | `src/chapters/Chapter.ts` and `src/chapters/Chapter.css` |
| Eats index and scoped styles                                                  | `src/chapters/Eats.ts` and `src/chapters/Eats.css`       |
| Activities cards and scoped styles                                            | `src/chapters/Activities.ts` and `src/chapters/Activities.css` |
| Footer component and scoped styles                                           | `src/footer/Footer.ts` and `src/footer/Footer.css`       |
| Shared actions and icons                                                     | `src/controls.ts`                                        |
| Chapter names, headings, action labels, article copy, LinkedIn URL           | `content/site.json`                                      |
| Order, secondary chapter photos, foreground cards and timing                 | `content/book.json`                                      |
| Fold sequence, overlap and camera pullback                                   | `src/motion.ts`                                          |
| River, map print, compass, star field and color washes                       | `src/atlas.ts`                                           |
| Layer positions, folds, fir trees, ridges, sun and shadows                   | `src/landscape.ts` and `src/scene.ts`                    |
| Cutout shapes, raised type and card materials                                | `src/paper.ts` and `src/prints.ts`                       |
| Book angle, spine, page curl and backdrop                                    | `src/binding.ts`                                         |
| Image placement, hinges and action locations                                 | `src/spread.ts`                                          |
| Camera, resolution and projected button rectangles                           | `src/scene.ts`                                           |
| Keyboard, drag, history and chapter selection                                | `src/main.ts`                                            |
| Navigation and responsive layout                                             | `src/index.html` and `src/site.css`                      |
| Article renderer and styles                                                  | `src/reader.ts` and `src/reader.css`                     |

The `motion` settings are in milliseconds except `parallax`, the maximum passive horizontal camera angle in radians, and `dragThreshold`, the fraction of the turn required to commit. For example, change `turnMs` to `2900` to give the page more time to curl. A full drag covers 54% of the stage width.

### Customize light and dark mode

Set `theme` in `content/site.json` to `dark` or `light` to change the first visit. The default is black. The header switch changes the site, story reader, footer and book in one action. The selected mode is saved as `jme-book-theme` in browser storage when available. That value applies before the first paint and takes precedence over the site default. Storage rules for downloaded files vary by browser. If storage is unavailable, the choice lasts until reload. The page still works offline.

Edit `content/themes.json` and rebuild to change either palette. Each palette has matching `ui` and `book` sections. Colors use six hex digits with an optional two digits for alpha.

| Key                                                             | Usage                                                                           |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `ui.ink`, `ui.surface`, `ui.intro`                              | Main background, story surface and introduction shading                         |
| `ui.text`, `ui.muted`, `ui.secondary`                           | Text on these surfaces                                                          |
| `ui.sky`, `ui.accent-mid`, `ui.accent-end`                      | Links, controls and the headline gradient in the page and raised book lettering |
| `ui.on-accent`                                                  | Text on primary buttons                                                         |
| `ui.footer-accent`, `ui.footer-opacity`, `ui.landscape-filter`  | Navigation and mountain backdrop                                                |
| `book.sky`, `book.glow`, `book.arc`                             | Atmosphere around the open book                                                 |
| `book.title`, `book.subtitle`, `book.backing`, `book.plaque`    | Raised text, backing strips and easel                                           |
| `book.body`, `book.paragraph`, `book.primary`, `book.secondary` | Printed text, panels and calls to action                                        |
| `book.cover`, `book.turn`, `book.binding`, `book.ribbon`        | Cover, turning sheets and binding details                                       |

The build writes the `ui` values as CSS custom properties on the root and bundles the same palettes with the renderer. The components keep their layout rules in their own style sheets. `src/theme/BookPalette.ts` lets each visible layer recolor its existing material, printed texture or vertex buffer. Inactive spreads update the next time they are shown. The paper map, photography and landscapes keep their natural colors. Labels over photographs stay white on a shaded background in both modes.

### Edit the reading sections

Each entry under `chapters` in `content/editorial.json` uses the matching book ID. The first part of each heading is `title`. The highlighted part is `accent`. Change `photo` to any WebP key in `assets`. The image should be decorative since the introduction is fully readable without it. When omitted, `lead`, `body` and `actions` use the chapter’s lead, text and actions.

Reorder the `sections` array to change the reading order. Reuse an item on multiple pages by referencing its ID. The footer generates its chapter links from the book order. The `footer` object controls the landscape, short description, contact links and information pages. Change the LinkedIn URL in `content/site.json` to update every profile link.

| Section    | What it displays                       | Data                                                                                                    |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `projects` | Rows linking to project articles       | `items` holds page IDs. Set `icon` and `summary` in `entries`. The page supplies its name and category. |
| `features` | Photo links to stories                 | `items` holds page IDs. Set `icon`, `image` and `caption` in `entries`.                                 |
| `story`    | A lead followed by sections of text    | `source` points to a page containing a lead and pairs of `h2` and `text` blocks.                        |
| `notes`    | A list of draft notes and their status | `source` is `learnings`. Each note opens in the reader.                                                 |
| `travel`   | Visited places grouped by region      | Region names and place names live in `content/travel.json`; the page computes its count.               |
| `eats`     | Favorite cuisines and foods           | Edit an `items` array in `content/eats.json` and add the photo in `assets/food`.                    |
| `insights` | Short editorial cards                 | Each `cards` entry has a `title` and `text` in `content/editorial.json`.                               |
| `activities` | Activity cards linking to details  | Each entry in `content/activities.json` has an ID, title, summary, body, image and icon.              |

An optional `more` action on a section takes a text label and a destination. For example, the following section lists two projects in the chosen order and links to the full Work chapter.

```json
{
  "kind": "projects",
  "title": "Selected work",
  "items": ["registry", "modulim"],
  "more": { "text": "All work", "to": "work" }
}
```

Run `npm run build` after editing. The build checks chapter references, image keys, icons and destinations. Shared layout widths, colors, typography and the contour pattern live in `src/site.css`. The reader, chapter and footer styles are combined at build time for the single offline HTML.

### Replace the destination artwork

Each place in `content/travel.json` pairs a display name with an image key. For example, `{ "name": "Japan", "image": "travel/japan" }` uses `assets/travel/japan.webp`. To replace a picture, overwrite the matching WebP and rebuild. For a new destination, add a matching entry to a region and a WebP file in the same folder. Use lower-case letters, digits and hyphens in the filename. Square crops around 400 pixels wide work well. Keep the landmark in the upper two thirds, above the caption.

The order of the regions and places controls the card sequence. Set `rotation.visible` and `rotation.intervalMs` for Travel or Eats in `content/book.json` to change the group size and timing. Hovering or focusing a card holds the current set. Reduced motion stops automatic rotation. The Home travel link uses the independent coast image in `content/site.json`.

The surfer's contour and opening under the arm live in `src/surf.ts`. Its points use the original square artwork scaled to 1254 units. The globe and stand are built in `src/globe.ts`. The globe uses geographic imagery and rotates independently of the destination cards. It does not mark the travel history on the surface.

### Edit the menu

Each entry in `content/eats.json` supplies a rotating card, a menu tile, a reader entry and the detail view. The first item gets the larger photo on the menu. Change the order within each group to rearrange the menu. Use a short unique ID and keep it stable when changing a dish.

```json
{
  "id": "italian",
  "name": "Italian",
  "dish": "Tagliatelle al ragù",
  "image": "food/italian",
  "note": "Wide ribbons of pasta give the ragù plenty of room to cling.",
  "detail": "Save a piece of bread for the sauce."
}
```

Use a square WebP such as `assets/food/italian.webp`. For personal stories, replace the example dish and its two paragraphs with your own order and memories. The build checks image paths, missing text, duplicate IDs and minimum gallery size. Keep the layout, dish reader and styles together in `src/chapters/Eats.ts` and `src/chapters/Eats.css`.

### Edit the layered illustrations

The `photo` key in `content/site.json` selects the Work, Eats and Learnings cutouts. The matching transparent images are `assets/bridge.webp`, `assets/pho.webp` and `assets/brain.webp`. The two outlines in `src/cutouts.ts` use a 1254-unit square with its origin at the upper left. Trace a replacement image along the back silhouette and the raised foreground edge. Keep a small overlap behind the front piece so the joint stays closed during a page turn. The bridge uses alpha on both faces to keep the cables clear. A new photo key without a matching outline falls back to a rectangular print. The large images below the 3D book are configured independently in `content/editorial.json`.

### Change the pop-up sequence

The book lies in the horizontal XZ plane. Its spine runs along Z. Positive Y is up and positive Z is toward the reader. The binding function calculates the height at the base of each paper piece. A fold records a local rotation about its bottom edge and a short displacement for the supporting fold.

The `rise` value runs from 0 to 1 after the front cover clears the spread. The lower the first timing value in a `hinge` call, the earlier the piece starts to lift. Adjust the second timing value to change when it reaches its upright position. The same values run in reverse as a chapter closes. Keep full-size portraits rigid and check their path in the middle of the opening as well as at rest.

The paper surfaces, cut edges, curved sheet and shadows use Three.js geometry. The mechanics are choreographed and do not simulate paper stiffness or automatically resolve collisions. Use the camera controls to check for overlap when changing an image or an anchor.

### Make a chapter

1. Duplicate the data shape of an existing shared chapter in `content/site.json` and give it a unique ID. Include a short heading with two or three lines separated by `\n`, a concise lead and a photo key.
2. Add its ID to `order` in `content/book.json`. Keep Home first. Add one to four cards under `chapters` using the entry format below. Each card contains a two-line caption, a destination ID, an image key and an SVG icon key.
3. Use a chapter ID to turn the page or an article ID to open the reader. Place additional WebP or outline SVG files in `assets`. Use the file name without the extension for the key. The SVG loader accepts untransformed Tabler-style paths in a 24 × 24 view box.
4. Add the new ID to `chapters` in `content/editorial.json`. Set `title`, `accent`, `photo` and `sections`. Use an empty array for a chapter with just an introduction.
5. Rebuild and check that titles fit and every control opens the intended destination. Check mobile navigation spacing when adding a chapter.

```json
["Public\nHealth", "registry", "laptop", "medical-cross"]
```

The portrait and rider outlines depend on the original crops. Replacing these photographs requires adjusting the cut lines in `src/paper.ts`. Generic photo mounts crop their images automatically. The type generator expects Inter Italic with a weight axis. To substitute a display face, check the font license, glyph coverage and metrics, then update the font in `assets` and build tooling.

### Architecture and future integration

The chapter data is separate from the view. `content.ts` adapts the site snapshot and book settings into chapter objects. The pure function `sample(frame)` in `motion.ts` calculates folds, camera distance and leaf progress independently of the DOM or Three.js. The renderer consumes that state. Native buttons are positioned from projected 3D locations, and the reader uses the same chapter records. The renderer stops drawing when motion settles, except while the animated Travel or Eats spread is in view.

The camera fits the projected page corners and high points of the scenery in the viewport. Orbit mode temporarily disables the clickable 3D labels to prevent accidental navigation while looking around. Chapter selection resets the camera.

For integration into the portfolio, load the book as an optional presentation on its own route. Feed it validated chapter records from the existing content repository. Retain the ordinary site routes and text reader, lazy-load Three.js, and fetch only approved records for publication. This standalone build includes the snapshot directly. It has no live CMS adapter or publish command.

## Verify

```sh
npx playwright install chromium
npm test
```

Set `CHROMIUM` to use an existing Chromium executable. The theme tests check both palettes on every chapter at five widths, saved preferences after reloading and reopening, blocked storage, keyboard switching, touch input and scroll position. The offline tests also cover orbit drag and reset, emulated touch gestures, the opening, Home and About actions, reading and closing articles, keyboard and drag turns, cancelled gestures, direct entry, browser history, all chapter links, a phone viewport, reduced motion, the WebGL fallback, scrolling to the reading section, project and feature links, the footer, and returning to the top.

To export a 1280 × 720 demonstration from the current build, put FFmpeg on the path and run `npm run capture`. The output is `dist/demo.mp4`. It uses deterministic frame sampling through the local `?capture` URL. Playback speed is independent of the speed of the capture machine. Use `npm run tour` to record both themes in `dist/tour.mp4`. The recording toggles the header switch as it scrolls from the open book through the introduction, projects, personal stories and footer.

## Credits

Portfolio copy, original references and concept images are drawn from the existing Beyond the Work project. The surfer uses Jon-Michael’s supplied likeness. The surfer, destination artwork, weights, and new Work, Learnings and Eats illustrations use AI-generated imagery. Dish examples and tasting notes are editorial drafts. The project illustrations do not depict actual client sites, products or patient information. The Earth textures were adapted from [Solar System Scope](https://www.solarsystemscope.com/textures/) via Three.js under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See `licenses/earth.txt` for details. The book’s topographic patterns, materials and paper geometry are generated in the renderer. The background in the reading section uses the topography pattern by Steve Schoger from [Hero Patterns](https://heropatterns.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Three.js and the Tabler icons use the MIT license. Manrope and Inter use the SIL Open Font License. See `licenses`. These notices are also embedded in the downloadable HTML.

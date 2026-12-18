# Beyond the Work · The pop-up atlas

This Three.js prototype opens flat. A river printed across both pages ties the spread together. Hinged mountains, folded trees, a portrait, raised lettering and photo cards rise in sequence. Open [dist/index.html](dist/index.html) in a desktop browser. The images, fonts, JavaScript, type outlines and style sheets are embedded. No server or account is needed. LinkedIn and the reading and video links open external sites in a new tab. The book makes no requests to those sites while you browse.

## Try it

- Use the moon and sun switch at the far right of the header. On smaller screens the sun opens light mode and the moon opens dark mode. Use Tab and Space with a keyboard.
- Let the cover open, then move the pointer across the book to see the layers at different depths.
- Select **Orbit view**, then drag horizontally to see the space between layers and vertically to adjust the viewing height. The arrow keys also move the camera in this mode. Choose **Reset view** or press Escape to return to page turning.
- Choose **Get to Know Me** to read About, then open **My journey** or **Career portfolio**. About is also linked from the footer.
- Drag left or right anywhere on the spread. Release early to cancel. The arrows, dots, navigation, browser history and left or right arrow keys also turn pages.
- With the book in view, press Home or End to jump to the first or last chapter. Escape skips a transition or closes the reader. The circular arrow replays the opening on the current chapter. The book icon opens a text view.
- Scroll down, use the down arrow by **Orbit view**, or press Tab and Enter on **Skip to chapter content**. **Selected work** opens individual project stories. **All work** switches to the Work chapter at reading height. The top and footer navigation return to the 3D book. **Back to top** keeps the active chapter.
- The open book fills the viewport beneath the header. **Scroll to explore** takes you to the chapter content below it.
- The footer shows the current chapter and links to the career portfolio, the LinkedIn profile, privacy information and accessibility help. The year follows the device clock.
- On portrait phones the book is paired with full-size controls and text. Reduced motion skips automatic movement and page turns. If WebGL 2 is unavailable the text view remains usable.
- Use a chapter fragment such as `#travel`, `#activities` or `#learnings` for direct access. Older `#ideas` and `#reads` links still open Learnings. A plain URL opens the book from the cover.

## Scope

The seven chapters are Home, Work, Travel, Eats, Activities, Learnings and Contact. Each has a full-screen spread, a reading section and a shared footer. About opens from Home and the footer.

- **Work** has 12 project stories. Choose **All Projects** for the full list, or **Career portfolio** for a first-person account of the work across five sections. Use **Related stories** to open an article and **Back to portfolio** to return to the same point.
- **Travel** pairs a rotating Earth with 41 illustrated postcards. Select a card or place name. Use the Previous and Next buttons or the left and right arrow keys in the reader. The Vietnam postcard also links to the story of building a team across the Pacific.
- **Eats** has a food truck story, 13 savory dishes, a morning Blackeye and six dessert stories. Select **View Menu** to browse, **Favorite Flavors** to jump to dessert or **Surprise me** below the book for a random pick. **Coffee first** and **Skip to dessert** jump to their sections in both the chapter and text reader.
- **Activities** opens with the bucket list. Choose **Start in Irvine** to read the nine adventures in order, or **All stories** inside any story to choose another. **Back home in SoCal** covers lifting, running, hiking and golf.
- **Learnings** contains an AI exercise, a personal bookshelf, two engineering chapters, two talks and ten linked engineering notes. The text reader and the pop-up cards use the same material.

This is an editorial prototype. Review the first-person copy, project details, training figures, imagery and suggested resources before a public release. An unlisted item is accessible in the offline file and anyone with source access can read it. Building the file does not deploy it to a web host.

## Edit and rebuild

Node.js 22 or newer and npm are sufficient for the build. The lockfile pins dependencies. This project was tested with Node.js 24.

```sh
npm ci
npm run build
```

The build produces two editions. Open `dist/index.html` locally for a self-contained review copy. Firebase Hosting publishes only `dist/site/`. Every build replaces that directory, so keep your edits in the source files.

### Firebase Hosting

Follow [Deploy jonmichaelevans.com](docs/firebase-hosting.md) to connect your Firebase project, configure HTTPS and redirect `www` to the main domain. Run the commands below from the directory containing `package.json` after `npm ci`.

| Command | Effect |
| --- | --- |
| `npm run firebase:serve` | Build and open a local server at `http://127.0.0.1:5050`. Press Ctrl+C to stop. |
| `npm run test:hosting` | Start the local emulator, verify the public files, headers and 404 responses, then stop it. |
| `npm run firebase:setup` | Sign in and select your Firebase project once per checkout. |
| `npm run firebase:preview` | Upload to a public seven-day review channel. The live site stays unchanged. |
| `npm run deploy` | Rebuild and publish to the selected project's default Hosting site. |

### Customize the site

| To change                                                                    | Edit                                                     |
| ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| Dark and light colors for both text and 3D artwork                           | `content/themes.json`                                    |
| Default theme for visitors without a saved preference                        | `theme` in `content/site.json`                           |
| Theme control, storage, first paint and book palette                         | `src/theme/`                                             |
| Introduction text, photo, links, section order, project summaries and footer | `content/editorial.json`                                 |
| Places, captions, story links and artwork                                    | `content/travel.json` and `assets/travel/`                 |
| Postcard views and scoped styles                                             | `src/chapters/Travel.ts` and `src/chapters/Travel.css`     |
| Favorite cuisines and foods                                                   | `content/eats.json`                                      |
| Adventure stories, related Travel postcards and training                      | `content/activities.json`                                |
| Reading components and scoped styles                                         | `src/chapters/Chapter.ts` and `src/chapters/Chapter.css` |
| Eats index and scoped styles                                                  | `src/chapters/Eats.ts` and `src/chapters/Eats.css`       |
| Activities cards and scoped styles                                            | `src/chapters/Activities.ts` and `src/chapters/Activities.css` |
| Footer component and scoped styles                                           | `src/footer/Footer.ts` and `src/footer/Footer.css`       |
| Shared actions and icons                                                     | `src/controls.ts`                                        |
| Chapter names, headings, action labels, article copy, LinkedIn URL           | `content/site.json`                                      |
| Search title, description, public domain and preview image                    | `content/site.json`, `assets/brand/` and `tools/sharing.mjs` |
| Chapter order, pop-up artwork, buttons, cards and timing                     | `content/book.json`                                      |
| Hero illustrations and their cut lines                                       | `assets/hero/`, `src/hero/plates.json` and `src/hero/scenery.ts` |
| Narrow-screen layout and button labels                                       | `src/hero/CompactSpread.ts` and `src/hero/CompactSpread.css` |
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

### Search and shared links

The public edition includes a static cover, a short introduction and the LinkedIn link before the 3D book loads. The first HTML response includes the canonical URL, Open Graph tags, a large X card and the preferred image in structured data. All chapter links use fragments such as `#travel`, so they share one preview. Search engines and sharing services choose what they show. The offline edition embeds the icon and the cover and retains its `noindex` instruction.

1. Set `origin` in `content/site.json` to the public HTTPS origin. It currently points to `https://jonmichaelevans.com`. Edit `author` and the Home page’s `title` and `description` for the preview text. The header uses `name` separately.
2. Replace `assets/brand/beyond-the-work.jpg` with a 1200 × 630 JPEG. The current cover is an AI illustration based on the Home spread and portrait. Update `preview.alt` to describe the new image. For a fresh image URL, change its filename and `preview.image` together.
3. For a new site mark, edit `assets/brand/favicon.svg`. Export the matching 96 × 96 PNG, the 16, 32 and 48 pixel sizes in `favicon.ico`, and the opaque 180 × 180 Apple touch icon. Keep the icon filenames stable.
4. Run `npm test`. After hosting, verify the homepage, `/favicon-96.png` and the JPEG open without signing in. Check the URL in [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and [Google Search Console](https://search.google.com/search-console/).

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

### Edit the career portfolio

Home, Work, Contact, About and the footer open the same reader. The page title and LinkedIn link come from `content/site.json`. The introduction and sections live in `content/resume.json`. The menu follows their order in the file.

- Give each section a unique lowercase `id`, a `title` for the menu, a `heading` and an `intro`.
- For each item in `stories`, add a `title` and an array of `paragraphs`. An optional `path` array adds background paragraphs after the last story in a section.
- Add `links` with `text` and a `to` value such as `registry` or `note-review`. The build checks the destinations. The reader and its styles live together in `src/chapters/Resume.ts` and `Resume.css`.

The public PDF has a separate print layout. Update the public Word copy from the source archive, export it to `assets/resume.pdf` and rebuild. Check the PDF text, contact links and file properties before sharing. The offline HTML embeds the full reader and PDF. Keep private contact details and the master Word file outside the website project.

### Edit the reading sections

Each entry under `chapters` in `content/editorial.json` uses the matching book ID. The first part of each heading is `title`. The highlighted part is `accent`. Change `photo` to any WebP key in `assets`. The image should be decorative since the introduction is fully readable without it. When omitted, `lead`, `body` and `actions` use the chapter’s lead, text and actions.

Reorder the `sections` array to change the reading order. Reuse an item on multiple pages by referencing its ID. The footer generates its chapter links from the book order. The `footer` object controls the landscape, short description, contact links and information pages. Change the LinkedIn URL in `content/site.json` to update every profile link.

| Section    | What it displays                       | Data                                                                                                    |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `projects` | Rows linking to project articles       | `items` holds page IDs. Set `icon` and `summary` in `entries`. The page supplies its name and category. |
| `features` | Photo links to stories                 | `items` holds page IDs. Set `icon`, `image` and `caption` in `entries`.                                 |
| `story`    | A lead followed by sections of text    | `source` points to a page containing a lead and pairs of `h2` and `text` blocks.                        |
| `notes`    | Notebook entries by subject            | `source` is `learnings`. Each note opens in the reader.                                                 |
| `travel`   | Visited places grouped by region      | Regions and postcards live in `content/travel.json`. The page computes its count.               |
| `eats`     | Favorite cuisines and foods           | Edit an `items` array in `content/eats.json` and add the photo in `assets/food`.                    |
| `insights` | Short editorial cards                 | Each card has a `title`, `text` and optional `action` with a label (`text`) and destination (`to`).                               |
| `adventures` | Illustrated bucket list stories   | Edit `adventures` in `content/activities.json` and the images in `assets/activities`. |
| `activities` | Training cards linking to details | Edit `items` in `content/activities.json`. Each entry has an ID, title, short summary, body, detail, image and icon. |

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

### Edit the bookshelf

Choose **Learnings → Books**. Finished books appear highest rated first. Search by title or author, filter by genre or exact rating, and open a title to read the notes. **To read** shows unrated books separately. **Engineering chapters** retains the code review and incident response links.

`content/books.json` is an edited snapshot of `JMs List` in `docs/Book List.xlsx`. The workbook is not served or needed at build time. Keep one entry per book with `title`, `author` and `genres`. Only finished books get a numeric `rating` out of five. Use `note` for personal notes and `summary` with an HTTPS `source` for AI-assisted book summaries. Keep borrowing history out of the published list.

Each book has a `cover`, the name of its retrieved cover in `assets/covers/`, such as `cover-the-alchemist` for `assets/covers/cover-the-alchemist.webp`. Covers load lazily and stay out of the 3D preload, so every book needs one file and every file needs one book. Keep them under 140 px wide to hold the inline build down.

### Edit the stories and notebook

The page IDs in `content/site.json` stay the same when headlines or order change. Each article has a heading and a sequence of blocks. Use `lead` for the opening paragraph, `h2` for a section heading, and `text` for each paragraph. A pair of double asterisks marks emphasis. Optional actions below the article link to another entry.

The Learnings page contains the `notes` array. Give each note a unique ID, subject in `badge`, title, opening paragraph in `text` and optional blocks and actions. Refer to the entry with `note-` plus its ID, such as `note-handoff`. You can rearrange the notes without changing the links. The AI, Books and Videos cards open the `ai-lab`, `bookshelf` and `watchlist` articles. Add an external resource as a block with type `resource`, a readable link label in `text` and a complete HTTPS address in `href`. Opening a resource requires a network connection.

### Edit the bucket list

In `content/activities.json`, copy a story in `adventures` and give it a unique, stable `id`. The order of this array sets the order in the gallery and reader. Readers can use the previous and next buttons or the left and right arrow keys.

- Set `activity` to the sport, `title` to the headline, `short` to the gallery teaser and `paragraphs` to the full story. Keep `card` brief for the pop-up book. Use `\n` to split it across two lines.
- For an image saved as `assets/activities/dive.webp`, use `"image": "activities/dive"`. The current images are labeled AI illustrations. Update the gallery credit and reader caption in `src/chapters/Activities.ts` if switching to personal photos.
- In `places`, list matching IDs from `content/travel.json`, such as `["australia", "fiji", "indonesia"]`. This creates links in both directions automatically. Use `[]` for a story without a matching postcard. An optional `source` takes a link label in `text` and an HTTPS address in `href`.

Link to stories with `adventure-` plus the ID, such as `adventure-dive`. Training uses `activity-` plus the ID, such as `activity-running`. The Activities deck in `content/book.json` starts at `adventure-dive` and rotates three cards every 6.5 seconds. Change `rotation.start` to feature another story first without reordering the reader. Edit the introduction and section order in `content/editorial.json` and the book headline and actions in `content/site.json`.

### Edit a postcard

Each entry in `content/travel.json` needs a short stable ID, a display name, an image and a caption describing the illustration. A place can link to a personal story with an optional action. For example, the following entry uses `assets/travel/vietnam.webp`.

```json
{
  "id": "vietnam",
  "name": "Vietnam",
  "image": "travel/vietnam",
  "caption": "Two red sails pass between limestone islands.",
  "action": { "text": "My Vietnam story", "to": "vietnam-team" }
}
```

Use `place-vietnam` to open the postcard from another story. For a new destination, add an entry and its square WebP file, keeping the subject in the upper two thirds above the card label. A width of about 400 pixels works for the card. Use a larger source for an introduction image. After changing the number of places, check any explicit counts in chapter copy.

The order of the regions and places controls the card sequence. Set `rotation.visible` and `rotation.intervalMs` for Travel, Eats or Activities in `content/book.json` to change the group size and timing. Hovering or focusing a card holds the current set. Reduced motion stops automatic rotation. The Home travel card uses the coast image in `content/book.json`.

The globe and stand are built in `src/globe.ts`. The globe uses geographic imagery and rotates independently of the destination cards. It does not mark the travel history on the surface.

### Edit the menu

Each entry in `content/eats.json` supplies a rotating card, a menu tile, a reader entry and the detail view. The first item gets the larger photo on the main menu. Change the order within each group to rearrange the menu. Use a short unique ID and keep it stable when changing a dish. Readers can use the previous and next buttons or the left and right arrows to move between dishes.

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

### Edit the coffee story

In `content/eats.json`, find the `blackeye` item in the `coffee` section. Change `detail` when you switch beans. The book, chapter and reader share this entry. To use your own photo, replace the AI illustration in `assets/food/blackeye.webp` with a square WebP.

The **Coffee first** shortcut in `content/editorial.json` targets `menu-coffee`. A named section with one entry shows the story alongside the image. Adding a second entry switches it to the regular menu grid. The two `action` links between `dish-blackeye` and `dish-affogato` let readers move between morning coffee and dessert.

### Edit dessert

In `content/eats.json`, find the group with `"section": "dessert"`. Edit its `intro` and the `items` underneath it. The `name` appears on the book card and `dish` is the story headline. Each item can override the default cutlery icon with an `icon` from `assets`, such as `coffee`. The six original dessert images are AI illustrations.

The section heading is in `content/editorial.json` under `chapters.eats.sections`. A section with `"kind": "eats"` and `"source": "dessert"` shows the group of that name. Use `menu-dessert` for the shortcut in the Eats introduction. Groups without a `section` appear together on the main menu. Set `chapters.eats.rotation.start` in `content/book.json` to the first book card you want, such as `dish-ice-cream`. This leaves the order of the full menu intact.

An optional `action` links a dish to a related story. The gelato entry links to `place-italy`. The Italy postcard in `content/travel.json` links back to `dish-gelato`.

The original ice cream note draws on [the Los Angeles Times account of Fidel Castro’s fondness for ice cream](https://www.latimes.com/archives/la-xpm-1991-11-05-wr-1156-story.html). Häagen-Dazs lists [Coffee Almond Toffee Crunch](https://www.icecream.com/us/en/brands/haagen-dazs/products/coffee-almond-crunch-ice-cream-bar) and [Rum Raisin](https://www.icecream.com/us/en/brands/haagen-dazs/products/rum-raisin-ice-cream) on its US menu.

### Edit the chapter heroes

Each chapter uses the same folding book. The following keys in `content/book.json` select the figure on the left and the object on the right.

| Chapter | `portrait` | `subject` | Opening cards |
| --- | --- | --- | --- |
| Home | `jon` | `biker` | Activities, Travel, Learnings |
| Work | `suit` | `golden-gate` | Software Projects, Public Health, Medical Imaging |
| Travel | `backpacker` | `globe` | Netherlands, Germany, Italy |
| Eats | `coffee` | `pho` | Crêpe cake, Cheesecake, Italian |
| Activities | `skydiver` | `surfer` | Scuba diving, Skydiving, Whitewater rafting |
| Learnings | `reader` | `brain` | Artificial Intelligence, Books, Videos |
| Contact | `welcome` | `letter` | My Story, LinkedIn, Résumé |

Home uses Jon-Michael’s original portrait in sunglasses and an olive jacket. The renderer in `src/paper.ts` traces the transparent edge of `assets/jon.webp`. To show the cycling portrait on any chapter, set its `portrait` to `helmet`.

Activities pairs the skydiver on the left with the original surfing cutout in `assets/surf.webp` on the right. The outline and opening under his arm are in `src/surf.ts`. The cards shift left to leave the surfboard visible. To use the mountain biker again, set the Activities `subject` to `biker` in `content/book.json`.

To change the text, edit the matching page’s `heading` and `lead` in `content/site.json`. Use two or three lines for the heading. Home uses the space under its title for buttons. The sign, buttons and cards have separate text and navigation targets. You can edit them without changing the artwork.

Set up to two `actions` in the chapter’s book settings. Each takes `text` and `to`. Omitting the list uses the page actions. A link to the current chapter scrolls to its first section. The destination `profile` opens the existing LinkedIn page. Contact uses this for both **Get in Touch** and **LinkedIn**. Keep email addresses out of the published content and assets. To edit the content below the book, use `content/editorial.json`.

For fixed cards, edit `cards`. For Travel, Eats and Activities, use `rotation.start` to pick the first card and `rotation.intervalMs` to change the delay. This rotates the featured deck independently of the directory below the book. The compact layout in `src/hero/CompactSpread.ts` and its adjacent CSS move the heading, copy and buttons around the 3D scene for easier reading on phones. Both layouts share the same card data and navigation.

### Replace an illustration

The artwork in `assets/hero/` contains the supplied chapter designs. The renderer samples the pixels within each outline and mounts the resulting cutout on a hinged, gold-edged piece of card. All seven WebP files ship with the site, including source pixels outside the outlines. Use only artwork that can be public.

To add an illustration, save a WebP there and give it a matching entry in `src/hero/plates.json`. Set `image` to its key, such as `hero/work`. Trace `outline` and any `holes` in pixels from the image’s upper left. Set `origin` at the bottom of the cutout, `scale` in book units per pixel, `x` for the position across the book and `stripHeight` for the curved support. The optional `wires` array adds fine lines across openings such as bridge cables. The `globe` subject uses the animated Earth in `src/globe.ts`. Check the changes in both themes, including Orbit view and a phone viewport.

### Change the pop-up sequence

The book lies in the horizontal XZ plane. Its spine runs along Z. Positive Y is up and positive Z is toward the reader. The binding function calculates the height at the base of each paper piece. A fold records a local rotation about its bottom edge and a short displacement for the supporting fold.

The `rise` value runs from 0 to 1 after the front cover clears the spread. The lower the first timing value in a `hinge` call, the earlier the piece starts to lift. Adjust the second timing value to change when it reaches its upright position. The same values run in reverse as a chapter closes. Keep full-size portraits rigid and check their path in the middle of the opening as well as at rest.

The paper surfaces, cut edges, curved sheet and shadows use Three.js geometry. The mechanics are choreographed and do not simulate paper stiffness or automatically resolve collisions. Use the camera controls to check for overlap when changing an image or an anchor.

### Make a chapter

1. Duplicate the data shape of an existing shared chapter in `content/site.json` and give it a unique ID. Include a short heading with two or three lines separated by `\n`, a concise lead and a photo key.
2. Add its ID to `order` in `content/book.json`. Keep Home first. Set `portrait` and `subject` using the table above. Add one to four cards under `chapters` using the entry format below. Each card contains a two-line caption, a destination ID, an image key and an SVG icon key.
3. Use a chapter ID to turn the page or an article ID to open the reader. Place additional WebP or outline SVG files in `assets`. Use the file name without the extension for the key. The SVG loader accepts untransformed Tabler-style paths in a 24 × 24 view box.
4. Add the new ID to `chapters` in `content/editorial.json`. Set `title`, `accent`, `photo` and `sections`. Use an empty array for a chapter with just an introduction.
5. Rebuild and check that titles fit and every control opens the intended destination. Check mobile navigation spacing when adding a chapter.

```json
["Public\nHealth", "registry", "laptop", "medical-cross"]
```

Generic photo mounts crop their images automatically. The type generator expects Inter Italic with a weight axis. To substitute a display face, check the font license, glyph coverage and metrics, then update the font in `assets` and build tooling.

### Architecture and future integration

The chapter data is separate from the view. `content.ts` adapts the site snapshot and book settings into chapter objects. The pure function `sample(frame)` in `motion.ts` calculates folds, camera distance and leaf progress independently of the DOM or Three.js. The renderer consumes that state. Native buttons are positioned from projected 3D locations, and the reader uses the same chapter records. The renderer stops drawing when motion settles, except while a rotating deck or the Travel globe is moving.

The camera fits the projected page corners and high points of the scenery in the viewport. Orbit mode temporarily disables the clickable 3D labels to prevent accidental navigation while looking around. Chapter selection resets the camera.

Both editions use the same content snapshot and reader. The hosting build serves the code, fonts, illustrations and public PDF as separate files. The offline build embeds them. Neither build connects to a live CMS.

## Verify

```sh
npx playwright install chromium
npm test
```

Set `CHROMIUM` to use an existing Chromium executable. The theme tests check both palettes on every chapter at five widths, saved preferences after reloading and reopening, blocked storage, keyboard switching, touch input and scroll position. The offline tests also cover orbit drag and reset, emulated touch gestures, the opening, Home and About actions, reading and closing articles, keyboard and drag turns, cancelled gestures, direct entry, browser history, all chapter links, postcard captions and navigation, menu navigation, notebook articles, resource link targets, a phone viewport, reduced motion, the WebGL fallback, scrolling to the reading section, project and feature links, the footer, and returning to the top.

To export a 1280 × 720 demonstration from the current build, put FFmpeg on the path and run `npm run capture`. The output is `dist/demo.mp4`. It uses deterministic frame sampling through the local `?capture` URL. Playback speed is independent of the speed of the capture machine. Use `npm run tour` to record both themes in `dist/tour.mp4`. The recording toggles the header switch as it scrolls from the open book through the introduction, projects, personal stories and footer.

## Credits

The [golf photograph](https://images.unsplash.com/photo-1587174486073-ae5e5cff23aa) is used under the [Unsplash License](https://unsplash.com/license).

Portfolio copy, original references and concept images are drawn from the existing Beyond the Work project. The seven hero designs use Jon-Michael’s supplied likeness. The portraits, adventure scenes, destination artwork and chapter illustrations include AI-generated imagery. Dish examples and tasting notes are editorial drafts. The project illustrations do not depict actual client sites, products or patient information. The Earth textures were adapted from [Solar System Scope](https://www.solarsystemscope.com/textures/) via Three.js under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See `licenses/earth.txt` for details. The book’s topographic patterns, materials and paper geometry are generated in the renderer. The background in the reading section uses the topography pattern by Steve Schoger from [Hero Patterns](https://heropatterns.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Three.js and the Tabler icons use the MIT license. Manrope and Inter use the SIL Open Font License. See `licenses`. These notices are also embedded in the downloadable HTML.

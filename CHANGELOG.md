# Changelog — Fantasy Globe

Every GitHub release explains what changed in that update. Release tags match `manifest.json` and ship `main.js`, `manifest.json`, and `styles.css`.

**Map resources credit (applies to every release):** all planet maps, climate/geology/food layers, colour ramps, hillshades, and heightmaps shown by the plugin come from **[World Orogen](https://orogen.studio/)** (World Orogen Studio, by Robert Aguilar, GPL-3.0; free to use including commercially, credit appreciated). See [From planet to globe](./docs/PLANET-TO-GLOBE.md) for the full creation → download → upload workflow.

Binary GitHub releases exist for every version in `versions.json`. Versions `0.2.0`–`0.8.0`, `0.10.0`, and `0.11.0` are documented from release notes only (original build files were not retained) and their changes ship cumulatively in later builds.

## 0.18.0 — 2026-12-31

- More menu in the top bar (Map key, Timeline, Pin labels, Flat map, Reset view, Help and shortcuts, Settings) with better mobile layout.
- Flat map: removed redundant "Back to globe" button/viewing-only hint; use Flat map entry in More or Escape.
- Disputed/overlap lines: quieter dashed styling and lighter hatching.
- Territory names: fade in/out with zoom (including overlap/zone/glow names), sized to fit territory shape, long names may wrap.

## 0.17.0 — Flat map, world check and split source

Update 8.

- **Flat map:** the map button in the top bar shows the whole world flat, with the base map or Map look, overlays, borders, roads and places that follow the timeline year. Drag, scroll or pinch, and tap a place to open it. It is view-only.
- **Flat map export** (PNG) in the Export dialog.
- **Check my world** (World panel or command): finds names mentioned without a link (with a "Link it" button), links to notes that do not exist, dates that clash, lonely notes and duplicate names. "Ignore" hides an item for good. Nothing changes unless you press a button.
- **Source split:** a separate zip splits the plugin into one file per module with a build script.
- Known gaps: the flat map does not show disputed or merged border details, and Check my world reads `born` from the Codex, not `start_year`.

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` is the current archive stylesheet.

## 0.16.0 — Export and sharing

Update 7.

- **Export dialog** (World, Export, or the command "Export and share"). Files go to an Exports folder in the world.
- **Book:** Word (.docx), e-book (.epub) or PDF in manuscript style, with chapter headings and scene breaks. Comments in notes are left out.
- **Map:** the current globe view as a PNG or PDF, at screen size or twice that, with or without names.
- **Read-only atlas:** one web page with the map, places, regions, Codex entries, relationships and timeline, plus search. It works on a phone and needs no internet.
- **Spoiler flags:** tick "Spoiler: keep out of shared atlas" on a Codex entry, place or region. Flagged items stay out unless you include spoilers. The atlas can also stop at a chosen year.
- The PDF manuscript uses Courier with plain Latin characters. Use Word or e-book for other scripts.

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` reconstructed by prefix-cutting the stylesheet at this version's end (per archive notes).

## 0.15.0 — Book writing

Update 6.

- **Books and series** in the Story tab, with New book and Edit book. Renaming updates the scenes. Every view, word count and Compile follows the chosen book.
- Scene details gain **Chapter**, **Book** and **Plot threads**.
- **Views:** List, Corkboard (cards with summaries, drag to reorder on desktop), Outline (grouped by chapter or act) and Threads (one row per thread, one dot per scene, flags threads that appear once or look dropped).
- **Daily word goal and streak:** tap the "words today" line to set a goal. Deleting words later does not remove the day's credit.
- **Drafts:** save a snapshot of a scene, see its snapshots and restore one (two taps, and your current text is saved first). "Snapshot all drafts" saves every scene that changed. Snapshots live in `Story/Snapshots`.
- Compile writes one file per book, with chapter or act headings.

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` reconstructed by prefix-cutting the stylesheet at this version's end (per archive notes).

## 0.14.0 — Calendars and changing things

Update 5.

- **Custom calendar** (World, Calendar): months with their lengths, weekday names, moons with cycle lengths, named ages, and your own words for years after and before year 0. Years then show your way everywhere, for example "111 Age of Embers", and can be typed that way too. Two presets are included.
- **Date check:** pick a month and day and see the weekday, the day of the year and each moon's phase for the timeline year.
- **Borders over time:** each region has From and Until years. "Borders change in <year>" ends the old shape the year before and starts a copy from that year for you to redraw.
- **Codex by year:** "Only this year" shows only the entries that exist at the timeline year.
- Every year has the same length (no leap years), and events still have a year only.

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` reconstructed by prefix-cutting the stylesheet at this version's end (per archive notes).

## 0.13.0 — Codex

Update 4.

- New **Codex** tab for characters, factions, species, religions, items and languages. Search, filter by kind and open any entry in place.
- Each kind has its own fields (for example a character's role, species, faction, home and birth and death years). Edits write to the note's properties. Fields that point to a place or another entry are saved as links, so they survive renames.
- New entries need only a name, and get a template with headings for that kind.
- **Relationships** ("ally of", "enemy of", "serves" or your own wording), with the reverse shown on the other entry and a list of notes that mention the entry.
- **Who lives here:** a place or region lists the entries based there, and characters reached through their faction.
- **Adopt my notes:** pick a kind for each existing note (guessed from folder, tags and name). Optionally move them into the Codex folders. Links keep working.
- Notes already marked `wb_kind: character` appear automatically.
- Commands: Open the Codex, New Codex entry, Adopt notes into the Codex.
- The desktop side panel is wider so all tabs fit.

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` reconstructed by prefix-cutting the stylesheet at this version's end (per archive notes).

## 0.12.0 — Interface and accessibility

Update 3.

- **Keyboard:** arrow keys move the globe (right pans east), `+` and `-` zoom, `0` resets, `?` opens help, Escape stops the active tool or closes the panel, Ctrl or Cmd+Z undoes and Shift+Ctrl+Z or Ctrl+Y redoes. Keys are ignored while typing in a field.
- **Help:** a help button in the top bar opens a sheet on moving around, drawing, places and travel, and safety.
- **What's new card:** shown at the top of the World panel until you tap "Got it".
- **Empty state:** the Edit tab explains what to do when nothing is drawn yet.
- **Screen readers:** the panel, tabs and tool buttons have roles and labels, and the status and error messages are announced.
- **Reduced motion:** camera moves are instant if the device asks for reduced motion.
- **Labels:** road labels and the smallest place labels are larger on narrow screens.
- **Setting name:** the interface theme is now called "Maps-style interface (experimental)".

- **Compatibility & packaging**: `main.js` is the exact archive bundle; published with `minAppVersion` `1.7.2` for `Workspace.revealLeaf` (archive manifest listed `1.5.0`). `styles.css` reconstructed by prefix-cutting the stylesheet at this version's end (per archive notes).

## 0.11.0 — Robustness and speed (notes only)

Update 2. Documented from the author's release notes. The original build files were not retained, so **no separate GitHub binary release is published for `0.11.0`** — its changes are included cumulatively in `0.12.0` and later.

- **Map look:** the road-map style is built at up to 2048 px using compact masks, so it is quicker and lighter on phones.
- **Water in Map look:** choose Blue water or My colour, pick the colour straight from the map, and set the tolerance.
- **Relief fix:** leaving Map look restored the wrong relief strength. It now returns to the original.
- **Merged borders:** the matching distance now scales with region size, so small regions merge correctly. Tight, Normal and Wide settings are available.
- **Labels:** colliding region names are first tightened, and only hidden if they still collide.
- **Layout by pane width:** the phone layout is chosen from the width of the plugin pane, not the window. A narrow pane in a wide window now gets the phone layout, and widening it restores the desktop layout.
- **Fix:** the phone dock's Undo button was being taken over by the new world Undo.
- **Measured:** 200 borders refresh in about 52 ms in the test page.

## 0.10.0 — Data safety (notes only)

Update 1 of the 8-step roadmap. Documented from the author's release notes. The original build files were not retained, so **no separate GitHub binary release is published for `0.10.0`** — its changes are included cumulatively in `0.12.0` and later.

- **Backups:** the world file is copied to a backups folder before it is overwritten. Automatic copies are made at most every 5 minutes (and always on the first save of a session). Separate copies are kept for conflicts, unreadable files and restores. The newest 25 automatic and 15 of each other kind are kept.
- **Restore:** Edit, then Backups, lists the copies. Restoring needs two taps and saves your current state first.
- **Conflicts:** if the file was changed by another device or program, a conflict backup is saved and a notice appears. If another device changed it and nothing is unsaved, the world reloads.
- **Unreadable file:** a damaged world file is copied aside, left untouched, and the plugin starts empty with a warning.
- **Saving:** rapid edits are combined into one write. A failed write retries up to 5 times and shows an error banner. Pending changes are written when the view closes.
- **Undo and redo:** every change to the world can be undone (60 steps). Deleting something shows "Deleted X. Undo". Undo, Redo and Backups buttons sit at the top of the Edit tab, with commands for each.
- **Renames and deletes:** renaming a note updates the regions, events and relations that name it. Deleting a note linked to a region warns you.

## 0.9.0 — 2026-12-27

Drawing on a phone no longer fights the panel for space. No files are included for this version.

- Picking a drawing tool folds the panel into one row of controls (a dock) so the whole map is free.
- The panel closes by itself when a tool ends.
- The sheet handle cycles through normal, tall and peek sizes.

_Binary release `0.9.0` is published on GitHub; earlier auto-generated notes from the vault mirror:_

- **Border editing tools**: `Merge shared borders` / `Merge shared edges` / `Merge with neighbours` (with `Every region draws its own full outline.` / `Keep both lines`), `Mark disputed stretch` (start/end tap flow), and `Erase` / `Tap a broken stretch to fix it`.
- **Drawing & placement UX**: clearer prompts and controls (`Tap the map to drop points`, `Draw road`, `Drag a dot to move it`, `Point selected`, `Cancel start`, `Stop drawing`, `Resize panel`, `Options`).
- **Bundle/style delta vs `0.7.3`**: `main.js` +19,207 bytes, `styles.css` +2,220 bytes; no removed UI labels detected.
- **Manifest**: `version` `0.7.3` → `0.9.0`; published with `minAppVersion: 1.7.2` for `Workspace.revealLeaf`.

## 0.2.0-0.8.0 — Brain dump, story, regions, looks and roads (grouped, notes only)

These versions were delivered one after another during the first stage of work. The individual files were not kept, so they are described together, in the order they were built. **No separate binary releases are published for these versions**; their work is represented in later builds (`0.3.3`, `0.7.x`, `0.9.0`).

**Capture and notes**
- Brain dump v2: quick capture with kind chips, bulk sort of the inbox, voice dictation, and dropdowns for Place and Plot that link to existing notes.
- Import and organize: bring in existing notes and sort them into the world folders, with undo.
- Pins and regions can be linked to notes. Brain dump choices are remembered after edits.
- A collapsible top bar and compact tabs.

**Story**
- Story tab: scenes, structure templates (three-act, hero's journey, story circle, kishotenketsu), writing goal, and Compile to a manuscript note.

**Regions and borders**
- Region hierarchy and special regions (co-rule, shared, neutral ground, demilitarized zone, disputed, conflict).
- Organic borders that follow coasts, a Hug map mode that also follows existing borders, and a Reshape tool.
- Merged shared borders: where two regions touch, one line is drawn. Disputed stretches can be marked and drawn broken.

**Map looks and movement**
- Satellite, political and flat Map look (land, water, roads, borders only).
- Google-Maps-style panning and zooming, label declutter, and names with a soft halo instead of boxes.
- Smooth fading as you zoom, so roads and places ease in.

**Places, roads and directions**
- Place sizes (capital, city, town, village, hamlet) that appear as you zoom in.
- Roads, rivers and paths drawn from routes, and A to B directions along them.

## 0.7.3 — 2026-12-26

- **No functional code changes from `0.7.1`.** `main.js` and `styles.css` are byte-for-byte identical; this release is a version-number alignment with the installed Obsidian plugin (`0.7.3`).
- `manifest.json` declares `minAppVersion: 1.7.2` so the bundle's `Workspace.revealLeaf` call passes Obsidian community automated review.
- Automated community review: **Completed**, zero errors (warnings/recommendations only); `fantasy-globe` listed in `obsidianmd/obsidian-releases/community-plugins.json`.

## 0.7.1 — 2026-12-26

Major feature release mirrored from the installed Obsidian plugin (`main.js` 1,527,451 bytes, `styles.css` 73,670 bytes). Changes relative to `0.3.5`:

- **Brain dump & import/organize**: capture loose thoughts, sort inbox one-by-one or in bulk (`Import & organize existing notes`, `Load .md / .txt`, `Paragraph = 1 note`, `Sort inbox`, `Undo last organize`, `Undo last import & organize`, `Worldbuilding triage` with Kind/Status assignment).
- **Story & scene planning**: Story Circle, Hero's Journey, Three Acts, Save the Cat, and plot-point prompts; `Scene details`, `POV`, `When (year)`, `Where (a pin on the map)`, `Compile manuscript`, and `Walk the story`.
- **Map editing & borders**: `Reshape border`, terrain/coast/ridge snapping with `Soft` / `Strict` / `Hug map` controls, `Region names`, `Place names`, `Special regions`, conflict/disputed/co-rule zones, undo for organize/hierarchy/border tracing, and configurable `World size (planet radius, km)`.
- **Roads & navigation**: `Draw road / route` (replacing `Draw route`), road types (`Footpath`, `Road`, `Highway`, `River`, `Trade route`, `Migration`, `Invasion`, `Horse`, `On foot`, `Cart`), `Directions from here` / `Directions to here`, and `Fastest route along your roads`.
- **Map look & UI**: `Maps-style interface` / `Classic` themes, `Glow`, `Minimal, roads & water`, `Map details`, `zoom in/out`, `Search`, `Select all/none`, `Dictate` (with fallback notice when dictation is unavailable), and settlement size labels (`Hamlet`, `Village`, `Town`, `City`, `Capital`).
- **Compatibility**: `minAppVersion` bumped to `1.7.2` in the published release for `Workspace.revealLeaf`.

## 0.3.5 — 2026-12-26

- Removed the duplicate plugin-name settings heading that Obsidian's automated review rejected (`Avoid including the plugin name in settings headings`).
- Typed `processFrontMatter` callbacks (`Record<string, unknown>`) to remove unsafe-any warnings; removed unused imports and unused local variables; switched to `window.requestAnimationFrame`.
- Community review for `0.3.5`: **Completed**, zero errors, build reproduced `main.js` byte-for-byte.

## 0.3.4 — 2026-12-26

Fixed all blocking Obsidian community review errors:
- Replaced direct `.style.*` assignments with Obsidian's `setCssStyles` / `setCssProps` (`obsidianmd/no-static-styles-assignment`).
- Replaced raw `<h2>`/`<h3>` settings headings with `new Setting(containerEl).setName(...).setHeading()`.
- Removed `detachLeavesOfType` from `onunload`.
- Declared `minAppVersion: 1.7.2` for `Workspace.revealLeaf` (`obsidianmd/no-unsupported-api`).
- Replaced `document.createElement` with Obsidian's `createEl` / `createDiv` helpers and typed Three.js disposals.

## 0.3.3 — 2026-12-25

- Added brain-dump capture, import & organize workflow, and phone-friendly touch controls on top of the `0.1.0` feature set (map layers, routes/arcs, pins linked to notes, timeline).

## 0.1.0 — 2026-12-25

- Initial release: offline 3D fantasy world globe for Obsidian with map layers, pins linked to Markdown notes, routes/arcs, and a timeline.

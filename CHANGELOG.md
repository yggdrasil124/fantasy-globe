# Changelog — Fantasy Globe

Every GitHub release explains what changed in that update. Release tags match `manifest.json` and ship `main.js`, `manifest.json`, and `styles.css`.

**Map resources credit (applies to every release):** all planet maps, climate/geology/food layers, colour ramps, hillshades, and heightmaps shown by the plugin come from **[World Orogen](https://orogen.studio/)** (World Orogen Studio, by Robert Aguilar, GPL-3.0; free to use including commercially, credit appreciated). See [From planet to globe](./docs/PLANET-TO-GLOBE.md) for the full creation → download → upload workflow.

## 0.9.0 — 2026-12-27

- **Border editing tools**: `Merge shared borders` / `Merge shared edges` / `Merge with neighbours` (with `Every region draws its own full outline.` / `Keep both lines`), `Mark disputed stretch` (start/end tap flow), and `Erase` / `Tap a broken stretch to fix it`.
- **Drawing & placement UX**: clearer prompts and controls (`Tap the map to drop points`, `Draw road`, `Drag a dot to move it`, `Point selected`, `Cancel start`, `Stop drawing`, `Resize panel`, `Options`).
- **Bundle/style delta vs `0.7.3`**: `main.js` +19,207 bytes, `styles.css` +2,220 bytes; no removed UI labels detected.
- **Manifest**: `version` `0.7.3` → `0.9.0`; published with `minAppVersion: 1.7.2` for `Workspace.revealLeaf`.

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

# Fantasy Globe

Offline 3D fantasy world globe for **Obsidian**, with map layers, a timeline, and pins linked to Markdown notes.

## Purpose

Fantasy Globe gives worldbuilders a spatial, visual way to work inside Obsidian. Instead of keeping maps, places, routes, and eras scattered across notes, you can view your world on an interactive 3D globe, attach pins to Markdown notes, draw borders/routes/arcs, capture worldbuilding ideas, and scrub a timeline — all offline, with your vault as the source of truth. Designed for desktop and phone (touch-friendly controls).

## Map resources & credit

**The planet map resources displayed by Fantasy Globe come from [World Orogen](https://orogen.studio/) (World Orogen Studio, by Robert Aguilar, GPL-3.0)** — the equirectangular colour maps, satellite composites, climate/geology/food layers, hillshades, and 16-bit heightmaps are generated and exported by the website's [Evolution](https://orogen.studio/evolution), Generate, and Import tools. Fantasy Globe does not synthesize the maps; it renders Orogen's exported PNG files as textures on a 3D globe inside Obsidian and adds pins, borders, routes, timeline, and note workflows on top. World Orogen's licence allows using the maps however you like, including commercially, and appreciates credit. The author's example world is [Orogen Evolution — 500 Myr](https://orogen.studio/evolution?seed=247437303&cont=30&len=1200&end=none&sim=80000&terrain=640000).

For the complete workflow — creating a planet on `orogen.studio`, exporting and downloading its map files, and uploading them into the plugin — see **[From planet to globe](./docs/PLANET-TO-GLOBE.md)**.

## Screenshots

![Fantasy Globe - globe view](./assets/screenshot-1.png)

![Fantasy Globe - pins and layers](./assets/screenshot-2.png)

## Features

- **3D globe & maps**: Three.js globe inside Obsidian (desktop and phone); base maps and overlays from World Orogen exports; satellite, political, and flat "Map look" styles; climate/geology/food layers, hillshades, and heightmaps; borders, routes, and arc overlays.
- **Borders & regions**: region hierarchy and special regions (co-rule, shared, neutral, demilitarized, disputed, conflict); organic coast/border snapping with Soft/Strict/Hug map modes; reshape and merge shared borders; mark disputed stretches; borders that change over time (From/Until years).
- **Places & travel**: pins linked to Markdown notes (with latitude/longitude in properties), place sizes from hamlet to capital, roads/rivers/paths/trade routes, and A-to-B directions along your roads.
- **Codex**: dedicated tab for characters, factions, species, religions, items, and languages with kind-specific fields stored in note properties, relationships with reverse links, backlinks, "Who lives here", "Adopt my notes" import for existing notes, and timeline-year filtering.
- **Story & book writing**: scenes and structure templates (Story Circle, Hero's Journey, Three Acts, Save the Cat, Kishōtenketsu), books and series, chapter/book/plot-thread fields, List/Corkboard/Outline/Threads views, daily word goals and streaks, scene draft snapshots (`Story/Snapshots`), and per-book manuscript compile.
- **Custom calendars**: custom month lengths, weekday names, moon cycles/phases, named ages, and era names; date check for weekday and moon phases.
- **Timeline & history**: timeline with events, year slider, legend support, and "Only this year" filtering.
- **Capture & organize**: brain-dump capture with kind chips and voice dictation, import & organize existing notes with undo, and phone-friendly drawing dock and touch controls.
- **Data safety & checks**: automatic backups (25 rolling + conflict/restore copies), two-tap restore, external-change conflict handling and retries, 60-step undo/redo, note rename/delete propagation, and **Check my world** (unlinked names, broken links, clashing dates, lonely notes, duplicate names).
- **Export & sharing**: manuscript export to Word (`.docx`), EPUB, or PDF; globe or flat-map PNG/PDF export; offline single-page read-only HTML atlas with search, spoiler flags, and year cutoff.
- **Flat map view**: view-only 2D whole-world map with pan/zoom/pinch, timeline-aware overlays, and tap-to-open places, plus PNG export.
- **Accessibility & keyboard**: screen-reader roles/labels and live status announcements, reduced-motion support, help sheet, and full keyboard navigation.

## Keyboard shortcuts (globe view)

Ignored while typing in a text field.

| Key | Action |
|---|---|
| Arrow keys | Pan/move the globe (right pans east) |
| `+` / `-` | Zoom in / out |
| `0` | Reset view |
| `?` | Open help sheet |
| `Esc` | Stop active tool or close panel |
| `Ctrl`/`Cmd` + `Z` | Undo |
| `Shift` + `Ctrl`/`Cmd` + `Z` or `Ctrl` + `Y` | Redo |

## Known limitations

- **Flat map (0.17.0)** is view-only and does not show disputed or merged border details.
- **Check my world (0.17.0)** reads `born` from the Codex, not `start_year`.
- **PDF manuscript export (0.16.0)** uses Courier with plain Latin characters; use Word (`.docx`) or EPUB for other scripts.
- **Testing status of 0.12.0–0.17.0**: per the author's archive notes, these builds were tested in a simulated Obsidian page, not yet in real Obsidian or on a phone. Report issues on GitHub.
- **Map source**: planet maps are not synthesized by the plugin; they come from World Orogen exports (see Map resources & credit).

## Requirements

- Obsidian 1.7.2+
- Node.js (for building from source)

## Install

### From Obsidian Community Plugins

Settings → Community plugins → Browse → search **Fantasy Globe** → Install → Enable. Listing: [community.obsidian.md/plugins/fantasy-globe](https://community.obsidian.md/plugins/fantasy-globe).

### From GitHub release (manual)

1. Download `main.js`, `manifest.json`, `styles.css` from the latest GitHub Release.
2. Put them in `<your-vault>/.obsidian/plugins/fantasy-globe/`.
3. Reload Obsidian and enable **Fantasy Globe**.

### From source (manual / origin)

```bash
git clone https://github.com/yggdrasil124/fantasy-globe.git
cd fantasy-globe
npm install
npm run build
```

Copy `main.js`, `manifest.json`, and `styles.css` into `<your-vault>/.obsidian/plugins/fantasy-globe/` (or run `OBSIDIAN_VAULT="/path/to/vault" node deploy.mjs`), then enable the plugin.

> **Note on `src/`:** release tags ship the author's prebuilt plugin bundles mirrored into `main.js` (gitignored in git, attached to each release). The TypeScript tree in `src/` covers an earlier stage of the plugin core and may lag behind the latest binary releases — download release assets if you want the exact published build.

### From GitHub with BRAT

1. Install the **BRAT** community plugin.
2. Add beta plugin: `yggdrasil124/fantasy-globe`.
3. Enable **Fantasy Globe** in Community plugins.

## Releases / versions

Each GitHub release tag matches the `version` in `manifest.json` (no leading `v`) and ships `main.js`, `manifest.json`, and `styles.css`, with a written explanation of what changed in that update. Obsidian Community Plugins and BRAT install from these releases.

- `0.17.0` (current) — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.17.0
- `0.16.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.16.0
- `0.15.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.15.0
- `0.14.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.14.0
- `0.13.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.13.0
- `0.12.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.12.0
- `0.9.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.9.0
- `0.7.3` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.7.3
- `0.7.1` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.7.1
- `0.3.5` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.5
- `0.3.4` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.4
- `0.3.3` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.3
- `0.1.0` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.1.0

Versions `0.2.0`–`0.8.0`, `0.10.0`, and `0.11.0` have no separate binary releases (their original build files were not retained); their changes are documented in [CHANGELOG.md](./CHANGELOG.md) and included in later builds.

Full per-version changelog: [CHANGELOG.md](./CHANGELOG.md). `versions.json` maps each downloadable release version to its minimum Obsidian version.

## Development

```bash
npm run dev          # esbuild watch
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production bundle
```

## Project layout

- `manifest.json` — plugin manifest for the current published release (`version`, `minAppVersion`)
- `versions.json` — map of published release versions to minimum Obsidian versions (used by Obsidian updater)
- `styles.css` — stylesheet mirrored from the current published release
- `src/` — TypeScript sources of the earlier plugin core (see note under "From source")
- `docs/PLANET-TO-GLOBE.md` — guide to creating a planet in World Orogen, exporting maps, and loading them into the plugin
- `assets/` — screenshots used in this README
- `CHANGELOG.md` — full per-version changelog, including notes-only versions
- `deploy.mjs` / `esbuild.config.mjs` — local build and vault-deploy helpers

Prebuilt release bundles (`main.js`) are attached to each GitHub Release rather than committed to git.

## License

MIT — see [LICENSE](LICENSE).

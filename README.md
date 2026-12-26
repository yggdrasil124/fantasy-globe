# Fantasy Globe

Offline 3D fantasy world globe for **Obsidian**, with map layers, a timeline, and pins linked to Markdown notes.

## Purpose

Fantasy Globe gives worldbuilders a spatial, visual way to work inside Obsidian. Instead of keeping maps, places, routes, and eras scattered across notes, you can view your world on an interactive 3D globe, attach pins to Markdown notes, draw borders/routes/arcs, capture worldbuilding ideas, and scrub a timeline — all offline, with your vault as the source of truth. Designed for desktop and phone (touch-friendly controls).

## Screenshots

![Fantasy Globe - globe view](./assets/screenshot-1.png)

![Fantasy Globe - pins and layers](./assets/screenshot-2.png)

## Features

- Three.js 3D globe rendered inside Obsidian (desktop and mobile)
- Texture/asset configuration, border and route layers, arc overlays
- Pins linked to Markdown notes, pin manager/editor modals
- Brain-dump capture, import & organize workflow for sporadic worldbuilding
- Phone-friendly controls
- Timeline and legend support
- Settings tab integrated with Obsidian

## Requirements

- Obsidian 1.7.2+
- Node.js (for building from source)

## Install

### From Obsidian Community Plugins (submission in progress)

Submit/approve at [community.obsidian.md](https://community.obsidian.md). Once listed: Settings → Community plugins → Browse → search **Fantasy Globe** → Install → Enable.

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

### From GitHub with BRAT

1. Install the **BRAT** community plugin.
2. Add beta plugin: `yggdrasil124/fantasy-globe`.
3. Enable **Fantasy Globe** in Community plugins.

## Releases / versions

Each GitHub release tag matches the `version` in `manifest.json` and ships `main.js`, `manifest.json`, and `styles.css`:
- `0.3.5` (current) — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.5
- `0.3.4` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.4
- `0.3.3` — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.3.3
- `0.1.0` (initial) — https://github.com/yggdrasil124/fantasy-globe/releases/tag/0.1.0

`versions.json` maps plugin versions to minimum Obsidian versions.

## Development

```bash
npm run dev          # esbuild watch
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + production bundle
```

## Project layout

- `src/` — TypeScript sources (globe view, layers, pins, timeline, settings, modals)
- `main.js` — built plugin bundle
- `manifest.json` — Obsidian plugin manifest
- `styles.css` — plugin UI styles
- `versions.json` — version compatibility map
- `assets/` — screenshots
- `esbuild.config.mjs`, `deploy.mjs` — build/deploy tooling

## License

MIT — see [LICENSE](LICENSE).

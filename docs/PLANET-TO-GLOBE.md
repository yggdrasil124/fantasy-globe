# From planet to globe: World Orogen → Fantasy Globe

## Where the map resources come from

**All planet maps, climate/geology/food layers, colour ramps, hillshades, and heightmaps used by Fantasy Globe are created by [World Orogen](https://orogen.studio/) (World Orogen Studio, by Robert Aguilar, GPL-3.0).** The Orogen project's own words: *"The maps you make are yours to use however you like, commercially too; credit is always appreciated."*

Fantasy Globe does **not** generate planet maps itself. It is an Obsidian viewer and worldbuilding workspace that loads the equirectangular PNG files exported by World Orogen and wraps them onto a 3D sphere, then adds pins, borders, routes, timeline, and notes on top. The plugin's built-in starter maps are only placeholders until you replace them with an Orogen export.

The example world in this repository and in the author's vault is **"Orogen Evolution — 500 Myr"**, exported from:

`https://orogen.studio/evolution?seed=247437303&cont=30&len=1200&end=none&sim=80000&terrain=640000`

---

## Step 1 — Create the planet on World Orogen

1. Open **https://orogen.studio/** and choose **Evolution** (tectonic simulation, desktop recommended). Use **Generate** for a quick planet from sliders, or **Import** to bring your own drawn map; this guide uses Evolution because it produces the full layer set.
2. Click **New world** → **World** and set:
   - **Seed**: any number up to `2147483645`, or any word/phrase (same input rebuilds the same planet). Example: `247437303`.
   - **Starting continent size**: `30%` in the example.
   - **History length**: `1200 Myr`.
   - **End as**: `none`.
   - **Temperature / Precipitation**: `±0` (Earth-like); shift these for icehouse/hothouse or drier/wetter worlds.
   - **Quality → Custom**: **Plates** `80K cells · 86 km`, **Terrain detail** `640K cells · 30 km` (the example settings; higher detail takes longer).
3. Click **Build this world**. The tectonic history simulates in the background; watch or scrub the timeline at 5–50 Myr/s.
4. Drag the timeline to a moment you like (example: **500 Myr**). Scrubbing gives a quick preview.
5. Click **Add detail** and pick the detail resolution (`2.5M cells · 15 km` in the example). This sculpts rivers, lakes, glaciers, fjords, sand seas, and its own climate, Satellite, Geology, and Food views. **Only one moment is kept in detail at a time** — adding detail to another moment replaces the current detailed export.
6. Inspect the tabs above the planet: **Terrain**, **Satellite** (Clouds / Hillshade toggles), **Climate** (Köppen, temperature, precipitation, pressure, wind, currents, upwelling, ice, and more under *More…*), **Geology** (rocks, deposits, age maps), **Food** (beta), **Heightmap**, and **Plates**. Turn **Hillshade** off if you want flat colour maps.
7. Save the project file: open **Export → Save planet** to download a `.orogen` file (e.g. `orogen-247437303-500Myr.orogen`). It contains the entire history and the detailed moment; reload it later with **Load planet…** or by dragging the file onto the page. Keep this file — it is your editable source.

## Step 2 — Download the map files

1. In **Export**, choose:
   - **Projection**: Equirectangular (`2:1`, straight grid lines; centre longitude `0°`). Fantasy Globe requires an equirectangular 2:1 map, so left and right edges wrap seamlessly.
   - **Width**: up to `16384 px`. The example export is `8192 × 4096`; the layer stack actually loaded into the plugin is `4096 × 2048` (60 layers × ~8–11 MB each, ~500 MB total) for smooth performance on desktop and phone.
   - **Hillshade**: on for colour maps; heightmaps are always unshaded greyscale.
   - Select the views you want: Colour map, Satellite (year / January / July, with and without clouds), Clouds, Köppen, Rivers & lakes, Heightmap (with and without sea floor), Land mask, Hillshade, Climate layers (temperature, precipitation, pressure, wind, currents, upwelling, ice, rain shadow, derived indices), Geology (rocks, deposits, age maps), Food (farmland, staple, lifestyle, people, soil, season).
2. Click **Export maps** to download the ZIP (example: `orogen-evolution-247437303-500Myr-export.zip`, 192 files, ~1.9 GB). Keep the included `README.txt`: it documents every file, its encoding, the colour ramps, and the class indexes.
3. Extract the ZIP into a working folder. File names follow `orogen-evolution-<seed>-<age>Myr-<layer>.png`, plus `...-<layer>-data.png` for 16-bit greyscale data maps.

**Which files matter for the globe**

| Purpose | Orogen file suffix | Plugin file name |
| --- | --- | --- |
| Default surface | `-colormap.png` | `colormap.png` |
| Satellite views | `-satellite-year/jan/jul.png`, `-satelliteClouds-year/jan/jul.png` | `satellite-year.png`, `satelliteClouds-jan.png`, … |
| Climate / geology / food | `-koppen.png`, `-temperature-*.png`, `-precip-*.png`, `-rocks.png`, `-farmLand.png`, … | `koppen.png`, `temperature-year.png`, `precip-jan.png`, `rocks.png`, `farmLand.png`, … |
| Transparent overlays | `-clouds-*.png`, `-rivers.png` | `clouds-year.png`, `rivers.png` |
| Elevation (required for bump/relief) | `-landheightmap.png` (land only) or `-heightmap.png` (with sea floor) | `landheightmap.png` |
| Land/sea boundary | `-landmask.png`, `-hillshade.png` | `landmask.png`, `hillshade.png` |

`-data.png` files are raw 16-bit greyscale measurements (e.g. °C, mm/month, hPa) for external analysis; Fantasy Globe renders the colour PNGs, so you can skip `-data.png` files for the plugin.

## Step 3 — Create a world in Fantasy Globe

1. In Obsidian: **Settings → Community plugins → Fantasy Globe → Gear (Configure)**.
2. Set **World root** (default `Fantasy Globe`), **Assets subfolder** (default `assets`), and **Worldbuilding subfolder** (default `worldbuilding`) if you want a different layout.
3. Click **Create world** and enter a name, e.g. `Orogen Evolution — 500 Myr`.
4. The plugin creates:
   ```text
   <Vault>/Fantasy Globe/Orogen Evolution — 500 Myr/
     assets/
       world.json          # layer stack, heightmap, timeline
       satellite.png       # placeholder starter maps
       climate.png
       geology.png
       agriculture.png
       rivers.png
       landheightmap.png
     worldbuilding/        # your notes for this world
   ```
   It also sets `activeWorld` to that name, so the globe opens this world automatically.
5. If you are using the legacy layout already present in the author's vault (`activeWorld` left blank), the same files live directly in `<Vault>/Fantasy Globe/_globe_assets/` and the plugin reads `world.json` from there.

## Step 4 — Upload (copy) the downloaded planet files into the plugin

1. Strip the long export prefix from the PNG names you want, keeping only the suffix (e.g. `orogen-evolution-247437303-500Myr-colormap.png` → `colormap.png`).
2. Copy those PNGs into the world's assets folder, ideally in an `orogen/` subfolder to keep them separate from your own notes and custom maps:
   ```text
   <Vault>/Fantasy Globe/Orogen Evolution — 500 Myr/assets/orogen/
     colormap.png
     satellite-year.png
     satellite-jan.png
     satellite-jul.png
     satelliteClouds-year.png
     clouds-year.png
     koppen.png
     temperature-year.png
     ...
     rivers.png
     landheightmap.png
   ```
   In the author's vault this folder is `Fantasy Globe/_globe_assets/orogen/` (69 PNGs: 60 linked layers + 8 high-resolution masters + the source-map note).
3. Replace or delete the placeholder `satellite.png`, `climate.png`, `geology.png`, `agriculture.png`, `rivers.png`, and `landheightmap.png` in `assets/` if you no longer need them, so the plugin cannot accidentally load a placeholder as your base map.
4. Edit `assets/world.json` so every `file` path points at the PNG you copied. Paths are **relative to `assets/`** (forward slashes, no leading slash):

   ```json
   {
     "name": "Orogen Evolution — 500 Myr",
     "heightmap": { "file": "orogen/landheightmap.png" },
     "timeline": { "min": -3000, "max": 3000, "start": 0 },
     "pinTag": "world-pin",
     "layers": [
       {
         "id": "terrain",
         "label": "Terrain colour",
         "file": "orogen/colormap.png",
         "kind": "base",
         "group": "terrain",
         "groupLabel": "Terrain",
         "defaultVisible": true
       },
       {
         "id": "satellite-year",
         "label": "Year",
         "file": "orogen/satellite-year.png",
         "kind": "base",
         "group": "satellite",
         "groupLabel": "Satellite",
         "series": "satellite",
         "seriesLabel": "Satellite",
         "season": "year",
         "defaultVisible": false
       },
       {
         "id": "clouds-year",
         "label": "Clouds (year)",
         "file": "orogen/clouds-year.png",
         "kind": "overlay",
         "defaultVisible": true,
         "opacity": 0.55
       }
     ]
   }
   ```

   Field rules:
   - At least one layer must have `"kind": "base"`; the first visible base is the default globe surface.
   - `"kind": "overlay"` layers draw transparently over the active base (`clouds-*` and `rivers.png` are RGBA).
   - `group` / `groupLabel` put base maps into top-level tabs (Terrain, Satellite, Climate, Geology, Food, Heightmap).
   - `series` / `seriesLabel` / `season` (`"year"`, `"jan"`, `"jul"`) group seasonal variants into one row with season buttons.
   - `heightmap.file` drives the 3D relief/bump; use `orogen/landheightmap.png` for above-sea-level land elevation.
   - `timeline` sets the year range of the globe's timeline scrubber; `pinTag` is the frontmatter tag used to link pins to notes.
5. Save `world.json` (valid JSON, UTF-8, no trailing commas). Obsidian picks up files added to the vault automatically; if the view does not refresh, run **Fantasy Globe: Open globe** again or toggle the view.

## Step 5 — Verify and build on your world

1. Open the globe with the ribbon icon **Open Fantasy Globe** or the command **Fantasy Globe: Open globe**. You should see your Orogen terrain map on a 3D sphere with relief; switch base maps under the Layers/Map controls and toggle overlays such as clouds and rivers.
2. Add pins and link them to Markdown notes, draw borders/routes, and use the brain-dump capture & organize workflow for worldbuilding. Borders, pins, and regions are stored in `globe-data.json` (next to `world.json` in legacy layouts; in the world layout the plugin uses `assets/globe-data.json`).
3. Keep the `.orogen` source file and the export ZIP outside the vault (e.g. `~/Downloads` or `~/Worlds`) — the vault only needs the PNGs it actually displays. Re-exporting from Orogen and copying over the same filenames refreshes a layer in place.

## Troubleshooting

- **Blank/black globe**: check that every `file` in `world.json` exists at that exact path relative to `assets/`, and that at least one layer is `"kind": "base"`.
- **No relief**: confirm `heightmap.file` points to the 16-bit `landheightmap.png` (or `heightmap.png`) and that bump scale is > 0 in settings.
- **Maps too slow on phone**: downscale the 8192 px export to `4096 × 2048` before copying it into the vault (the author's 60-layer stack is 4096 × 2048).
- **Clouds or rivers cover the whole globe**: they are RGBA overlays; set `"kind": "overlay"` and an `opacity` around `0.55` for clouds and `0.82` for rivers.
- **Restoring the example world**: load `orogen-247437303-500Myr.orogen` on https://orogen.studio/evolution with **Load planet…**, then export at the 500 Myr detailed moment.

## Credit

Planet maps, layer palettes, and heightmaps: **World Orogen** — https://orogen.studio/ (Robert Aguilar, GPL-3.0). Fantasy Globe plugin: MIT — https://github.com/yggdrasil124/fantasy-globe.

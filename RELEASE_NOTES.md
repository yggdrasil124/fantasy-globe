# Fantasy Globe 0.18.0

Release tag: `0.18.0` (matches `manifest.json`, no "v" prefix).

## Top bar: more room, especially on phones
- The top bar now shows only Layers, Edit map and Worldbuilding, plus a **More** button.
- **More** opens a labelled menu: Map key, Timeline, Pin labels, Flat map, Reset view, Help and shortcuts, Settings. Timeline, Pin labels and Flat map show an on/off dot. A dot on the More button means flat map is on.
- The menu closes on outside tap, Escape, or after choosing an action. Arrow keys move through it, and rows are 46px tall on phones.
- It stays inside the screen on narrow panes.

## Flat map
- Removed the redundant "Back to globe" button and the viewing-only hint. Use the Flat map entry in More (or Escape) to leave.

## Disputed and overlap lines
- Disputed stretches and overlap/zone outlines are now short, thin dashes with lower opacity and a much lighter outline, so they sit quietly with the rest of the map in every look.
- Zone hatching is lighter.

## Territory names
- Names now fade in and out with zoom, including overlap/zone names and glow-style names, which previously did not fade.
- Names are sized to fit inside their territory, using the real on-screen shape (including near the globe's edge). Too small to fit means hidden. Long names may break onto two lines.
- Better anchor point inside concave territories. Rotated names no longer flip upside down.
- Less flicker: size is applied as a smooth scale (no font-size changes each frame), and overlapping names fade out instead of popping, with hysteresis so they don't flip back and forth.

## Other
- "What's new" card entry added.

## Install
Copy `main.js`, `styles.css`, `manifest.json` into `.obsidian/plugins/fantasy-globe/`.

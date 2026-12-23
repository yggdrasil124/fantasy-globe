import { App, TFolder, normalizePath } from "obsidian";
import type {
  FantasyGlobeSettings,
  LayerDefinition,
  WorldConfig,
  WorldLayout,
} from "./types";

export const DEFAULT_LAYERS: LayerDefinition[] = [
  {
    id: "satellite",
    label: "Satellite",
    file: "satellite.png",
    kind: "base",
    defaultVisible: true,
  },
  {
    id: "climate",
    label: "Climate",
    file: "climate.png",
    kind: "overlay",
    defaultVisible: false,
    opacity: 0.7,
  },
  {
    id: "geology",
    label: "Geology",
    file: "geology.png",
    kind: "overlay",
    defaultVisible: false,
    opacity: 0.62,
  },
  {
    id: "agriculture",
    label: "Agriculture",
    file: "agriculture.png",
    kind: "overlay",
    defaultVisible: false,
    opacity: 0.62,
  },
  {
    id: "rivers",
    label: "Rivers",
    file: "rivers.png",
    kind: "overlay",
    defaultVisible: false,
    opacity: 0.72,
  },
];

export interface LoadedWorld extends WorldLayout {
  config: WorldConfig;
  folder: string;
  usingFallback: boolean;
}

export function resolveWorldLayout(
  settings: FantasyGlobeSettings,
): WorldLayout {
  const usingLegacy = !settings.activeWorld.trim();
  const worldRoot = normalizePath(settings.worldRoot || "Fantasy Globe");
  const worldName = usingLegacy ? "" : sanitizeWorldName(settings.activeWorld);
  const worldFolder = usingLegacy
    ? ""
    : normalizePath(`${worldRoot}/${worldName}`);
  const assetFolder = usingLegacy
    ? normalizePath(settings.assetFolder || "_globe_assets")
    : normalizePath(`${worldFolder}/${settings.assetsSubfolder || "assets"}`);
  const worldbuildingFolder = usingLegacy
    ? normalizePath(
        `${assetFolder}/${settings.worldbuildingSubfolder || "worldbuilding"}`,
      )
    : normalizePath(
        `${worldFolder}/${settings.worldbuildingSubfolder || "worldbuilding"}`,
      );
  const configPath = normalizePath(
    `${assetFolder}/${settings.worldConfigFile || "world.json"}`,
  );
  const dataPath = normalizePath(
    `${assetFolder}/${settings.globeDataFile || "globe-data.json"}`,
  );

  return {
    worldRoot,
    worldName,
    worldFolder,
    assetFolder,
    worldbuildingFolder,
    configPath,
    dataPath,
    usingLegacy,
  };
}

export async function loadWorldConfig(
  app: App,
  settings: FantasyGlobeSettings,
): Promise<LoadedWorld> {
  const layout = resolveWorldLayout(settings);

  if (await app.vault.adapter.exists(layout.configPath)) {
    try {
      const raw = await app.vault.adapter.read(layout.configPath);
      const parsed = JSON.parse(raw) as Partial<WorldConfig>;
      return {
        ...layout,
        config: normalizeConfig(parsed, settings),
        folder: layout.assetFolder,
        usingFallback: false,
      };
    } catch (error) {
      console.warn(`Fantasy Globe: could not read ${layout.configPath}`, error);
    }
  }

  return {
    ...layout,
    config: normalizeConfig({}, settings),
    folder: layout.assetFolder,
    usingFallback: true,
  };
}

export function discoverWorlds(
  app: App,
  settings: FantasyGlobeSettings,
): string[] {
  const root = normalizePath(settings.worldRoot || "Fantasy Globe");
  return app.vault
    .getAllLoadedFiles()
    .filter(
      (file): file is TFolder =>
        file instanceof TFolder &&
        file.parent?.path === root &&
        !file.name.startsWith("."),
    )
    .map((folder) => folder.name)
    .sort((left, right) => left.localeCompare(right));
}

export async function createWorldFolder(
  app: App,
  settings: FantasyGlobeSettings,
  name: string,
): Promise<{ name: string; layout: WorldLayout }> {
  const safeName = sanitizeWorldName(name);
  if (!safeName) throw new Error("Enter a world name.");

  const layout = resolveWorldLayout({
    ...settings,
    activeWorld: safeName,
  });
  await ensureVaultFolder(app, layout.assetFolder);
  await ensureVaultFolder(app, layout.worldbuildingFolder);

  if (!(await app.vault.adapter.exists(layout.configPath))) {
    const config: WorldConfig = {
      name: safeName,
      layers: DEFAULT_LAYERS,
      heightmap: { file: "landheightmap.png" },
      timeline: {
        min: settings.timelineMin,
        max: settings.timelineMax,
        start: settings.timelineStart,
      },
      pinTag: settings.pinTag,
    };
    await writeStarterMaps(app, layout.assetFolder);
    await app.vault.adapter.write(
      layout.configPath,
      `${JSON.stringify(config, null, 2)}\n`,
    );
  }

  return { name: safeName, layout };
}

async function writeStarterMaps(app: App, folder: string): Promise<void> {
  const files: Array<{ file: string; kind: StarterMapKind; label: string }> = [
    { file: "satellite.png", kind: "satellite", label: "Satellite" },
    { file: "climate.png", kind: "climate", label: "Climate" },
    { file: "geology.png", kind: "geology", label: "Geology" },
    { file: "agriculture.png", kind: "agriculture", label: "Agriculture" },
    { file: "rivers.png", kind: "rivers", label: "Rivers" },
    { file: "landheightmap.png", kind: "heightmap", label: "Heightmap" },
  ];

  for (const entry of files) {
    const path = normalizePath(`${folder}/${entry.file}`);
    if (await app.vault.adapter.exists(path)) continue;
    const blob = await renderStarterMap(entry.kind, entry.label);
    await app.vault.adapter.writeBinary(path, await blob.arrayBuffer());
  }
}

type StarterMapKind =
  | "satellite"
  | "climate"
  | "geology"
  | "agriculture"
  | "rivers"
  | "heightmap";

function renderStarterMap(kind: StarterMapKind, label: string): Promise<Blob> {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a starter map canvas.");

  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const lat = (y / (height - 1)) * 2 - 1;
    for (let x = 0; x < width; x += 1) {
      const lon = (x / width) * Math.PI * 2;
      const elevation = starterElevation(lon, lat);
      const color = starterColor(kind, elevation, lon, lat);
      const index = (y * width + x) * 4;
      image.data[index] = color[0];
      image.data[index + 1] = color[1];
      image.data[index + 2] = color[2];
      image.data[index + 3] = color[3];
    }
  }
  context.putImageData(image, 0, 0);

  context.globalAlpha = 0.72;
  context.font = "600 20px sans-serif";
  const labelWidth = context.measureText(label).width;
  context.fillStyle = "#0b1020";
  context.fillRect(20, height - 56, labelWidth + 32, 36);
  context.globalAlpha = 1;
  context.fillStyle = "#e8eefc";
  context.fillText(label, 36, height - 32);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode a starter map."));
    }, "image/png");
  });
}

function starterElevation(lon: number, lat: number): number {
  const bands =
    Math.sin(lon * 3 + lat * 2.1) * 0.22 +
    Math.sin(lon * 5.3 - lat * 4.7 + 1.3) * 0.12 +
    Math.cos(lon * 2.2 + lat * 7.1) * 0.1 +
    Math.sin(lon * 9.1 + lat * 3.4) * 0.05;
  return Math.max(0, Math.min(1, 0.5 + bands - Math.abs(lat) * 0.16));
}

function starterColor(
  kind: StarterMapKind,
  elevation: number,
  lon: number,
  lat: number,
): [number, number, number, number] {
  const land = elevation > 0.5;
  const altitude = Math.max(0, (elevation - 0.5) * 2);
  const polar = Math.abs(lat) > 0.78;

  if (kind === "heightmap") {
    const value = Math.round(elevation * 255);
    return [value, value, value, 255];
  }

  if (kind === "satellite") {
    if (polar && land) return [222, 232, 242, 255];
    if (!land) {
      const depth = Math.round(35 + (1 - elevation * 2) * 55);
      return [10, depth, Math.min(255, depth + 70), 255];
    }
    if (altitude < 0.05) return [176, 158, 110, 255];
    if (altitude > 0.55) return [122, 112, 98, 255];
    return [
      Math.round(74 + altitude * 40),
      Math.round(120 - altitude * 28),
      Math.round(62 + altitude * 18),
      255,
    ];
  }

  if (kind === "climate") {
    if (!land) return [40, 96, 156, 210];
    if (polar) return [214, 226, 238, 230];
    if (Math.abs(lat) < 0.22) return [58, 132, 74, 220];
    if (Math.abs(lat) < 0.5) return [154, 158, 74, 210];
    return [182, 190, 196, 210];
  }

  if (kind === "geology") {
    if (!land) return [0, 0, 0, 0];
    const ridges = Math.abs(Math.sin(lon * 12 + lat * 8));
    return [
      Math.round(120 + altitude * 60),
      Math.round(92 + ridges * 34),
      Math.round(66 + ridges * 20),
      235,
    ];
  }

  if (kind === "agriculture") {
    if (!land || polar) return [0, 0, 0, 0];
    const fields = Math.sin(lon * 26) * Math.cos(lat * 18);
    if (fields < 0.1) return [0, 0, 0, 0];
    return [126, 166, 68, 210];
  }

  if (!land) return [0, 0, 0, 0];
  const river = Math.abs(Math.sin(lon * 11 + lat * 5.5));
  if (river > 0.035) return [0, 0, 0, 0];
  return [74, 150, 208, 235];
}


export async function ensureVaultFolder(app: App, path: string): Promise<void> {
  const parts = normalizePath(path).split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    if (await app.vault.adapter.exists(current)) continue;
    try {
      await app.vault.createFolder(current);
    } catch (error) {
      if (!(await app.vault.adapter.exists(current))) throw error;
    }
  }
}

export function sanitizeWorldName(name: string): string {
  return name
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^\.+|\.+$/g, "")
    .trim();
}

export function resolveAssetPath(folder: string, file: string): string {
  if (/^[a-z]+:\/\//i.test(file) || file.startsWith("/")) return file;
  return normalizePath(`${folder}/${file}`);
}

function normalizeConfig(
  input: Partial<WorldConfig>,
  settings: FantasyGlobeSettings,
): WorldConfig {
  const rawLayers = Array.isArray(input.layers) ? input.layers : DEFAULT_LAYERS;
  const layers = rawLayers
    .filter(
      (layer): layer is LayerDefinition =>
        !!layer &&
        typeof layer.id === "string" &&
        typeof layer.label === "string" &&
        typeof layer.file === "string",
    )
    .map(
      (layer): LayerDefinition => ({
        ...layer,
        kind: layer.kind === "base" ? "base" : "overlay",
        defaultVisible: layer.defaultVisible ?? layer.kind === "base",
        opacity: layer.opacity ?? settings.overlayOpacity,
      }),
    );

  if (!layers.some((layer) => layer.kind === "base")) {
    layers.unshift(DEFAULT_LAYERS[0]);
  }

  return {
    name:
      typeof input.name === "string" && input.name.trim()
        ? input.name
        : "Fantasy Globe",
    layers,
    heightmap:
      input.heightmap && typeof input.heightmap.file === "string"
        ? input.heightmap
        : { file: "landheightmap.png" },
    timeline: {
      min: numberOr(input.timeline?.min, settings.timelineMin),
      max: numberOr(input.timeline?.max, settings.timelineMax),
      start: numberOr(input.timeline?.start, settings.timelineStart),
    },
    pinTag:
      typeof input.pinTag === "string" && input.pinTag.trim()
        ? input.pinTag
        : settings.pinTag,
  };
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

import type { TFile } from "obsidian";
import type { LatLon } from "./geo";

export type LayerKind = "base" | "overlay";

export type SeasonId = "year" | "jan" | "jul";

export interface LayerDefinition {
  id: string;
  label: string;
  file: string;
  kind: LayerKind;
  defaultVisible?: boolean;
  opacity?: number;
  /** Top-level tab this base layer belongs to. */
  group?: string;
  /** Human-readable tab label. */
  groupLabel?: string;
  /** Variants sharing a series are shown as one row with season buttons. */
  series?: string;
  /** Human-readable series name; falls back to the first variant's label. */
  seriesLabel?: string;
  season?: SeasonId;
  /** Optional short description shown under the row. */
  description?: string;
}

export interface HeightmapDefinition {
  file: string;
}

export interface TimelineDefinition {
  min?: number;
  max?: number;
  start?: number;
}

export interface WorldConfig {
  name: string;
  layers: LayerDefinition[];
  heightmap?: HeightmapDefinition;
  timeline?: TimelineDefinition;
  pinTag?: string;
}

export interface GlobeBorder {
  id: string;
  name: string;
  color: string;
  /** Interior fill colour, or null for no fill. */
  fill?: string | null;
  points: LatLon[];
  faction?: string;
  eraStart?: number;
  eraEnd?: number;
  notes?: string;
}

export interface GlobeTimelineEvent {
  id: string;
  title: string;
  year: number;
  endYear?: number;
  description?: string;
  wbKind?: string;
  characters?: string[];
  location?: string;
  arc?: string | string[];
  arcOrder?: number;
  status?: string;
}

export interface GlobeRoute {
  id: string;
  name: string;
  color: string;
  kind: "trade" | "migration" | "invasion" | "road" | "other";
  points: LatLon[];
  notes?: string;
}

export interface GlobeRelation {
  id: string;
  from: string;
  to: string;
  kind: "ally" | "war" | "vassal" | "trade" | "rival" | "other";
  notes?: string;
}

export interface GlobeData {
  borders: GlobeBorder[];
  timelineEvents: GlobeTimelineEvent[];
  timeline?: TimelineDefinition;
  routes?: GlobeRoute[];
  relations?: GlobeRelation[];
}

export interface WorldLayout {
  worldRoot: string;
  worldName: string;
  worldFolder: string;
  assetFolder: string;
  worldbuildingFolder: string;
  configPath: string;
  dataPath: string;
  usingLegacy: boolean;
}

export interface FantasyGlobeSettings {
  assetFolder: string;
  worldRoot: string;
  activeWorld: string;
  worldConfigFile: string;
  assetsSubfolder: string;
  worldbuildingSubfolder: string;
  globeDataFile: string;
  pinTag: string;
  defaultPinType: string;
  defaultColor: string;
  showLabels: boolean;
  showBorderLabels: boolean;
  autoRotate: boolean;
  autoRotateSpeed: number;
  bumpScale: number;
  lightIntensity: number;
  ambientIntensity: number;
  timelineMin: number;
  timelineMax: number;
  timelineStart: number;
  background: string;
  overlayOpacity: number;
}

export interface PinRecord {
  id: string;
  file: TFile;
  title: string;
  lat: number | null;
  lon: number | null;
  type: string;
  color: string;
  faction?: string;
  summary?: string;
  startYear: number | null;
  endYear: number | null;
  world?: string;
  wbKind?: string;
  status?: string;
  culture?: string;
  links: string[];
  missingCoords: boolean;
  arc?: string[];
  arcOrder?: number;
  region?: string;
  linkedPin?: string;
  wordCount?: number;
}

export interface LoadedLayer {
  definition: LayerDefinition;
  visible: boolean;
  opacity: number;
}

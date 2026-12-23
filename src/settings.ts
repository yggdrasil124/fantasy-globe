import type { FantasyGlobeSettings } from "./types";

export const PIN_TYPES = [
  "location",
  "capital",
  "port",
  "region",
  "landmark",
  "resource",
] as const;

export const DEFAULT_SETTINGS: FantasyGlobeSettings = {
  assetFolder: "_globe_assets",
  worldRoot: "Fantasy Globe",
  activeWorld: "",
  worldConfigFile: "world.json",
  assetsSubfolder: "assets",
  worldbuildingSubfolder: "worldbuilding",
  globeDataFile: "globe-data.json",
  pinTag: "world-pin",
  defaultPinType: "location",
  defaultColor: "#f4c95d",
  showLabels: true,
  showBorderLabels: true,
  autoRotate: false,
  autoRotateSpeed: 0.35,
  bumpScale: 0.018,
  lightIntensity: 2.1,
  ambientIntensity: 0.45,
  timelineMin: -3000,
  timelineMax: 3000,
  timelineStart: 0,
  background: "#060810",
  overlayOpacity: 0.68,
};

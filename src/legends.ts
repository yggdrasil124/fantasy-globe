import type { LayerDefinition } from "./types";

export type Rgb = [number, number, number];

export interface LegendItem {
  color: Rgb;
  label: string;
  note?: string;
}

export interface LegendDef {
  title: string;
  subtitle?: string;
  kind: "ramp" | "swatches" | "note";
  note?: string;
  items?: LegendItem[];
  stops?: Array<[number, Rgb]>;
  log?: boolean;
  min?: number;
  max?: number;
  marks?: Array<[number, string]>;
}

// ── colour ramps (0–255), from Orogen's v2 palettes and climate layers ──

const TEMPERATURE: Array<[number, Rgb]> = [
  [-40, [42, 11, 94]],
  [-25, [49, 54, 149]],
  [-10, [69, 117, 180]],
  [0, [224, 243, 248]],
  [10, [254, 224, 144]],
  [20, [253, 174, 97]],
  [30, [215, 48, 39]],
  [40, [103, 0, 31]],
];

const RAIN: Array<[number, Rgb]> = [
  [0, [246, 236, 212]],
  [10, [228, 214, 150]],
  [30, [180, 210, 110]],
  [60, [92, 176, 96]],
  [120, [33, 128, 120]],
  [250, [30, 90, 170]],
  [500, [20, 30, 110]],
];

const PRESSURE: Array<[number, Rgb]> = [
  [990, [33, 102, 172]],
  [1002, [146, 197, 222]],
  [1012, [247, 247, 247]],
  [1022, [244, 165, 130]],
  [1034, [178, 24, 43]],
];

const OCEAN_ANOM: Array<[number, Rgb]> = [
  [-6, [33, 102, 172]],
  [-2, [146, 197, 222]],
  [0, [247, 247, 247]],
  [2, [244, 165, 130]],
  [6, [178, 24, 43]],
];

const WIND: Array<[number, Rgb]> = [
  [0, [242, 242, 242]],
  [3, [153, 217, 230]],
  [7, [51, 153, 191]],
  [11, [89, 64, 179]],
  [16, [115, 13, 102]],
];

const UPWELLING: Array<[number, Rgb]> = [
  [0, [15, 26, 77]],
  [0.1, [26, 77, 140]],
  [0.3, [38, 166, 179]],
  [0.8, [140, 242, 179]],
  [2, [242, 255, 204]],
];

const RANGE: Array<[number, Rgb]> = [
  [0, [38, 77, 179]],
  [10, [51, 166, 153]],
  [20, [191, 204, 64]],
  [35, [242, 128, 26]],
  [55, [166, 13, 26]],
];

const ARIDITY: Array<[number, Rgb, string]> = [
  [0.05, [140, 26, 13], "Hyper-arid"],
  [0.2, [230, 115, 38], "Arid"],
  [0.5, [242, 204, 77], "Semi-arid"],
  [0.65, [179, 204, 89], "Dry sub-humid"],
  [1.0, [77, 166, 77], "Humid"],
  [Infinity, [26, 102, 115], "Very humid"],
];

const GROWING: Array<[number, Rgb]> = [
  [0, [204, 209, 219]],
  [2, [166, 148, 115]],
  [5, [191, 191, 77]],
  [8, [89, 166, 64]],
  [12, [13, 89, 38]],
];

const SEASONALITY: Array<[number, Rgb, string]> = [
  [0.2, [38, 89, 179], "Very equable"],
  [0.4, [77, 153, 191], "Equable, a wetter season"],
  [0.6, [140, 191, 140], "Rather seasonal"],
  [0.8, [230, 204, 89], "Seasonal"],
  [1.0, [242, 140, 51], "Markedly seasonal"],
  [1.2, [217, 64, 38], "Most rain in ≤ 3 months"],
  [Infinity, [128, 13, 38], "Extreme"],
];

const RAIN_SHADOW: Array<[number, Rgb]> = [
  [-1.5, [230, 51, 33]],
  [-0.4, [191, 128, 115]],
  [0, [140, 140, 148]],
  [0.4, [115, 140, 204]],
  [1.5, [38, 102, 242]],
];

const SEA_ICE: Array<[number, Rgb]> = [
  [0, [26, 51, 115]],
  [1, [235, 242, 255]],
];

const SEA_STOPS: Array<[number, Rgb]> = [
  [-9, [8, 16, 48]],
  [-6, [18, 38, 92]],
  [-4, [26, 60, 128]],
  [-2, [40, 96, 164]],
  [-0.5, [70, 140, 196]],
  [0, [118, 182, 214]],
];

const LAND_STOPS: Array<[number, Rgb]> = [
  [0, [74, 122, 70]],
  [0.3, [104, 144, 82]],
  [0.8, [158, 164, 104]],
  [1.6, [166, 138, 92]],
  [2.6, [138, 110, 86]],
  [3.8, [128, 118, 112]],
  [5, [206, 206, 210]],
  [7, [255, 255, 255]],
];

const HILLSHADE: Array<[number, Rgb]> = [
  [0, [32, 34, 40]],
  [0.5, [128, 130, 138]],
  [1, [255, 255, 255]],
];

const FARM_RAIN: Array<[number, Rgb]> = [
  [0, [212, 204, 188]],
  [1, [22, 86, 50]],
];

const SOIL: Array<[number, Rgb]> = [
  [0, [226, 210, 178]],
  [1, [68, 46, 36]],
];

const FARM_SEASON: Array<[number, Rgb]> = [
  [0, [214, 206, 192]],
  [12, [22, 98, 72]],
];

const PEOPLE: Array<[number, Rgb]> = [
  [0, [216, 210, 198]],
  [1, [228, 220, 190]],
  [5, [228, 206, 154]],
  [20, [216, 170, 108]],
  [60, [186, 110, 74]],
  [150, [120, 50, 62]],
];

// ── categorical tables ──

const ROCK_INFO: Array<[string, Rgb, string]> = [
  ["Young sediment", [240, 228, 168], "loose"],
  ["Sandstone", [222, 182, 110], "sedimentary"],
  ["Shale & mudstone", [176, 150, 112], "sedimentary"],
  ["Limestone", [118, 172, 222], "sedimentary"],
  ["Salt & gypsum", [236, 176, 208], "sedimentary"],
  ["Basalt", [96, 80, 120], "volcanic"],
  ["Andesite & rhyolite", [172, 124, 204], "volcanic"],
  ["Granite", [226, 110, 104], "plutonic"],
  ["Slate & schist", [136, 192, 140], "metamorphic"],
  ["Gneiss", [70, 140, 112], "metamorphic"],
  ["Shield granite-gneiss", [212, 150, 164], "metamorphic"],
  ["Greenstone", [52, 112, 84], "metamorphic"],
  ["Ophiolite & mélange", [44, 98, 112], "plutonic"],
];

const ORE_FAMILIES: Array<[string, Rgb, string]> = [
  ["Iron & alloy metals", [146, 55, 24], "iron · nickel · platinum"],
  ["Base metals", [43, 179, 183], "copper · tin · lead & zinc · aluminium"],
  ["Precious", [188, 135, 26], "gold · silver · diamonds"],
  ["Salt", [173, 104, 176], "salt"],
];

const KOPPEN: Array<[string, Rgb]> = [
  ["Ocean", [74, 112, 166]],
  ["Af · Tropical rainforest", [0, 0, 255]],
  ["Am · Tropical monsoon", [0, 120, 255]],
  ["Aw · Tropical savanna", [69, 171, 250]],
  ["BWh · Hot desert", [255, 0, 0]],
  ["BWk · Cold desert", [255, 150, 150]],
  ["BSh · Hot steppe", [245, 166, 0]],
  ["BSk · Cold steppe", [255, 219, 99]],
  ["Cfa · Humid subtropical", [199, 255, 79]],
  ["Cfb · Oceanic", [99, 255, 79]],
  ["Cfc · Subpolar oceanic", [51, 199, 0]],
  ["Csa · Hot-summer Mediterranean", [255, 255, 0]],
  ["Csb · Warm-summer Mediterranean", [199, 199, 0]],
  ["Csc · Cold-summer Mediterranean", [150, 150, 0]],
  ["Cwa · Humid subtropical (monsoon)", [150, 255, 150]],
  ["Cwb · Subtropical highland", [99, 199, 99]],
  ["Cwc · Cold subtropical highland", [51, 150, 51]],
  ["Dfa · Hot-summer continental", [0, 255, 255]],
  ["Dfb · Warm-summer continental", [56, 199, 255]],
  ["Dfc · Subarctic", [0, 125, 125]],
  ["Dfd · Extremely cold subarctic", [0, 69, 94]],
  ["Dsa · Hot-summer continental (dry summer)", [230, 128, 255]],
  ["Dsb · Warm-summer continental (dry summer)", [179, 89, 217]],
  ["Dsc · Subarctic (dry summer)", [128, 51, 166]],
  ["Dsd · Extremely cold subarctic (dry summer)", [89, 26, 115]],
  ["Dwa · Hot-summer continental (monsoon)", [171, 176, 255]],
  ["Dwb · Warm-summer continental (monsoon)", [110, 120, 199]],
  ["Dwc · Subarctic (monsoon)", [74, 79, 199]],
  ["Dwd · Extremely cold subarctic (monsoon)", [51, 0, 135]],
  ["ET · Tundra", [179, 179, 179]],
  ["EF · Ice cap", [105, 105, 105]],
];

const STAPLES: Array<[string, Rgb]> = [
  ["Nothing", [226, 218, 202]],
  ["Paddy grains", [52, 152, 136]],
  ["Cool-season grains", [216, 174, 70]],
  ["Warm-season grains", [204, 110, 72]],
  ["Roots & tubers", [132, 98, 164]],
  ["Livestock", [142, 158, 98]],
  ["Fish", [74, 118, 186]],
  ["Wild foods", [126, 92, 56]],
];

const LIFESTYLES: Array<[string, Rgb]> = [
  ["Uninhabited", [226, 218, 202]],
  ["Farming", [70, 148, 78]],
  ["Herding", [206, 160, 64]],
  ["Gathering", [128, 92, 176]],
];

const AGES: Array<{ id: string; name: string; words: string; resources: Array<[string, Rgb]> }> = [
  {
    id: "stone",
    name: "Stone Age",
    words: "stone for tools and edges — flint, obsidian, jade, agate — salt, and bitumen to haft them",
    resources: [
      ["Flint and chert", [92, 140, 214]],
      ["Obsidian", [96, 72, 132]],
      ["Jade", [90, 176, 120]],
      ["Agate", [210, 124, 90]],
      ["Salt", [236, 160, 206]],
      ["Bitumen", [110, 86, 64]],
    ],
  },
  {
    id: "copper",
    name: "Copper Age",
    words: "only what lies at the surface: native copper, the green and rusty caps of ore bodies, gold in the rivers",
    resources: [
      ["Copper", [226, 128, 56]],
      ["Gold", [246, 206, 64]],
      ["Silver", [196, 206, 224]],
      ["Salt", [236, 160, 206]],
      ["Bitumen", [110, 86, 64]],
    ],
  },
  {
    id: "bronze",
    name: "Bronze Age",
    words: "pits and shafts to a hundred metres, rich ore only — copper from sea-floor sulfides first; tin where it can be found, or arsenic",
    resources: [
      ["Copper", [226, 128, 56]],
      ["Tin", [80, 200, 210]],
      ["Arsenic", [176, 196, 120]],
      ["Lead and silver", [140, 148, 214]],
      ["Gold", [246, 206, 64]],
      ["Salt", [236, 160, 206]],
    ],
  },
  {
    id: "iron",
    name: "Iron Age",
    words: "iron where it lies in bogs, beds and crusts — what an Iron Age needs is fuel; the other metals from deeper workings",
    resources: [
      ["Iron", [200, 84, 60]],
      ["Copper", [226, 128, 56]],
      ["Tin", [80, 200, 210]],
      ["Lead, zinc and silver", [140, 148, 214]],
      ["Gold", [246, 206, 64]],
      ["Salt", [236, 160, 206]],
    ],
  },
  {
    id: "industrial",
    name: "Industrial Age",
    words: "a kilometre down and low-grade ore in bulk — porphyry copper, banded iron, bauxite, nickel, oil and gas",
    resources: [
      ["Iron", [196, 84, 60]],
      ["Copper", [222, 128, 56]],
      ["Gold", [244, 204, 64]],
      ["Silver", [196, 206, 222]],
      ["Tin", [80, 196, 206]],
      ["Lead and zinc", [132, 140, 210]],
      ["Aluminium", [222, 120, 96]],
      ["Nickel", [106, 184, 132]],
      ["Platinum and chromium", [150, 170, 160]],
      ["Diamonds", [228, 236, 248]],
      ["Coal", [64, 58, 58]],
      ["Oil and gas", [90, 120, 170]],
    ],
  },
  {
    id: "fuel",
    name: "Fuel",
    words: "wood for fire and charcoal, peat, and coal where erosion bares its seams",
    resources: [
      ["Wood", [70, 140, 70]],
      ["Peat", [130, 104, 70]],
      ["Coal", [64, 58, 58]],
    ],
  },
  {
    id: "gems",
    name: "Gems",
    words: "diamonds from kimberlite pipes; gems of pegmatites, of marble and schist, of basalts and the dry country — and the river gravels below them",
    resources: [
      ["Diamonds", [232, 240, 250]],
      ["Rubies and sapphires", [214, 40, 90]],
      ["Emeralds", [40, 180, 100]],
      ["Aquamarine, tourmaline, topaz", [120, 170, 240]],
      ["Opal", [246, 160, 96]],
      ["Turquoise", [56, 196, 176]],
      ["Lapis lazuli", [50, 70, 190]],
      ["Amethyst", [160, 90, 210]],
      ["Jade", [150, 196, 140]],
      ["Garnet", [128, 28, 36]],
    ],
  },
  {
    id: "building",
    name: "Building stone",
    words: "stone to build with — limestone (and lime for mortar), sandstone, granite and gneiss, basalt and tuff, marble, slate — and clay for brick where stone is scarce",
    resources: [
      ["Limestone", [130, 170, 220]],
      ["Sandstone", [222, 182, 112]],
      ["Granite and gneiss", [214, 120, 120]],
      ["Basalt and tuff", [120, 100, 140]],
      ["Marble", [240, 238, 230]],
      ["Slate", [96, 106, 128]],
      ["Clay", [190, 100, 70]],
    ],
  },
];

const SEASON_WORDS: Record<string, string> = {
  year: "Year",
  jan: "January",
  jul: "July",
};

const SEASON_SUFFIX = /^(.*)-(year|jan|jul)$/;

function seasonKeyOf(layer: LayerDefinition): string | undefined {
  if (layer.season) return layer.season;
  const match = SEASON_SUFFIX.exec(layer.id);
  return match ? match[2] : undefined;
}

function seasonOf(layer: LayerDefinition): string | undefined {
  const key = seasonKeyOf(layer);
  return key ? SEASON_WORDS[key] ?? key : undefined;
}

function withSeason(layer: LayerDefinition, def: LegendDef): LegendDef {
  const season = seasonOf(layer);
  return season ? { ...def, subtitle: def.subtitle ?? season } : def;
}

function swatches(items: Array<[string, Rgb]>): LegendItem[] {
  return items.map(([label, color]) => ({ label, color }));
}

function ageDef(id: string): LegendDef | null {
  const age = AGES.find((a) => a.id === id);
  if (!age) return null;
  return {
    title: age.name,
    kind: "swatches",
    note: `What a people of this age could reach: ${age.words}.`,
    items: age.resources.map(([label, color]) => ({ label, color })),
  };
}

/**
 * The map key for one base or overlay layer, or null when the layer is unknown.
 * Seasoned series carry the season in their subtitle.
 */
export function legendForLayer(layer: LayerDefinition): LegendDef | null {
  const series = seriesOf(layer);

  switch (series) {
    case "terrain":
      return withSeason(layer, {
        title: "Terrain colour",
        kind: "ramp",
        stops: [...SEA_STOPS, ...LAND_STOPS],
        min: -9,
        max: 7,
        marks: [
          [-9, "−9 km"],
          [0, "coast"],
          [1.6, "1.6 km"],
          [3.8, "3.8 km"],
          [7, "7 km"],
        ],
        note: "Relief from the sea floor to the peaks, shaded as if lit from the north-west. Hover the map for the exact height.",
      });
    case "satellite":
      return withSeason(layer, {
        title: "Satellite",
        kind: "note",
        note: "As from space: each climate's colours climbing with the land to rock and snow, rivers and fresh lakes greening dry country, snow, ice and clouds from the climate.",
      });
    case "satelliteClouds":
      return withSeason(layer, {
        title: "Clouds",
        kind: "note",
        note: "White is cloud cover, drawn over the satellite view.",
      });
    case "koppen":
      return {
        title: "Köppen climate",
        kind: "swatches",
        note: "Each land cell's Köppen–Geiger class. Hover the map for the class name and its share of the land.",
        items: swatches(KOPPEN),
      };
    case "temperature":
      return withSeason(layer, {
        title: "Temperature",
        kind: "ramp",
        stops: TEMPERATURE,
        min: -40,
        max: 40,
        marks: [
          [-40, "−40"],
          [-20, "−20"],
          [0, "0"],
          [20, "20"],
          [40, "40 °C"],
        ],
        note: "Air temperature, °C — over the sea, its surface.",
      });
    case "precip":
      return withSeason(layer, {
        title: "Precipitation",
        kind: "ramp",
        stops: RAIN,
        log: true,
        min: 0,
        max: 500,
        marks:
          layer.season === "year"
            ? [
                [0, "0"],
                [10, "120"],
                [60, "720"],
                [500, "6,000 mm/yr"],
              ]
            : [
                [0, "0"],
                [10, "10"],
                [60, "60"],
                [500, "500 mm/month"],
              ],
        note: "Rain and snow, mm per month (year: mm per year).",
      });
    case "pressure":
      return withSeason(layer, {
        title: "Pressure",
        kind: "ramp",
        stops: PRESSURE,
        min: 990,
        max: 1034,
        marks: [
          [990, "990"],
          [1012, "1012"],
          [1034, "1034 hPa"],
        ],
        note: "Sea-level pressure · arrows: the wind · green line: the ITCZ.",
      });
    case "wind":
      return withSeason(layer, {
        title: "Wind",
        kind: "ramp",
        stops: WIND,
        min: 0,
        max: 16,
        marks: [
          [0, "0"],
          [8, "8"],
          [16, "16 m/s"],
        ],
        note: "Surface wind speed · arrows: its direction.",
      });
    case "currents":
      return withSeason(layer, {
        title: "Ocean currents",
        kind: "ramp",
        stops: OCEAN_ANOM,
        min: -6,
        max: 6,
        marks: [
          [-6, "−6"],
          [0, "0"],
          [6, "+6 °C"],
        ],
        note: "The sea against its latitude's average — warm and cold currents · arrows: surface currents, seasonal in the tropics.",
      });
    case "upwelling":
      return withSeason(layer, {
        title: "Upwelling",
        kind: "ramp",
        stops: UPWELLING,
        min: 0,
        max: 2,
        marks: [
          [0, "0"],
          [1, "1"],
          [2, "2 m/day"],
        ],
        note: "Cold, nutrient-rich water rising where the wind pushes the surface away.",
      });
    case "ice":
      return withSeason(layer, {
        title: "Ice",
        kind: "ramp",
        stops: SEA_ICE,
        min: 0,
        max: 1,
        marks: [
          [0, "Open sea"],
          [1, "Sea ice"],
        ],
        note: "Sea ice on the sea; on land, snow and the ice sheets.",
      });
    case "rainShadow":
      return withSeason(layer, {
        title: "Rain shadow",
        kind: "ramp",
        stops: RAIN_SHADOW,
        min: -1.5,
        max: 1.5,
        marks: [
          [-1.5, "Rain shadow"],
          [0, "No effect"],
          [1.5, "Windward"],
        ],
        note: "How mountains move the rain: wetter windward slopes, drier lands in their lee.",
      });
    case "tempRange":
      return {
        title: "Temperature range",
        kind: "ramp",
        stops: RANGE,
        min: 0,
        max: 55,
        marks: [
          [0, "0"],
          [20, "20"],
          [40, "40 °C"],
        ],
        note: "Warmest month minus coldest — continentality: small by the sea, large deep inland.",
      };
    case "aridity":
      return {
        title: "Aridity",
        kind: "swatches",
        note: "UNEP aridity index: precipitation ÷ potential evaporation.",
        items: ARIDITY.map(([, color, label]) => ({ color, label })),
      };
    case "growing":
      return {
        title: "Growing season",
        kind: "ramp",
        stops: GROWING,
        min: 0,
        max: 12,
        marks: [
          [0, "0"],
          [6, "6"],
          [12, "12 months"],
        ],
        note: "Months warmer than 10 °C — where forests and crops can grow.",
      };
    case "rainSeason":
      return {
        title: "Rain seasonality",
        kind: "swatches",
        note: "Rain seasonality (Walsh & Lawler): how unevenly the rain falls through the year.",
        items: SEASONALITY.map(([, color, label]) => ({ color, label })),
      };
    case "rocks":
      return {
        title: "Rocks",
        kind: "swatches",
        note: "The bedrock of each land cell, grouped by how it formed.",
        items: ROCK_INFO.map(([label, color, family]) => ({ label, color, note: family })),
      };
    case "deposits":
      return {
        title: "Deposits",
        kind: "swatches",
        note: "Each place's richest ore, coloured by family and strongest where richest; fuels are left to their own maps.",
        items: ORE_FAMILIES.map(([label, color, note]) => ({ label, color, note })),
      };
    case "age-stone":
      return ageDef("stone");
    case "age-copper":
      return ageDef("copper");
    case "age-bronze":
      return ageDef("bronze");
    case "age-iron":
      return ageDef("iron");
    case "age-industrial":
      return ageDef("industrial");
    case "age-fuel":
      return ageDef("fuel");
    case "age-gems":
      return ageDef("gems");
    case "age-building":
      return ageDef("building");
    case "farmLand":
      return {
        title: "Farmland",
        kind: "ramp",
        stops: FARM_RAIN,
        min: 0,
        max: 1,
        marks: [
          [0, "marginal"],
          [0.45, "fair"],
          [1, "good"],
        ],
        note: "Where the land could be farmed, darker where better. Irrigated worlds use a teal ramp for watered land.",
      };
    case "farmStaple":
      return {
        title: "Staple food",
        kind: "swatches",
        note: "What each place would live on most, paler where it would feed fewer.",
        items: swatches(STAPLES),
      };
    case "farmLife":
      return {
        title: "Lifestyle",
        kind: "swatches",
        note: "How each place's people would live, paler where few could live.",
        items: swatches(LIFESTYLES),
      };
    case "farmPeople":
      return {
        title: "People",
        kind: "ramp",
        stops: PEOPLE,
        log: true,
        min: 0,
        max: 150,
        marks: [
          [0, "0"],
          [20, "20"],
          [60, "60"],
          [150, "150+ /km²"],
        ],
        note: "How many people the land could feed, per square kilometre.",
      };
    case "farmSoil":
      return {
        title: "Soil",
        kind: "ramp",
        stops: SOIL,
        min: 0,
        max: 1,
        marks: [
          [0, "thin"],
          [0.5, "fair"],
          [1, "rich"],
        ],
        note: "Soil quality: river silt, loess and volcanic ash are richest.",
      };
    case "farmSeason":
      return {
        title: "Growing season",
        kind: "ramp",
        stops: FARM_SEASON,
        min: 0,
        max: 12,
        marks: [
          [0, "0"],
          [4, "4"],
          [8, "8"],
          [12, "12 months"],
        ],
        note: "The months a crop could grow where it is farmed.",
      };
    case "heightmap":
      return {
        title: "Heightmap",
        kind: "ramp",
        stops: [...SEA_STOPS, ...LAND_STOPS],
        min: -9,
        max: 7,
        marks: [
          [-9, "−9 km"],
          [0, "coast"],
          [1.6, "1.6 km"],
          [3.8, "3.8 km"],
          [7, "7 km"],
        ],
        note: "Relief from the sea floor to the peaks, without the hill shading.",
      };
    case "landheightmap":
      return {
        title: "Land height",
        kind: "ramp",
        stops: LAND_STOPS,
        min: 0,
        max: 7,
        marks: [
          [0, "0"],
          [1.6, "1.6 km"],
          [3.8, "3.8 km"],
          [7, "7 km"],
        ],
        note: "Height above sea level on land only.",
      };
    case "landmask":
      return {
        title: "Land mask",
        kind: "swatches",
        note: "Land and sea, with no other information.",
        items: [
          { label: "Land", color: [74, 122, 70] },
          { label: "Sea", color: [24, 34, 62] },
        ],
      };
    case "hillshade":
      return {
        title: "Hillshade",
        kind: "ramp",
        stops: HILLSHADE,
        min: 0,
        max: 1,
        marks: [
          [0, "shadow"],
          [1, "lit"],
        ],
        note: "How the light from the north-west falls on the slopes.",
      };
    case "clouds":
      return withSeason(layer, {
        title: "Clouds",
        kind: "note",
        note: "Cloud cover drawn over the base map; white is cloud.",
      });
    case "rivers":
      return {
        title: "Rivers & lakes",
        kind: "note",
        note: "Rivers in blue and fresh-water lakes, drawn over the base map.",
      };
    default:
      return null;
  }
}

/** The base-layer id for a seasoned or suffixed layer, e.g. `temperature-jul` → `temperature`. */
export function seriesOf(layer: LayerDefinition): string {
  if (layer.series) return layer.series;
  const match = SEASON_SUFFIX.exec(layer.id);
  return match ? match[1] : layer.id;
}

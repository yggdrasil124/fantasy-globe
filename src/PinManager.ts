import { App, EventRef, TFile, normalizePath } from "obsidian";
import { normalizeLongitude, parseCoordinate, parseYear } from "./geo";
import type { FantasyGlobeSettings, PinRecord } from "./types";

type Frontmatter = Record<string, unknown>;

export interface PinManagerOptions {
  pinTag?: string;
  folder?: string | null;
}

export class PinManager {
  private pins: PinRecord[] = [];
  private readonly refs: EventRef[] = [];
  private refreshTimer = 0;
  private readonly onChange: (pins: PinRecord[]) => void;

  constructor(
    private readonly app: App,
    private readonly settings: FantasyGlobeSettings,
    onChange: (pins: PinRecord[]) => void,
    private readonly options: PinManagerOptions = {},
  ) {
    this.onChange = onChange;
  }

  start(): void {
    this.registerEvents();
    this.refreshNow();
  }

  destroy(): void {
    window.clearTimeout(this.refreshTimer);
    for (const ref of this.refs) {
      this.app.metadataCache.offref(ref);
    }
    this.refs.length = 0;
  }

  getPins(): PinRecord[] {
    return this.pins;
  }

  refreshSoon(): void {
    window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => this.refreshNow(), 180);
  }

  refreshNow(): void {
    const tag = normalizeTag(this.options.pinTag ?? this.settings.pinTag);
    const folder = this.options.folder
      ? normalizePath(this.options.folder).replace(/\/+$/, "")
      : null;
    const pins: PinRecord[] = [];

    for (const file of this.app.vault.getMarkdownFiles()) {
      if (folder && file.path !== folder && !file.path.startsWith(`${folder}/`)) {
        continue;
      }

      const cache = this.app.metadataCache.getFileCache(file);
      if (!cache) continue;

      const frontmatter = (cache.frontmatter ?? {}) as Frontmatter;
      if (!hasTag(cache, frontmatter, tag)) continue;

      const pin = this.readPin(file, frontmatter, cache);
      if (pin) pins.push(pin);
    }

    pins.sort((a, b) => {
      if (a.missingCoords !== b.missingCoords) return a.missingCoords ? 1 : -1;
      return a.title.localeCompare(b.title);
    });
    this.pins = pins;
    this.onChange(pins);
  }

  private registerEvents(): void {
    this.refs.push(
      this.app.metadataCache.on("changed", () => this.refreshSoon()),
      this.app.metadataCache.on("resolved", () => this.refreshSoon()),
      this.app.vault.on("create", () => this.refreshSoon()),
      this.app.vault.on("delete", () => this.refreshSoon()),
      this.app.vault.on("rename", () => this.refreshSoon()),
    );
  }

  private readPin(file: TFile, frontmatter: Frontmatter, cache: { links?: { link: string }[]; frontmatterLinks?: { link: string }[] }): PinRecord | null {
    const lat = parseCoordinate(
      frontmatter.lat ?? frontmatter.latitude ?? frontmatter.y,
    );
    const lon = parseCoordinate(
      frontmatter.lon ?? frontmatter.lng ?? frontmatter.longitude ?? frontmatter.x,
    );

    const hasCoords = lat !== null && lon !== null && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
    const links = extractLinks(cache, frontmatter);

    const arc = parseStringArray(frontmatter.arc);
    const arcOrder = parseNumber(frontmatter.arc_order ?? frontmatter.arcOrder);
    return {
      id: file.path,
      file,
      title: stringOr(frontmatter.title, file.basename),
      lat: hasCoords ? lat : null,
      lon: hasCoords ? normalizeLongitude(lon as number) : null,
      type: stringOr(frontmatter.type ?? frontmatter.wb_kind, this.settings.defaultPinType),
      color: stringOr(frontmatter.color, this.settings.defaultColor),
      faction: optionalString(frontmatter.faction),
      summary: optionalString(frontmatter.summary),
      startYear: parseYear(frontmatter.start_year ?? frontmatter.startYear ?? frontmatter.start ?? frontmatter.year),
      endYear: parseYear(frontmatter.end_year ?? frontmatter.endYear ?? frontmatter.end),
      world: optionalString(frontmatter.world),
      wbKind: optionalString(frontmatter.wb_kind ?? frontmatter.kind),
      status: optionalString(frontmatter.status),
      culture: optionalString(frontmatter.culture),
      links,
      missingCoords: !hasCoords,
      arc,
      arcOrder: arcOrder ?? undefined,
      region: optionalString(frontmatter.region),
      linkedPin: optionalString(frontmatter.linked_pin ?? frontmatter.linkedPin),
    };
  }
}

function extractLinks(cache: { links?: { link: string }[]; frontmatterLinks?: { link: string }[] }, frontmatter: Frontmatter): string[] {
  const out = new Set<string>();
  for (const item of cache.links ?? []) {
    if (item.link) out.add(item.link);
  }
  for (const item of cache.frontmatterLinks ?? []) {
    if (item.link) out.add(item.link);
  }
  const rel = frontmatter.related;
  if (Array.isArray(rel)) {
    for (const v of rel) if (typeof v === "string" && v.trim()) out.add(v.replace(/^\[\[|\]\]$/g, "").trim());
  } else if (typeof rel === "string" && rel.trim()) {
    out.add(rel.replace(/^\[\[|\]\]$/g, "").trim());
  }
  return [...out].slice(0, 12);
}

function normalizeTag(tag: string): string {
  return tag.replace(/^#/, "").trim().toLowerCase();
}

function hasTag(
  cache: { tags?: { tag: string }[] },
  frontmatter: Frontmatter,
  tag: string,
): boolean {
  if (!tag) return false;

  const tags = new Set<string>();
  for (const item of cache.tags ?? []) {
    tags.add(item.tag.replace(/^#/, "").toLowerCase());
  }

  const frontmatterTags = frontmatter.tags ?? frontmatter.tag;
  if (typeof frontmatterTags === "string") {
    for (const item of frontmatterTags.split(",")) {
      tags.add(item.trim().replace(/^#/, "").toLowerCase());
    }
  } else if (Array.isArray(frontmatterTags)) {
    for (const item of frontmatterTags) {
      if (typeof item === "string") {
        tags.add(item.trim().replace(/^#/, "").toLowerCase());
      }
    }
  }

  return tags.has(tag);
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function parseStringArray(value: unknown): string[] | undefined {
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (!Array.isArray(value)) return undefined;
  const out = value.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean);
  return out.length ? out : undefined;
}

function parseNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}


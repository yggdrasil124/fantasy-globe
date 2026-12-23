import { App, normalizePath } from "obsidian";
import { ensureVaultFolder } from "./AssetConfig";
import { clampLatitude, normalizeLongitude } from "./geo";
import type {
  GlobeBorder,
  GlobeData,
  GlobeTimelineEvent,
  TimelineDefinition,
} from "./types";

export function emptyGlobeData(): GlobeData {
  return {
    borders: [],
    timelineEvents: [],
    routes: [],
    relations: [],
  };
}

export async function loadGlobeData(
  app: App,
  dataPath: string,
): Promise<GlobeData> {
  const path = normalizePath(dataPath);
  if (!(await app.vault.adapter.exists(path))) return emptyGlobeData();

  try {
    const raw = await app.vault.adapter.read(path);
    return normalizeGlobeData(JSON.parse(raw));
  } catch (error) {
    console.warn(`Fantasy Globe: could not read ${path}`, error);
    return emptyGlobeData();
  }
}

export async function saveGlobeData(
  app: App,
  dataPath: string,
  data: GlobeData,
): Promise<void> {
  const path = normalizePath(dataPath);
  const folder = path.split("/").slice(0, -1).join("/");
  if (folder) await ensureVaultFolder(app, folder);
  await app.vault.adapter.write(
    path,
    `${JSON.stringify(normalizeGlobeData(data), null, 2)}\n`,
  );
}

export function newGlobeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function normalizeGlobeData(input: unknown): GlobeData {
  const raw = asRecord(input);
  const borders = Array.isArray(raw?.borders)
    ? raw.borders
        .map((value, index) => normalizeBorder(value, index))
        .filter((value): value is GlobeBorder => value !== null)
    : [];
  const timelineEvents = Array.isArray(raw?.timelineEvents)
    ? raw.timelineEvents
        .map((value, index) => normalizeEvent(value, index))
        .filter((value): value is GlobeTimelineEvent => value !== null)
    : [];
  const routes = Array.isArray(raw?.routes)
    ? raw.routes.map((value, index) => normalizeRoute(value, index)).filter((v): v is import("./types").GlobeRoute => v !== null)
    : [];
  const relations = Array.isArray(raw?.relations)
    ? raw.relations.map((value, index) => normalizeRelation(value, index)).filter((v): v is import("./types").GlobeRelation => v !== null)
    : [];

  return {
    borders,
    timelineEvents,
    timeline: normalizeTimeline(raw?.timeline),
    routes,
    relations,
  };
}

function normalizeBorder(value: unknown, index: number): GlobeBorder | null {
  const raw = asRecord(value);
  if (!raw) return null;

  const points = Array.isArray(raw.points)
    ? raw.points
        .map((point) => asRecord(point))
        .filter((point): point is Record<string, unknown> => point !== null)
        .map((point) => ({
          lat: clampLatitude(finiteNumber(point.lat, 0)),
          lon: normalizeLongitude(finiteNumber(point.lon, 0)),
        }))
    : [];

  return {
    id: stringOr(raw.id, `border-${index}`),
    name: stringOr(raw.name, `Border ${index + 1}`),
    color: stringOr(raw.color, "#f4c95d"),
    fill: nullableString(raw.fill),
    points,
    faction: optionalString(raw.faction),
    eraStart: numberOrNull(raw.eraStart) ?? undefined,
    eraEnd: numberOrNull(raw.eraEnd) ?? undefined,
    notes: optionalString(raw.notes),
  };
}

function normalizeEvent(
  value: unknown,
  index: number,
): GlobeTimelineEvent | null {
  const raw = asRecord(value);
  if (!raw) return null;

  const year = numberOrNull(raw.year);
  if (year === null) return null;

  return {
    id: stringOr(raw.id, `event-${index}`),
    title: stringOr(raw.title, "Untitled event"),
    year,
    endYear: numberOrNull(raw.endYear) ?? undefined,
    description: optionalString(raw.description),
    wbKind: optionalString(raw.wbKind),
    characters: stringArray(raw.characters),
    location: optionalString(raw.location),
    arc: stringOrArray(raw.arc),
    arcOrder: numberOrNull(raw.arcOrder) ?? undefined,
    status: optionalString(raw.status),
  };
}

function normalizeRoute(value: unknown, index: number): import("./types").GlobeRoute | null {
  const raw = asRecord(value);
  if (!raw) return null;
  const points = Array.isArray(raw.points)
    ? raw.points.map((point) => asRecord(point)).filter((p): p is Record<string, unknown> => p !== null)
        .map((point) => ({ lat: clampLatitude(finiteNumber(point.lat, 0)), lon: normalizeLongitude(finiteNumber(point.lon, 0)) }))
    : [];
  if (points.length < 2) return null;
  const kind = stringOr(raw.kind, "other") as import("./types").GlobeRoute["kind"];
  return { id: stringOr(raw.id, `route-${index}`), name: stringOr(raw.name, `Route ${index + 1}`), color: stringOr(raw.color, "#7dd3fc"), kind, points, notes: optionalString(raw.notes) };
}

function normalizeRelation(value: unknown, index: number): import("./types").GlobeRelation | null {
  const raw = asRecord(value);
  if (!raw) return null;
  const from = optionalString(raw.from);
  const to = optionalString(raw.to);
  if (!from || !to) return null;
  const kind = stringOr(raw.kind, "other") as import("./types").GlobeRelation["kind"];
  return { id: stringOr(raw.id, `rel-${index}`), from, to, kind, notes: optionalString(raw.notes) };
}

function normalizeTimeline(value: unknown): TimelineDefinition | undefined {
  if (value === undefined) return undefined;
  const raw = asRecord(value);
  if (!raw) return undefined;

  const timeline: TimelineDefinition = {};
  const min = numberOrNull(raw.min);
  const max = numberOrNull(raw.max);
  const start = numberOrNull(raw.start);
  if (min !== null) timeline.min = min;
  if (max !== null) timeline.max = max;
  if (start !== null) timeline.start = start;
  return Object.keys(timeline).length > 0 ? timeline : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}


function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function stringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out = value.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean);
  return out.length ? out : undefined;
}

function stringOrArray(value: unknown): string | string[] | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  const arr = stringArray(value);
  return arr;
}

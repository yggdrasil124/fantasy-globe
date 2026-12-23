import { App, TFile } from "obsidian";
import type { GlobeBorder, GlobeData, PinRecord } from "./types";

export interface DossierTarget {
  kind: "pin" | "border";
  name: string;
  pin?: PinRecord;
  border?: GlobeBorder;
}

export interface DossierMatch {
  file: TFile;
  title: string;
  wbKind?: string;
  status?: string;
  year: number | null;
  summary?: string;
  reason: string;
}

export function collectDossierMatches(app: App, target: DossierTarget, files: TFile[]): DossierMatch[] {
  const out: DossierMatch[] = [];
  const name = target.name.toLowerCase();
  for (const file of files) {
    const cache = app.metadataCache.getFileCache(file);
    const fm = (cache?.frontmatter ?? {}) as Record<string, unknown>;
    const title = file.basename;
    const reasons: string[] = [];
    const region = str(fm.region).toLowerCase();
    const linkedPin = str(fm.linked_pin ?? fm.linkedPin).toLowerCase();
    const location = str(fm.location).toLowerCase();
    if (region && (region === name || region.includes(name))) reasons.push("region");
    if (linkedPin && linkedPin.includes(name.toLowerCase())) reasons.push("linked pin");
    if (location && location.includes(name.toLowerCase())) reasons.push("location");
    for (const l of cache?.links ?? []) {
      if (l.link.toLowerCase() === name) { reasons.push("wikilink"); break; }
    }
    if (target.pin && file.path === target.pin.file.path) reasons.push("primary note");
    if (!reasons.length) continue;
    out.push({
      file, title,
      wbKind: str(fm.wb_kind ?? fm.kind) || undefined,
      status: str(fm.status) || undefined,
      year: num(fm.start_year ?? fm.year ?? fm.startYear),
      summary: str(fm.summary) || undefined,
      reason: [...new Set(reasons)].join(", "),
    });
  }
  out.sort((a, b) => (a.year ?? 999999) - (b.year ?? 999999) || a.title.localeCompare(b.title));
  return out;
}

export function dossierTimelineEvents(target: DossierTarget, data: GlobeData): GlobeData["timelineEvents"] {
  const name = target.name.toLowerCase();
  return (data.timelineEvents ?? []).filter((e) => {
    const loc = (e.location ?? "").toLowerCase();
    return loc.includes(name) || (e.title.toLowerCase().includes(name));
  }).sort((a, b) => a.year - b.year);
}

function str(v: unknown): string { return typeof v === "string" ? v.trim() : ""; }
function num(v: unknown): number | null { return typeof v === "number" && Number.isFinite(v) ? v : null; }

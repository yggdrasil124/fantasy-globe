import { App, normalizePath, type TFile } from "obsidian";
import { ensureVaultFolder } from "./AssetConfig";
import type { PinDraft, CaptureDraft, NameDraft } from "./Modals";

export interface PinNoteInput extends PinDraft {
  lat: number;
  lon: number;
}

export async function createPinNote(
  app: App,
  folder: string,
  pinTag: string,
  input: PinNoteInput,
): Promise<TFile> {
  const targetFolder = normalizePath(folder);
  await ensureVaultFolder(app, targetFolder);

  const base = sanitizeFileName(input.title);
  let path = normalizePath(`${targetFolder}/${base}.md`);
  let suffix = 2;
  while (app.vault.getAbstractFileByPath(path)) {
    path = normalizePath(`${targetFolder}/${base} ${suffix}.md`);
    suffix += 1;
  }

  const content = [
    "---",
    `title: ${yamlString(input.title)}`,
    `lat: ${roundCoordinate(input.lat)}`,
    `lon: ${roundCoordinate(input.lon)}`,
    `type: ${yamlString(input.type)}`,
    `color: ${yamlString(input.color)}`,
    "tags:",
    `  - ${yamlString(pinTag)}`,
    "---",
    "",
    input.summary,
    "",
  ].join("\n");

  return app.vault.create(path, content);
}

export function sanitizeFileName(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^\.+|\.+$/g, "")
    .trim();
  return cleaned || "Note";
}

const KIND_FOLDERS: Record<string, string> = {
  name: "Name Bank",
  concept: "Concepts",
  character: "Characters",
  "plot-point": "Plot Points",
  fight: "Fights",
  system: "Systems",
  culture: "Culture",
  site: "Sites",
};

export function folderForKind(kind: string): string {
  return KIND_FOLDERS[kind] ?? "Inbox";
}

export async function createWorldbuildingNote(
  app: App,
  worldbuildingFolder: string,
  worldName: string,
  draft: CaptureDraft,
): Promise<TFile> {
  const folder = normalizePath(`${worldbuildingFolder}/${folderForKind(draft.kind)}`);
  await ensureVaultFolder(app, folder);
  const path = await uniquePath(app, folder, sanitizeFileName(draft.title));
  const content = [
    "---",
    `title: ${yamlString(draft.title)}`,
    `wb_kind: ${yamlString(draft.kind)}`,
    `status: ${yamlString(draft.status)}`,
    `world: ${yamlString(worldName)}`,
    "tags:",
    `  - ${yamlString("wb-" + draft.kind)}`,
    "---",
    "",
    draft.detail,
    "",
  ].join("\n");
  return app.vault.create(path, content);
}

export async function createNameNote(
  app: App,
  worldbuildingFolder: string,
  worldName: string,
  draft: NameDraft,
): Promise<TFile> {
  const folder = normalizePath(`${worldbuildingFolder}/Name Bank`);
  await ensureVaultFolder(app, folder);
  const path = await uniquePath(app, folder, sanitizeFileName(draft.name));
  const lines = [
    "---",
    `title: ${yamlString(draft.name)}`,
    `wb_kind: "name"`,
    `status: ${yamlString(draft.status)}`,
    `world: ${yamlString(worldName)}`,
    `culture: ${yamlString(draft.culture)}`,
    `language: ${yamlString(draft.language)}`,
    `gender: ${yamlString(draft.gender)}`,
    "available: true",
    "tags:",
    "  - \"wb-name\"",
    "---",
    "",
    draft.notes,
    "",
  ];
  return app.vault.create(path, lines.join("\n"));
}

export async function markNameUsed(app: App, file: TFile, usedBy: string): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    fm.available = false;
    fm.used_by = usedBy;
  });
}

export async function markNameAvailable(app: App, file: TFile): Promise<void> {
  await app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
    fm.available = true;
    delete fm.used_by;
  });
}

async function uniquePath(app: App, folder: string, base: string): Promise<string> {
  let path = normalizePath(`${folder}/${base}.md`);
  let suffix = 2;
  while (app.vault.getAbstractFileByPath(path)) {
    path = normalizePath(`${folder}/${base} ${suffix}.md`);
    suffix += 1;
  }
  return path;
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function roundCoordinate(value: number): number {
  return Math.round(value * 100000) / 100000;
}

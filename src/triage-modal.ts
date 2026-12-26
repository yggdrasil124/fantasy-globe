import { App, Modal, Notice, TFile, normalizePath } from "obsidian";
import type { GlobeBorder } from "./types";

export interface TriageContext {
  folder: string;
  pinTag: string;
  borders: GlobeBorder[];
  pinNotes: TFile[];
}

type WbKind = "Character" | "Plot Point" | "Site/Location" | "Culture/Faction" | "Concept/System";
type WbStatus = "Seed" | "Draft" | "Canon" | "Archive";

const KINDS: WbKind[] = ["Character", "Plot Point", "Site/Location", "Culture/Faction", "Concept/System"];
const STATUSES: WbStatus[] = ["Seed", "Draft", "Canon", "Archive"];

export class TriageModal extends Modal {
  private queue: TFile[] = [];
  private index = 0;
  private current: TFile | null = null;
  private previewEl!: HTMLElement;
  private metaEl!: HTMLElement;
  private counterEl!: HTMLElement;

  constructor(app: App, private readonly ctx: TriageContext) {
    super(app);
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("fg-triage-modal");
    this.titleEl.setText("Worldbuilding triage");

    this.counterEl = this.contentEl.createDiv({ cls: "fg-triage-counter" });
    this.metaEl = this.contentEl.createDiv({ cls: "fg-triage-meta" });
    this.previewEl = this.contentEl.createDiv({ cls: "fg-triage-preview" });

    const kindRow = this.contentEl.createDiv({ cls: "fg-tool-row fg-triage-row" });
    kindRow.createSpan({ cls: "fg-triage-label", text: "Kind" });
    for (const kind of KINDS) {
      this.smallBtn(kindRow, kind, () => void this.assignKind(kind));
    }

    const statusRow = this.contentEl.createDiv({ cls: "fg-tool-row fg-triage-row" });
    statusRow.createSpan({ cls: "fg-triage-label", text: "Status" });
    for (const status of STATUSES) {
      this.smallBtn(statusRow, status, () => void this.assignStatus(status));
    }

    const spatialRow = this.contentEl.createDiv({ cls: "fg-triage-row" });
    spatialRow.createSpan({ cls: "fg-triage-label", text: "Spatial link" });
    const spatialControls = spatialRow.createDiv({ cls: "fg-triage-spatial" });
    const select = spatialControls.createEl("select", { cls: "dropdown fg-triage-select" });
    select.createEl("option", { text: "Pick pin or region…", value: "" });
    const pinGroup = select.createEl("optgroup", { attr: { label: "Pins" } });
    for (const f of this.ctx.pinNotes) pinGroup.createEl("option", { text: `Pin: ${f.basename}`, value: `pin:${f.basename}` });
    const borderGroup = select.createEl("optgroup", { attr: { label: "Regions" } });
    for (const b of this.ctx.borders) borderGroup.createEl("option", { text: `Region: ${b.name}`, value: `region:${b.name}` });

    this.smallBtn(spatialControls, "Apply link", () => void this.applySpatial(select.value));
    this.smallBtn(spatialControls, "Add to Globe Queue", () => void this.addToGlobeQueue());

    const nav = this.contentEl.createDiv({ cls: "fg-tool-row fg-triage-row" });
    this.smallBtn(nav, "Skip / Next", () => this.next());
    this.smallBtn(nav, "Open note", () => { if (this.current) void this.app.workspace.getLeaf(false).openFile(this.current); });
    this.smallBtn(nav, "Close", () => this.close());

    await this.buildQueue();
    this.render();
  }

  onClose(): void { this.contentEl.empty(); }

  private async buildQueue(): Promise<void> {
    const folder = normalizePath(this.ctx.folder).replace(/\/+$/, "");
    const files = this.app.vault.getMarkdownFiles().filter((f) => f.path === folder || f.path.startsWith(folder + "/"));
    this.queue = files.filter((f) => this.needsTriage(f));
    // shuffle
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.index = 0;
  }

  private needsTriage(file: TFile): boolean {
    const fm = (this.app.metadataCache.getFileCache(file)?.frontmatter ?? {}) as Record<string, unknown>;
    const hasKind = typeof fm.wb_kind === "string" && fm.wb_kind.trim().length > 0;
    const hasStatus = typeof fm.status === "string" && fm.status.trim().length > 0;
    const hasLat = fm.lat !== undefined || fm.latitude !== undefined || fm.y !== undefined;
    const hasLon = fm.lon !== undefined || fm.lng !== undefined || fm.longitude !== undefined || fm.x !== undefined;
    const hasSpatial = (hasLat && hasLon) || (typeof fm.region === "string" && fm.region.trim()) || (typeof fm.linked_pin === "string" && fm.linked_pin.trim());
    return !hasKind || !hasStatus || !hasSpatial;
  }

  private render(): void {
    this.current = this.queue[this.index] ?? null;
    this.counterEl.setText(this.current ? `Card ${this.index + 1} of ${this.queue.length}` : "No unorganized notes found.");
    this.metaEl.empty();
    this.previewEl.empty();
    if (!this.current) {
      this.previewEl.createDiv({ cls: "fg-note", text: "Nothing to triage. Notes missing wb_kind, status, or spatial assignment appear here." });
      return;
    }
    const fm = (this.app.metadataCache.getFileCache(this.current)?.frontmatter ?? {}) as Record<string, unknown>;
    this.metaEl.createDiv({ cls: "fg-triage-title", text: this.current.basename });
    this.metaEl.createDiv({ cls: "fg-triage-frontmatter", text: `wb_kind: ${String(fm.wb_kind ?? "—")} · status: ${String(fm.status ?? "—")} · region: ${String(fm.region ?? fm.linked_pin ?? "—")}` });
    void this.loadPreview(this.current);
  }

  private async loadPreview(file: TFile): Promise<void> {
    const content = await this.app.vault.cachedRead(file);
    const body = content.replace(/^---[\s\S]*?---\n?/, "").trim().slice(0, 500);
    this.previewEl.setText(body || "(empty note)");
  }

  private async assignKind(kind: WbKind): Promise<void> {
    if (!this.current) return;
    await this.app.fileManager.processFrontMatter(this.current, (fm: Record<string, unknown>) => { fm.wb_kind = kind.toLowerCase(); });
    new Notice(`Kind: ${kind}`);
    this.render();
  }

  private async assignStatus(status: WbStatus): Promise<void> {
    if (!this.current) return;
    await this.app.fileManager.processFrontMatter(this.current, (fm: Record<string, unknown>) => { fm.status = status.toLowerCase(); });
    new Notice(`Status: ${status}`);
    this.render();
  }

  private async applySpatial(value: string): Promise<void> {
    if (!this.current || !value) { new Notice("Pick a pin or region first."); return; }
    const [kind, ...rest] = value.split(":");
    const name = rest.join(":");
    await this.app.fileManager.processFrontMatter(this.current, (fm: Record<string, unknown>) => {
      if (kind === "region") fm.region = name;
      else fm.linked_pin = `[[${name}]]`;
    });
    new Notice(`Linked to ${name}`);
    this.render();
  }

  private async addToGlobeQueue(): Promise<void> {
    if (!this.current) return;
    await this.app.fileManager.processFrontMatter(this.current, (fm: Record<string, unknown>) => {
      const tags: unknown = fm.tags;
      const arr = Array.isArray(tags) ? tags.map(String) : typeof tags === "string" ? tags.split(",").map((s) => s.trim()).filter(Boolean) : [];
      if (!arr.includes(this.ctx.pinTag)) arr.push(this.ctx.pinTag);
      fm.tags = arr;
      if (!fm.wb_kind) fm.wb_kind = "site";
    });
    new Notice("Added to Globe queue (To place).");
    this.render();
  }

  private next(): void {
    if (!this.queue.length) return;
    this.index = (this.index + 1) % this.queue.length;
    this.render();
  }

  private smallBtn(parent: HTMLElement, label: string, onClick: () => void): void {
    const b = parent.createEl("button", { cls: "fg-action-button", text: label, attr: { type: "button" } });
    b.addEventListener("click", onClick);
  }
}

import { Notice, Plugin, TFile } from "obsidian";
import { GlobeView, VIEW_TYPE } from "./GlobeView";
import { FantasyGlobeSettingTab } from "./SettingsTab";
import { DEFAULT_SETTINGS } from "./settings";
import { resolveWorldLayout } from "./AssetConfig";
import { QuickCaptureModal, NameBankModal } from "./Modals";
import { createNameNote, createWorldbuildingNote } from "./PinWriter";
import { TriageModal } from "./triage-modal";
import type { FantasyGlobeSettings } from "./types";

export default class FantasyGlobePlugin extends Plugin {
  settings: FantasyGlobeSettings = { ...DEFAULT_SETTINGS };
  private refreshTimer = 0;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(
      VIEW_TYPE,
      (leaf) => new GlobeView(leaf, this),
    );

    this.addRibbonIcon("globe-2", "Open Fantasy Globe", () => {
      void this.activateView();
    });

    this.addCommand({
      id: "open-fantasy-globe",
      name: "Open globe",
      callback: () => {
        void this.activateView();
      },
    });

    this.addCommand({
      id: "quick-capture-worldbuilding",
      name: "Quick capture worldbuilding note",
      callback: () => {
        const layout = resolveWorldLayout(this.settings);
        new QuickCaptureModal(this.app, (draft) => {
          void (async () => {
            const file = await createWorldbuildingNote(this.app, layout.worldbuildingFolder, layout.worldName || this.settings.activeWorld || "World", draft);
            await this.app.workspace.getLeaf(false).openFile(file);
            new Notice(`Created ${draft.kind}: ${draft.title}`);
          })();
        }).open();
      },
    });

    this.addCommand({
      id: "add-name-to-bank",
      name: "Add name to name bank",
      callback: () => {
        const layout = resolveWorldLayout(this.settings);
        new NameBankModal(this.app, (draft) => {
          void (async () => {
            const file = await createNameNote(this.app, layout.worldbuildingFolder, layout.worldName || this.settings.activeWorld || "World", draft);
            await this.app.workspace.getLeaf(false).openFile(file);
            new Notice(`Saved name: ${draft.name}`);
          })();
        }).open();
      },
    });

    this.addCommand({
      id: "open-random-seed",
      name: "Open random seed note",
      callback: () => {
        const layout = resolveWorldLayout(this.settings);
        const folder = layout.worldbuildingFolder;
        const files = this.app.vault.getMarkdownFiles().filter((f) => f.path === folder || f.path.startsWith(folder + "/"));
        const seeds: TFile[] = [];
        for (const f of files) {
          const fm = this.app.metadataCache.getFileCache(f)?.frontmatter as Record<string, unknown> | undefined;
          if (fm?.status === "seed") seeds.push(f);
        }
        if (!seeds.length) { new Notice("No seed notes found in this world's worldbuilding folder."); return; }
        const pick = seeds[Math.floor(Math.random() * seeds.length)];
        void this.app.workspace.getLeaf(false).openFile(pick);
      },
    });

    this.addCommand({
      id: "triage-unorganized-world-notes",
      name: "Triage unorganized world notes",
      callback: () => { void this.openTriage(); },
    });

    this.addCommand({
      id: "fold-backstory-into-lore-drawer",
      name: "Fold backstory into lore drawer",
      editorCallback: (editor) => {
        const sel = editor.getSelection();
        if (!sel.trim()) { new Notice("Select text to fold first."); return; }
        const folded = `> [!history]- Backstory & Lore\n` + sel.split("\n").map((l) => `> ${l}`).join("\n");
        editor.replaceSelection(folded);
      },
    });

    this.addCommand({
      id: "tag-lore-snippet",
      name: "Tag lore snippet",
      editorCallback: (editor) => {
        const sel = editor.getSelection();
        if (!sel.trim()) { new Notice("Select a snippet to tag first."); return; }
        const marker = "%%lore:arc-name%%";
        editor.replaceSelection(`${sel} ${marker}`);
        new Notice("Added lore marker. Replace arc-name with your arc/faction.");
      },
    });

    this.addSettingTab(new FantasyGlobeSettingTab(this.app, this));
  }

  onunload(): void {
    window.clearTimeout(this.refreshTimer);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      (await this.loadData()) as Partial<FantasyGlobeSettings> | null,
    );
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.scheduleViewRefresh();
  }

  async openTriage(): Promise<void> {
    const layout = resolveWorldLayout(this.settings);
    const folder = layout.worldbuildingFolder;
    const pinNotes = this.app.vault.getMarkdownFiles().filter((f) => f.path === folder || f.path.startsWith(folder + "/"));
    // load borders from globe-data.json
    let borders: import("./types").GlobeBorder[] = [];
    try {
      const raw = await this.app.vault.adapter.read(layout.dataPath);
      const data: unknown = JSON.parse(raw);
      if (
        data &&
        typeof data === "object" &&
        Array.isArray((data as { borders?: unknown }).borders)
      ) {
        borders = (data as { borders: import("./types").GlobeBorder[] }).borders;
      }
    } catch {
      // No globe-data.json yet; keep empty borders.
    }
    new TriageModal(this.app, { folder, pinTag: this.settings.pinTag, borders, pinNotes }).open();
  }

  async activateView(): Promise<void> {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await this.app.workspace.revealLeaf(leaf);
  }

  openSettings(): void {
    const setting = (
      this.app as unknown as {
        setting?: { open(): void; openTabById(id: string): void };
      }
    ).setting;
    if (!setting) return;
    setting.open();
    setting.openTabById(this.manifest.id);
  }

  private scheduleViewRefresh(): void {
    window.clearTimeout(this.refreshTimer);
    this.refreshTimer = window.setTimeout(() => {
      void this.refreshViews();
    }, 250);
  }

  private async refreshViews(): Promise<void> {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    await Promise.all(
      leaves.map(async (leaf) => {
        if (leaf.view instanceof GlobeView) {
          await leaf.view.refreshSettings();
        }
      }),
    );
  }
}

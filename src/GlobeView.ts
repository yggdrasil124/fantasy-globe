import {
  ItemView,
  Notice,
  TFile,
  setIcon,
  WorkspaceLeaf,
} from "obsidian";
import {
  loadWorldConfig,
  resolveWorldLayout,
  type LoadedWorld,
} from "./AssetConfig";
import { BorderLayer } from "./BorderLayer";
import { RouteLayer } from "./RouteLayer";
import { ArcOverlay } from "./arc-overlay";
import { legendForLayer, type LegendDef, type Rgb } from "./legends";
import { formatYear, type LatLon } from "./geo";
import {
  BorderEditorModal,
  EventEditorModal,
  PinEditorModal,
  QuickCaptureModal,
  NameBankModal,
  RouteEditorModal,
  type BorderDraft,
  type PinDraft,
  type RouteDraft,
  TextPromptModal,
} from "./Modals";
import { PinLayer } from "./PinLayer";
import { PinManager } from "./PinManager";
import { createPinNote, createWorldbuildingNote, createNameNote, markNameUsed, markNameAvailable } from "./PinWriter";
import { collectDossierMatches, dossierTimelineEvents, type DossierTarget } from "./dossier";
import { SceneManager } from "./SceneManager";
import { Timeline } from "./Timeline";
import {
  emptyGlobeData,
  loadGlobeData,
  newGlobeId,
  saveGlobeData,
} from "./WorldData";
import type {
  GlobeBorder,
  GlobeData,
  GlobeTimelineEvent,
  GlobeRoute,
  LayerDefinition,
  PinRecord,
} from "./types";
import type FantasyGlobePlugin from "./main";

export const VIEW_TYPE = "fantasy-globe-view";

type PanelMode = "layers" | "legend" | "edit" | "world";
type EditTool = "pin" | "border" | "route" | null;

export class GlobeView extends ItemView {
  private scene: SceneManager | null = null;
  private pinLayer: PinLayer | null = null;
  private pinManager: PinManager | null = null;
  private borderLayer: BorderLayer | null = null;
  private routeLayer: RouteLayer | null = null;
  private arcOverlay: ArcOverlay | null = null;
  private timeline: Timeline | null = null;
  private world: LoadedWorld | null = null;
  private worldData: GlobeData = emptyGlobeData();
  private latestPins: PinRecord[] = [];
  private mountId = 0;
  private closed = false;

  private stageEl: HTMLElement | null = null;
  private sceneEl: HTMLElement | null = null;
  private labelsEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private errorEl: HTMLElement | null = null;
  private tooltipEl: HTMLElement | null = null;
  private worldTitleEl: HTMLElement | null = null;
  private worldSubtitleEl: HTMLElement | null = null;
  private sidebarEl: HTMLElement | null = null;
  private timelineEl: HTMLElement | null = null;
  private timelineEventsEl: HTMLElement | null = null;
  private timelineRange: HTMLInputElement | null = null;
  private yearEl: HTMLElement | null = null;
  private labelsButton: HTMLButtonElement | null = null;
  private layersButton: HTMLButtonElement | null = null;
  private legendButton: HTMLButtonElement | null = null;
  private editButton: HTMLButtonElement | null = null;
  private worldButton: HTMLButtonElement | null = null;
  private timelineButton: HTMLButtonElement | null = null;
  private timelineVisible = true;
  private activeLayerGroup: string | null = null;
  private panelOpen = false;
  private panelMode: PanelMode = "layers";
  private legendPreviewId: string | null = null;
  private editTool: EditTool = null;
  private borderDraft: LatLon[] = [];
  private routeDraft: LatLon[] = [];
  private unplacedOnly = false;
  private pendingPlacePin: PinRecord | null = null;
  private dossierTarget: DossierTarget | null = null;
  private dossierTab: "overview" | "timeline" | "plot" = "overview";
  private activeArcs = new Set<string>();
  private heatmap = false;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly plugin: FantasyGlobePlugin,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.world?.config.name || "Fantasy Globe";
  }

  getIcon(): string {
    return "globe-2";
  }

  async onOpen(): Promise<void> {
    this.closed = false;
    await this.mount();
  }

  async onClose(): Promise<void> {
    this.closed = true;
    this.unmount();
  }

  async refreshSettings(): Promise<void> {
    const next = resolveWorldLayout(this.plugin.settings);
    const previous = this.world;
    if (
      !previous ||
      previous.worldFolder !== next.worldFolder ||
      previous.assetFolder !== next.assetFolder ||
      previous.worldbuildingFolder !== next.worldbuildingFolder ||
      previous.configPath !== next.configPath ||
      previous.dataPath !== next.dataPath
    ) {
      await this.mount();
      return;
    }

    this.scene?.applySettings(this.plugin.settings);
    this.pinLayer?.setLabelsVisible(this.plugin.settings.showLabels);
    this.borderLayer?.setLabelsVisible(
      this.plugin.settings.showBorderLabels,
    );
    this.labelsButton?.classList.toggle(
      "is-active",
      this.plugin.settings.showLabels,
    );
    this.pinManager?.refreshSoon();
    this.buildTimeline();
    this.renderPanel();
  }

  private async mount(): Promise<void> {
    const mountId = ++this.mountId;
    this.unmount();
    if (this.closed) return;

    this.contentEl.empty();
    this.contentEl.addClass("fantasy-globe-view");

    const shell = this.contentEl.createDiv({ cls: "fg-shell" });
    this.stageEl = shell.createDiv({ cls: "fg-stage" });
    this.sceneEl = this.stageEl.createDiv({ cls: "fg-scene" });
    this.labelsEl = this.stageEl.createDiv({ cls: "fg-labels" });
    this.statusEl = this.stageEl.createDiv({
      cls: "fg-status is-active",
      text: "Loading world…",
    });
    this.errorEl = this.stageEl.createDiv({ cls: "fg-error is-hidden" });
    this.tooltipEl = this.stageEl.createDiv({
      cls: "fg-tooltip is-hidden",
    });

    this.buildTopBar();
    this.sidebarEl = this.stageEl.createDiv({ cls: "fg-sidebar" });
    this.timelineEl = this.stageEl.createDiv({ cls: "fg-timeline" });

    try {
      const world = await loadWorldConfig(this.app, this.plugin.settings);
      if (mountId !== this.mountId) return;
      this.world = world;
      this.worldData = await loadGlobeData(this.app, world.dataPath);
      if (mountId !== this.mountId) return;
      this.updateHeader();
      this.renderPanel();
      this.buildTimeline();
      this.setStatus(world.usingFallback ? "Loading fallback world…" : null);

      const scene = new SceneManager(
        this.app,
        this.sceneEl,
        this.plugin.settings,
        {
          onStatus: (message) => this.setStatus(message),
          onError: (message) => this.showError(message),
          onPointerMove: (event) => this.pinLayer?.handlePointerMove(event),
          onPointerLeave: () => {
            this.pinLayer?.handlePointerLeave();
            this.hideTooltip();
          },
          onCanvasClick: (event) => this.handleCanvasClick(event),
          onFrame: () => {
            this.pinLayer?.refreshLabels();
            this.borderLayer?.refreshLabels();
          },
        },
      );
      this.scene = scene;

      await scene.initialize(
        world.config,
        world.folder,
        this.plugin.settings,
      );
      if (mountId !== this.mountId) {
        scene.dispose();
        return;
      }

      for (const layer of world.config.layers) {
        if (layer.kind !== "overlay" || layer.defaultVisible !== true) continue;
        try {
          await scene.setLayerVisible(layer.id, true);
        } catch (error) {
          this.showError(
            error instanceof Error ? error.message : String(error),
          );
        }
        if (mountId !== this.mountId) {
          scene.dispose();
          return;
        }
      }

      this.borderLayer = new BorderLayer(
        scene.camera,
        scene.globeGroup,
        scene.getCanvas(),
        this.labelsEl,
      );
      this.borderLayer.setBorders(this.worldData.borders);
      this.borderLayer.setDraft(this.borderDraft);
      this.borderLayer.setLabelsVisible(
        this.plugin.settings.showBorderLabels,
      );

      this.routeLayer = new RouteLayer(scene.globeGroup);
      this.routeLayer.setRoutes(this.worldData.routes ?? []);
      this.routeLayer.setDraft(this.routeDraft);

      this.arcOverlay = new ArcOverlay(scene.globeGroup);

      this.pinLayer = new PinLayer(
        scene.camera,
        scene.globeGroup,
        scene.getCanvas(),
        this.labelsEl,
        {
          onHover: (pin, x, y) => this.showTooltip(pin, x, y),
          onLeave: () => this.hideTooltip(),
          onOpen: (pin) => this.openPin(pin),
        },
      );
      this.pinLayer.setLabelsVisible(this.plugin.settings.showLabels);
      this.pinLayer.setPins(this.latestPins);
      this.applyTimelineFilter();

      this.pinManager = new PinManager(
        this.app,
        this.plugin.settings,
        (pins) => {
          this.latestPins = pins;
          this.pinLayer?.setPins(pins);
          this.applyTimelineFilter();
        },
        {
          pinTag: world.config.pinTag ?? this.plugin.settings.pinTag,
          folder: world.usingLegacy ? null : world.worldbuildingFolder,
        },
      );
      this.pinManager.start();

      this.renderPanel();
      scene.start();
      this.setStatus(null);
    } catch (error) {
      if (mountId !== this.mountId) return;
      this.showError(error instanceof Error ? error.message : String(error));
      this.setStatus(null);
      console.error("Fantasy Globe failed to load", error);
    }
  }

  private unmount(): void {
    this.hideTooltip();
    this.pinManager?.destroy();
    this.pinManager = null;
    this.pinLayer?.dispose();
    this.pinLayer = null;
    this.borderLayer?.dispose();
    this.borderLayer = null;
    this.routeLayer?.dispose();
    this.routeLayer = null;
    this.arcOverlay?.dispose();
    this.arcOverlay = null;
    this.scene?.stop();
    this.scene?.dispose();
    this.scene = null;
    this.timeline = null;
    this.world = null;
    this.worldData = emptyGlobeData();
    this.latestPins = [];
    this.borderDraft = [];
    this.editTool = null;
    this.panelOpen = false;
    this.sceneEl = null;
    this.labelsEl = null;
    this.statusEl = null;
    this.errorEl = null;
    this.tooltipEl = null;
    this.sidebarEl = null;
    this.timelineEl = null;
    this.timelineEventsEl = null;
    this.timelineRange = null;
    this.yearEl = null;
    this.labelsButton = null;
    this.layersButton = null;
    this.legendButton = null;
    this.editButton = null;
    this.timelineButton = null;
  }

  private buildTopBar(): void {
    if (!this.stageEl) return;
    const top = this.stageEl.createDiv({ cls: "fg-topbar" });
    const titleWrap = top.createDiv({ cls: "fg-title-wrap" });
    this.worldTitleEl = titleWrap.createDiv({ cls: "fg-title" });
    this.worldSubtitleEl = titleWrap.createDiv({ cls: "fg-subtitle" });

    const actions = top.createDiv({ cls: "fg-actions" });
    this.layersButton = this.iconButton(
      actions,
      "layers",
      "Layers",
      () => this.togglePanel("layers"),
    );
    this.legendButton = this.iconButton(
      actions,
      "palette",
      "Map key",
      () => this.togglePanel("legend"),
    );
    this.editButton = this.iconButton(
      actions,
      "pencil",
      "Edit map",
      () => this.togglePanel("edit"),
    );
    this.worldButton = this.iconButton(
      actions,
      "library-big",
      "Worldbuilding",
      () => this.togglePanel("world"),
    );
    this.timelineButton = this.iconButton(
      actions,
      "clock",
      "Timeline",
      () => {
        this.timelineVisible = !this.timelineVisible;
        this.applyTimelineVisibility();
      },
    );
    this.timelineButton.classList.toggle("is-active", this.timelineVisible);
    this.labelsButton = this.iconButton(
      actions,
      "tag",
      "Toggle pin labels",
      () => {
        this.plugin.settings.showLabels = !this.plugin.settings.showLabels;
        void this.plugin.saveSettings();
        this.pinLayer?.setLabelsVisible(this.plugin.settings.showLabels);
        this.labelsButton?.classList.toggle(
          "is-active",
          this.plugin.settings.showLabels,
        );
      },
    );
    this.labelsButton.classList.toggle(
      "is-active",
      this.plugin.settings.showLabels,
    );

    this.iconButton(actions, "rotate-ccw", "Reset view", () => {
      this.scene?.resetView();
    });

    this.iconButton(actions, "settings", "Fantasy Globe settings", () => {
      this.plugin.openSettings();
    });
  }

  private togglePanel(mode: PanelMode): void {
    if (this.panelOpen && this.panelMode === mode) {
      this.panelOpen = false;
    } else {
      this.panelOpen = true;
      this.panelMode = mode;
    }

    if (!this.panelOpen || this.panelMode !== "edit") {
      this.editTool = null;
      this.borderDraft = [];
      this.routeDraft = [];
      this.borderLayer?.setDraft([]);
      this.routeLayer?.setDraft([]);
    }
    if (this.panelMode !== "legend") this.legendPreviewId = null;
    this.renderPanel();
    if (this.panelOpen && (this.panelMode === "edit" || this.panelMode === "world")) {
      this.buildTimeline();
    }
  }

  private applyTimelineVisibility(): void {
    this.timelineEl?.classList.toggle("is-hidden", !this.timelineVisible);
    this.timelineButton?.classList.toggle(
      "is-active",
      this.timelineVisible,
    );
  }

  private renderPanel(): void {
    const sidebar = this.sidebarEl;
    if (!sidebar) return;

    sidebar.empty();
    sidebar.classList.toggle("is-open", this.panelOpen);
    this.stageEl?.classList.toggle("fg-sidebar-open", this.panelOpen);
    this.layersButton?.classList.toggle("is-active", this.panelOpen && this.panelMode === "layers");
    this.legendButton?.classList.toggle("is-active", this.panelOpen && this.panelMode === "legend");
    this.editButton?.classList.toggle("is-active", this.panelOpen && this.panelMode === "edit");
    this.worldButton?.classList.toggle("is-active", this.panelOpen && this.panelMode === "world");
    if (!this.panelOpen) return;

    const header = sidebar.createDiv({ cls: "fg-panel-header" });
    const tabs = header.createDiv({ cls: "fg-panel-tabs" });
    this.panelTab(tabs, "layers", "Layers");
    this.panelTab(tabs, "legend", "Key");
    this.panelTab(tabs, "edit", "Edit");
    this.panelTab(tabs, "world", "World");
    this.iconButton(header, "x", "Close panel", () => {
      this.panelOpen = false;
      this.legendPreviewId = null;
      this.editTool = null;
      this.borderDraft = [];
      this.routeDraft = [];
      this.borderLayer?.setDraft([]);
      this.routeLayer?.setDraft([]);
      this.renderPanel();
    });

    const content = sidebar.createDiv({ cls: "fg-panel-content" });
    if (this.panelMode === "layers") {
      if (this.world) this.buildLayersContent(content, this.world);
    } else if (this.panelMode === "legend") {
      this.buildLegendContent(content);
    } else if (this.panelMode === "edit") {
      this.buildEditContent(content);
    } else {
      this.buildWorldContent(content);
    }
  }

  private panelTab(
    parent: HTMLElement,
    mode: PanelMode,
    label: string,
  ): void {
    const button = parent.createEl("button", {
      cls: "fg-panel-tab",
      text: label,
      attr: { type: "button" },
    });
    button.classList.toggle("is-active", this.panelMode === mode);
    button.addEventListener("click", () => {
      if (this.panelMode === mode) return;
      this.panelMode = mode;
      if (mode !== "legend") this.legendPreviewId = null;
      if (mode !== "edit") {
        this.editTool = null;
        this.borderDraft = [];
        this.routeDraft = [];
        this.borderLayer?.setDraft([]);
        this.routeLayer?.setDraft([]);
      }
      this.renderPanel();
      if (mode === "edit" || mode === "world") this.buildTimeline();
    });
  }

  private buildLegendContent(parent: HTMLElement): void {
    if (!this.world) {
      parent.createDiv({ cls: "fg-note", text: "Load a world to see its map key." });
      return;
    }

    const layers = this.world.config.layers;
    const baseId = this.scene?.getBaseId() ?? null;
    const base = baseId
      ? layers.find((layer) => layer.id === baseId) ?? null
      : null;
    const preview = this.legendPreviewId
      ? layers.find((layer) => layer.id === this.legendPreviewId) ?? null
      : null;
    const target = preview ?? base;

    if (preview) {
      const bar = parent.createDiv({ cls: "fg-legend-current" });
      bar.createSpan({ cls: "fg-legend-current-label", text: "Previewing" });
      bar.createSpan({
        cls: "fg-legend-current-name",
        text: this.legendName(preview),
      });
      const back = bar.createEl("button", {
        cls: "fg-legend-back",
        text: "Show map's layer",
        attr: { type: "button" },
      });
      back.addEventListener("click", () => {
        this.legendPreviewId = null;
        this.renderPanel();
      });
    }

    if (target) {
      const def = legendForLayer(target);
      if (def) {
        this.renderLegendCard(parent, def);
      } else {
        parent.createDiv({
          cls: "fg-note",
          text: "No map key is available for this layer.",
        });
      }
    } else {
      parent.createDiv({
        cls: "fg-note",
        text: "Choose a base layer to see its map key.",
      });
    }

    this.renderLegendIndex(parent, layers, target?.id ?? null);
  }

  private legendName(layer: LayerDefinition): string {
    if (!layer.series) return layer.label;
    return `${layer.seriesLabel ?? layer.series} · ${layer.label}`;
  }

  private renderLegendCard(parent: HTMLElement, def: LegendDef): void {
    const card = parent.createDiv({ cls: "fg-legend-card" });
    card.createEl("h3", { cls: "fg-legend-title", text: def.title });
    if (def.subtitle) {
      card.createDiv({ cls: "fg-legend-sub", text: def.subtitle });
    }

    if (def.kind === "ramp" && def.stops?.length) {
      const gradient = card.createDiv({ cls: "fg-legend-gradient" });
      gradient.setCssStyles({ background: this.legendGradient(def) });
      if (def.marks?.length) {
        const marks = card.createDiv({ cls: "fg-legend-marks" });
        for (const [value, text] of def.marks) {
          const pct = this.legendPercent(def, value);
          const mark = marks.createSpan({ cls: "fg-legend-mark", text });
          mark.setCssStyles({ left: `${pct}%` });
          if (pct <= 6) mark.classList.add("is-start");
          else if (pct >= 94) mark.classList.add("is-end");
        }
      }
    } else if (def.kind === "swatches" && def.items?.length) {
      const grid = card.createDiv({ cls: "fg-legend-swatches" });
      for (const item of def.items) {
        const row = grid.createDiv({ cls: "fg-legend-swatch" });
        const chip = row.createSpan({ cls: "fg-legend-chip" });
        chip.setCssStyles({ background: this.rgbCss(item.color) });
        row.createSpan({ cls: "fg-legend-swatch-label", text: item.label });
        row.title = item.note ? `${item.label} — ${item.note}` : item.label;
      }
    }

    if (def.note) {
      card.createDiv({ cls: "fg-legend-note", text: def.note });
    }
  }

  private renderLegendIndex(
    parent: HTMLElement,
    layers: LayerDefinition[],
    currentId: string | null,
  ): void {
    const details = parent.createEl("details", { cls: "fg-legend-index" });
    details.createEl("summary", {
      cls: "fg-legend-index-summary",
      text: "All layer keys",
    });

    const groups = new Map<
      string,
      { label: string; layers: LayerDefinition[] }
    >();
    for (const layer of layers) {
      const id = layer.group ?? "layers";
      const entry = groups.get(id) ?? {
        label: layer.groupLabel ?? "Others",
        layers: [],
      };
      entry.layers.push(layer);
      groups.set(id, entry);
    }

    for (const group of groups.values()) {
      const section = details.createDiv({ cls: "fg-legend-index-group" });
      section.createDiv({
        cls: "fg-legend-index-heading",
        text: group.label,
      });
      for (const layer of group.layers) {
        const def = legendForLayer(layer);
        if (!def) continue;
        const button = section.createEl("button", {
          cls: "fg-legend-index-row",
          attr: { type: "button", title: def.title },
        });
        button.classList.toggle("is-current", layer.id === currentId);
        const chip = button.createSpan({ cls: "fg-legend-chip is-small" });
        this.paintLegendChip(chip, def);
        button.createSpan({
          cls: "fg-legend-index-label",
          text: this.legendName(layer),
        });
        button.addEventListener("click", () => {
          const baseId = this.scene?.getBaseId() ?? null;
          this.legendPreviewId = layer.id === baseId ? null : layer.id;
          this.renderPanel();
        });
      }
    }
  }

  private paintLegendChip(chip: HTMLElement, def: LegendDef): void {
    if (def.kind === "ramp" && def.stops?.length) {
      chip.setCssStyles({ background: this.legendGradient(def) });
      return;
    }
    if (def.kind === "swatches" && def.items?.length) {
      const colors = def.items
        .slice(0, 4)
        .map((item) => this.rgbCss(item.color));
      chip.setCssStyles({
        background:
          colors.length === 1
            ? colors[0]
            : `linear-gradient(to right, ${colors.join(", ")})`,
      });
      return;
    }
    chip.setCssStyles({ background: "var(--background-modifier-border)" });
  }

  private legendGradient(def: LegendDef): string {
    const stops = def.stops ?? [];
    const parts = stops.map(
      ([value, color]) =>
        `${this.rgbCss(color)} ${this.legendPercent(def, value).toFixed(2)}%`,
    );
    return `linear-gradient(to right, ${parts.join(", ")})`;
  }

  private legendPercent(def: LegendDef, value: number): number {
    const min = def.min ?? 0;
    const max = def.max ?? 1;
    let t: number;
    if (def.log) {
      const lo = Math.log1p(Math.max(0, min));
      const hi = Math.log1p(Math.max(0, max));
      t = (Math.log1p(Math.max(0, value)) - lo) / (hi - lo || 1);
    } else {
      t = (value - min) / (max - min || 1);
    }
    return Math.min(100, Math.max(0, t * 100));
  }

  private rgbCss(color: Rgb): string {
    return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  }

  private buildLayersContent(parent: HTMLElement, world: LoadedWorld): void {
    const baseLayers = world.config.layers.filter(
      (layer) => layer.kind === "base",
    );
    const overlays = world.config.layers.filter(
      (layer) => layer.kind === "overlay",
    );

    const groups = new Map<
      string,
      { label: string; layers: LayerDefinition[] }
    >();
    for (const layer of baseLayers) {
      const id = layer.group ?? "layers";
      const entry = groups.get(id) ?? {
        label: layer.groupLabel ?? "Layers",
        layers: [],
      };
      entry.layers.push(layer);
      groups.set(id, entry);
    }

    const currentBase =
      baseLayers.find((layer) => layer.id === this.scene?.getBaseId()) ??
      baseLayers.find((layer) => layer.defaultVisible !== false) ??
      baseLayers[0];

    if (!this.activeLayerGroup || !groups.has(this.activeLayerGroup)) {
      this.activeLayerGroup =
        currentBase?.group ?? [...groups.keys()][0] ?? null;
    }

    if (groups.size > 1) {
      const tabs = parent.createDiv({ cls: "fg-layer-tabs" });
      for (const [id, group] of groups) {
        const tab = tabs.createEl("button", {
          cls: "fg-layer-tab",
          text: group.label,
          attr: { type: "button" },
        });
        tab.classList.toggle("is-active", id === this.activeLayerGroup);
        tab.addEventListener("click", () => {
          this.activeLayerGroup = id;
          this.renderPanel();
        });
      }
    }

    const body = parent.createDiv({ cls: "fg-layer-body" });
    for (const [id, group] of groups) {
      if (id !== this.activeLayerGroup) continue;
      this.buildBaseGroup(body, group.layers, currentBase);
    }

    if (overlays.length) {
      parent.createEl("h3", { text: "Overlays", cls: "fg-subheading" });
      for (const layer of overlays) {
        this.buildOverlayRow(parent, layer);
      }
    }

    if (world.usingFallback) {
      parent.createDiv({
        cls: "fg-note",
        text: `No world.json found at ${world.configPath}. Using the built-in layer list.`,
      });
    }
  }

  private buildBaseGroup(
    parent: HTMLElement,
    layers: LayerDefinition[],
    currentBase: LayerDefinition | undefined,
  ): void {
    const series = new Map<string, LayerDefinition[]>();
    for (const layer of layers) {
      const key = layer.series ?? layer.id;
      const list = series.get(key) ?? [];
      list.push(layer);
      series.set(key, list);
    }

    for (const variants of series.values()) {
      if (variants.length === 1) {
        const layer = variants[0];
        const row = parent.createEl("label", { cls: "fg-layer-row" });
        const input = row.createEl("input", { type: "radio" });
        input.name = `fg-base-${this.mountId}`;
        input.checked = currentBase?.id === layer.id;
        input.addEventListener("change", () => {
          if (input.checked) this.selectBaseLayer(layer);
        });
        row.createSpan({
          cls: "fg-layer-label",
          text: layer.seriesLabel ?? layer.label,
        });
        if (layer.description) row.title = layer.description;
        continue;
      }

      const wrap = parent.createDiv({ cls: "fg-series" });
      const title = wrap.createDiv({
        cls: "fg-series-label",
        text: variants[0].seriesLabel ?? variants[0].label,
      });
      if (variants[0].description) title.title = variants[0].description;

      const buttons = wrap.createDiv({ cls: "fg-season-buttons" });
      for (const layer of variants) {
        const button = buttons.createEl("button", {
          cls: "fg-season-button",
          text: layer.label,
          attr: { type: "button" },
        });
        button.classList.toggle("is-active", currentBase?.id === layer.id);
        button.addEventListener("click", () => this.selectBaseLayer(layer));
      }
    }
  }

  private buildOverlayRow(
    parent: HTMLElement,
    layer: LayerDefinition,
  ): void {
    const row = parent.createEl("label", { cls: "fg-layer-row" });
    const input = row.createEl("input", { type: "checkbox" });
    const state = this.scene?.getLayerState(layer.id);
    input.checked = state?.visible ?? layer.defaultVisible === true;
    input.addEventListener("change", () => {
      this.runLayerChange(layer, input.checked);
    });
    row.createSpan({ cls: "fg-layer-label", text: layer.label });

    const opacityRow = parent.createDiv({ cls: "fg-opacity-row" });
    opacityRow.createSpan({ text: "Opacity" });
    const slider = opacityRow.createEl("input", { type: "range" });
    slider.min = "0";
    slider.max = "1";
    slider.step = "0.05";
    slider.value = String(
      state?.opacity ?? layer.opacity ?? this.plugin.settings.overlayOpacity,
    );
    slider.addEventListener("input", () => {
      const opacity = Number.parseFloat(slider.value);
      this.scene?.setLayerOpacity(layer.id, opacity);
    });

    if (!input.checked) opacityRow.addClass("is-dimmed");
    input.addEventListener("change", () => {
      opacityRow.classList.toggle("is-dimmed", !input.checked);
    });
  }

  private buildEditContent(parent: HTMLElement): void {
    const world = this.world;
    if (world?.usingFallback) {
      parent.createDiv({
        cls: "fg-note",
        text: "Set a world folder in settings to keep edits with a specific world.",
      });
    }

    parent.createEl("h3", { text: "Map tools" });
    const tools = parent.createDiv({ cls: "fg-tool-row" });
    this.toolButton(tools, "pin", "map-pin", "Place pin");
    this.toolButton(tools, "border", "pentagon", "Draw border");
    this.toolButton(tools, "route", "route", "Draw route");
    this.toolButton(tools, null, "hand", "Browse");

    if (this.editTool === "pin") {
      parent.createDiv({ cls: "fg-hint", text: "Tap the globe to place a pin." });
    }

    if (this.editTool === "border") {
      const info = parent.createDiv({ cls: "fg-hint" });
      info.setText(this.borderDraft.length ? `${this.borderDraft.length} point${this.borderDraft.length === 1 ? "" : "s"} placed.` : "Tap the globe to add border points.");
      const controls = parent.createDiv({ cls: "fg-tool-row" });
      this.actionButton(controls, "Finish", "check", this.borderDraft.length >= 2, () => this.finishBorder());
      this.actionButton(controls, "Undo", "undo-2", this.borderDraft.length > 0, () => { this.borderDraft.pop(); this.borderLayer?.setDraft(this.borderDraft); this.renderPanel(); });
      this.actionButton(controls, "Clear", "trash-2", this.borderDraft.length > 0, () => { this.borderDraft = []; this.borderLayer?.setDraft([]); this.renderPanel(); });
    }

    if (this.editTool === "route") {
      const info = parent.createDiv({ cls: "fg-hint" });
      info.setText(this.routeDraft.length ? `${this.routeDraft.length} point${this.routeDraft.length === 1 ? "" : "s"} placed.` : "Tap the globe to add route points (trade/migration/invasion/road).");
      const controls = parent.createDiv({ cls: "fg-tool-row" });
      this.actionButton(controls, "Finish", "check", this.routeDraft.length >= 2, () => this.finishRoute());
      this.actionButton(controls, "Undo", "undo-2", this.routeDraft.length > 0, () => { this.routeDraft.pop(); this.routeLayer?.setDraft(this.routeDraft); this.renderPanel(); });
      this.actionButton(controls, "Clear", "trash-2", this.routeDraft.length > 0, () => { this.routeDraft = []; this.routeLayer?.setDraft([]); this.renderPanel(); });
    }

    parent.createEl("h3", { text: "Borders", cls: "fg-subheading" });
    if (!this.worldData.borders.length) {
      parent.createDiv({
        cls: "fg-note",
        text: "No borders yet. Choose Draw border and tap the globe.",
      });
    } else {
      for (const border of this.worldData.borders) {
        this.borderRow(parent, border);
      }
    }

    parent.createEl("h3", { text: "Timeline", cls: "fg-subheading" });
    this.buildTimelineRangeForm(parent);

    parent.createEl("h3", { text: "Events", cls: "fg-subheading" });
    if (!this.worldData.timelineEvents.length) {
      parent.createDiv({
        cls: "fg-note",
        text: "No timeline events yet.",
      });
    } else {
      for (const event of this.sortedEvents()) {
        this.eventRow(parent, event);
      }
    }
    this.actionButton(
      parent,
      "Add event",
      "plus",
      true,
      () => this.openEventEditor(),
      "fg-wide-button",
    );

    if (world) {
      parent.createDiv({
        cls: "fg-panel-footnote",
        text: `Data: ${world.dataPath}`,
      });
    }
  }

  private toolButton(
    parent: HTMLElement,
    tool: EditTool,
    icon: string,
    label: string,
  ): void {
    const button = parent.createEl("button", {
      cls: "fg-tool-button",
      attr: { type: "button", title: label, "aria-label": label },
    });
    setIcon(button, icon);
    button.createSpan({ text: label });
    button.classList.toggle("is-active", this.editTool === tool);
    button.addEventListener("click", () => {
      this.editTool = tool;
      if (tool !== "border") {
        this.borderDraft = [];
        this.borderLayer?.setDraft([]);
      }
      this.renderPanel();
    });
  }

  private actionButton(
    parent: HTMLElement,
    label: string,
    icon: string,
    enabled: boolean,
    onClick: () => void,
    extraClass?: string,
  ): void {
    const button = parent.createEl("button", {
      cls: `fg-action-button${extraClass ? ` ${extraClass}` : ""}`,
      attr: { type: "button" },
    });
    setIcon(button, icon);
    button.createSpan({ text: label });
    button.disabled = !enabled;
    button.addEventListener("click", onClick);
  }

  private borderRow(parent: HTMLElement, border: GlobeBorder): void {
    const row = parent.createDiv({ cls: "fg-edit-row" });
    const label = row.createDiv({ cls: "fg-edit-label" });
    label.createSpan({ text: border.name });
    label.createSpan({
      cls: "fg-edit-meta",
      text: `${border.points.length} pts`,
    });
    this.iconButton(row, "pencil", `Edit ${border.name}`, () => {
      this.openBorderEditor(border);
    });
    this.iconButton(row, "trash-2", `Delete ${border.name}`, () => {
      this.worldData.borders = this.worldData.borders.filter(
        (value) => value.id !== border.id,
      );
      this.borderLayer?.setBorders(this.worldData.borders);
      void this.persistWorldData();
      this.renderPanel();
    });
  }

  private eventRow(
    parent: HTMLElement,
    event: GlobeTimelineEvent,
  ): void {
    const row = parent.createDiv({ cls: "fg-edit-row" });
    const jump = row.createEl("button", {
      cls: "fg-event-jump",
      attr: { type: "button" },
    });
    jump.createSpan({ text: event.title });
    jump.createSpan({
      cls: "fg-edit-meta",
      text:
        event.endYear === undefined
          ? formatYear(event.year)
          : `${formatYear(event.year)} – ${formatYear(event.endYear)}`,
    });
    jump.addEventListener("click", () => this.setTimelineYear(event.year));
    this.iconButton(row, "trash-2", `Delete ${event.title}`, () => {
      this.worldData.timelineEvents = this.worldData.timelineEvents.filter(
        (value) => value.id !== event.id,
      );
      void this.persistWorldData();
      this.buildTimeline();
      this.renderPanel();
    });
  }

  private buildTimelineRangeForm(parent: HTMLElement): void {
    const world = this.world;
    if (!world) return;
    const min =
      this.worldData.timeline?.min ??
      world.config.timeline?.min ??
      this.plugin.settings.timelineMin;
    const max =
      this.worldData.timeline?.max ??
      world.config.timeline?.max ??
      this.plugin.settings.timelineMax;
    const start =
      this.worldData.timeline?.start ??
      world.config.timeline?.start ??
      this.plugin.settings.timelineStart;

    const form = parent.createDiv({ cls: "fg-range-form" });
    const minInput = this.numberField(form, "Min", min);
    const maxInput = this.numberField(form, "Max", max);
    const startInput = this.numberField(form, "Start", start);
    this.actionButton(form, "Apply range", "check", true, () => {
      const parsedMin = Number.parseFloat(minInput.value);
      const parsedMax = Number.parseFloat(maxInput.value);
      const parsedStart = Number.parseFloat(startInput.value);
      if (
        !Number.isFinite(parsedMin) ||
        !Number.isFinite(parsedMax) ||
        !Number.isFinite(parsedStart)
      ) {
        this.showError("Timeline range needs valid numbers.");
        return;
      }
      this.worldData.timeline = {
        min: parsedMin,
        max: parsedMax,
        start: parsedStart,
      };
      void this.persistWorldData();
      this.buildTimeline();
      this.setTimelineYear(parsedStart);
      this.renderPanel();
    });
  }

  private numberField(
    parent: HTMLElement,
    label: string,
    value: number,
  ): HTMLInputElement {
    const wrap = parent.createEl("label", { cls: "fg-number-field" });
    wrap.createSpan({ text: label });
    const input = wrap.createEl("input", { type: "number" });
    input.value = String(value);
    return input;
  }

  private buildWorldContent(parent: HTMLElement): void {
    const world = this.world;
    if (!world) { parent.createDiv({ cls: "fg-note", text: "No world loaded." }); return; }

    parent.createEl("h3", { text: "Capture" });
    const cap = parent.createDiv({ cls: "fg-tool-row" });
    this.actionButton(cap, "Quick capture", "plus", true, () => this.openQuickCapture(), "fg-wide-button");
    this.actionButton(cap, "Add name", "whole-word", true, () => this.openNameBank(), "fg-wide-button");
    this.actionButton(cap, "Random seed", "shuffle", true, () => this.openRandomSeed(), "fg-wide-button");

    // To-place queue
    const unplaced = this.latestPins.filter((p) => p.missingCoords);
    parent.createEl("h3", { text: `To place (${unplaced.length})`, cls: "fg-subheading" });
    if (!unplaced.length) {
      parent.createDiv({ cls: "fg-note", text: "No unplaced notes. Notes with #world-pin but no lat/lon appear here." });
    } else {
      for (const pin of unplaced.slice(0, 30)) {
        const row = parent.createDiv({ cls: "fg-edit-row" });
        const label = row.createDiv({ cls: "fg-edit-label" });
        label.createSpan({ text: pin.title });
        label.createSpan({ cls: "fg-edit-meta", text: [pin.wbKind || pin.type, pin.status].filter(Boolean).join(" · ") || "unplaced" });
        this.iconButton(row, "map-pin", `Place ${pin.title}`, () => { this.editTool = "pin"; this.pendingPlacePin = pin; this.renderPanel(); new Notice(`Tap the globe to place "${pin.title}".`); });
        this.iconButton(row, "file-text", `Open ${pin.title}`, () => { void this.app.workspace.getLeaf("tab").openFile(pin.file); });
      }
    }

    // Name bank
    const names = this.latestPins.filter((p) => (p.wbKind === "name") || p.type === "name");
    parent.createEl("h3", { text: `Name bank (${names.length})`, cls: "fg-subheading" });
    if (!names.length) {
      parent.createDiv({ cls: "fg-note", text: "No names yet. Use “Add name” to store one." });
    } else {
      const cultures = [...new Set(names.map((n) => n.culture || "(no culture)"))].sort();
      for (const culture of cultures.slice(0, 8)) {
        const group = names.filter((n) => (n.culture || "(no culture)") === culture);
        parent.createDiv({ cls: "fg-legend-index-heading", text: culture });
        for (const n of group.slice(0, 20)) {
          const row = parent.createDiv({ cls: "fg-edit-row" });
          const label = row.createDiv({ cls: "fg-edit-label" });
          label.createSpan({ text: n.title });
          const fm = this.app.metadataCache.getFileCache(n.file)?.frontmatter;
          const available = fm?.available !== false;
          const usedBy = typeof fm?.used_by === "string" ? fm.used_by : "";
          label.createSpan({ cls: "fg-edit-meta", text: available ? "available" : `used${usedBy ? ` by ${usedBy}` : ""}` });
          this.iconButton(row, available ? "check" : "rotate-ccw", available ? "Mark used" : "Mark available", () => {
            void (async () => {
              if (available) { await markNameUsed(this.app, n.file, "assigned"); new Notice(`Marked used: ${n.title}`); }
              else { await markNameAvailable(this.app, n.file); new Notice(`Marked available: ${n.title}`); }
              this.pinManager?.refreshSoon(); this.renderPanel();
            })();
          });
          this.iconButton(row, "file-text", `Open ${n.title}`, () => { void this.app.workspace.getLeaf("tab").openFile(n.file); });
        }
      }
    }

    // Dossier
    parent.createEl("h3", { text: "Dossier", cls: "fg-subheading" });
    if (!this.dossierTarget) {
      parent.createDiv({ cls: "fg-note", text: "Open a dossier from a pin popup (click pin, then Open dossier) or pick a border below." });
      const row = parent.createDiv({ cls: "fg-tool-row" });
      const sel = row.createEl("select", { cls: "dropdown fg-triage-select" });
      sel.createEl("option", { text: "Pick border…", value: "" });
      for (const b of this.worldData.borders) sel.createEl("option", { text: b.name, value: b.id });
      this.actionButton(row, "Open border dossier", "book-open", true, () => {
        const b = this.worldData.borders.find((x) => x.id === sel.value);
        if (b) { this.dossierTarget = { kind: "border", name: b.name, border: b }; this.dossierTab = "overview"; this.renderPanel(); }
      });
    } else {
      this.renderDossier(parent, this.dossierTarget);
    }

    // Arc overlays
    parent.createEl("h3", { text: "Arc / plotline overlays", cls: "fg-subheading" });
    const arcs = this.collectArcs();
    if (!arcs.length) {
      parent.createDiv({ cls: "fg-note", text: "No arcs yet. Add frontmatter `arc: \"Main Rebellion\"` (or a list) to notes/events." });
    } else {
      const colors = this.arcColorMap();
      for (const arc of arcs) {
        const row = parent.createEl("label", { cls: "fg-layer-row" });
        const cb = row.createEl("input", { type: "checkbox" });
        cb.checked = this.activeArcs.has(arc);
        cb.addEventListener("change", () => { if (cb.checked) this.activeArcs.add(arc); else this.activeArcs.delete(arc); this.refreshArcs(); });
        const dot = row.createSpan({ cls: "fg-arc-dot" });
        dot.setCssStyles({ background: colors.get(arc) ?? "#f4c95d" });
        row.createSpan({ cls: "fg-layer-label", text: arc });
      }
    }

    // ADHD helpers
    parent.createEl("h3", { text: "Momentum", cls: "fg-subheading" });
    const momentum = parent.createDiv({ cls: "fg-tool-row" });
    this.actionButton(momentum, "Triage notes", "check-check", true, () => { void this.plugin.openTriage(); });
    this.actionButton(momentum, "Random spark", "sparkles", true, () => this.showRandomSpark(parent));
    this.actionButton(momentum, "Where was I?", "clock-3", true, () => this.showRecentWorldNotes(parent));

    // Routes list
    const routes = this.worldData.routes ?? [];
    parent.createEl("h3", { text: `Routes (${routes.length})`, cls: "fg-subheading" });
    if (!routes.length) {
      parent.createDiv({ cls: "fg-note", text: "No routes yet. In Edit tab choose Draw route, tap points, Finish." });
    } else {
      for (const route of routes) {
        const row = parent.createDiv({ cls: "fg-edit-row" });
        const label = row.createDiv({ cls: "fg-edit-label" });
        label.createSpan({ text: route.name });
        label.createSpan({ cls: "fg-edit-meta", text: `${route.kind} · ${route.points.length} pts` });
        this.iconButton(row, "trash-2", `Delete ${route.name}`, () => {
          this.worldData.routes = (this.worldData.routes ?? []).filter((r) => r.id !== route.id);
          this.routeLayer?.setRoutes(this.worldData.routes ?? []);
          void this.persistWorldData();
          this.renderPanel();
        });
      }
    }

    parent.createEl("h3", { text: "Recent world notes", cls: "fg-subheading" });
    const recent = [...this.latestPins].filter((p) => !p.missingCoords || p.wbKind).slice(0, 12);
    for (const pin of recent) {
      const row = parent.createDiv({ cls: "fg-edit-row" });
      const label = row.createDiv({ cls: "fg-edit-label" });
      label.createSpan({ text: pin.title });
      label.createSpan({ cls: "fg-edit-meta", text: [pin.wbKind || pin.type, pin.status, pin.missingCoords ? "unplaced" : "placed"].filter(Boolean).join(" · ") });
      this.iconButton(row, "file-text", `Open ${pin.title}`, () => { void this.app.workspace.getLeaf("tab").openFile(pin.file); });
    }

    parent.createDiv({ cls: "fg-panel-footnote", text: `Capture uses folders under ${world.worldbuildingFolder}.` });
  }

  private openQuickCapture(): void {
    const world = this.world; if (!world) return;
    new QuickCaptureModal(this.app, (draft) => {
      void (async () => {
        const file = await createWorldbuildingNote(this.app, world.worldbuildingFolder, world.worldName || world.config.name, draft);
        this.pinManager?.refreshSoon();
        await this.app.workspace.getLeaf(false).openFile(file);
        new Notice(`Created ${draft.kind}: ${draft.title}`);
      })();
    }).open();
  }

  private openNameBank(): void {
    const world = this.world; if (!world) return;
    new NameBankModal(this.app, (draft) => {
      void (async () => {
        const file = await createNameNote(this.app, world.worldbuildingFolder, world.worldName || world.config.name, draft);
        this.pinManager?.refreshSoon();
        await this.app.workspace.getLeaf(false).openFile(file);
        new Notice(`Saved name: ${draft.name}`);
      })();
    }).open();
  }

  private openRandomSeed(): void {
    const world = this.world; if (!world) return;
    const folder = world.worldbuildingFolder;
    const files = this.app.vault.getMarkdownFiles().filter((f) => f.path === folder || f.path.startsWith(folder + "/"));
    const seeds = files.filter((f) => {
      const fm = this.app.metadataCache.getFileCache(f)?.frontmatter;
      return fm?.status === "seed";
    });
    if (!seeds.length) { new Notice("No seed notes found."); return; }
    void this.app.workspace.getLeaf(false).openFile(seeds[Math.floor(Math.random() * seeds.length)]);
  }

  private finishRoute(): void {
    if (this.routeDraft.length < 2) return;
    const defaults: RouteDraft = { name: "", color: "#7dd3fc", kind: "trade", notes: "" };
    new RouteEditorModal(this.app, defaults, (draft) => {
      const route: GlobeRoute = { id: newGlobeId("route"), name: draft.name, color: draft.color, kind: draft.kind, notes: draft.notes || undefined, points: this.routeDraft.map((p) => ({ ...p })) };
      this.worldData.routes = [...(this.worldData.routes ?? []), route];
      this.routeDraft = [];
      this.routeLayer?.setDraft([]);
      this.routeLayer?.setRoutes(this.worldData.routes ?? []);
      void this.persistWorldData();
      this.editTool = null;
      this.renderPanel();
    }).open();
  }

  private renderDossier(parent: HTMLElement, target: DossierTarget): void {
    const box = parent.createDiv({ cls: "fg-dossier" });
    const head = box.createDiv({ cls: "fg-dossier-head" });
    head.createDiv({ cls: "fg-dossier-title", text: target.name });
    this.actionButton(head, "Close", "x", true, () => { this.dossierTarget = null; this.renderPanel(); });

    const tabs = box.createDiv({ cls: "fg-tool-row" });
    for (const t of ["overview","timeline","plot"] as const) {
      const b = tabs.createEl("button", { cls: "fg-panel-tab" + (this.dossierTab===t?" is-active":""), text: t === "plot" ? "Plotlines" : t.charAt(0).toUpperCase()+t.slice(1), attr: { type: "button" } });
      b.addEventListener("click", () => { this.dossierTab = t; this.renderPanel(); });
    }

    const world = this.world;
    const folder = world?.worldbuildingFolder ?? "";
    const files = this.app.vault.getMarkdownFiles().filter((f) => !folder || f.path === folder || f.path.startsWith(folder + "/"));
    const matches = collectDossierMatches(this.app, target, files);
    const events = dossierTimelineEvents(target, this.worldData);

    if (this.dossierTab === "overview") {
      const meta = box.createDiv({ cls: "fg-note" });
      if (target.pin) meta.setText([target.pin.type, target.pin.faction, target.pin.status, target.pin.summary].filter(Boolean).join(" · ") || "No summary yet.");
      else if (target.border) meta.setText([target.border.faction, target.border.notes].filter(Boolean).join(" · ") || "No border notes yet.");
      if (target.pin) this.actionButton(box, "Open primary note", "file-text", true, () => { void this.app.workspace.getLeaf(false).openFile(target.pin!.file); });
      box.createDiv({ cls: "fg-edit-meta", text: `${matches.length} linked notes · ${events.length} timeline events` });
    } else if (this.dossierTab === "timeline") {
      for (const ev of events) {
        const row = box.createDiv({ cls: "fg-edit-row" });
        const label = row.createDiv({ cls: "fg-edit-label" });
        label.createSpan({ text: ev.title });
        label.createSpan({ cls: "fg-edit-meta", text: formatYear(ev.year) + (ev.arc ? ` · arc: ${Array.isArray(ev.arc)?ev.arc.join(", "):ev.arc}` : "") });
      }
      const undated = matches.filter((m) => m.year === null);
      const dated = matches.filter((m) => m.year !== null);
      for (const m of dated) this.dossierMatchRow(box, m, true);
      if (undated.length) {
        box.createDiv({ cls: "fg-legend-index-heading", text: "Origins / Undated" });
        for (const m of undated) this.dossierMatchRow(box, m, false);
      }
      if (!events.length && !matches.length) box.createDiv({ cls: "fg-note", text: "No linked notes/events yet. Add frontmatter region/location/linked_pin or a wikilink to this name." });
    } else {
      const plots = matches.filter((m) => (m.wbKind ?? "").toLowerCase().includes("plot") || m.status === "seed");
      if (!plots.length) box.createDiv({ cls: "fg-note", text: "No plot/seed notes linked here yet." });
      for (const m of plots) this.dossierMatchRow(box, m, true);
      this.actionButton(box, "Quick-link note to here", "link", true, () => this.quickLinkNoteToTarget(target));
    }
  }

  private dossierMatchRow(parent: HTMLElement, m: { file: TFile; title: string; wbKind?: string; status?: string; year: number | null; reason: string }, showYear: boolean): void {
    const row = parent.createDiv({ cls: "fg-edit-row" });
    const label = row.createDiv({ cls: "fg-edit-label" });
    label.createSpan({ text: m.title });
    label.createSpan({ cls: "fg-edit-meta", text: [showYear && m.year !== null ? formatYear(m.year) : null, m.wbKind, m.status, m.reason].filter(Boolean).join(" · ") });
    this.iconButton(row, "file-text", `Open ${m.title}`, () => { void this.app.workspace.getLeaf("tab").openFile(m.file); });
  }

  private quickLinkNoteToTarget(target: DossierTarget): void {
    const world = this.world; if (!world) return;
    const folder = world.worldbuildingFolder;
    const files = this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith(folder + "/"));
    const names = files.map((f) => f.basename).sort();
    new TextPromptModal(this.app, {
      title: `Link a note to ${target.name}`,
      label: "Note name",
      placeholder: names[0] ?? "Note name",
      description: names.slice(0, 30).join(", ") + (names.length > 30 ? "…" : ""),
      submitLabel: "Link",
    }, (pick) => {
      const file = files.find((f) => f.basename.toLowerCase() === pick.toLowerCase());
      if (!file) { new Notice("Note not found."); return; }
      void this.app.fileManager.processFrontMatter(file, (fm: Record<string, unknown>) => {
        if (target.kind === "border") fm.region = target.name;
        else fm.linked_pin = `[[${target.name}]]`;
      }).then(() => { new Notice(`Linked ${file.basename} to ${target.name}`); this.pinManager?.refreshSoon(); this.renderPanel(); });
    }).open();
  }

  private showRandomSpark(parent: HTMLElement): void {
    const pool = this.latestPins.filter((p) => p.wbKind || p.type);
    if (pool.length < 2) { new Notice("Need at least 2 world notes for a spark."); return; }
    const a = pool[Math.floor(Math.random()*pool.length)];
    let b = pool[Math.floor(Math.random()*pool.length)];
    let guard = 0; while (b.id === a.id && guard++ < 10) b = pool[Math.floor(Math.random()*pool.length)];
    const box = parent.createDiv({ cls: "fg-note" });
    box.setText(`How do "${a.title}" (${a.wbKind||a.type}) and "${b.title}" (${b.wbKind||b.type}) connect?`);
    this.actionButton(box, "Jot connection", "pen-line", true, () => {
      new TextPromptModal(this.app, {
        title: "Jot connection",
        label: `Connection between ${a.title} and ${b.title}`,
        placeholder: "Describe the connection",
        submitLabel: "Save",
      }, (text) => {
        this.worldData.relations = [...(this.worldData.relations ?? []), { id: newGlobeId("rel"), from: a.title, to: b.title, kind: "other", notes: text }];
        void this.persistWorldData();
        new Notice("Connection saved to globe-data.json relations.");
      }).open();
    });
  }

  private showRecentWorldNotes(parent: HTMLElement): void {
    const world = this.world; if (!world) return;
    const folder = world.worldbuildingFolder;
    const files = this.app.vault.getMarkdownFiles().filter((f) => f.path.startsWith(folder + "/"));
    const recent = files.sort((a,b)=> (b.stat?.mtime ?? 0) - (a.stat?.mtime ?? 0)).slice(0,3);
    const box = parent.createDiv({ cls: "fg-note" });
    if (!recent.length) { box.setText("No worldbuilding notes found."); return; }
    box.empty();
    box.createDiv({ cls: "fg-legend-index-heading", text: "Where was I?" });
    for (const f of recent) {
      const row = box.createDiv({ cls: "fg-edit-row" });
      const fm = this.app.metadataCache.getFileCache(f)?.frontmatter;
      const label = row.createDiv({ cls: "fg-edit-label" });
      label.createSpan({ text: f.basename });
      label.createSpan({ cls: "fg-edit-meta", text: String(fm?.wb_kind ?? fm?.type ?? "note") });
      this.iconButton(row, "file-text", `Open ${f.basename}`, () => { void this.app.workspace.getLeaf(false).openFile(f); });
    }
  }

  private finishBorder(): void {
    if (this.borderDraft.length < 2) return;
    const defaults: BorderDraft = {
      name: "",
      color: "#7dd3fc",
      fill: null,
    };
    new BorderEditorModal(this.app, defaults, "New border", (draft) => {
      const border: GlobeBorder = {
        id: newGlobeId("border"),
        name: draft.name,
        color: draft.color,
        fill: draft.fill,
        points: this.borderDraft.map((point) => ({ ...point })),
      };
      this.worldData.borders.push(border);
      this.borderDraft = [];
      this.borderLayer?.setDraft([]);
      this.borderLayer?.setBorders(this.worldData.borders);
      void this.persistWorldData();
      this.editTool = null;
      this.renderPanel();
    }).open();
  }

  private openBorderEditor(border: GlobeBorder): void {
    const defaults: BorderDraft = {
      name: border.name,
      color: border.color,
      fill: border.fill ?? null,
    };
    new BorderEditorModal(this.app, defaults, "Edit border", (draft) => {
      border.name = draft.name;
      border.color = draft.color;
      border.fill = draft.fill;
      this.borderLayer?.setBorders(this.worldData.borders);
      void this.persistWorldData();
      this.renderPanel();
    }).open();
  }

  private openEventEditor(): void {
    new EventEditorModal(
      this.app,
      {
        title: "",
        year: this.timeline?.getYear() ?? this.plugin.settings.timelineStart,
      },
      (draft) => {
        this.worldData.timelineEvents.push({
          id: newGlobeId("event"),
          title: draft.title,
          year: draft.year,
          endYear: draft.endYear,
          description: draft.description,
        });
        void this.persistWorldData();
        this.buildTimeline();
        this.renderPanel();
      },
    ).open();
  }

  private openPinEditor(latlon: LatLon): void {
    const defaults: PinDraft = {
      title: "",
      type: this.plugin.settings.defaultPinType,
      color: this.plugin.settings.defaultColor,
      summary: "",
    };
    new PinEditorModal(this.app, defaults, (draft) => {
      void this.createPin(latlon, draft);
    }).open();
  }

  private async placePendingPin(pin: PinRecord, latlon: LatLon): Promise<void> {
    try {
      await this.app.fileManager.processFrontMatter(pin.file, (fm: Record<string, unknown>) => {
        fm.lat = Math.round(latlon.lat * 100000) / 100000;
        fm.lon = Math.round(latlon.lon * 100000) / 100000;
        if (!fm.tags) fm.tags = [this.plugin.settings.pinTag];
      });
      new Notice(`Placed ${pin.title}.`);
      this.pinManager?.refreshSoon();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
    }
  }

  private async createPin(latlon: LatLon, draft: PinDraft): Promise<void> {
    const world = this.world;
    if (!world) return;
    this.clearError();
    this.setStatus("Creating pin…");
    try {
      await createPinNote(
        this.app,
        world.worldbuildingFolder,
        world.config.pinTag ?? this.plugin.settings.pinTag,
        {
          ...draft,
          lat: latlon.lat,
          lon: latlon.lon,
        },
      );
      this.pinManager?.refreshSoon();
      this.editTool = null;
      this.renderPanel();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
    } finally {
      this.setStatus(null);
    }
  }

  private handleCanvasClick(event: PointerEvent): void {
    if (this.editTool === "border") {
      const point = this.scene?.screenToLatLon(event) ?? null;
      if (!point) return;
      this.borderDraft.push(point);
      this.borderLayer?.setDraft(this.borderDraft);
      this.renderPanel();
      return;
    }

    if (this.editTool === "route") {
      const point = this.scene?.screenToLatLon(event) ?? null;
      if (!point) return;
      this.routeDraft.push(point);
      this.routeLayer?.setDraft(this.routeDraft);
      this.renderPanel();
      return;
    }

    if (this.editTool === "pin") {
      const point = this.scene?.screenToLatLon(event) ?? null;
      if (point) {
        if (this.pendingPlacePin) {
          void this.placePendingPin(this.pendingPlacePin, point);
          this.pendingPlacePin = null;
          this.editTool = null;
          this.renderPanel();
        } else {
          this.openPinEditor(point);
        }
      }
      return;
    }

    this.pinLayer?.handleClick(event);
  }

  private async persistWorldData(): Promise<void> {
    if (!this.world) return;
    try {
      await saveGlobeData(this.app, this.world.dataPath, this.worldData);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
    }
  }

  private selectBaseLayer(layer: LayerDefinition): void {
    if (!this.scene) return;
    if (this.scene.getBaseId() === layer.id) return;
    this.clearError();
    this.setStatus(`Loading ${layer.label}…`);
    void this.scene
      .setBaseLayer(layer.id)
      .catch((error) => {
        this.showError(
          error instanceof Error ? error.message : String(error),
        );
      })
      .finally(() => {
        this.setStatus(null);
        this.renderPanel();
      });
  }

  private runLayerChange(layer: LayerDefinition, visible: boolean): void {
    if (!this.scene) return;
    this.clearError();
    this.setStatus(`Loading ${layer.label}…`);
    void this.scene
      .setLayerVisible(layer.id, visible)
      .catch((error) => {
        this.showError(
          error instanceof Error ? error.message : String(error),
        );
      })
      .finally(() => {
        this.setStatus(null);
        if (layer.kind === "base" && this.world) this.renderPanel();
      });
  }

  private buildTimeline(): void {
    const timelineEl = this.timelineEl;
    const world = this.world;
    if (!timelineEl || !world) return;

    const previousYear = this.timeline?.getYear();
    const override = this.worldData.timeline;
    const min =
      override?.min ??
      world.config.timeline?.min ??
      this.plugin.settings.timelineMin;
    const max =
      override?.max ??
      world.config.timeline?.max ??
      this.plugin.settings.timelineMax;
    const start =
      previousYear ??
      override?.start ??
      world.config.timeline?.start ??
      this.plugin.settings.timelineStart;

    timelineEl.empty();
    this.timeline = new Timeline(min, max, start);

    const head = timelineEl.createDiv({ cls: "fg-timeline-head" });
    const label = head.createDiv({ cls: "fg-timeline-label" });
    label.createSpan({ cls: "fg-timeline-title", text: "Year" });
    this.yearEl = label.createSpan({
      cls: "fg-year",
      text: formatYear(this.timeline.getYear()),
    });

    const range = head.createEl("input", { cls: "fg-range" });
    range.type = "range";
    range.min = String(this.timeline.getMin());
    range.max = String(this.timeline.getMax());
    range.step = "1";
    range.value = String(this.timeline.getYear());
    range.disabled = this.timeline.getMin() === this.timeline.getMax();
    this.timelineRange = range;

    range.addEventListener("input", () => {
      this.setTimelineYear(Number.parseFloat(range.value));
    });

    const reset = head.createEl("button", {
      cls: "fg-timeline-reset",
      attr: {
        type: "button",
        title: "Reset year",
        "aria-label": "Reset year",
      },
    });
    setIcon(reset, "rotate-ccw");
    reset.addEventListener("click", () => {
      this.setTimelineYear(
        override?.start ??
          world.config.timeline?.start ??
          this.plugin.settings.timelineStart,
      );
    });

    this.timelineEventsEl = timelineEl.createDiv({
      cls: "fg-timeline-events",
    });
    for (const event of this.sortedEvents()) {
      const chip = this.timelineEventsEl.createEl("button", {
        cls: "fg-timeline-chip",
        attr: { type: "button" },
      });
      chip.createSpan({ text: event.title });
      chip.createSpan({
        cls: "fg-timeline-chip-year",
        text: formatYear(event.year),
      });
      chip.addEventListener("click", () => this.setTimelineYear(event.year));
    }
    if (this.panelOpen && this.panelMode === "edit") {
      const add = this.timelineEventsEl.createEl("button", {
        cls: "fg-timeline-chip is-add",
        text: "+ Event",
        attr: { type: "button" },
      });
      add.addEventListener("click", () => this.openEventEditor());
    }

    this.applyTimelineVisibility();
    this.applyTimelineFilter();
  }

  private setTimelineYear(year: number): void {
    if (!this.timeline) return;
    this.timeline.setYear(year);
    const value = String(this.timeline.getYear());
    if (this.timelineRange) this.timelineRange.value = value;
    this.yearEl?.setText(formatYear(this.timeline.getYear()));
    this.applyTimelineFilter();
  }

  private sortedEvents(): GlobeTimelineEvent[] {
    return [...this.worldData.timelineEvents].sort(
      (a, b) => a.year - b.year,
    );
  }

  private applyTimelineFilter(): void {
    if (!this.pinLayer || !this.timeline) return;
    const year = this.timeline.getYear();
    this.pinLayer.setVisible((pin) => this.timeline?.isPinVisible(pin) ?? true);
    this.pinLayer.refreshLabels();
    // era-aware borders
    const borders = this.worldData.borders.filter((b) => {
      if (b.eraStart !== undefined && year < b.eraStart) return false;
      if (b.eraEnd !== undefined && year > b.eraEnd) return false;
      return true;
    });
    this.borderLayer?.setBorders(borders);
    this.refreshArcs();
  }

  private refreshArcs(): void {
    if (!this.arcOverlay || !this.timeline) return;
    const arcColors = this.arcColorMap();
    this.arcOverlay.setActive(this.activeArcs);
    this.arcOverlay.render(this.latestPins, this.timeline.getYear(), arcColors);
  }

  private arcColorMap(): Map<string, string> {
    const arcs = this.collectArcs();
    const palette = ["#f4c95d", "#7dd3fc", "#a78bfa", "#34d399", "#fb7185", "#f97316", "#60a5fa", "#e879f9"];
    const map = new Map<string, string>();
    arcs.forEach((a, i) => map.set(a, palette[i % palette.length]));
    return map;
  }

  private collectArcs(): string[] {
    const set = new Set<string>();
    for (const p of this.latestPins) for (const a of p.arc ?? []) set.add(a);
    for (const ev of this.worldData.timelineEvents ?? []) {
      const a = ev.arc;
      if (typeof a === "string" && a.trim()) set.add(a.trim());
      else if (Array.isArray(a)) for (const v of a) if (v.trim()) set.add(v.trim());
    }
    return [...set].sort((a,b)=>a.localeCompare(b));
  }

  private updateHeader(): void {
    if (!this.world) return;
    this.worldTitleEl?.setText(this.world.config.name);
    this.worldSubtitleEl?.setText(
      "Drag to rotate · Scroll or pinch to zoom · Double-click to reset",
    );
  }

  private showTooltip(pin: PinRecord, x: number, y: number): void {
    if (!this.tooltipEl || !this.stageEl) return;
    const rect = this.stageEl.getBoundingClientRect();
    this.tooltipEl.empty();
    this.tooltipEl.createDiv({ cls: "fg-tooltip-title", text: pin.title });
    const meta: string[] = [pin.wbKind || pin.type];
    if (pin.faction) meta.push(pin.faction);
    if (pin.status) meta.push(pin.status);
    if (pin.startYear !== null) {
      meta.push(
        pin.endYear !== null
          ? `${formatYear(pin.startYear)} – ${formatYear(pin.endYear)}`
          : `From ${formatYear(pin.startYear)}`,
      );
    }
    this.tooltipEl.createDiv({ cls: "fg-tooltip-meta", text: meta.join(" · ") });
    if (pin.summary) {
      this.tooltipEl.createDiv({ cls: "fg-tooltip-summary", text: pin.summary });
    }
    if (pin.links.length) {
      this.tooltipEl.createDiv({ cls: "fg-tooltip-meta", text: `Links: ${pin.links.slice(0, 4).join(", ")}${pin.links.length > 4 ? "…" : ""}` });
    }
    this.tooltipEl.setCssStyles({
      left: `${x - rect.left + 16}px`,
      top: `${y - rect.top + 16}px`,
    });
    this.tooltipEl.classList.remove("is-hidden");
  }

  private hideTooltip(): void {
    this.tooltipEl?.classList.add("is-hidden");
  }

  private openPin(pin: PinRecord): void {
    this.dossierTarget = { kind: "pin", name: pin.title, pin };
    this.dossierTab = "overview";
    this.panelOpen = true;
    this.panelMode = "world";
    this.renderPanel();
    void this.app.workspace.getLeaf("tab").openFile(pin.file);
  }

  private setStatus(message: string | null): void {
    if (!this.statusEl) return;
    if (message) {
      this.statusEl.setText(message);
      this.statusEl.classList.add("is-active");
    } else {
      this.statusEl.classList.remove("is-active");
      this.statusEl.setText("");
    }
  }

  private showError(message: string): void {
    if (!this.errorEl) return;
    this.errorEl.setText(message);
    this.errorEl.classList.remove("is-hidden");
  }

  private clearError(): void {
    if (!this.errorEl) return;
    this.errorEl.setText("");
    this.errorEl.classList.add("is-hidden");
  }

  private iconButton(
    parent: HTMLElement,
    icon: string,
    label: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const button = parent.createEl("button", {
      cls: "fg-icon-button",
      attr: {
        type: "button",
        "aria-label": label,
        title: label,
      },
    });
    setIcon(button, icon);
    button.addEventListener("click", onClick);
    return button;
  }
}

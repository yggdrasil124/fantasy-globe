import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import {
  createWorldFolder,
  discoverWorlds,
  resolveWorldLayout,
} from "./AssetConfig";
import { NameModal } from "./Modals";
import { DEFAULT_SETTINGS, PIN_TYPES } from "./settings";
import type FantasyGlobePlugin from "./main";

type NumericSettingKey =
  | "autoRotateSpeed"
  | "bumpScale"
  | "lightIntensity"
  | "ambientIntensity"
  | "timelineMin"
  | "timelineMax"
  | "timelineStart"
  | "overlayOpacity";

export class FantasyGlobeSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: FantasyGlobePlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("fg-settings");

    new Setting(containerEl).setName("Fantasy Globe").setHeading();
    containerEl.createEl("p", {
      cls: "fg-settings-description",
      text:
        "Choose a world folder. Each world keeps its map layers in an assets folder and its pins in a worldbuilding folder.",
    });

    new Setting(containerEl).setName("World").setHeading();

    new Setting(containerEl)
      .setName("World root")
      .setDesc("Vault folder that contains one folder per world.")
      .addText((text) =>
        text
          .setPlaceholder("Fantasy Globe")
          .setValue(this.plugin.settings.worldRoot)
          .onChange((value) => {
            this.plugin.settings.worldRoot =
              value.trim() || "Fantasy Globe";
            void this.plugin.saveSettings();
          }),
      );

    const activeWorld = this.plugin.settings.activeWorld.trim();
    const worlds = discoverWorlds(this.app, this.plugin.settings);
    if (activeWorld && !worlds.includes(activeWorld)) {
      worlds.unshift(activeWorld);
    }

    new Setting(containerEl)
      .setName("Active world")
      .setDesc(
        "The legacy option reads the asset folder below and scans the whole vault for pins.",
      )
      .addDropdown((dropdown) => {
        dropdown.addOption("", "Legacy: asset folder");
        for (const world of worlds) dropdown.addOption(world, world);
        dropdown.setValue(activeWorld);
        dropdown.onChange((value) => {
          this.plugin.settings.activeWorld = value;
          void this.plugin.saveSettings();
          this.display();
        });
      })
      .addButton((button) =>
        button.setButtonText("Create world").onClick(() => {
          new NameModal(this.app, "Create world", "New World", (name) => {
            void this.createWorld(name);
          }).open();
        }),
      );

    const layout = resolveWorldLayout(this.plugin.settings);
    containerEl.createEl("p", {
      cls: "fg-settings-description",
      text: layout.usingLegacy
        ? `Using legacy assets at ${layout.assetFolder}.`
        : `World files at ${layout.assetFolder}; pins at ${layout.worldbuildingFolder}.`,
    });

    new Setting(containerEl)
      .setName("World config file")
      .setDesc(
        "File name inside the assets folder that defines the world layers.",
      )
      .addText((text) =>
        text
          .setPlaceholder("world.json")
          .setValue(this.plugin.settings.worldConfigFile)
          .onChange((value) => {
            this.plugin.settings.worldConfigFile =
              value.trim() || "world.json";
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Globe data file")
      .setDesc(
        "File inside the assets folder that stores borders, timeline events and timeline overrides.",
      )
      .addText((text) =>
        text
          .setPlaceholder("globe-data.json")
          .setValue(this.plugin.settings.globeDataFile)
          .onChange((value) => {
            this.plugin.settings.globeDataFile =
              value.trim() || "globe-data.json";
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Assets subfolder")
      .setDesc("Folder inside a world that holds its map images and config.")
      .addText((text) =>
        text
          .setPlaceholder("assets")
          .setValue(this.plugin.settings.assetsSubfolder)
          .onChange((value) => {
            this.plugin.settings.assetsSubfolder = value.trim() || "assets";
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Worldbuilding subfolder")
      .setDesc("Folder inside a world where new pin notes are created.")
      .addText((text) =>
        text
          .setPlaceholder("worldbuilding")
          .setValue(this.plugin.settings.worldbuildingSubfolder)
          .onChange((value) => {
            this.plugin.settings.worldbuildingSubfolder =
              value.trim() || "worldbuilding";
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Legacy asset folder")
      .setDesc(
        "Vault-relative folder containing the old map images and world.json. Used when Active world is set to legacy.",
      )
      .addText((text) =>
        text
          .setPlaceholder("_globe_assets")
          .setValue(this.plugin.settings.assetFolder)
          .onChange((value) => {
            this.plugin.settings.assetFolder = value.trim();
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Pin tag")
      .setDesc(
        "Markdown notes with this tag and latitude/longitude frontmatter become globe pins.",
      )
      .addText((text) =>
        text
          .setPlaceholder("world-pin")
          .setValue(this.plugin.settings.pinTag)
          .onChange((value) => {
            this.plugin.settings.pinTag = value.trim() || "world-pin";
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Default pin icon")
      .setDesc("Used when a pin note does not set a type in its frontmatter.")
      .addDropdown((dropdown) => {
        for (const type of PIN_TYPES) {
          dropdown.addOption(type, capitalize(type));
        }
        dropdown.setValue(this.plugin.settings.defaultPinType);
        dropdown.onChange((value) => {
          this.plugin.settings.defaultPinType = value;
          void this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Default pin colour")
      .setDesc("Used when a pin note does not set a colour in its frontmatter.")
      .addColorPicker((picker) =>
        picker
          .setValue(this.plugin.settings.defaultColor)
          .onChange((value) => {
            this.plugin.settings.defaultColor = value;
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Show pin labels")
      .setDesc("Display note titles next to pins on the globe.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showLabels)
          .onChange((value) => {
            this.plugin.settings.showLabels = value;
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Show region labels")
      .setDesc("Display border names over the areas they enclose.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showBorderLabels)
          .onChange((value) => {
            this.plugin.settings.showBorderLabels = value;
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Auto-rotate")
      .setDesc("Slowly spin the globe when you are not interacting with it.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoRotate)
          .onChange((value) => {
            this.plugin.settings.autoRotate = value;
            void this.plugin.saveSettings();
          }),
      );

    this.numericSlider(
      "Auto-rotate speed",
      "Higher values spin faster.",
      "autoRotateSpeed",
      0.05,
      2,
      0.05,
    );

    this.numericSlider(
      "Terrain relief",
      "Bump-map strength for the land height map.",
      "bumpScale",
      0,
      0.08,
      0.002,
    );

    this.numericSlider(
      "Key light intensity",
      "Brightness of the sunlight on the globe.",
      "lightIntensity",
      0,
      5,
      0.1,
    );

    this.numericSlider(
      "Ambient light",
      "Fill light so the night side is not completely black.",
      "ambientIntensity",
      0,
      2,
      0.05,
    );

    this.numericSlider(
      "Overlay opacity",
      "Default opacity for climate, geology, agriculture and river overlays.",
      "overlayOpacity",
      0,
      1,
      0.05,
    );

    new Setting(containerEl)
      .setName("Background colour")
      .setDesc("Space background behind the globe.")
      .addColorPicker((picker) =>
        picker
          .setValue(this.plugin.settings.background)
          .onChange((value) => {
            this.plugin.settings.background = value;
            void this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl).setName("Fallback timeline").setHeading();
    containerEl.createEl("p", {
      cls: "fg-settings-description",
      text:
        "Used only when world.json does not define its own timeline range.",
    });

    this.numericField(
      "Timeline minimum",
      "Earliest year on the timeline.",
      "timelineMin",
      1,
    );
    this.numericField(
      "Timeline maximum",
      "Latest year on the timeline.",
      "timelineMax",
      1,
    );
    this.numericField(
      "Timeline start",
      "Year selected when the globe opens.",
      "timelineStart",
      1,
    );

    new Setting(containerEl)
      .setName("Reset settings")
      .setDesc("Restore all Fantasy Globe settings to their defaults.")
      .addButton((button) =>
        button.setButtonText("Reset").onClick(async () => {
          Object.assign(this.plugin.settings, DEFAULT_SETTINGS);
          await this.plugin.saveSettings();
          this.display();
        }),
      );
  }

  private async createWorld(name: string): Promise<void> {
    try {
      const created = await createWorldFolder(
        this.app,
        this.plugin.settings,
        name,
      );
      this.plugin.settings.activeWorld = created.name;
      await this.plugin.saveSettings();
      new Notice(`Created world "${created.name}".`);
      this.display();
    } catch (error) {
      new Notice(
        `Could not create world: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private numericSlider(
    name: string,
    description: string,
    key: NumericSettingKey,
    min: number,
    max: number,
    step: number,
  ): void {
    new Setting(this.containerEl)
      .setName(name)
      .setDesc(description)
      .addSlider((slider) =>
        slider
          .setLimits(min, max, step)
          .setValue(this.plugin.settings[key])
          .setDynamicTooltip()
          .onChange((value) => {
            this.plugin.settings[key] = value;
            void this.plugin.saveSettings();
          }),
      );
  }

  private numericField(
    name: string,
    description: string,
    key: NumericSettingKey,
    step: number,
  ): void {
    new Setting(this.containerEl)
      .setName(name)
      .setDesc(description)
      .addText((text) => {
        text.inputEl.type = "number";
        text.inputEl.step = String(step);
        text
          .setValue(String(this.plugin.settings[key]))
          .onChange((value) => {
            const parsed = Number.parseFloat(value);
            if (!Number.isFinite(parsed)) return;
            this.plugin.settings[key] = parsed;
            void this.plugin.saveSettings();
          });
      });
  }
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

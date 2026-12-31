import { App, Modal, Setting, normalizePath } from "obsidian";
import { parseYear } from "./geo";
import { PIN_TYPES } from "./settings";

export interface PinDraft {
  title: string;
  type: string;
  color: string;
  summary: string;
}

export class PinEditorModal extends Modal {
  private draft: PinDraft;
  private titleInput: HTMLInputElement | null = null;
  private errorEl: HTMLDivElement | null = null;

  constructor(
    app: App,
    defaults: PinDraft,
    private readonly onSubmit: (draft: PinDraft) => void,
  ) {
    super(app);
    this.draft = { ...defaults };
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fg-pin-modal");
    this.titleEl.setText("Add pin");

    new Setting(contentEl)
      .setName("Title")
      .addText((text) => {
        this.titleInput = text.inputEl;
        text
          .setPlaceholder("Highwatch")
          .setValue(this.draft.title)
          .onChange((value) => {
            this.draft.title = value;
          });
        window.setTimeout(() => text.inputEl.focus(), 0);
      });

    new Setting(contentEl).setName("Type").addDropdown((dropdown) => {
      for (const type of PIN_TYPES) {
        dropdown.addOption(type, labelFor(type));
      }
      dropdown.setValue(this.draft.type).onChange((value) => {
        this.draft.type = value;
      });
    });

    new Setting(contentEl).setName("Color").addColorPicker((picker) => {
      picker.setValue(this.draft.color).onChange((value) => {
        this.draft.color = value;
      });
    });

    new Setting(contentEl).setName("Summary").addTextArea((text) => {
      text
        .setPlaceholder("A short note for the pin popup.")
        .setValue(this.draft.summary)
        .onChange((value) => {
          this.draft.summary = value;
        });
      text.inputEl.rows = 3;
    });

    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText("Add pin")
          .setCta()
          .onClick(() => this.submit());
      })
      .addButton((button) => {
        button.setButtonText("Cancel").onClick(() => this.close());
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private submit(): void {
    const title = this.draft.title.trim();
    if (!title) {
      if (this.errorEl) this.errorEl.setText("A title is required.");
      this.titleInput?.focus();
      return;
    }

    const draft = {
      ...this.draft,
      title,
      summary: this.draft.summary.trim(),
    };
    this.close();
    this.onSubmit(draft);
  }
}

export interface BorderDraft {
  name: string;
  color: string;
  fill: string | null;
}

export class BorderEditorModal extends Modal {
  private nameValue: string;
  private colorValue: string;
  private fillValue: string;
  private fillEnabled: boolean;
  private nameInput: HTMLInputElement | null = null;
  private errorEl: HTMLDivElement | null = null;

  constructor(
    app: App,
    defaults: BorderDraft,
    private readonly heading: string,
    private readonly onSubmit: (draft: BorderDraft) => void,
  ) {
    super(app);
    this.nameValue = defaults.name;
    this.colorValue = defaults.color;
    this.fillValue = defaults.fill ?? defaults.color;
    this.fillEnabled = defaults.fill !== null;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fg-pin-modal");
    this.titleEl.setText(this.heading);

    new Setting(contentEl).setName("Name").addText((text) => {
      this.nameInput = text.inputEl;
      text
        .setPlaceholder("The Verdant Reach")
        .setValue(this.nameValue)
        .onChange((value) => {
          this.nameValue = value;
        });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });

    new Setting(contentEl)
      .setName("Line color")
      .setDesc("Color of the border outline and its points.")
      .addColorPicker((picker) => {
        picker.setValue(this.colorValue).onChange((value) => {
          this.colorValue = value;
        });
      });

    new Setting(contentEl)
      .setName("Fill region")
      .setDesc("Shade the enclosed area. Turn off for an unfilled outline.")
      .addToggle((toggle) => {
        toggle.setValue(this.fillEnabled).onChange((value) => {
          this.fillEnabled = value;
        });
      });

    new Setting(contentEl)
      .setName("Fill color")
      .setDesc("Used when Fill region is on.")
      .addColorPicker((picker) => {
        picker.setValue(this.fillValue).onChange((value) => {
          this.fillValue = value;
        });
      });

    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText("Save border")
          .setCta()
          .onClick(() => this.submit());
      })
      .addButton((button) => {
        button.setButtonText("Cancel").onClick(() => this.close());
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private submit(): void {
    const name = this.nameValue.trim();
    if (!name) {
      if (this.errorEl) this.errorEl.setText("A name is required.");
      this.nameInput?.focus();
      return;
    }

    const draft: BorderDraft = {
      name,
      color: this.colorValue,
      fill: this.fillEnabled ? this.fillValue : null,
    };
    this.close();
    this.onSubmit(draft);
  }
}

export interface TextPromptOptions {
  title: string;
  label: string;
  placeholder?: string;
  description?: string;
  initialValue?: string;
  submitLabel?: string;
}

export class TextPromptModal extends Modal {
  private value = "";

  constructor(
    app: App,
    private readonly opts: TextPromptOptions,
    private readonly onSubmit: (value: string) => void,
  ) {
    super(app);
    this.value = opts.initialValue ?? "";
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fg-pin-modal");
    this.titleEl.setText(this.opts.title);
    if (this.opts.description) {
      contentEl.createEl("p", { cls: "fg-settings-description", text: this.opts.description });
    }
    new Setting(contentEl).setName(this.opts.label).addText((text) => {
      text
        .setPlaceholder(this.opts.placeholder ?? "")
        .setValue(this.value)
        .onChange((v) => {
          this.value = v;
        });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });
    new Setting(contentEl)
      .addButton((btn) => btn.setButtonText(this.opts.submitLabel ?? "Save").setCta().onClick(() => {
        const trimmed = this.value.trim();
        if (!trimmed) return;
        this.close();
        this.onSubmit(trimmed);
      }))
      .addButton((btn) => btn.setButtonText("Cancel").onClick(() => this.close()));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

export class NameModal extends Modal {
  private value: string;

  constructor(
    app: App,
    private readonly heading: string,
    initialValue: string,
    private readonly onSubmit: (value: string) => void,
  ) {
    super(app);
    this.value = initialValue;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    this.titleEl.setText(this.heading);

    new Setting(contentEl).setName("Name").addText((text) => {
      text.setValue(this.value).onChange((value) => {
        this.value = value;
      });
      text.inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          this.submit();
        }
      });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText("Save")
          .setCta()
          .onClick(() => this.submit());
      })
      .addButton((button) => {
        button.setButtonText("Cancel").onClick(() => this.close());
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private submit(): void {
    const value = this.value.trim();
    if (!value) return;
    this.close();
    this.onSubmit(value);
  }
}

export interface EventDraft {
  title: string;
  year: number;
  endYear?: number;
  description?: string;
}

export class EventEditorModal extends Modal {
  private titleValue = "";
  private yearValue = "";
  private endYearValue = "";
  private errorEl: HTMLDivElement | null = null;

  constructor(
    app: App,
    defaults: EventDraft,
    private readonly onSubmit: (draft: EventDraft) => void,
  ) {
    super(app);
    this.titleValue = defaults.title;
    this.yearValue = String(defaults.year);
    this.endYearValue =
      defaults.endYear === undefined ? "" : String(defaults.endYear);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fg-pin-modal");
    this.titleEl.setText("Add timeline event");

    new Setting(contentEl).setName("Title").addText((text) => {
      text
        .setPlaceholder("Founding of Highwatch")
        .setValue(this.titleValue)
        .onChange((value) => {
          this.titleValue = value;
        });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });

    new Setting(contentEl)
      .setName("Year")
      .setDesc("Accepts negative numbers or BCE, e.g. -420 or 420 BCE.")
      .addText((text) => {
        text.setValue(this.yearValue).onChange((value) => {
          this.yearValue = value;
        });
      });

    new Setting(contentEl)
      .setName("End year")
      .setDesc("Optional. Leave blank for a single-year event.")
      .addText((text) => {
        text.setValue(this.endYearValue).onChange((value) => {
          this.endYearValue = value;
        });
      });

    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });

    new Setting(contentEl)
      .addButton((button) => {
        button
          .setButtonText("Add event")
          .setCta()
          .onClick(() => this.submit());
      })
      .addButton((button) => {
        button.setButtonText("Cancel").onClick(() => this.close());
      });
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private submit(): void {
    const title = this.titleValue.trim();
    const year = parseYear(this.yearValue);
    if (!title) {
      if (this.errorEl) this.errorEl.setText("A title is required.");
      return;
    }
    if (year === null) {
      if (this.errorEl) this.errorEl.setText("Enter a valid year.");
      return;
    }

    let endYear: number | undefined;
    if (this.endYearValue.trim()) {
      const parsed = parseYear(this.endYearValue);
      if (parsed === null) {
        if (this.errorEl) this.errorEl.setText("Enter a valid end year.");
        return;
      }
      endYear = parsed;
    }

    this.close();
    this.onSubmit({ title, year, endYear });
  }
}

export interface CaptureDraft {
  kind: string;
  title: string;
  detail: string;
  status: string;
}

export const WB_KINDS = [
  "name",
  "concept",
  "character",
  "plot-point",
  "fight",
  "system",
  "culture",
  "site",
] as const;

export class QuickCaptureModal extends Modal {
  private draft: CaptureDraft = { kind: "concept", title: "", detail: "", status: "seed" };
  private errorEl: HTMLDivElement | null = null;

  constructor(
    app: App,
    private readonly onSubmit: (draft: CaptureDraft) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("fg-pin-modal");
    this.titleEl.setText("Quick worldbuilding capture");

    new Setting(contentEl).setName("Kind").addDropdown((d) => {
      for (const k of WB_KINDS) d.addOption(k, labelFor(k));
      d.setValue(this.draft.kind).onChange((v) => (this.draft.kind = v));
    });
    new Setting(contentEl).setName("Title").addText((t) => {
      t.setPlaceholder("Ashglass / The Broken Oath / ...").setValue(this.draft.title).onChange((v) => (this.draft.title = v));
      window.setTimeout(() => t.inputEl.focus(), 0);
    });
    new Setting(contentEl).setName("Status").addDropdown((d) => {
      for (const s of ["seed", "growing", "canon", "scrapped"]) d.addOption(s, labelFor(s));
      d.setValue(this.draft.status).onChange((v) => (this.draft.status = v));
    });
    new Setting(contentEl).setName("Detail").setDesc("One line is enough.").addTextArea((t) => {
      t.setPlaceholder("What it is / why it matters").setValue(this.draft.detail).onChange((v) => (this.draft.detail = v));
      t.inputEl.rows = 4;
    });
    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });
    new Setting(contentEl)
      .addButton((b) => b.setButtonText("Create note").setCta().onClick(() => this.submit()))
      .addButton((b) => b.setButtonText("Cancel").onClick(() => this.close()));
  }

  onClose(): void { this.contentEl.empty(); }

  private submit(): void {
    const title = this.draft.title.trim();
    if (!title) { if (this.errorEl) this.errorEl.setText("A title is required."); return; }
    this.close();
    this.onSubmit({ ...this.draft, title, detail: this.draft.detail.trim() });
  }
}

export interface NameDraft {
  name: string;
  culture: string;
  language: string;
  gender: string;
  status: string;
  notes: string;
}

export class NameBankModal extends Modal {
  private draft: NameDraft = { name: "", culture: "", language: "", gender: "", status: "seed", notes: "" };
  private errorEl: HTMLDivElement | null = null;
  constructor(app: App, private readonly onSubmit: (draft: NameDraft) => void) { super(app); }
  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty(); contentEl.addClass("fg-pin-modal"); this.titleEl.setText("Add name to bank");
    new Setting(contentEl).setName("Name").addText((t) => { t.setValue(this.draft.name).onChange((v)=>this.draft.name=v); window.setTimeout(()=>t.inputEl.focus(),0); });
    new Setting(contentEl).setName("Culture").addText((t)=>t.setValue(this.draft.culture).onChange((v)=>this.draft.culture=v));
    new Setting(contentEl).setName("Language").addText((t)=>t.setValue(this.draft.language).onChange((v)=>this.draft.language=v));
    new Setting(contentEl).setName("Gender / use").addText((t)=>t.setPlaceholder("any / masc / fem / place / clan").setValue(this.draft.gender).onChange((v)=>this.draft.gender=v));
    new Setting(contentEl).setName("Status").addDropdown((d)=>{ for (const s of ["seed","growing","canon","scrapped"]) d.addOption(s,labelFor(s)); d.setValue(this.draft.status).onChange((v)=>this.draft.status=v); });
    new Setting(contentEl).setName("Notes").addTextArea((t)=>{ t.setValue(this.draft.notes).onChange((v)=>this.draft.notes=v); t.inputEl.rows=3; });
    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });
    new Setting(contentEl).addButton((b)=>b.setButtonText("Add name").setCta().onClick(()=>this.submit())).addButton((b)=>b.setButtonText("Cancel").onClick(()=>this.close()));
  }
  onClose(): void { this.contentEl.empty(); }
  private submit(): void {
    const name = this.draft.name.trim();
    if (!name) { if (this.errorEl) this.errorEl.setText("A name is required."); return; }
    this.close(); this.onSubmit({ ...this.draft, name });
  }
}

export interface RouteDraft { name: string; color: string; kind: "trade"|"migration"|"invasion"|"road"|"other"; notes: string; }
export class RouteEditorModal extends Modal {
  private draft: RouteDraft;
  private errorEl: HTMLDivElement | null = null;
  constructor(app: App, defaults: RouteDraft, private readonly onSubmit: (d: RouteDraft) => void) { super(app); this.draft = { ...defaults }; }
  onOpen(): void {
    const { contentEl } = this; contentEl.empty(); contentEl.addClass("fg-pin-modal"); this.titleEl.setText("Save route");
    new Setting(contentEl).setName("Name").addText((t)=>{ t.setValue(this.draft.name).onChange((v)=>this.draft.name=v); window.setTimeout(()=>t.inputEl.focus(),0); });
    new Setting(contentEl).setName("Kind").addDropdown((d)=>{ for (const k of ["trade","migration","invasion","road","other"] as const) d.addOption(k,labelFor(k)); d.setValue(this.draft.kind).onChange((v)=>this.draft.kind=v as RouteDraft["kind"]); });
    new Setting(contentEl).setName("Color").addColorPicker((p)=>p.setValue(this.draft.color).onChange((v)=>this.draft.color=v));
    new Setting(contentEl).setName("Notes").addTextArea((t)=>{ t.setValue(this.draft.notes).onChange((v)=>this.draft.notes=v); t.inputEl.rows=3; });
    this.errorEl = contentEl.createDiv({ cls: "fg-modal-error" });
    new Setting(contentEl).addButton((b)=>b.setButtonText("Save route").setCta().onClick(()=>{ const name=this.draft.name.trim(); if(!name){ if(this.errorEl)this.errorEl.setText("A name is required."); return;} this.close(); this.onSubmit({ ...this.draft, name }); })).addButton((b)=>b.setButtonText("Cancel").onClick(()=>this.close()));
  }
  onClose(): void { this.contentEl.empty(); }
}

function labelFor(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, " ");
}

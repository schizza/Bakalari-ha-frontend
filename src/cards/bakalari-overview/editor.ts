import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-overview";
import { DEFAULTS } from "../bakalari-overview";
import { childNameFromDevice, resolveEntities } from "./utils";

/**
 * Config editor for Bakaláři – Přehled
 * ------------------------------------
 * ha-form over the card config: device picker, switches, manual entities.
 */
@customElement("bakalari-overview-editor")
export class BakalariOverviewEditor extends LitElement {
  // Render to light DOM to inherit HA styles
  protected createRenderRoot() {
    return this;
  }

  @property({ attribute: false }) public accessor hass: any;
  @state() private accessor _config: Config | undefined;

  setConfig(config: Config) {
    const name = (config as any).name ?? (config as any).title;
    this._config = { ...DEFAULTS, ...config, ...(name != null ? { name } : {}) };
  }

  private _emitConfigChanged() {
    if (!this._config) return;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: this._config },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onValueChanged(e: any) {
    if (!this._config) return;
    const value = e?.detail?.value;
    if (!value) return;
    const next: any = { ...(this._config as any), ...value };
    // Empty selectors mean "automatic", do not keep "" in the config
    for (const k of Object.keys(next)) {
      if (next[k] === "" || next[k] === null) delete next[k];
    }
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "device":
        return "Dítě (zařízení integrace Bakaláři)";
      case "name":
        return "Titulek";
      case "show_homeworks":
        return "Dlaždice Úkoly";
      case "show_messages":
        return "Dlaždice Zprávy";
      case "show_marks":
        return "Dlaždice Známky";
      case "show_absence":
        return "Dlaždice Absence";
      case "show_substitutions":
        return "Dlaždice Suplování";
      case "show_events":
        return "Dlaždice Akce";
      case "show_measures":
        return "Dlaždice Výchovná opatření";
      case "show_at_school":
        return "Dlaždice Ve škole";
      case "show_today":
        return "Dnešní rozvrh a úkoly do zítřka";
      case "show_last_mark":
        return "Poslední známka";
      case "compact":
        return "Kompaktní režim";
      case "homeworks_entity":
        return "Senzor Úkoly";
      case "messages_entity":
        return "Senzor Zprávy";
      case "marks_entity":
        return "Senzor Všechny známky";
      case "last_mark_entity":
        return "Senzor Poslední známka";
      case "absence_entity":
        return "Senzor Absence";
      case "timetable_entity":
        return "Senzor Rozvrh";
      case "substitutions_entity":
        return "Senzor Suplování";
      case "events_entity":
        return "Senzor Akce";
      case "measures_entity":
        return "Senzor Výchovná opatření";
      case "at_school_entity":
        return "Binární senzor Ve škole";
      case "":
        return "";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    if (schema.name === "device") {
      const found = resolveEntities(this.hass, this._config?.device, {});
      const n = Object.keys(found).length;
      const child = childNameFromDevice(this.hass, this._config?.device);
      if (!this._config?.device) return "Entity se najdou automaticky podle zařízení";
      return n
        ? `${child || "Dítě"}: nalezeno ${n} senzorů (dlaždice modulů se zobrazí jen tam, kde škola modul má)`
        : "Na zařízení nebyly nalezeny senzory";
    }
    return undefined;
  };

  render() {
    if (!this._config) return nothing;

    const schema = [
      { name: "device", selector: { device: { integration: "bakalari" } } },
      { name: "name", selector: { text: {} } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_homeworks", selector: { boolean: {} } },
          { name: "show_messages", selector: { boolean: {} } },
          { name: "show_marks", selector: { boolean: {} } },
          { name: "show_absence", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_substitutions", selector: { boolean: {} } },
          { name: "show_events", selector: { boolean: {} } },
          { name: "show_measures", selector: { boolean: {} } },
          { name: "show_at_school", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_today", selector: { boolean: {} } },
          { name: "show_last_mark", selector: { boolean: {} } },
          { name: "compact", selector: { boolean: {} } },
        ],
      },
      {
        type: "expandable",
        name: "",
        title: "Ruční nastavení entit",
        schema: [
          { name: "homeworks_entity", selector: { entity: { domain: "sensor" } } },
          { name: "messages_entity", selector: { entity: { domain: "sensor" } } },
          { name: "marks_entity", selector: { entity: { domain: "sensor" } } },
          { name: "last_mark_entity", selector: { entity: { domain: "sensor" } } },
          { name: "absence_entity", selector: { entity: { domain: "sensor" } } },
          { name: "timetable_entity", selector: { entity: { domain: "sensor" } } },
          { name: "substitutions_entity", selector: { entity: { domain: "sensor" } } },
          { name: "events_entity", selector: { entity: { domain: "sensor" } } },
          { name: "measures_entity", selector: { entity: { domain: "sensor" } } },
          { name: "at_school_entity", selector: { entity: { domain: "binary_sensor" } } },
        ],
      },
    ];

    return html`
      <div class="card-config">
        <ha-form
          .hass=${this.hass}
          .data=${this._config}
          .schema=${schema}
          .computeLabel=${this._computeLabel}
          .computeHelper=${this._computeHelper}
          @value-changed=${this._onValueChanged}
        ></ha-form>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "bakalari-overview-editor": BakalariOverviewEditor;
  }
}

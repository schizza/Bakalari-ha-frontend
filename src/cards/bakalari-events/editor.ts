import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-events";
import { DEFAULTS } from "../bakalari-events";

/**
 * Config editor for Bakaláři – Akce
 * ---------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-events-editor")
export class BakalariEventsEditor extends LitElement {
  // Render to light DOM to inherit HA styles
  protected createRenderRoot() {
    return this;
  }

  @property({ attribute: false }) public accessor hass: any;
  @state() private accessor _config: Config | undefined;

  setConfig(config: Config) {
    const name = (config as any).name ?? (config as any).title;
    this._config = {
      ...DEFAULTS,
      ...config,
      ...(name != null ? { name } : {}),
    };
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
    const next = { ...(this._config as any), ...value };
    for (const k of Object.keys(next)) {
      if (next[k] === "" || next[k] === null || next[k] === undefined) delete next[k];
    }
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Akce)";
      case "name":
        return "Titulek";
      case "days":
        return "Počet dní (0 = všechny nadcházející)";
      case "limit":
        return "Limit akcí (0 = bez limitu)";
      case "group_by":
        return "Seskupení";
      case "show_next":
        return "Zvýraznit nejbližší akci";
      case "show_description":
        return "Zobrazit popis";
      case "show_teachers":
        return "Zobrazit učitele";
      case "show_rooms":
        return "Zobrazit místnosti";
      case "show_classes":
        return "Zobrazit třídy";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    switch (schema.name) {
      case "days":
        return "Počítá se od dneška, 7 = dnes a dalších 6 dní.";
      case "limit":
        return "Zbytek se skryje za tlačítko Zobrazit další.";
      case "show_description":
        return "Popis je zkrácený na 3 řádky, klepnutím se rozbalí.";
    }
    return undefined;
  };

  render() {
    if (!this._config) return nothing;

    const schema = [
      { name: "entity", selector: { entity: { domain: "sensor" } } },
      { name: "name", selector: { text: {} } },
      {
        type: "grid",
        name: "",
        schema: [
          {
            name: "group_by",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "day", label: "Podle dne" },
                  { value: "month", label: "Podle měsíce" },
                  { value: "none", label: "Bez seskupení" },
                ],
              },
            },
          },
          { name: "limit", selector: { number: { min: 0, mode: "box" } } },
          { name: "days", selector: { number: { min: 0, max: 366, mode: "box" } } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_next", selector: { boolean: {} } },
          { name: "show_description", selector: { boolean: {} } },
          { name: "show_teachers", selector: { boolean: {} } },
          { name: "show_rooms", selector: { boolean: {} } },
          { name: "show_classes", selector: { boolean: {} } },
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
    "bakalari-events-editor": BakalariEventsEditor;
  }
}

import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-substitutions";
import { DEFAULTS } from "../bakalari-substitutions";

/**
 * Config editor for Bakaláři – Suplování
 * --------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-substitutions-editor")
export class BakalariSubstitutionsEditor extends LitElement {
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
        return "Entita (senzor Suplování)";
      case "name":
        return "Titulek";
      case "days":
        return "Počet dní (0 = celé okno)";
      case "limit":
        return "Limit změn (0 = bez limitu)";
      case "show_summary":
        return "Zobrazit souhrn";
      case "show_type":
        return "Zobrazit typ změny";
      case "show_description":
        return "Zobrazit popis";
      case "show_room":
        return "Zobrazit učebnu";
      case "show_group":
        return "Zobrazit skupinu";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    switch (schema.name) {
      case "days":
        return "Počítá se od dneška, 1 = jen dnes, 7 = dnes a dalších 6 dní.";
      case "limit":
        return "Zbytek se skryje za tlačítko Zobrazit další.";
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
          { name: "days", selector: { number: { min: 0, max: 31, mode: "box" } } },
          { name: "limit", selector: { number: { min: 0, mode: "box" } } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_summary", selector: { boolean: {} } },
          { name: "show_type", selector: { boolean: {} } },
          { name: "show_description", selector: { boolean: {} } },
          { name: "show_room", selector: { boolean: {} } },
          { name: "show_group", selector: { boolean: {} } },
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
    "bakalari-substitutions-editor": BakalariSubstitutionsEditor;
  }
}

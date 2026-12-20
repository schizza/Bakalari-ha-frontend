import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-measures";
import { DEFAULTS } from "../bakalari-measures";

/**
 * Config editor for Bakaláři – Výchovná opatření
 * ----------------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-measures-editor")
export class BakalariMeasuresEditor extends LitElement {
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
    if (!next.filter) delete next.filter;
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Výchovná opatření)";
      case "name":
        return "Titulek";
      case "filter":
        return "Zobrazit";
      case "limit":
        return "Limit opatření (0 = bez limitu)";
      case "show_summary":
        return "Zobrazit souhrn";
      case "group_by_year":
        return "Seskupit podle školního roku";
      case "show_text":
        return "Zobrazit odůvodnění";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    if (schema.name === "limit") return "Zbytek schová za tlačítko Zobrazit další";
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
            name: "filter",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "all", label: "Pochvaly i kázeňská opatření" },
                  { value: "praises", label: "Jen pochvaly" },
                  { value: "reprimands", label: "Jen kázeňská opatření" },
                ],
              },
            },
          },
          { name: "limit", selector: { number: { min: 0, mode: "box" } } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_summary", selector: { boolean: {} } },
          { name: "group_by_year", selector: { boolean: {} } },
          { name: "show_text", selector: { boolean: {} } },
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
    "bakalari-measures-editor": BakalariMeasuresEditor;
  }
}

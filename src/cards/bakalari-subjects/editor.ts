import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-subjects";
import { DEFAULTS } from "../bakalari-subjects";

/**
 * Config editor for Bakaláři – Předměty a učitelé
 * -----------------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-subjects-editor")
export class BakalariSubjectsEditor extends LitElement {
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
    this._config = { ...(this._config as any), ...value };
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Předměty)";
      case "name":
        return "Titulek";
      case "view":
        return "Výchozí zobrazení";
      case "show_contacts":
        return "Zobrazit kontakty";
      case "show_abbrev":
        return "Zobrazit zkratky";
      case "show_search":
        return "Zobrazit hledání";
      case "limit":
        return "Limit řádků (0 = bez limitu)";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    switch (schema.name) {
      case "view":
        return "Přepínač v záhlaví karty mění zobrazení za běhu";
      case "show_contacts":
        return "E-mail, telefon a web učitele jako ikony";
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
            name: "view",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "subjects", label: "Předměty" },
                  { value: "teachers", label: "Učitelé" },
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
          { name: "show_contacts", selector: { boolean: {} } },
          { name: "show_abbrev", selector: { boolean: {} } },
          { name: "show_search", selector: { boolean: {} } },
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
    "bakalari-subjects-editor": BakalariSubjectsEditor;
  }
}

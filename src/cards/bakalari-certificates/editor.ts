import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-certificates";
import { DEFAULTS } from "../bakalari-certificates";
import { closedTerms, readCertificates } from "./utils";

/**
 * Config editor for Bakaláři – Vysvědčení
 * ---------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-certificates-editor")
export class BakalariCertificatesEditor extends LitElement {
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
    // An empty default term means "latest", so do not keep "".
    if (!next.default_term) delete next.default_term;
    this._config = next;
    this._emitConfigChanged();
  }

  /** Closed terms of the selected sensor, so the default term can be picked from a list. */
  private _termOptions(): { value: string; label: string }[] {
    const options = [{ value: "latest", label: "Poslední uzavřené" }];
    const stateObj = this._config?.entity ? this.hass?.states?.[this._config.entity] : null;
    if (!stateObj) return options;
    const terms = closedTerms(readCertificates(stateObj));
    for (const t of [...terms].reverse()) options.push({ value: t.label, label: t.label });
    return options;
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Vysvědčení)";
      case "name":
        return "Titulek";
      case "show_summary":
        return "Zobrazit souhrn";
      case "show_history":
        return "Zobrazit vývoj průměru";
      case "show_open_term":
        return "Upozornit na otevřené pololetí";
      case "columns":
        return "Sloupce známek (0 = automaticky)";
      case "default_term":
        return "Výchozí pololetí";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    switch (schema.name) {
      case "columns":
        return "Automaticky podle šířky karty, jinak pevný počet sloupců";
      case "default_term":
        return "Prázdné = poslední uzavřené pololetí";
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
          { name: "show_summary", selector: { boolean: {} } },
          { name: "show_history", selector: { boolean: {} } },
          { name: "show_open_term", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          {
            name: "default_term",
            selector: {
              select: { mode: "dropdown", custom_value: true, options: this._termOptions() },
            },
          },
          { name: "columns", selector: { number: { min: 0, max: 6, mode: "box" } } },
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
    "bakalari-certificates-editor": BakalariCertificatesEditor;
  }
}

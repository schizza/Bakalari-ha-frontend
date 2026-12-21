import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-classfund";
import { DEFAULTS } from "../bakalari-classfund";

/**
 * Config editor for Bakaláři – Třídní fond
 * ----------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-classfund-editor")
export class BakalariClassFundEditor extends LitElement {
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
    if (next.low_balance === "" || next.low_balance == null) delete next.low_balance;
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Třídní fond)";
      case "name":
        return "Titulek";
      case "show_summary":
        return "Zobrazit zůstatek a souhrn";
      case "group_by_month":
        return "Seskupit po měsících";
      case "show_payment_info":
        return "Zobrazit údaje pro platbu";
      case "limit":
        return "Limit pohybů (0 = bez limitu)";
      case "low_balance":
        return "Hranice nízkého zůstatku (0 = vypnuto)";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    if (schema.name === "low_balance") {
      return "Pod touto částkou karta upozorní na nízký zůstatek";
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
          { name: "group_by_month", selector: { boolean: {} } },
          { name: "show_payment_info", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "limit", selector: { number: { min: 0, mode: "box" } } },
          {
            name: "low_balance",
            selector: { number: { min: 0, step: 50, mode: "box", unit_of_measurement: "Kč" } },
          },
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
    "bakalari-classfund-editor": BakalariClassFundEditor;
  }
}

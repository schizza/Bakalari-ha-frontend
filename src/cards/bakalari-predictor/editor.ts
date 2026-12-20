import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-predictor";
import { DEFAULTS } from "../bakalari-predictor";
import { DEFAULT_WEIGHTS, normalizeWeights, readIndex, subjectLabel } from "./utils";

/**
 * Config editor for Bakaláři – Předvídač
 * --------------------------------------
 * ha-form over the card config. Subjects for `default_subject` come from the
 * chosen index sensor, weights are edited as a multi-select of numbers.
 */
@customElement("bakalari-predictor-editor")
export class BakalariPredictorEditor extends LitElement {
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
      weights: normalizeWeights(config.weights ?? DEFAULTS.weights),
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
    // The form works with strings, the card with numbers.
    next.weights = normalizeWeights(next.weights);
    if (!next.default_subject) delete next.default_subject;
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Všechny známky)";
      case "name":
        return "Titulek";
      case "default_subject":
        return "Výchozí předmět";
      case "show_current_marks":
        return "Zobrazit současné známky";
      case "max_marks":
        return "Nejvýše přidaných známek";
      case "weights":
        return "Nabízené váhy";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    switch (schema.name) {
      case "default_subject":
        return "Prázdné = první předmět podle názvu";
      case "weights":
        return "Váhy v nabídce u každé známky, vlastní hodnotu lze dopsat";
    }
    return undefined;
  };

  render() {
    if (!this._config) return nothing;

    const index = readIndex(this.hass?.states?.[this._config.entity]);
    const subjectOptions = [
      { value: "", label: "První podle názvu" },
      ...index.subjects.map((s) => ({
        value: s.id,
        label: s.abbr && s.name ? `${s.name} (${s.abbr})` : subjectLabel(s),
      })),
    ];
    const weightOptions = DEFAULT_WEIGHTS.map((w) => ({ value: String(w), label: String(w) }));
    const data = {
      ...this._config,
      default_subject: this._config.default_subject ?? "",
      weights: normalizeWeights(this._config.weights).map(String),
    };

    const schema = [
      { name: "entity", selector: { entity: { domain: "sensor" } } },
      { name: "name", selector: { text: {} } },
      {
        name: "default_subject",
        selector: { select: { mode: "dropdown", options: subjectOptions } },
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_current_marks", selector: { boolean: {} } },
          { name: "max_marks", selector: { number: { min: 1, max: 20, mode: "box" } } },
        ],
      },
      {
        name: "weights",
        selector: {
          select: { multiple: true, custom_value: true, mode: "list", options: weightOptions },
        },
      },
    ];

    return html`
      <div class="card-config">
        <ha-form
          .hass=${this.hass}
          .data=${data}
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
    "bakalari-predictor-editor": BakalariPredictorEditor;
  }
}

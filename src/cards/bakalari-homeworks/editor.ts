import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-homeworks";
import { DEFAULTS } from "../bakalari-homeworks";
import { findTodoEntity } from "./utils";

/**
 * Config editor for Bakaláři – Úkoly
 * ----------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-homeworks-editor")
export class BakalariHomeworksEditor extends LitElement {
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
    // An empty to-do selector means "find it automatically", so do not keep "".
    if (!next.todo_entity) delete next.todo_entity;
    this._config = next;
    this._emitConfigChanged();
  }

  private _computeLabel = (schema: any) => {
    switch (schema.name) {
      case "entity":
        return "Entita (senzor Úkoly)";
      case "todo_entity":
        return "Seznam úkolů (todo) pro odškrtávání";
      case "name":
        return "Titulek";
      case "show_finished":
        return "Zobrazit hotové (odškrtnuté žákem)";
      case "show_done":
        return "Zobrazit splněné učitelem";
      case "show_closed":
        return "Zobrazit uzavřené učitelem";
      case "group_by":
        return "Seskupení";
      case "show_summary":
        return "Zobrazit souhrn";
      case "show_teacher":
        return "Zobrazit učitele";
      case "show_attachments":
        return "Zobrazit přílohy";
      case "allow_check":
        return "Povolit odškrtávání";
      case "limit":
        return "Limit úkolů (0 = bez limitu)";
    }
    return undefined;
  };

  private _computeHelper = (schema: any) => {
    if (schema.name === "todo_entity") {
      const auto = this._config?.entity ? findTodoEntity(this.hass, this._config.entity) : null;
      return auto
        ? `Prázdné = automaticky (${auto})`
        : "Prázdné = automaticky podle zařízení dítěte";
    }
    return undefined;
  };

  render() {
    if (!this._config) return nothing;

    const schema = [
      { name: "entity", selector: { entity: { domain: "sensor" } } },
      { name: "todo_entity", selector: { entity: { domain: "todo" } } },
      { name: "name", selector: { text: {} } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_finished", selector: { boolean: {} } },
          { name: "show_done", selector: { boolean: {} } },
          { name: "show_closed", selector: { boolean: {} } },
          { name: "allow_check", selector: { boolean: {} } },
        ],
      },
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
                  { value: "due", label: "Podle termínu" },
                  { value: "subject", label: "Podle předmětu" },
                  { value: "none", label: "Bez seskupení" },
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
          { name: "show_teacher", selector: { boolean: {} } },
          { name: "show_attachments", selector: { boolean: {} } },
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
    "bakalari-homeworks-editor": BakalariHomeworksEditor;
  }
}

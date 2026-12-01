import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Config } from "../bakalari-absence";
import { DEFAULTS } from "../bakalari-absence";
import { createPersist } from "../bakalari-grades-all/persist";

/**
 * Config editor for Bakaláři – Absence
 * ------------------------------------
 * ha-form over the card config.
 */
@customElement("bakalari-absence-editor")
export class BakalariAbsenceEditor extends LitElement {
  // Render to light DOM to inherit HA styles
  protected createRenderRoot() {
    return this;
  }

  @property({ attribute: false }) public accessor hass: any;
  @state() private accessor _config: Config | undefined;
  @state() private accessor _persistCleared: boolean = false;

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
        return "Entita (senzor Absence)";
      case "name":
        return "Titulek";
      case "show_summary":
        return "Zobrazit souhrn s procentem";
      case "show_counters":
        return "Zobrazit počty po typech";
      case "hide_zero_counters":
        return "Skrýt nulové počty";
      case "show_colors":
        return "Barevné zvýraznění";
      case "show_subjects":
        return "Zobrazit předměty";
      case "sort_subjects_by":
        return "Řazení předmětů";
      case "limit_subjects":
        return "Limit předmětů (0 = bez limitu)";
      case "show_days":
        return "Zobrazit dny s absencí";
      case "limit_days":
        return "Počet dnů (0 = všechny)";
      case "persist_open_sections":
        return "Pamatovat si rozbalené sekce";
    }
    return undefined;
  };

  private _clearPersist = () => {
    const entity = this._config?.entity;
    if (!entity) return;
    const p = createPersist(entity, { prefix: "bakalari_absence" });
    p.remove("subjects_open");
    p.remove("days_open");
    this._persistCleared = true;
    setTimeout(() => (this._persistCleared = false), 2000);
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
          { name: "show_counters", selector: { boolean: {} } },
          { name: "hide_zero_counters", selector: { boolean: {} } },
          { name: "show_colors", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_subjects", selector: { boolean: {} } },
          {
            name: "sort_subjects_by",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "percentage", label: "Podle procenta" },
                  { value: "base", label: "Podle zameškaných hodin" },
                  { value: "name", label: "Podle názvu" },
                ],
              },
            },
          },
          { name: "limit_subjects", selector: { number: { min: 0, mode: "box" } } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_days", selector: { boolean: {} } },
          { name: "limit_days", selector: { number: { min: 0, mode: "box" } } },
          { name: "persist_open_sections", selector: { boolean: {} } },
        ],
      },
    ];

    const entity = this._config.entity;

    return html`
      <div class="card-config">
        <ha-form
          .hass=${this.hass}
          .data=${this._config}
          .schema=${schema}
          .computeLabel=${this._computeLabel}
          @value-changed=${this._onValueChanged}
        ></ha-form>

        <div class="inline-actions">
          <button type="button" ?disabled=${!entity} @click=${this._clearPersist}>
            Vymazat uložené stavy (rozbalené sekce)
          </button>
          ${this._persistCleared ? html`<span class="msg">Vymazáno</span>` : nothing}
        </div>
      </div>

      <style>
        .card-config {
          display: block;
        }
        .inline-actions {
          margin-top: 12px;
          display: flex;
          gap: 10px;
          align-items: center;
        }
        .inline-actions .msg {
          color: var(--secondary-text-color);
          font-size: 12px;
        }
        button[type="button"] {
          padding: 6px 10px;
          cursor: pointer;
        }
      </style>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "bakalari-absence-editor": BakalariAbsenceEditor;
  }
}

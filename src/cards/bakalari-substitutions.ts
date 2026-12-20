/*
  Bakaláři – Suplování (LitElement)
  ---------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-substitutions-card
    entity: sensor.bakalari_suplovani_superdite
    name: "Suplování"
    days: 7                 # 0 = whole window the sensor holds
    show_summary: true      # chips Dnes / Zítra / Odpadá
    show_type: true         # type badge (Suplování, Odpadá, ...)
    show_description: true
    show_room: true
    show_group: true
    limit: 0                # 0 = all

  Expected entity (bakalari-ha 1.10.0+): sensor "Suplování - <dítě>"
    - state: number of changes today and tomorrow
    - attributes: child_key, date_from, date_to, today, tomorrow, total,
      cancelled, changes (list), days (list)
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import styles from "./bakalari-substitutions/styles";
import { formatTimeOnly } from "./shared/format";
import {
  type SubstitutionChange,
  type SubstitutionGroup,
  type SubstitutionsData,
  changeKey,
  changeKind,
  emptyFilteredText,
  filterChanges,
  groupByDay,
  isSubstitutionsSensor,
  readSubstitutions,
  summarize,
  timeRange,
} from "./bakalari-substitutions/utils";

export const CARD_TYPE = "bakalari-substitutions-card";
export const CARD_NAME = "Bakaláři – Suplování";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Změny v rozvrhu na nejbližší dny: suplování, odpadlé a přidané hodiny, změny učebny.",
);

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  /** Calendar days from today to show, 0 = the whole window of the sensor. */
  days?: number;
  show_summary?: boolean;
  show_room?: boolean;
  show_group?: boolean;
  show_description?: boolean;
  show_type?: boolean;
  limit?: number;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Suplování",
  days: 7,
  show_summary: true,
  show_room: true,
  show_group: true,
  show_description: true,
  show_type: true,
  limit: 0,
};

@customElement(CARD_TYPE)
export class BakalariSubstitutionsCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  @state() private accessor _showAll: boolean = false;

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        if (!config?.entity) throw new Error("Název entity je vyžadován");
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-substitutions/editor");
    return document.createElement("bakalari-substitutions-editor");
  }

  /** Pick the first substitutions sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isSubstitutionsSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_suplovani",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Suplování (atribut 'changes').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._showAll = false;
  }

  getCardSize() {
    return 4;
  }

  /** Sections view: half width by default, height from the content. */
  getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  private _name(): string {
    return this._config.name || this._config.title || "Suplování";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _days(): number {
    return Math.max(0, Math.floor(Number(this._config.days ?? DEFAULTS.days) || 0));
  }

  // ---------- Render parts ----------

  private _renderSummary(visible: SubstitutionChange[]) {
    const s = summarize(visible);
    return html`
      <div class="summary">
        <span class=${classMap({ chip: true, accent: true, zero: s.today === 0 })}
          ><span class="label">Dnes</span> <strong>${s.today}</strong></span
        >
        <span class=${classMap({ chip: true, warn: true, zero: s.tomorrow === 0 })}
          ><span class="label">Zítra</span> <strong>${s.tomorrow}</strong></span
        >
        <span class=${classMap({ chip: true, bad: true, zero: s.cancelled === 0 })}
          ><span class="label">Odpadá</span> <strong>${s.cancelled}</strong></span
        >
      </div>
    `;
  }

  private _renderMeta(c: SubstitutionChange) {
    const parts: unknown[] = [];
    if (this._config.show_room !== false && c.room) {
      parts.push(html`<span class="tag"><span class="k">Učebna</span> ${c.room}</span>`);
    }
    if (this._config.show_group !== false && c.group) {
      parts.push(html`<span class="tag"><span class="k">Skupina</span> ${c.group}</span>`);
    }
    if (!parts.length) return nothing;
    return html`<div class="meta">${parts}</div>`;
  }

  private _renderItem(c: SubstitutionChange) {
    const kind = changeKind(c);
    const range = timeRange(c);
    const showType = this._config.show_type !== false && !!kind.label;
    const showDesc = this._config.show_description !== false && !!c.description;
    return html`
      <div
        class=${classMap({
          item: true,
          cancelled: kind.kind === "cancelled",
          added: kind.kind === "added",
          room: kind.kind === "room",
        })}
      >
        <div class="when">
          <span class="hours" title=${c.hours ?? ""}>${c.hours ?? ""}</span>
          ${range ? html`<span class="time">${range}</span>` : nothing}
        </div>
        <div class="body">
          <div class="head">
            ${c.subject
              ? html`<span class="subject" title=${c.subject}>${c.subject}</span>`
              : nothing}
            ${showType
              ? html`<span class=${classMap({ badge: true, [kind.kind]: true })}
                  >${kind.label}</span
                >`
              : nothing}
          </div>
          ${showDesc ? html`<div class="desc">${c.description}</div>` : nothing}
          ${this._renderMeta(c)}
        </div>
      </div>
    `;
  }

  private _renderGroup(g: SubstitutionGroup) {
    return html`
      <div class="group">
        <div
          class=${classMap({
            "group-head": true,
            today: g.offset === 0,
            tomorrow: g.offset === 1,
          })}
        >
          <span>${g.label}</span>
          ${g.date ? html`<span class="date">· ${g.date}</span>` : nothing}
          <span class="count">${g.items.length}</span>
        </div>
        ${repeat(
          g.items,
          (c, i) => changeKey(c, i),
          (c) => this._renderItem(c),
        )}
      </div>
    `;
  }

  private _renderFooter(d: SubstitutionsData) {
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale: this._locale() }) : "";
    if (!updated) return nothing;
    return html`<div class="foot"><span>Aktualizováno ${updated}</span></div>`;
  }

  render() {
    const name = this._name();
    const entityId = this._config.entity;

    if (!entityId) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="error">Nebyla nastavena entita.</div></div>
      </ha-card>`;
    }

    const stateObj = this.hass?.states?.[entityId];
    if (!stateObj) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">Entita "${entityId}" nebyla nalezena.</div>
        </div>
      </ha-card>`;
    }

    const d = readSubstitutions(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isSubstitutionsSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Suplování (chybí atribut "changes").
          </div>
        </div>
      </ha-card>`;
    }

    const days = this._days();
    const visible = filterChanges(d.changes, days);
    const limit = Math.max(0, Number(this._config.limit || 0));
    const shown = limit > 0 && !this._showAll ? visible.slice(0, limit) : visible;
    const hidden = visible.length - shown.length;
    const groups = groupByDay(shown, this._locale());

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._config.show_summary !== false ? this._renderSummary(visible) : nothing}
          ${groups.length
            ? repeat(
                groups,
                (g) => g.key,
                (g) => this._renderGroup(g),
              )
            : html`<div class="empty">
                ${d.changes.length ? emptyFilteredText(days) : "Žádné změny v rozvrhu."}
              </div>`}
          ${hidden > 0
            ? html`<div
                class="more"
                role="button"
                tabindex="0"
                @click=${() => (this._showAll = true)}
                @keydown=${(e: KeyboardEvent) =>
                  (e.key === "Enter" || e.key === " ") && (this._showAll = true)}
              >
                Zobrazit ${hidden >= 5 ? "dalších" : "další"} ${hidden}
              </div>`
            : nothing}
          ${this._renderFooter(d)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariSubstitutionsCard;
  }
}

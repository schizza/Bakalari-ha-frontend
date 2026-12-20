/*
  Bakaláři – Výchovná opatření (LitElement)
  -----------------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-measures-card
    entity: sensor.bakalari_vychovna_opatreni_superdite
    name: "Výchovná opatření"
    show_summary: true      # chips with the counts of praises and reprimands
    filter: all             # all | praises | reprimands
    group_by_year: true     # headers per school year with counts
    show_text: true         # the reason text, 3 lines with tap to expand
    limit: 10               # 0 = all

  Expected entity (bakalari-ha 1.10.0+): sensor "Výchovná opatření - <dítě>"
    - state: total count of measures over the whole study
    - attributes: child_key, praises, reprimands, latest, measures, by_school_year
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import styles from "./bakalari-measures/styles";
import { formatTimeOnly } from "./shared/format";
import {
  type Measure,
  type MeasureFilter,
  type MeasuresData,
  type YearGroup,
  countsLabel,
  filterMeasures,
  fmtMeasureDate,
  groupByYear,
  isMeasuresSensor,
  moreWord,
  readMeasures,
  semesterBadge,
  sortMeasures,
} from "./bakalari-measures/utils";

export const CARD_TYPE = "bakalari-measures-card";
export const CARD_NAME = "Bakaláři – Výchovná opatření";

registerCard(CARD_TYPE, CARD_NAME, "Pochvaly a kázeňská opatření za celé studium.");

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  show_summary?: boolean;
  filter?: MeasureFilter;
  group_by_year?: boolean;
  show_text?: boolean;
  limit?: number;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Výchovná opatření",
  show_summary: true,
  filter: "all",
  group_by_year: true,
  show_text: true,
  limit: 10,
};

const PRAISE_ICON = "mdi:thumb-up-outline";
const REPRIMAND_ICON = "mdi:alert-outline";

@customElement(CARD_TYPE)
export class BakalariMeasuresCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  @state() private accessor _showAll: boolean = false;
  @state() private accessor _expanded: Set<string> = new Set();

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        if (!config?.entity) throw new Error("Název entity je vyžadován");
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-measures/editor");
    return document.createElement("bakalari-measures-editor");
  }

  /** Pick the first measures sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isMeasuresSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_vychovna_opatreni",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Výchovná opatření (atribut 'measures').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._showAll = false;
    this._expanded = new Set();
  }

  getCardSize() {
    return 4;
  }

  /** Sections view: half width by default, height from the content. */
  static getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  private _name(): string {
    return this._config.name || this._config.title || "Výchovná opatření";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _filter(): MeasureFilter {
    const f = this._config.filter;
    return f === "praises" || f === "reprimands" ? f : "all";
  }

  // ---------- Actions ----------

  private _toggleText(key: string) {
    const next = new Set(this._expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this._expanded = next;
  }

  private _onTextKey(key: string, ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      this._toggleText(key);
    }
  }

  // ---------- Render parts ----------

  private _renderSummary(d: MeasuresData) {
    const filter = this._filter();
    return html`
      <div class="summary">
        ${filter !== "reprimands"
          ? html`<span class=${classMap({ chip: true, good: true, zero: d.praises === 0 })}
              ><ha-icon icon=${PRAISE_ICON}></ha-icon><span class="label">Pochvaly</span>
              <strong>${d.praises}</strong></span
            >`
          : nothing}
        ${filter !== "praises"
          ? html`<span class=${classMap({ chip: true, bad: true, zero: d.reprimands === 0 })}
              ><ha-icon icon=${REPRIMAND_ICON}></ha-icon><span class="label">Kázeňská</span>
              <strong>${d.reprimands}</strong></span
            >`
          : nothing}
      </div>
    `;
  }

  private _renderText(m: Measure) {
    if (this._config.show_text === false || !m.text) return nothing;
    const expanded = this._expanded.has(m.key);
    return html`
      <div
        class=${classMap({ text: true, clamped: !expanded })}
        role="button"
        tabindex="0"
        aria-expanded=${expanded ? "true" : "false"}
        title=${expanded ? "Sbalit" : "Zobrazit celý text"}
        @click=${() => this._toggleText(m.key)}
        @keydown=${(e: KeyboardEvent) => this._onTextKey(m.key, e)}
      >
        ${m.text}
      </div>
    `;
  }

  private _renderItem(m: Measure, withYear: boolean) {
    const locale = this._locale();
    const date = fmtMeasureDate(m.date, locale);
    const semester = semesterBadge(m.semester);
    return html`
      <div class=${classMap({ item: true, praise: m.is_praise, reprimand: !m.is_praise })}>
        <div class="kind" aria-hidden="true">
          <ha-icon icon=${m.is_praise ? PRAISE_ICON : REPRIMAND_ICON}></ha-icon>
        </div>
        <div class="body">
          <div class="head">
            <span class="type">${m.type_label}</span>
            ${date ? html`<span class="date">${date}</span>` : nothing}
          </div>
          ${semester || withYear
            ? html`<div class="meta">
                ${withYear && m.school_year ? html`<span>${m.school_year}</span>` : nothing}
                ${semester ? html`<span class="tag">${semester}</span>` : nothing}
              </div>`
            : nothing}
          ${this._renderText(m)}
        </div>
      </div>
    `;
  }

  private _renderGroup(g: YearGroup) {
    const counts = countsLabel(g.counts, this._filter());
    return html`
      <div class="group">
        <div class="group-head">
          <span>${g.label}</span>
          ${counts ? html`<span class="count">${counts}</span>` : nothing}
        </div>
        <div class="items">
          ${repeat(
            g.items,
            (m) => m.key,
            (m) => this._renderItem(m, false),
          )}
        </div>
      </div>
    `;
  }

  private _renderEmpty(d: MeasuresData, filtered: boolean) {
    if (filtered) {
      return html`<div class="empty">
        ${this._filter() === "praises" ? "Žádné pochvaly." : "Žádná kázeňská opatření."}
      </div>`;
    }
    return html`
      <div class="empty-state">
        <span class="icon"><ha-icon icon="mdi:emoticon-happy-outline"></ha-icon></span>
        <div>
          <div class="title">Žádná výchovná opatření.</div>
          <div class="sub">
            ${d.total === null ? "Data se ještě nestáhla." : "Zatím ani pochvala, ani důtka."}
          </div>
        </div>
      </div>
    `;
  }

  private _renderFooter(d: MeasuresData) {
    const locale = this._locale();
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale }) : "";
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

    const d = readMeasures(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isMeasuresSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Výchovná opatření (chybí atribut "measures").
          </div>
        </div>
      </ha-card>`;
    }

    const visible = sortMeasures(filterMeasures(d.measures, this._filter()));
    const limit = Math.max(0, Number(this._config.limit || 0));
    const shown = limit > 0 && !this._showAll ? visible.slice(0, limit) : visible;
    const hidden = visible.length - shown.length;
    const grouped = this._config.group_by_year !== false;

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._config.show_summary !== false ? this._renderSummary(d) : nothing}
          ${!shown.length
            ? this._renderEmpty(d, d.measures.length > 0)
            : grouped
              ? repeat(
                  groupByYear(shown, d.bySchoolYear),
                  (g) => g.key,
                  (g) => this._renderGroup(g),
                )
              : html`<div class="items">
                  ${repeat(
                    shown,
                    (m) => m.key,
                    (m) => this._renderItem(m, true),
                  )}
                </div>`}
          ${hidden > 0
            ? html`<div
                class="more"
                role="button"
                tabindex="0"
                @click=${() => (this._showAll = true)}
                @keydown=${(e: KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    this._showAll = true;
                  }
                }}
              >
                Zobrazit ${moreWord(hidden)} ${hidden}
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
    [CARD_TYPE]: BakalariMeasuresCard;
  }
}

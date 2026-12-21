/*
  Bakaláři – Vysvědčení (LitElement)
  ----------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-certificates-card
    entity: sensor.bakalari_vysvedceni_superdite
    name: "Vysvědčení"
    show_summary: true      # chips: průměr, absence, neomluvené, prospěch
    show_history: true      # trend of the average across terms
    show_open_term: true    # notice when the current term is not closed yet
    columns: 0              # 0 = by card width, otherwise a fixed number of columns
    default_term: latest    # "latest" or a term label like "2024/25, 2. pololetí"

  Expected entity (bakalari-ha 1.10.0+): sensor "Vysvědčení - <dítě>"
    - state: average of the last closed term
    - attributes: child_key, terms_count, school_years, latest, current, history, terms
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import styles from "./bakalari-certificates/styles";
import { formatTimeOnly } from "./shared/format";
import {
  GRADE_COLORS,
  type GradeBucket,
  gradeBucketFromNumber,
} from "./bakalari-grades-all/grade-utils";
import {
  type CertificatesData,
  type DefaultTerm,
  type MarkTile,
  type TermMarks,
  type TrendPoint,
  achievementTone,
  closedTerms,
  fmtAverage,
  fmtCertDate,
  historyFor,
  isCertificatesSensor,
  isLatestTerm,
  marksFor,
  openTermLabel,
  readCertificates,
  selectTermIndex,
  termKey,
  trendPoints,
} from "./bakalari-certificates/utils";

export const CARD_TYPE = "bakalari-certificates-card";
export const CARD_NAME = "Bakaláři – Vysvědčení";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Vysvědčení za celé studium: známky, průměr, absence a vývoj po pololetích.",
);

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  show_summary?: boolean;
  show_history?: boolean;
  show_open_term?: boolean;
  /** 0 = responsive by card width, otherwise a fixed number of columns. */
  columns?: number;
  default_term?: DefaultTerm;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Vysvědčení",
  show_summary: true,
  show_history: true,
  show_open_term: true,
  columns: 0,
  default_term: "latest",
};

@customElement(CARD_TYPE)
export class BakalariCertificatesCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  /** Term picked by the user, null = the configured default. */
  @state() private accessor _selectedKey: string | null = null;

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        if (!config?.entity) throw new Error("Název entity je vyžadován");
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-certificates/editor");
    return document.createElement("bakalari-certificates-editor");
  }

  /** Pick the first final marks sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isCertificatesSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_vysvedceni",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Vysvědčení (atribut 'terms').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._selectedKey = null;
  }

  getCardSize() {
    return 6;
  }

  /** Sections view: half width by default, height from the content. */
  static getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  private _name(): string {
    return this._config.name || this._config.title || "Vysvědčení";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  // ---------- Selection ----------

  private _selectedIndex(terms: TermMarks[]): number {
    if (this._selectedKey) {
      const idx = terms.findIndex((t) => termKey(t) === this._selectedKey);
      if (idx >= 0) return idx;
    }
    return selectTermIndex(terms, this._config.default_term);
  }

  private _select(term: TermMarks | undefined) {
    if (term) this._selectedKey = termKey(term);
  }

  // ---------- Render parts ----------

  private _renderNotice(d: CertificatesData) {
    if (this._config.show_open_term === false || !d.current) return nothing;
    return html`
      <div class="notice">
        <ha-icon icon="mdi:progress-clock"></ha-icon>
        <span>Aktuální pololetí (${openTermLabel(d.current)}) ještě není uzavřené.</span>
      </div>
    `;
  }

  private _renderSwitcher(d: CertificatesData, terms: TermMarks[], idx: number) {
    const term = terms[idx];
    const latest = isLatestTerm(d, term) ? d.latest : null;
    const gradeName = latest?.grade_name ? `${latest.grade_name} ročník` : "";
    const repeated = !!latest?.repeated;
    return html`
      <div class="switcher">
        <button
          class="nav"
          type="button"
          title="Předchozí pololetí"
          aria-label="Předchozí pololetí"
          ?disabled=${idx <= 0}
          @click=${() => this._select(terms[idx - 1])}
        >
          <ha-icon icon="mdi:chevron-left"></ha-icon>
        </button>
        <div class="term" aria-live="polite">
          <span class="label" title=${term.label}>${term.label}</span>
          ${gradeName || repeated
            ? html`<span class="sub">
                ${gradeName ? html`<span class="text">${gradeName}</span>` : nothing}
                ${repeated ? html`<span class="tag warn">opakoval</span>` : nothing}
              </span>`
            : nothing}
        </div>
        <button
          class="nav"
          type="button"
          title="Další pololetí"
          aria-label="Další pololetí"
          ?disabled=${idx >= terms.length - 1}
          @click=${() => this._select(terms[idx + 1])}
        >
          <ha-icon icon="mdi:chevron-right"></ha-icon>
        </button>
      </div>
    `;
  }

  private _renderSummary(d: CertificatesData, term: TermMarks) {
    const locale = this._locale();
    const h = historyFor(d, term);
    const avg = h?.marks_average ?? term.marks_average;
    const absent = h?.absent_hours ?? null;
    const notExcused = h?.not_excused_hours ?? null;
    const achievement = h?.achievement_text ?? "";
    const tone = achievementTone(achievement);
    return html`
      <div class="summary">
        ${avg !== null
          ? html`<span class="chip accent"
              ><span class="label">Průměr</span> <strong>${fmtAverage(avg, locale)}</strong></span
            >`
          : nothing}
        ${absent !== null
          ? html`<span class=${classMap({ chip: true, zero: absent === 0 })}
              ><span class="label">Absence</span> <strong>${absent} h</strong></span
            >`
          : nothing}
        ${notExcused !== null
          ? html`<span class=${classMap({ chip: true, bad: true, zero: notExcused === 0 })}
              ><span class="label">Neomluvené</span> <strong>${notExcused}</strong></span
            >`
          : nothing}
        ${achievement
          ? html`<span
              class=${classMap({ chip: true, good: tone === "good", bad: tone === "bad" })}
              title=${achievement}
              ><strong>${achievement}</strong></span
            >`
          : nothing}
      </div>
    `;
  }

  private _renderTrend(d: CertificatesData, terms: TermMarks[], selected: TermMarks) {
    const points = trendPoints(d, selected);
    if (points.length < 2) return nothing;
    const locale = this._locale();
    return html`
      <div class="trend">
        <div class="trend-head">Vývoj průměru</div>
        <div class="bars" role="list">
          ${repeat(
            points,
            (p) => p.key,
            (p) => this._renderBar(p, terms, locale),
          )}
        </div>
      </div>
    `;
  }

  private _renderBar(p: TrendPoint, terms: TermMarks[], locale?: string) {
    const bucket: GradeBucket | null = gradeBucketFromNumber(p.average);
    const color = bucket ? GRADE_COLORS[bucket] : undefined;
    const target = terms.find((t) => termKey(t) === p.key);
    const avg = fmtAverage(p.average, locale);
    return html`
      <button
        class=${classMap({ bar: true, selected: p.selected })}
        type="button"
        role="listitem"
        title=${`${p.label}: průměr ${avg}`}
        aria-pressed=${p.selected ? "true" : "false"}
        ?disabled=${!target}
        @click=${() => this._select(target)}
      >
        <span class="avg">${avg}</span>
        <span class="col">
          <span
            class="fill"
            style=${styleMap({
              "--level": String(p.level),
              ...(color ? { "--bar-color": color } : {}),
            })}
          ></span>
        </span>
        <span class="ax">${p.shortLabel}</span>
      </button>
    `;
  }

  private _renderTile(t: MarkTile) {
    const gradeCls = t.numeric ? `grade-${t.numeric}` : "";
    return html`
      <div class=${classMap({ tile: true, behaviour: t.behaviour })}>
        <div class="subject">
          <span class="name" title=${t.title}>${t.title}</span>
          ${t.subtitle ? html`<span class="abbr">${t.subtitle}</span>` : nothing}
        </div>
        <span
          class=${classMap({ mark: true, text: t.numeric === null, [gradeCls]: !!gradeCls })}
          title=${t.mark}
          >${t.mark}</span
        >
      </div>
    `;
  }

  private _renderMarks(d: CertificatesData, term: TermMarks) {
    const tiles = marksFor(d, term);
    if (!tiles.length) return html`<div class="empty">Pololetí nemá žádné známky.</div>`;
    const columns = Math.max(0, Math.floor(Number(this._config.columns || 0)));
    return html`
      <div
        class=${classMap({ marks: true, auto: columns === 0, fixed: columns > 0 })}
        style=${styleMap(columns > 0 ? { "--cert-columns": String(columns) } : {})}
      >
        ${repeat(
          tiles,
          (t) => t.key,
          (t) => this._renderTile(t),
        )}
      </div>
    `;
  }

  private _renderFooter(d: CertificatesData, term: TermMarks | null) {
    const locale = this._locale();
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale }) : "";
    const issued =
      term && isLatestTerm(d, term) ? fmtCertDate(d.latest?.certificate_date ?? null, locale) : "";
    if (!updated && !issued) return nothing;
    return html`
      <div class="foot">
        ${issued ? html`<span>Vydáno ${issued}</span>` : nothing}
        ${updated ? html`<span>Aktualizováno ${updated}</span>` : nothing}
      </div>
    `;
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

    const d = readCertificates(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isCertificatesSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Vysvědčení (chybí atribut "terms").
          </div>
        </div>
      </ha-card>`;
    }

    const terms = closedTerms(d);
    if (!terms.length) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          ${this._renderNotice(d)}
          <div class="empty">Zatím žádné vysvědčení.</div>
          ${this._renderFooter(d, null)}
        </div>
      </ha-card>`;
    }

    const idx = this._selectedIndex(terms);
    const term = terms[idx];

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._renderNotice(d)} ${this._renderSwitcher(d, terms, idx)}
          ${this._config.show_summary !== false ? this._renderSummary(d, term) : nothing}
          ${this._renderMarks(d, term)}
          ${this._config.show_history !== false ? this._renderTrend(d, terms, term) : nothing}
          ${this._renderFooter(d, term)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariCertificatesCard;
  }
}

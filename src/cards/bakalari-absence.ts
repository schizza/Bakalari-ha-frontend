/*
  Bakaláři – Absence (LitElement)
  -------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-absence-card
    entity: sensor.bakalari_absence_superdite
    name: "Absence"
    show_summary: true
    show_counters: true
    hide_zero_counters: false
    show_subjects: true
    sort_subjects_by: percentage   # percentage|name|base
    limit_subjects: 0              # 0 = all
    show_days: true
    limit_days: 10                 # 0 = all
    show_colors: true
    persist_open_sections: true

  Expected entity (bakalari-ha 1.8.0+): sensor "Absence - <dítě>"
    - state: overall missed share in percent, or unknown
    - attributes: excused, unexcused, unsolved, late, soon, school,
      distance_teaching, absent_total, lessons_total, absences_total,
      percentage_threshold, over_threshold, has_subjects, per_subject,
      per_day, days_with_absence, last_sync_ok
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import styles from "./bakalari-absence/styles";
import { createPersist } from "./bakalari-grades-all/persist";
import { formatTimeOnly } from "./shared/format";
import {
  COUNTERS,
  type AbsenceData,
  type AbsenceDay,
  type AbsenceSubject,
  type SubjectSort,
  barWidth,
  fmtDay,
  fmtPct,
  hours,
  levelFor,
  markerPos,
  readAbsence,
  sortSubjects,
} from "./bakalari-absence/utils";

export const CARD_VERSION = "0.1.0";
export const CARD_TYPE = "bakalari-absence-card";
export const CARD_NAME = "Bakaláři – Absence";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Absence dítěte: procento zameškaných hodin, počty po typech, předměty a dny.",
);

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  show_summary?: boolean;
  show_counters?: boolean;
  hide_zero_counters?: boolean;
  show_subjects?: boolean;
  sort_subjects_by?: SubjectSort;
  limit_subjects?: number;
  show_days?: boolean;
  limit_days?: number;
  show_colors?: boolean;
  persist_open_sections?: boolean;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Absence",
  show_summary: true,
  show_counters: true,
  hide_zero_counters: false,
  show_subjects: true,
  sort_subjects_by: "percentage",
  limit_subjects: 0,
  show_days: true,
  limit_days: 10,
  show_colors: true,
  persist_open_sections: true,
};

@customElement(CARD_TYPE)
export class BakalariAbsenceCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  @state() private accessor _subjectsOpen: boolean = true;
  @state() private accessor _daysOpen: boolean = false;
  @state() private accessor _showAllDays: boolean = false;

  private _persist: ReturnType<typeof createPersist> | null = null;

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        if (!config?.entity) throw new Error("Název entity je vyžadován");
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-absence/editor");
    return document.createElement("bakalari-absence-editor");
  }

  /** Pick the first absence sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && states[id]?.attributes?.absent_total !== undefined,
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_absence",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Absence (atribut 'per_day').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };

    this._persist = this._config.persist_open_sections
      ? createPersist(this._config.entity, { prefix: "bakalari_absence" })
      : null;
    this._subjectsOpen = this._persist?.loadBool("subjects_open", true) ?? true;
    this._daysOpen = this._persist?.loadBool("days_open", false) ?? false;
    this._showAllDays = false;
  }

  getCardSize() {
    return 4;
  }

  private _name(): string {
    return this._config.name || this._config.title || "Absence";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _toggle(section: "subjects" | "days") {
    if (section === "subjects") {
      this._subjectsOpen = !this._subjectsOpen;
      this._persist?.saveBool("subjects_open", this._subjectsOpen);
    } else {
      this._daysOpen = !this._daysOpen;
      this._persist?.saveBool("days_open", this._daysOpen);
    }
  }

  // ---------- Render parts ----------

  private _renderSummary(d: AbsenceData) {
    const colors = this._config.show_colors !== false;
    const level = colors ? levelFor(d.percentage, d.threshold) : "none";
    const locale = this._locale();
    const marker = markerPos(d.threshold, d.percentage);

    const sub =
      d.percentage === null
        ? html`<span>Škola procento absence neposkytuje.</span> ${d.absentTotal
              ? html`<span>Zameškáno <strong>${hours(d.absentTotal)}</strong></span>`
              : nothing}`
        : html`
            ${d.absencesTotal !== null && d.lessonsTotal !== null
              ? html`<span
                  >Zameškáno <strong>${d.absencesTotal}</strong> z
                  <strong>${d.lessonsTotal}</strong> hodin</span
                >`
              : nothing}
            ${d.threshold !== null
              ? html`<span>Hranice školy <strong>${fmtPct(d.threshold, locale, 0)}</strong></span>`
              : nothing}
            ${d.overThreshold ? html`<span class="over-note">Hranice překročena</span>` : nothing}
          `;

    if (d.percentage === null) {
      // No percentage from the school: no bar, just the counters summary.
      return html`
        <div class="summary none">
          <div class="pct none">—</div>
          <div class="sub">${sub}</div>
        </div>
      `;
    }

    return html`
      <div class=${classMap({ summary: true, [level]: true })}>
        <div class="pct">${fmtPct(d.percentage, locale)}</div>
        <div class="bar" role="img" aria-label="Zameškáno ${fmtPct(d.percentage, locale)}">
          <div
            class="fill"
            style=${styleMap({ width: `${barWidth(d.percentage, d.threshold)}%` })}
          ></div>
          ${marker !== null
            ? html`<div
                class="marker"
                title="Hranice ${fmtPct(d.threshold, locale, 0)}"
                style=${styleMap({ left: `${marker}%` })}
              ></div>`
            : nothing}
        </div>
        <div class="sub">${sub}</div>
      </div>
    `;
  }

  private _renderCounters(d: AbsenceData) {
    const colors = this._config.show_colors !== false;
    const hideZero = !!this._config.hide_zero_counters;
    const items = COUNTERS.filter((c) => !hideZero || d.counters[c.key] > 0);
    if (!items.length) return nothing;
    return html`
      <div class="chips">
        ${items.map((c) => {
          const v = d.counters[c.key];
          return html`<span
            class=${classMap({ chip: true, zero: v === 0, [c.tone]: colors })}
            title=${c.label}
            ><span class="label">${c.label}</span> <strong>${v}</strong></span
          >`;
        })}
      </div>
    `;
  }

  private _renderSubject(s: AbsenceSubject, threshold: number | null) {
    const colors = this._config.show_colors !== false;
    const level = colors ? levelFor(s.percentage, threshold) : "none";
    const locale = this._locale();
    const marker = markerPos(threshold, s.percentage);
    const extras: string[] = [];
    if (s.late) extras.push(`pozdě ${s.late}×`);
    if (s.soon) extras.push(`dříve ${s.soon}×`);
    if (s.school) extras.push(`školní akce ${s.school}`);
    if (s.distance_teaching) extras.push(`distančně ${s.distance_teaching}`);

    return html`
      <div class=${classMap({ subject: true, [level]: true })}>
        <div class="name" title=${s.name}>${s.name}</div>
        <div class="spct">${fmtPct(s.percentage, locale)}</div>
        <div class="bar">
          <div
            class="fill"
            style=${styleMap({ width: `${barWidth(s.percentage, threshold)}%` })}
          ></div>
          ${marker !== null
            ? html`<div class="marker" style=${styleMap({ left: `${marker}%` })}></div>`
            : nothing}
        </div>
        <div class="meta">
          <span
            >${s.lessons_count > 0
              ? `${s.base} z ${s.lessons_count} hodin`
              : "zatím žádná odučená hodina"}</span
          >
          ${extras.map((e) => html`<span>${e}</span>`)}
        </div>
      </div>
    `;
  }

  private _renderSubjects(d: AbsenceData) {
    if (!d.hasSubjects || !d.subjects.length) return nothing;
    const by = this._config.sort_subjects_by || "percentage";
    let list = sortSubjects(d.subjects, by);
    const limit = Math.max(0, Number(this._config.limit_subjects || 0));
    const hidden = limit > 0 && list.length > limit ? list.length - limit : 0;
    if (limit > 0) list = list.slice(0, limit);

    return html`
      <div class=${classMap({ section: true, open: this._subjectsOpen })}>
        <div
          class="section-head"
          role="button"
          aria-expanded=${this._subjectsOpen}
          @click=${() => this._toggle("subjects")}
        >
          <span>Předměty</span>
          <span class="count">${d.subjects.length}</span>
          <span class="caret">▸</span>
        </div>
        <div class="section-body">
          ${repeat(
            list,
            (s) => s.name,
            (s) => this._renderSubject(s, d.threshold),
          )}
          ${hidden ? html`<div class="more">… a ${hidden} dalších</div>` : nothing}
        </div>
      </div>
    `;
  }

  private _renderDay(day: AbsenceDay) {
    const colors = this._config.show_colors !== false;
    const locale = this._locale();
    const tags = COUNTERS.filter((c) => day[c.dayKey] > 0).map(
      (c) =>
        html`<span class=${classMap({ tag: true, [c.tone]: colors })} title=${c.label}
          >${c.short} ${day[c.dayKey]}</span
        >`,
    );
    return html`
      <div class="day">
        <div class="date" title=${day.date}>${fmtDay(day.date, locale)}</div>
        <div class="tags">${tags}</div>
      </div>
    `;
  }

  private _renderDays(d: AbsenceData) {
    if (!d.days.length) return nothing;
    // Newest first
    const all = d.days.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const limit = Math.max(0, Number(this._config.limit_days ?? 10));
    const list = limit > 0 && !this._showAllDays ? all.slice(0, limit) : all;
    const hidden = all.length - list.length;

    return html`
      <div class=${classMap({ section: true, open: this._daysOpen })}>
        <div
          class="section-head"
          role="button"
          aria-expanded=${this._daysOpen}
          @click=${() => this._toggle("days")}
        >
          <span>Dny s absencí</span>
          <span class="count">${all.length}</span>
          <span class="caret">▸</span>
        </div>
        <div class="section-body">
          ${repeat(
            list,
            (day) => day.date,
            (day) => this._renderDay(day),
          )}
          ${hidden > 0
            ? html`<div
                class="more"
                role="button"
                style="cursor:pointer"
                @click=${() => (this._showAllDays = true)}
              >
                Zobrazit dalších ${hidden}
              </div>`
            : nothing}
        </div>
      </div>
    `;
  }

  private _renderFooter(d: AbsenceData) {
    const locale = this._locale();
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale }) : "";
    if (!updated && d.lastSyncOk) return nothing;
    return html`
      <div class="foot">
        ${updated ? html`<span>Aktualizováno ${updated}</span>` : nothing}
        ${d.lastSyncOk
          ? nothing
          : html`<span class="stale">Poslední stažení selhalo, zobrazena starší data</span>`}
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

    const d = readAbsence(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (stateObj.attributes?.per_day === undefined) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Absence (chybí atribut "per_day").
          </div>
        </div>
      </ha-card>`;
    }

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._config.show_summary !== false ? this._renderSummary(d) : nothing}
          ${this._config.show_counters !== false ? this._renderCounters(d) : nothing}
          ${this._config.show_subjects !== false ? this._renderSubjects(d) : nothing}
          ${this._config.show_days !== false ? this._renderDays(d) : nothing}
          ${this._renderFooter(d)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariAbsenceCard;
  }
}

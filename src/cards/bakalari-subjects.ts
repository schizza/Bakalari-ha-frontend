/*
  Bakaláři – Předměty a učitelé (LitElement)
  ------------------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-subjects-card
    entity: sensor.bakalari_predmety_superdite
    name: "Předměty"
    view: subjects          # subjects | teachers (initial view, switchable in the card)
    show_contacts: true     # e-mail, phone and web icons of the teacher
    show_abbrev: true       # abbreviation chip
    show_search: false      # filter input above the list
    limit: 0                # 0 = all

  Expected entity (bakalari-ha 1.10.0+): sensor "Předměty - <dítě>"
    - state: number of subjects
    - attributes: child_key, subjects (list), teachers (list), last_sync_ok
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import styles from "./bakalari-subjects/styles";
import { formatTimeOnly } from "./shared/format";
import {
  type Subject,
  type SubjectsData,
  type Teacher,
  type View,
  contactLinks,
  filterSubjects,
  filterTeachers,
  isSubjectsSensor,
  readSubjects,
  subjectTitle,
  subjectsWord,
  teachersWord,
} from "./bakalari-subjects/utils";

export const CARD_TYPE = "bakalari-subjects-card";
export const CARD_NAME = "Bakaláři – Předměty a učitelé";

registerCard(CARD_TYPE, CARD_NAME, "Předměty dítěte a kontakty na učitele: e-mail, telefon, web.");

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  view?: View;
  show_contacts?: boolean;
  show_abbrev?: boolean;
  show_search?: boolean;
  limit?: number;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Předměty",
  view: "subjects",
  show_contacts: true,
  show_abbrev: true,
  show_search: false,
  limit: 0,
};

@customElement(CARD_TYPE)
export class BakalariSubjectsCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  @state() private accessor _view: View = "subjects";
  @state() private accessor _query: string = "";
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
    await import("./bakalari-subjects/editor");
    return document.createElement("bakalari-subjects-editor");
  }

  /** Pick the first subjects sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isSubjectsSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_predmety",
      ...DEFAULTS,
    };
  }

  static getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Předměty (atributy 'subjects' a 'teachers').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._view = config.view === "teachers" ? "teachers" : "subjects";
    this._query = "";
    this._showAll = false;
  }

  getCardSize() {
    return 4;
  }

  private _name(): string {
    return this._config.name || this._config.title || "Předměty";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _setView(view: View) {
    if (view === this._view) return;
    this._view = view;
    this._showAll = false;
  }

  // ---------- Render parts ----------

  private _renderHeader() {
    const name = this._name();
    return html`
      <div class="card-header">
        <span class="title">${name}</span>
        <div class="seg" role="tablist" aria-label="Zobrazení">
          <button
            type="button"
            role="tab"
            class=${classMap({ active: this._view === "subjects" })}
            aria-selected=${this._view === "subjects"}
            @click=${() => this._setView("subjects")}
          >
            Předměty
          </button>
          <button
            type="button"
            role="tab"
            class=${classMap({ active: this._view === "teachers" })}
            aria-selected=${this._view === "teachers"}
            @click=${() => this._setView("teachers")}
          >
            Učitelé
          </button>
        </div>
      </div>
    `;
  }

  private _renderSearch() {
    if (!this._config.show_search) return nothing;
    return html`
      <div class="search">
        <ha-icon icon="mdi:magnify"></ha-icon>
        <input
          type="search"
          placeholder="Hledat předmět nebo učitele"
          aria-label="Hledat předmět nebo učitele"
          .value=${this._query}
          @input=${(e: Event) => {
            this._query = (e.currentTarget as HTMLInputElement).value;
            this._showAll = false;
          }}
        />
      </div>
    `;
  }

  private _renderContacts(t: Teacher | null) {
    if (this._config.show_contacts === false) return nothing;
    const links = contactLinks(t);
    if (!links.length) return nothing;
    return html`
      <div class="contacts">
        ${links.map(
          (l) =>
            html`<a
              class="contact"
              href=${l.href}
              title=${l.label}
              aria-label=${l.kind === "email"
                ? `E-mail ${l.label}`
                : l.kind === "phone"
                  ? `Zavolat ${l.label}`
                  : `Web ${l.label}`}
              target=${l.kind === "web" ? "_blank" : nothing}
              rel=${l.kind === "web" ? "noopener noreferrer" : nothing}
              @click=${(e: Event) => e.stopPropagation()}
            >
              <ha-icon icon=${l.icon}></ha-icon>
            </a>`,
        )}
      </div>
    `;
  }

  private _renderSubject(s: Subject) {
    const showAbbr = this._config.show_abbrev !== false && !!s.abbrev;
    return html`
      <div class="row subject">
        ${showAbbr
          ? html`<span class="abbr" title=${s.name}>${s.abbrev}</span>`
          : html`<span></span>`}
        <div class="body">
          <span class="name" title=${subjectTitle(s)}>${subjectTitle(s)}</span>
          <span class="sub"
            >${s.teacher?.name
              ? s.teacher.name
              : html`<span class="muted">bez vyučujícího</span>`}</span
          >
        </div>
        ${this._renderContacts(s.teacher)}
      </div>
    `;
  }

  private _renderTeacher(t: Teacher) {
    const showAbbr = this._config.show_abbrev !== false;
    return html`
      <div class="row teacher">
        <div class="body">
          <span class="name" title=${t.name}>${t.name || t.abbrev}</span>
          ${t.subjects.length
            ? showAbbr
              ? html`<div class="tags">
                  ${t.subjects.map((a) => html`<span class="abbr">${a}</span>`)}
                </div>`
              : html`<span class="sub">${t.subjects.join(", ")}</span>`
            : html`<span class="sub"><span class="muted">bez předmětu</span></span>`}
        </div>
        ${this._renderContacts(t)}
      </div>
    `;
  }

  private _renderFooter(d: SubjectsData) {
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale: this._locale() }) : "";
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

  private _renderList(d: SubjectsData) {
    const teachersView = this._view === "teachers";
    const all = teachersView
      ? filterTeachers(d.teachers, this._query)
      : filterSubjects(d.subjects, this._query);
    const total = teachersView ? d.teachers.length : d.subjects.length;

    if (!all.length) {
      let text: string;
      if (!total) text = teachersView ? "Žádní učitelé." : "Žádné předměty.";
      else text = "Nic neodpovídá hledání.";
      return html`<div class="empty">${text}</div>`;
    }

    const limit = Math.max(0, Number(this._config.limit || 0));
    const shown = limit > 0 && !this._showAll ? all.slice(0, limit) : all;
    const hidden = all.length - shown.length;

    return html`
      <div class="list" role="list">
        ${teachersView
          ? repeat(
              shown as Teacher[],
              (t) => t.id || t.name,
              (t) => this._renderTeacher(t),
            )
          : repeat(
              shown as Subject[],
              (s) => s.id || s.abbrev || s.name,
              (s) => this._renderSubject(s),
            )}
      </div>
      ${hidden > 0
        ? html`<button type="button" class="more" @click=${() => (this._showAll = true)}>
            Zobrazit ${hidden >= 5 ? "dalších" : "další"} ${hidden}
            ${teachersView ? teachersWord(hidden) : subjectsWord(hidden)}
          </button>`
        : nothing}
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

    const d = readSubjects(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isSubjectsSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Předměty (chybí atributy "subjects" a "teachers").
          </div>
        </div>
      </ha-card>`;
    }

    return html`
      <ha-card>
        ${this._renderHeader()}
        <div class="wrap">
          ${this._renderSearch()} ${this._renderList(d)} ${this._renderFooter(d)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariSubjectsCard;
  }
}

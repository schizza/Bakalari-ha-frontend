/*
  Bakaláři – Akce (LitElement)
  ----------------------------
  Usage in Lovelace:

  - type: custom:bakalari-events-card
    entity: sensor.bakalari_akce_superdite
    name: "Akce"
    limit: 10               # 0 = all
    days: 0                 # 0 = all upcoming, otherwise only within N days
    show_next: true         # highlighted tile with the nearest event
    show_description: true  # clamped to 3 lines, tap to expand
    show_teachers: true
    show_rooms: true
    show_classes: false
    group_by: day           # day | month | none

  Expected entity (bakalari-ha 1.10.0+): sensor "Akce - <dítě>"
    - state: number of upcoming event dates
    - attributes: child_key, upcoming_count, next, events (list)
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import styles from "./bakalari-events/styles";
import { formatTimeOnly } from "./shared/format";
import {
  type EventGroup,
  type EventsData,
  type GroupBy,
  type SchoolEvent,
  dateLeaf,
  daysUntil,
  emptyFilteredText,
  eventKey,
  filterEvents,
  fmtNextLine,
  fmtWhen,
  groupEvents,
  isEventsSensor,
  readEvents,
  relativeLabel,
} from "./bakalari-events/utils";

export const CARD_TYPE = "bakalari-events-card";
export const CARD_NAME = "Bakaláři – Akce";

registerCard(CARD_TYPE, CARD_NAME, "Nadcházející akce školy: výlety, projektové dny, akce třídy.");

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  limit?: number;
  /** Calendar days from today, 0 = all upcoming. */
  days?: number;
  show_next?: boolean;
  show_description?: boolean;
  show_teachers?: boolean;
  show_rooms?: boolean;
  show_classes?: boolean;
  group_by?: GroupBy;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Akce",
  limit: 10,
  days: 0,
  show_next: true,
  show_description: true,
  show_teachers: true,
  show_rooms: true,
  show_classes: false,
  group_by: "day",
};

@customElement(CARD_TYPE)
export class BakalariEventsCard extends LitElement {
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
    await import("./bakalari-events/editor");
    return document.createElement("bakalari-events-editor");
  }

  /** Pick the first events sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isEventsSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_akce",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Akce (atribut 'events').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._showAll = false;
    this._expanded = new Set();
  }

  getCardSize() {
    return 4;
  }

  /** Sections view: half width by default, height from the content. */
  getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  private _name(): string {
    return this._config.name || this._config.title || "Akce";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _days(): number {
    return Math.max(0, Math.floor(Number(this._config.days ?? DEFAULTS.days) || 0));
  }

  // ---------- Actions ----------

  private _moreInfo() {
    const entityId = this._config.entity;
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onItemKey(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._moreInfo();
    }
  }

  private _toggleDesc(key: string, e: Event) {
    e.stopPropagation();
    const next = new Set(this._expanded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this._expanded = next;
  }

  // ---------- Render parts ----------

  private _renderMeta(ev: SchoolEvent) {
    const parts: unknown[] = [];
    if (this._config.show_rooms !== false) {
      for (const r of ev.rooms) parts.push(html`<span class="tag" title=${r}>${r}</span>`);
    }
    if (this._config.show_teachers !== false) {
      for (const t of ev.teachers) parts.push(html`<span class="tag" title=${t}>${t}</span>`);
    }
    if (this._config.show_classes) {
      for (const c of ev.classes) {
        parts.push(html`<span class="tag" title=${c}><span class="k">Třída</span> ${c}</span>`);
      }
    }
    if (!parts.length) return nothing;
    return html`<div class="meta">${parts}</div>`;
  }

  private _renderDesc(ev: SchoolEvent, key: string) {
    if (this._config.show_description === false) return nothing;
    const text = ev.description;
    const note = ev.note;
    if (!text && !note) return nothing;
    const open = this._expanded.has(key);
    return html`<div
      class=${classMap({ desc: true, open })}
      title=${open ? "Sbalit popis" : "Rozbalit popis"}
      @click=${(e: Event) => this._toggleDesc(key, e)}
      @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
    >
      ${text}${text && note ? html`<br />` : nothing}${note
        ? html`<span class="note">${note}</span>`
        : nothing}
    </div>`;
  }

  private _renderWhen(ev: SchoolEvent) {
    const when = fmtWhen(ev, this._locale());
    if (ev.whole_day && !when) return html`<span class="badge allday">celý den</span>`;
    return html`<span class="when">${when}</span>`;
  }

  private _renderNext(ev: SchoolEvent) {
    const locale = this._locale();
    const rel = relativeLabel(ev);
    return html`<button type="button" class="next" @click=${() => this._moreInfo()}>
      <span class="label"
        ><span>Nejbližší akce</span>${rel ? html`<span class="rel">${rel}</span>` : nothing}</span
      >
      <span class="title">${ev.title}</span>
      <span class="when">${fmtNextLine(ev, locale)}${ev.type ? html` · ${ev.type}` : nothing}</span>
      ${this._renderMeta(ev)}
    </button>`;
  }

  private _renderItem(ev: SchoolEvent, index: number) {
    const key = eventKey(ev, index);
    const leaf = dateLeaf(ev, this._locale());
    const offset = daysUntil(ev);
    return html`
      <div
        class=${classMap({ item: true, today: offset === 0, running: offset < 0 })}
        role="button"
        tabindex="0"
        title="Otevřít detail senzoru"
        @click=${() => this._moreInfo()}
        @keydown=${this._onItemKey}
      >
        <div class="leaf" aria-hidden="true">
          <span class="d">${leaf.day}</span>
          <span class="m">${leaf.month}</span>
          <span class="w">${leaf.weekday}</span>
        </div>
        <div class="body">
          <div class="title">${ev.title}</div>
          <div class="head">
            ${this._renderWhen(ev)}
            ${ev.type ? html`<span class="badge type" title=${ev.type}>${ev.type}</span>` : nothing}
          </div>
          ${this._renderDesc(ev, key)} ${this._renderMeta(ev)}
        </div>
      </div>
    `;
  }

  private _renderGroup(g: EventGroup) {
    return html`
      <div class="group">
        ${g.label
          ? html`<div
              class=${classMap({
                "group-head": true,
                today: g.label === "Dnes" || g.label === "Probíhá",
                tomorrow: g.label === "Zítra",
              })}
            >
              <span>${g.label}</span>
              <span class="count">${g.items.length}</span>
            </div>`
          : nothing}
        ${repeat(
          g.items,
          (ev, i) => eventKey(ev, i),
          (ev, i) => this._renderItem(ev, i),
        )}
      </div>
    `;
  }

  private _renderFooter(d: EventsData) {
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

    const d = readEvents(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isEventsSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">Entita "${entityId}" není senzor Akce (chybí atribut "events").</div>
        </div>
      </ha-card>`;
    }

    const days = this._days();
    const visible = filterEvents(d.events, days);
    const showNext = this._config.show_next !== false && visible.length > 0;
    const next = showNext ? visible[0] : null;
    const rest = showNext ? visible.slice(1) : visible;
    const limit = Math.max(0, Number(this._config.limit || 0));
    const shown = limit > 0 && !this._showAll ? rest.slice(0, limit) : rest;
    const hidden = rest.length - shown.length;
    const groups = groupEvents(shown, this._config.group_by || "day", this._locale());

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${next ? this._renderNext(next) : nothing}
          ${groups.length
            ? repeat(
                groups,
                (g) => g.key,
                (g) => this._renderGroup(g),
              )
            : next
              ? nothing
              : html`<div class="empty">
                  ${d.events.length ? emptyFilteredText(days) : "Žádné nadcházející akce."}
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
    [CARD_TYPE]: BakalariEventsCard;
  }
}

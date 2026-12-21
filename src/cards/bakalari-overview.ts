/*
  Bakaláři – Přehled (LitElement)
  -------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-overview-card
    device: 1a2b3c...            # the child's device of the Bakaláři integration
    name: "Matyáš"               # optional, default is the child's name from the device
    show_homeworks: true         # tile
    show_messages: true          # tile
    show_marks: true             # tile
    show_absence: true           # tile
    show_substitutions: true     # tile, only when the school has the module
    show_events: true            # tile, only when the school has the module
    show_measures: false         # tile, off by default
    show_at_school: true         # tile, only when the school reports presence
    show_today: true             # today's lessons and homeworks due soon
    show_last_mark: true
    compact: false
    # optional overrides when the device lookup is not possible
    homeworks_entity: sensor.bakalari_ukoly_superdite
    messages_entity: sensor.bakalari_zpravy_superdite
    marks_entity: sensor.bakalari_vsechny_znamky_superdite
    last_mark_entity: sensor.bakalari_posledni_znamka_superdite
    absence_entity: sensor.bakalari_absence_superdite
    timetable_entity: sensor.bakalari_rozvrh_superdite
    substitutions_entity: sensor.bakalari_suplovani_superdite
    events_entity: sensor.bakalari_akce_superdite
    measures_entity: sensor.bakalari_vychovna_opatreni_superdite
    at_school_entity: binary_sensor.bakalari_ve_skole_superdite

  The card reads only the integration's sensors (bakalari-ha 1.9.0+, the
  module tiles need 1.10.0+). Each tile opens the more-info dialog of its
  sensor.
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import styles from "./bakalari-overview/styles";
import { formatTimeOnly } from "./shared/format";
import { fmtPct, levelFor, readAbsence } from "./bakalari-absence/utils";
import { filterEvents, readEvents, relativeLabel } from "./bakalari-events/utils";
import { praisesWord, readMeasures, reprimandsWord } from "./bakalari-measures/utils";
import {
  daysBetween as substitutionDays,
  readSubstitutions,
  todayKey as substitutionsToday,
} from "./bakalari-substitutions/utils";
import { count_unconfirmed } from "./bakalari-grades-all/subject-utils";
import {
  type Homework,
  dueInfo,
  fmtDueDate,
  relativeDueLabel,
  subjectLabel,
  todayKey,
} from "./bakalari-homeworks/utils";
import {
  type EntityMap,
  type EntityRole,
  type SchoolDay,
  CORE_ROLES,
  ROLES,
  bakalariDevices,
  childNameFromDevice,
  homeworksWord,
  lessonsWord,
  messagesWord,
  moreWord,
  newestUpdate,
  nextSchoolDay,
  readDays,
  readLastMark,
  resolveEntities,
  summarizeHomeworks,
  summarizeMarks,
  summarizeMessages,
  summarizePresence,
} from "./bakalari-overview/utils";

export const CARD_TYPE = "bakalari-overview-card";
export const CARD_NAME = "Bakaláři – Přehled";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Jedno dítě na jeden pohled: úkoly, zprávy, známky, absence, suplování, akce a dnešní rozvrh.",
);

export interface Config {
  type?: string;
  device?: string;
  name?: string;
  title?: string; // alias
  show_homeworks?: boolean;
  show_messages?: boolean;
  show_marks?: boolean;
  show_absence?: boolean;
  show_substitutions?: boolean;
  show_events?: boolean;
  show_measures?: boolean;
  show_at_school?: boolean;
  show_today?: boolean;
  show_last_mark?: boolean;
  compact?: boolean;
  homeworks_entity?: string;
  messages_entity?: string;
  marks_entity?: string;
  last_mark_entity?: string;
  absence_entity?: string;
  timetable_entity?: string;
  substitutions_entity?: string;
  events_entity?: string;
  measures_entity?: string;
  at_school_entity?: string;
}

export const DEFAULTS: Config = {
  show_homeworks: true,
  show_messages: true,
  show_marks: true,
  show_absence: true,
  show_substitutions: true,
  show_events: true,
  show_measures: false,
  show_at_school: true,
  show_today: true,
  show_last_mark: true,
  compact: false,
};

const OVERRIDE_KEYS: Record<EntityRole, keyof Config> = {
  homeworks: "homeworks_entity",
  messages: "messages_entity",
  marks: "marks_entity",
  last_mark: "last_mark_entity",
  absence: "absence_entity",
  timetable: "timetable_entity",
  substitutions: "substitutions_entity",
  events: "events_entity",
  measures: "measures_entity",
  at_school: "at_school_entity",
};

type Tone = "good" | "attn" | "warn" | "bad" | "muted" | "";

@customElement(CARD_TYPE)
export class BakalariOverviewCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;
  @property({ type: Boolean, reflect: true }) accessor compact: boolean = false;

  @state() private accessor _config: Config = { ...DEFAULTS };

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        const hasOverride = ROLES.some((r) => !!config?.[OVERRIDE_KEYS[r]]);
        if (!config?.device && !hasOverride) {
          throw new Error("Vyber zařízení dítěte nebo nastav entity ručně");
        }
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-overview/editor");
    return document.createElement("bakalari-overview-editor");
  }

  /** Pick the first child device of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const devices = bakalariDevices(hass);
    return {
      type: `custom:${CARD_TYPE}`,
      ...DEFAULTS,
      ...(devices[0] ? { device: devices[0] } : {}),
    };
  }

  setConfig(config: Config) {
    const hasOverride = ROLES.some((r) => !!config?.[OVERRIDE_KEYS[r]]);
    if (!config?.device && !hasOverride) {
      throw new Error(
        "Nastav 'device' na zařízení dítěte nebo entity ručně (např. 'homeworks_entity').",
      );
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this.compact = !!this._config.compact;
  }

  getCardSize() {
    return this._config.show_today === false ? 2 : 4;
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _entities(): EntityMap {
    const overrides: EntityMap = {};
    for (const r of ROLES) {
      const v = this._config[OVERRIDE_KEYS[r]];
      if (typeof v === "string" && v) overrides[r] = v;
    }
    return resolveEntities(this.hass, this._config.device, overrides);
  }

  private _state(id: string | undefined): any {
    return id ? this.hass?.states?.[id] : undefined;
  }

  private _name(): string {
    return (
      this._config.name ||
      this._config.title ||
      childNameFromDevice(this.hass, this._config.device) ||
      "Přehled"
    );
  }

  private _moreInfo(entityId: string | undefined) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  // ---------- Tiles ----------

  private _tile(
    label: string,
    value: string | number,
    sub: string,
    tone: Tone,
    entityId: string | undefined,
  ) {
    return html`<button
      type="button"
      class=${classMap({ tile: true, [tone]: !!tone })}
      title=${entityId ? `Otevřít ${entityId}` : ""}
      ?disabled=${!entityId}
      @click=${() => this._moreInfo(entityId)}
    >
      <span class="label">${label}</span>
      <span class="value">${value}</span>
      <span class="sub">${sub}</span>
    </button>`;
  }

  private _renderHomeworksTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Úkoly", "—", "senzor nenalezen", "muted", undefined);
    const h = summarizeHomeworks(s);
    if (!h.available || h.active === null) return this._tile("Úkoly", "—", "bez dat", "muted", id);
    let sub = "nic nehoří";
    let tone: Tone = h.active === 0 ? "good" : "attn";
    if (h.overdue) {
      sub = `${h.overdue} po termínu`;
      tone = "bad";
    } else if (h.today) {
      sub = `${h.today} na dnes`;
      tone = "warn";
    } else if (h.tomorrow) {
      sub = `${h.tomorrow} na zítra`;
    }
    return this._tile("Úkoly", h.active, sub, tone, id);
  }

  private _renderMessagesTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Zprávy", "—", "senzor nenalezen", "muted", undefined);
    const m = summarizeMessages(s);
    if (!m.available) return this._tile("Zprávy", "—", "bez dat", "muted", id);
    const sub =
      m.unread && m.latestUnread
        ? m.latestUnread.title
        : `${m.total} ${messagesWord(m.total)} celkem`;
    return this._tile("Nepřečtené", m.unread, sub, m.unread ? "attn" : "good", id);
  }

  private _renderMarksTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Známky", "—", "senzor nenalezen", "muted", undefined);
    const m = summarizeMarks(s);
    if (!m.available) return this._tile("Známky", "—", "bez dat", "muted", id);
    const unsigned = count_unconfirmed(s, this.hass).length;
    const loc = this._locale() || "cs-CZ";
    const avg = m.wavg ?? m.avg;
    const avgText =
      avg !== null
        ? `Ø ${avg.toLocaleString(loc, { maximumFractionDigits: 2 })}`
        : `${m.totalMarks ?? 0} známek`;
    return this._tile("Nepodepsané", unsigned, avgText, unsigned ? "attn" : "good", id);
  }

  private _renderAbsenceTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Absence", "—", "senzor nenalezen", "muted", undefined);
    const a = readAbsence(s);
    if (!a.available) return this._tile("Absence", "—", "bez dat", "muted", id);
    const locale = this._locale();
    if (a.percentage === null) {
      return this._tile(
        "Absence",
        `${a.absentTotal} h`,
        this.compact ? "bez procent" : "škola procenta neposkytuje",
        "",
        id,
      );
    }
    const level = levelFor(a.percentage, a.threshold);
    const tone: Tone = level === "over" ? "bad" : level === "warn" ? "warn" : "good";
    const sub =
      a.threshold !== null ? `hranice ${fmtPct(a.threshold, locale, 0)}` : `${a.absentTotal} h`;
    return this._tile("Absence", fmtPct(a.percentage, locale), sub, tone, id);
  }

  private _renderSubstitutionsTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Suplování", "—", "senzor nenalezen", "muted", undefined);
    const d = readSubstitutions(s);
    if (!d.available || d.count === null)
      return this._tile("Suplování", "—", "bez dat", "muted", id);
    // The sensor state is "today + tomorrow" as of the last poll; after
    // midnight it is stale, so both counts come from the dated changes.
    const today = substitutionsToday();
    const offset = (day: string) => substitutionDays(today, day);
    const todayChanges = d.changes.filter((c) => offset(c.day) === 0);
    const tomorrowCount = d.changes.filter((c) => offset(c.day) === 1).length;
    const cancelledToday = todayChanges.filter((c) => c.is_cancelled).length;
    let sub = "beze změn";
    let tone: Tone = "good";
    if (todayChanges.length) {
      sub = cancelledToday
        ? `dnes ${todayChanges.length}, odpadá ${cancelledToday}`
        : `dnes ${todayChanges.length}`;
      tone = "warn";
    } else if (tomorrowCount > 0) {
      sub = `zítra ${tomorrowCount}`;
      tone = "attn";
    }
    return this._tile("Suplování", todayChanges.length + tomorrowCount, sub, tone, id);
  }

  private _renderEventsTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Akce", "—", "senzor nenalezen", "muted", undefined);
    const d = readEvents(s);
    if (!d.available || d.count === null) return this._tile("Akce", "—", "bez dat", "muted", id);
    // The sensor refreshes every few hours, so an event may end between
    // polls and still sit first in the list.
    const upcoming = filterEvents(d.events, 0);
    const next = upcoming[0];
    if (!next) return this._tile("Akce", 0, "nic naplánováno", "good", id);
    const rel = relativeLabel(next);
    const sub = this.compact ? next.title : `${rel ? `${rel}: ` : ""}${next.title}`;
    const tone: Tone = rel === "dnes" || rel === "probíhá" ? "warn" : rel === "zítra" ? "attn" : "";
    return this._tile("Akce", upcoming.length, sub, tone, id);
  }

  private _renderMeasuresTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Opatření", "—", "senzor nenalezen", "muted", undefined);
    const d = readMeasures(s);
    if (!d.available || d.total === null)
      return this._tile("Opatření", "—", "bez dat", "muted", id);
    if (!d.total) return this._tile("Opatření", 0, "žádná", "good", id);
    const parts = [];
    if (d.praises) parts.push(`${d.praises} ${praisesWord(d.praises)}`);
    if (d.reprimands) parts.push(`${d.reprimands} ${reprimandsWord(d.reprimands)}`);
    const sub = parts.join(", ");
    const tone: Tone = d.reprimands ? "warn" : "good";
    return this._tile("Opatření", d.total, sub, tone, id);
  }

  private _renderAtSchoolTile(id: string | undefined) {
    const s = this._state(id);
    if (!s) return this._tile("Ve škole", "—", "senzor nenalezen", "muted", undefined);
    const p = summarizePresence(s);
    if (!p.available || p.atSchool === null)
      return this._tile("Ve škole", "—", "bez dat", "muted", id);
    const changed = s.last_changed
      ? formatTimeOnly(s.last_changed, { locale: this._locale() })
      : "";
    return this._tile(
      "Ve škole",
      p.atSchool ? "Ano" : "Ne",
      changed ? `od ${changed}` : "",
      p.atSchool ? "good" : "",
      id,
    );
  }

  // ---------- Today ----------

  private _renderDay(day: SchoolDay, label: string, isToday: boolean) {
    const locale = this._locale();
    const now = new Date();
    const nowHM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const live = day.lessons.filter((l) => !l.cancelled);
    const dateText = fmtDueDate(day.date, locale);

    if (day.dayType === "holiday" || day.dayType === "celebration") {
      const what = day.dayType === "holiday" ? "Prázdniny" : "Svátek";
      return html`<div class="section">
        <div class="section-head"><span>${label}</span><span class="meta">${dateText}</span></div>
        <div class="empty">${what}${day.description ? `: ${day.description}` : ""}</div>
      </div>`;
    }
    if (!live.length) {
      return html`<div class="section">
        <div class="section-head"><span>${label}</span><span class="meta">${dateText}</span></div>
        <div class="empty">Bez výuky.</div>
      </div>`;
    }
    const first = live[0].start.replace(/^0/, "");
    const last = live[live.length - 1].end.replace(/^0/, "");
    const changes = day.lessons.filter(
      (l) => l.changed && l.changeText && l.changeText !== l.subject,
    );
    return html`<div class="section">
      <div class="section-head">
        <span>${label}</span>
        <span class="meta"
          >${isToday ? "" : `${dateText} · `}${live.length} ${lessonsWord(live.length)} · ${first}
          až ${last}</span
        >
      </div>
      <div class="lessons">
        ${day.lessons.map((l) => {
          const current = isToday && nowHM >= l.start && nowHM < l.end;
          return html`<span
            class=${classMap({
              lesson: true,
              changed: l.changed,
              cancelled: l.cancelled,
              now: current,
            })}
            title=${[l.subjectName, l.teacher, l.room, l.changeText].filter(Boolean).join(" · ")}
          >
            ${l.order !== null ? html`<span class="n">${l.order}.</span>` : nothing}
            <span class="s">${l.subject || "?"}</span>
            ${l.room && !this.compact ? html`<span class="r">${l.room}</span>` : nothing}
          </span>`;
        })}
      </div>
      ${changes.length && !this.compact
        ? html`<div class="changes">
            ${changes.map(
              (c) =>
                html`<span
                  ><span class="c">${c.order !== null ? `${c.order}. ` : ""}${c.subject}</span>
                  ${c.changeText}</span
                >`,
            )}
          </div>`
        : nothing}
    </div>`;
  }

  private _renderTimetable(id: string | undefined) {
    const s = this._state(id);
    if (!s) return nothing;
    const days = readDays(s);
    const today = todayKey();
    const todayDay = days.get(today);
    if (todayDay && (todayDay.lessons.length || todayDay.dayType)) {
      return this._renderDay(todayDay, "Dnes", true);
    }
    const next = nextSchoolDay(days, today);
    if (!next) {
      return html`<div class="section">
        <div class="section-head"><span>Dnes</span></div>
        <div class="empty">Dnes není výuka.</div>
      </div>`;
    }
    const info = dueInfo({ id: "x", date_end: next.date }, today);
    const label = info.kind === "tomorrow" ? "Zítra" : "Příští výuka";
    return this._renderDay(next, label, false);
  }

  private _renderHomeworkRow(hw: Homework) {
    const info = dueInfo(hw);
    const rel = relativeDueLabel(info);
    return html`<div
      class=${classMap({
        row: true,
        overdue: info.kind === "overdue",
        today: info.kind === "today",
      })}
    >
      <span class="subj">${hw.subject?.abbrev || subjectLabel(hw) || "?"}</span>
      <span class="txt" title=${hw.content || ""}>${(hw.content || "").split(/\r?\n/)[0]}</span>
      <span class="when">${rel}</span>
    </div>`;
  }

  private _renderUpcomingHomeworks(id: string | undefined) {
    const s = this._state(id);
    if (!s) return nothing;
    const h = summarizeHomeworks(s);
    if (!h.upcoming.length) return nothing;
    const shown = h.upcoming.slice(0, this.compact ? 2 : 4);
    const more = h.upcoming.length - shown.length;
    return html`<div class="section">
      <div class="section-head">
        <span>Nejbližší úkoly</span>
        <span class="meta">${h.upcoming.length} ${homeworksWord(h.upcoming.length)}</span>
      </div>
      <div class="rows">
        ${shown.map((hw) => this._renderHomeworkRow(hw))}
        ${more > 0 ? html`<div class="empty">… a ${more} ${moreWord(more)}</div>` : nothing}
      </div>
    </div>`;
  }

  private _renderLastMark(id: string | undefined) {
    const s = this._state(id);
    if (!s) return nothing;
    const m = readLastMark(s);
    if (!m) return nothing;
    const locale = this._locale();
    const when = m.date ? fmtDueDate(m.date.slice(0, 10), locale, false) : "";
    const detail = m.theme || m.caption;
    return html`<div class="section">
      <div class="section-head"><span>Poslední známka</span></div>
      <div
        class="row"
        role="button"
        tabindex="0"
        @click=${() => this._moreInfo(id)}
        @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && this._moreInfo(id)}
      >
        <span class=${classMap({ mark: true, new: m.isNew })}>${m.text}</span>
        <span class="txt" title=${[m.subject, m.theme, m.caption].filter(Boolean).join(" · ")}
          >${m.subject}${detail ? ` · ${detail}` : ""}</span
        >
        <span class="when">${when}</span>
      </div>
    </div>`;
  }

  // ---------- Render ----------

  render() {
    const name = this._name();
    const e = this._entities();
    const found = ROLES.filter((r) => !!e[r]);

    if (!found.length) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            ${this._config.device
              ? "Na vybraném zařízení nebyly nalezeny žádné senzory Bakalářů."
              : "Nebylo nastaveno zařízení ani entity."}
          </div>
        </div>
      </ha-card>`;
    }

    const c = this._config;
    // Without a device there is nothing to look up, so only configured tiles make sense
    const want = (flag: boolean | undefined, role: EntityRole) =>
      flag !== false && (!!e[role] || !!c.device);
    // Module tiles exist only on schools with the module: show them when the
    // entity was found (or configured), never as "sensor not found"
    const wantModule = (flag: boolean | undefined, role: EntityRole) => flag !== false && !!e[role];
    const tiles = [
      want(c.show_homeworks, "homeworks") ? this._renderHomeworksTile(e.homeworks) : nothing,
      want(c.show_messages, "messages") ? this._renderMessagesTile(e.messages) : nothing,
      want(c.show_marks, "marks") ? this._renderMarksTile(e.marks) : nothing,
      want(c.show_absence, "absence") ? this._renderAbsenceTile(e.absence) : nothing,
      wantModule(c.show_substitutions, "substitutions")
        ? this._renderSubstitutionsTile(e.substitutions)
        : nothing,
      wantModule(c.show_events, "events") ? this._renderEventsTile(e.events) : nothing,
      wantModule(c.show_measures, "measures") ? this._renderMeasuresTile(e.measures) : nothing,
      wantModule(c.show_at_school, "at_school") ? this._renderAtSchoolTile(e.at_school) : nothing,
    ];
    const updated = newestUpdate(found.map((r) => this._state(e[r])));
    const updatedText = updated ? formatTimeOnly(updated, { locale: this._locale() }) : "";
    const missing = CORE_ROLES.filter((r) => !e[r]);

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          <div class="tiles">${tiles}</div>
          ${c.show_today !== false ? this._renderTimetable(e.timetable) : nothing}
          ${c.show_today !== false ? this._renderUpcomingHomeworks(e.homeworks) : nothing}
          ${c.show_last_mark !== false ? this._renderLastMark(e.last_mark) : nothing}
          <div class="foot">
            ${updatedText ? html`<span>Aktualizováno ${updatedText}</span>` : nothing}
            ${missing.length && this._config.device
              ? html`<span class="hint" title=${missing.join(", ")}
                  >Chybí ${missing.length} z ${CORE_ROLES.length} senzorů</span
                >`
              : nothing}
          </div>
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariOverviewCard;
  }
}

/*
  Bakaláři – Úkoly (LitElement)
  -----------------------------
  Usage in Lovelace:

  - type: custom:bakalari-homeworks-card
    entity: sensor.bakalari_ukoly_superdite
    todo_entity: todo.bakalari_ukoly_superdite   # optional, found via the child's device
    name: "Úkoly"
    show_finished: true     # homeworks the student ticked as finished
    show_done: true         # homeworks the teacher marked as done
    show_closed: false      # homeworks the teacher closed
    group_by: due           # due | subject | none
    show_summary: true
    show_teacher: true
    show_attachments: true
    allow_check: true       # tick/untick through todo.update_item
    limit: 0                # 0 = all

  Expected entity (bakalari-ha 1.9.0+): sensor "Úkoly - <dítě>"
    - state: server count of homeworks still to be done
    - attributes: child_key, homeworks (list), total_homeworks_cached
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import styles from "./bakalari-homeworks/styles";
import { formatTimeOnly } from "./shared/format";
import { spinner } from "./shared/icons";
import { runWithPending, toast_msg } from "./shared/utils";
import {
  type DueInfo,
  type GroupBy,
  type Homework,
  type HomeworkGroup,
  type HomeworksData,
  dateOnly,
  dueInfo,
  findTodoEntity,
  fmtDueDate,
  groupHomeworks,
  isHomeworksSensor,
  isPendingWork,
  passesFilter,
  readHomeworks,
  relativeDueLabel,
  sortHomeworks,
  subjectLabel,
  textToHtml,
} from "./bakalari-homeworks/utils";

export const CARD_VERSION = "0.1.0";
export const CARD_TYPE = "bakalari-homeworks-card";
export const CARD_NAME = "Bakaláři – Úkoly";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Domácí úkoly dítěte: termíny, předměty, odškrtávání hotových úkolů.",
);

export interface Config {
  type?: string;
  entity: string;
  todo_entity?: string;
  name?: string;
  title?: string; // alias
  show_finished?: boolean;
  show_done?: boolean;
  show_closed?: boolean;
  group_by?: GroupBy;
  show_summary?: boolean;
  show_teacher?: boolean;
  show_attachments?: boolean;
  allow_check?: boolean;
  limit?: number;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Úkoly",
  show_finished: true,
  show_done: true,
  show_closed: false,
  group_by: "due",
  show_summary: true,
  show_teacher: true,
  show_attachments: true,
  allow_check: true,
  limit: 0,
};

@customElement(CARD_TYPE)
export class BakalariHomeworksCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  @state() private accessor _pending: Set<string> = new Set();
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
    await import("./bakalari-homeworks/editor");
    return document.createElement("bakalari-homeworks-editor");
  }

  /** Pick the first homeworks sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isHomeworksSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_ukoly",
      ...DEFAULTS,
    };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Úkoly (atribut 'homeworks').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._showAll = false;
  }

  getCardSize() {
    return 4;
  }

  private _name(): string {
    return this._config.name || this._config.title || "Úkoly";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  /** The to-do entity used for ticking, or null when none can be found. */
  private _todoEntity(): string | null {
    const explicit = this._config.todo_entity;
    if (explicit) return explicit;
    return findTodoEntity(this.hass, this._config.entity);
  }

  private _canCheck(): boolean {
    return this._config.allow_check !== false && !!this._todoEntity();
  }

  // ---------- Actions ----------

  private async _toggle(hw: Homework, ev: Event) {
    const input = ev.currentTarget as HTMLInputElement | null;
    const todoEntity = this._todoEntity();
    if (!todoEntity || !this.hass || hw.closed) {
      if (input) input.checked = !!hw.finished;
      return;
    }
    const finished = !hw.finished;
    const setPending = (v: boolean) => {
      const next = new Set(this._pending);
      if (v) next.add(hw.id);
      else next.delete(hw.id);
      this._pending = next;
    };
    try {
      await runWithPending(
        setPending,
        this.hass.callService("todo", "update_item", {
          entity_id: todoEntity,
          item: hw.id,
          status: finished ? "completed" : "needs_action",
        }),
      );
    } catch (err: any) {
      const msg = err?.message || err?.body?.message || "Změna stavu úkolu se nezdařila.";
      toast_msg(this, `Úkol se nepodařilo změnit: ${msg}`);
      if (input) input.checked = !!hw.finished;
    }
  }

  // ---------- Data ----------

  private _visibleItems(d: HomeworksData): Homework[] {
    const filter = {
      finished: this._config.show_finished !== false,
      done: this._config.show_done !== false,
      closed: !!this._config.show_closed,
    };
    return sortHomeworks(d.items.filter((hw) => passesFilter(hw, filter)));
  }

  // ---------- Render parts ----------

  private _renderSummary(d: HomeworksData, visible: Homework[]) {
    const pending = visible.filter(isPendingWork);
    const overdue = pending.filter((hw) => dueInfo(hw).kind === "overdue").length;
    const today = pending.filter((hw) => dueInfo(hw).kind === "today").length;
    const active = d.activeCount;

    return html`
      <div class="summary">
        ${active !== null
          ? html`<span class=${classMap({ chip: true, accent: true, zero: active === 0 })}
              ><span class="label">K udělání</span> <strong>${active}</strong></span
            >`
          : nothing}
        ${overdue
          ? html`<span class="chip bad"
              ><span class="label">Po termínu</span> <strong>${overdue}</strong></span
            >`
          : nothing}
        ${today
          ? html`<span class="chip warn"
              ><span class="label">Dnes</span> <strong>${today}</strong></span
            >`
          : nothing}
        <span class="chip zero"
          ><span class="label">Zobrazeno</span> <strong>${visible.length}</strong></span
        >
      </div>
    `;
  }

  private _renderCheck(hw: Homework) {
    if (this._pending.has(hw.id)) {
      return html`<div class="check" aria-busy="true">${spinner("icon", 18)}</div>`;
    }
    const canCheck = this._canCheck() && !hw.closed;
    return html`
      <div class="check">
        <input
          type="checkbox"
          .checked=${!!hw.finished}
          ?disabled=${!canCheck}
          aria-label=${hw.finished ? "Označit jako nehotové" : "Označit jako hotové"}
          title=${hw.closed
            ? "Úkol je uzavřený učitelem"
            : canCheck
              ? hw.finished
                ? "Označit jako nehotové"
                : "Označit jako hotové"
              : "Odškrtávání není dostupné"}
          @change=${(e: Event) => this._toggle(hw, e)}
        />
      </div>
    `;
  }

  private _renderDue(info: DueInfo) {
    if (!info.date) return nothing;
    const locale = this._locale();
    const rel = relativeDueLabel(info);
    const abs = fmtDueDate(info.date, locale, false);
    return html`<span class="due" title=${fmtDueDate(info.date, locale)}
      >${rel ? html`${rel} · ` : nothing}${abs}</span
    >`;
  }

  private _renderMeta(hw: Homework) {
    const locale = this._locale();
    const parts: unknown[] = [];
    if (hw.is_new) parts.push(html`<span class="tag new">Nový</span>`);
    if (hw.closed) parts.push(html`<span class="tag closed">Uzavřeno učitelem</span>`);
    else if (hw.done) parts.push(html`<span class="tag done">Splněno učitelem</span>`);
    if (hw.electronic) parts.push(html`<span class="tag">Elektronicky</span>`);
    if (this._config.show_teacher !== false && hw.teacher?.name) {
      parts.push(html`<span>${hw.teacher.name}</span>`);
    }
    const assigned = dateOnly(hw.date_start);
    if (assigned) parts.push(html`<span>zadáno ${fmtDueDate(assigned, locale, false)}</span>`);
    if (!parts.length) return nothing;
    return html`<div class="meta">${parts}</div>`;
  }

  private _renderAttachments(hw: Homework) {
    if (this._config.show_attachments === false) return nothing;
    const atts = (hw.attachments ?? []).filter((a) => a && (a.name || a.id));
    if (!atts.length) return nothing;
    return html`
      <div class="attachments">
        <span class="tag">Přílohy ${atts.length}</span>
        ${atts.map(
          (a) => html`<span class="file" title=${a.name ?? ""}>📎 ${a.name || a.id}</span>`,
        )}
      </div>
    `;
  }

  private _renderItem(hw: Homework) {
    const info = dueInfo(hw);
    const activeDue = isPendingWork(hw);
    const subject = subjectLabel(hw);
    const bySubject = (this._config.group_by || "due") === "subject";
    return html`
      <div
        class=${classMap({
          item: true,
          finished: !!hw.finished && !hw.closed,
          closed: !!hw.closed,
          done: !!hw.done && !hw.closed && !hw.finished,
          overdue: activeDue && info.kind === "overdue",
          today: activeDue && info.kind === "today",
          tomorrow: activeDue && info.kind === "tomorrow",
        })}
        data-id=${hw.id}
      >
        ${this._renderCheck(hw)}
        <div class="body">
          <div class="head">
            ${subject && !bySubject
              ? html`<span class="subject" title=${subject}>${subject}</span>`
              : nothing}
            ${this._renderDue(info)}
          </div>
          <div class="content">${unsafeHTML(textToHtml(hw.content || ""))}</div>
          ${hw.notice ? html`<div class="notice">${hw.notice}</div>` : nothing}
          ${this._renderMeta(hw)} ${this._renderAttachments(hw)}
        </div>
      </div>
    `;
  }

  private _renderGroup(g: HomeworkGroup) {
    const kind = g.due?.kind;
    return html`
      <div class="group">
        ${g.label
          ? html`<div
              class=${classMap({
                "group-head": true,
                overdue: kind === "overdue",
                today: kind === "today",
              })}
            >
              <span>${g.label}</span>
              <span class="count">${g.items.length}</span>
            </div>`
          : nothing}
        ${repeat(
          g.items,
          (hw) => hw.id,
          (hw) => this._renderItem(hw),
        )}
      </div>
    `;
  }

  private _renderFooter(d: HomeworksData) {
    const locale = this._locale();
    const updated = d.lastUpdated ? formatTimeOnly(d.lastUpdated, { locale }) : "";
    const noTodo = this._config.allow_check !== false && !this._todoEntity();
    if (!updated && !noTodo) return nothing;
    return html`
      <div class="foot">
        ${updated ? html`<span>Aktualizováno ${updated}</span>` : nothing}
        ${noTodo
          ? html`<span class="hint"
              >Seznam úkolů (todo) nebyl nalezen, odškrtávání není dostupné.</span
            >`
          : nothing}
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

    const d = readHomeworks(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isHomeworksSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Úkoly (chybí atribut "homeworks").
          </div>
        </div>
      </ha-card>`;
    }

    const visible = this._visibleItems(d);
    const limit = Math.max(0, Number(this._config.limit || 0));
    const shown = limit > 0 && !this._showAll ? visible.slice(0, limit) : visible;
    const hidden = visible.length - shown.length;
    const groups = groupHomeworks(shown, this._config.group_by || "due", this._locale());

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._config.show_summary !== false ? this._renderSummary(d, visible) : nothing}
          ${groups.length
            ? repeat(
                groups,
                (g) => g.key,
                (g) => this._renderGroup(g),
              )
            : html`<div class="empty">
                ${d.items.length ? "Žádný úkol neodpovídá nastavenému filtru." : "Žádné úkoly."}
              </div>`}
          ${hidden > 0
            ? html`<div class="more" role="button" @click=${() => (this._showAll = true)}>
                Zobrazit dalších ${hidden}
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
    [CARD_TYPE]: BakalariHomeworksCard;
  }
}

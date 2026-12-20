/*
  Bakaláři – Třídní fond (LitElement)
  -----------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-classfund-card
    entity: sensor.bakalari_tridni_fond_superdite
    name: "Třídní fond"
    show_summary: true        # balance, income and expense chips
    group_by_month: true      # month headers with the month balance
    limit: 10                 # items shown before "Zobrazit další", 0 = all
    show_payment_info: true   # bank details for a deposit with copy buttons
    low_balance: 0            # warn when the balance drops below this amount, 0 = off

  Expected entity (bakalari-ha 1.10.0+): sensor "Třídní fond - <dítě>"
    - state: balance in Kč
    - attributes: child_key, student, balance, spent, total_income,
      total_expense, items (list), months (list), payment_info, last_item,
      last_sync_ok
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import styles from "./bakalari-classfund/styles";
import { formatTimeOnly } from "./shared/format";
import { toast_msg } from "./shared/utils";
import {
  type ClassFundData,
  type FundItem,
  type MonthGroup,
  type PaymentInfo,
  fmtDay,
  formatCzk,
  formatSignedCzk,
  fundTone,
  groupByMonth,
  isClassFundSensor,
  itemsWord,
  paymentRows,
  readClassFund,
} from "./bakalari-classfund/utils";

export const CARD_TYPE = "bakalari-classfund-card";
export const CARD_NAME = "Bakaláři – Třídní fond";

registerCard(CARD_TYPE, CARD_NAME, "Zůstatek a pohyby třídního fondu, údaje pro platbu.");

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  show_summary?: boolean;
  group_by_month?: boolean;
  limit?: number;
  show_payment_info?: boolean;
  low_balance?: number;
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Třídní fond",
  show_summary: true,
  group_by_month: true,
  limit: 10,
  show_payment_info: true,
  low_balance: 0,
};

@customElement(CARD_TYPE)
export class BakalariClassFundCard extends LitElement {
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
    await import("./bakalari-classfund/editor");
    return document.createElement("bakalari-classfund-editor");
  }

  /** Pick the first class fund sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isClassFundSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_tridni_fond",
      ...DEFAULTS,
    };
  }

  static getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Třídní fond (atributy 'items' a 'balance').");
    }
    this._config = { ...DEFAULTS, ...config, type: `custom:${CARD_TYPE}` };
    this._showAll = false;
  }

  getCardSize() {
    return 4;
  }

  private _name(): string {
    return this._config.name || this._config.title || "Třídní fond";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  // ---------- Actions ----------

  private async _copy(value: string, label: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard");
      await navigator.clipboard.writeText(value);
      toast_msg(this, `Zkopírováno: ${label}`);
    } catch {
      toast_msg(this, "Kopírování se nezdařilo, prohlížeč schránku neuvolnil.", 4000);
    }
  }

  // ---------- Render parts ----------

  private _renderSummary(d: ClassFundData) {
    const locale = this._locale();
    const tone = fundTone(d.balance, Number(this._config.low_balance ?? 0));
    const income = d.totalIncome ?? 0;
    const expense = d.totalExpense ?? 0;
    return html`
      <div class=${classMap({ hero: true, [tone]: tone !== "ok" })}>
        <div class="top">
          <span class="label">Zůstatek</span>
          ${d.student
            ? html`<span class="student" title=${d.student}>${d.student}</span>`
            : nothing}
        </div>
        ${d.balance !== null
          ? html`<div class="balance">${formatCzk(d.balance, locale)}</div>`
          : html`<div class="balance none">zatím neznámý</div>`}
        <div class="chips">
          ${tone === "low"
            ? html`<span class="chip warn">Nízký zůstatek</span>`
            : tone === "negative"
              ? html`<span class="chip bad">Záporný zůstatek</span>`
              : nothing}
          <span class=${classMap({ chip: true, good: true, zero: income === 0 })}
            ><span class="label">Příjmy</span>
            <strong>${formatSignedCzk(income, locale)}</strong></span
          >
          <span class=${classMap({ chip: true, bad: true, zero: expense === 0 })}
            ><span class="label">Výdaje</span> <strong>${formatCzk(expense, locale)}</strong></span
          >
        </div>
      </div>
    `;
  }

  private _renderItem(it: FundItem) {
    const locale = this._locale();
    return html`
      <div class=${classMap({ item: true, income: it.isIncome })}>
        <span class="date" title=${it.date}>${fmtDay(it.date, locale)}</span>
        <span class="desc" title=${it.description}>${it.description || "Bez popisu"}</span>
        <span class="amount">${formatSignedCzk(it.amount, locale)}</span>
      </div>
    `;
  }

  private _renderGroup(g: MonthGroup) {
    const locale = this._locale();
    return html`
      <div class="group">
        <div class="group-head">
          <span>${g.label}</span>
          ${g.balance !== null
            ? html`<span
                class=${classMap({
                  "month-balance": true,
                  plus: g.balance > 0,
                  minus: g.balance < 0,
                })}
                title="Bilance měsíce"
                >${formatSignedCzk(g.balance, locale)}</span
              >`
            : nothing}
        </div>
        ${repeat(
          g.items,
          (it, i) => `${it.date}|${it.description}|${it.amount}|${i}`,
          (it) => this._renderItem(it),
        )}
      </div>
    `;
  }

  private _renderItems(d: ClassFundData) {
    if (!d.items.length) return html`<div class="empty">Žádné pohyby.</div>`;
    const limit = Math.max(0, Number(this._config.limit ?? 10));
    const shown = limit > 0 && !this._showAll ? d.items.slice(0, limit) : d.items;
    const hidden = d.items.length - shown.length;
    const body =
      this._config.group_by_month !== false
        ? repeat(
            groupByMonth(shown, d.months, this._locale()),
            (g) => g.key,
            (g) => this._renderGroup(g),
          )
        : repeat(
            shown,
            (it, i) => `${it.date}|${it.description}|${it.amount}|${i}`,
            (it) => this._renderItem(it),
          );
    return html`
      <div class="list">${body}</div>
      ${hidden > 0
        ? html`<button type="button" class="more" @click=${() => (this._showAll = true)}>
            Zobrazit ${hidden >= 5 ? "dalších" : "další"} ${hidden} ${itemsWord(hidden)}
          </button>`
        : nothing}
    `;
  }

  private _renderPayment(info: PaymentInfo | null) {
    if (this._config.show_payment_info === false || !info) return nothing;
    const rows = paymentRows(info);
    return html`
      <div class="payment">
        <div class="head">
          <ha-icon icon="mdi:bank-outline"></ha-icon><span>Platba do fondu</span>
        </div>
        ${info.instructions ? html`<div class="instructions">${info.instructions}</div>` : nothing}
        ${rows.length
          ? html`<div class="rows">
              ${rows.map(
                (r) => html`
                  <div class="prow">
                    <div class="cell">
                      <span class="plabel">${r.label}</span>
                      <span class="pvalue">${r.value}</span>
                    </div>
                    <button
                      type="button"
                      class="copy"
                      title=${`Kopírovat: ${r.label}`}
                      aria-label=${`Kopírovat ${r.label}`}
                      @click=${() => this._copy(r.value, r.label)}
                    >
                      <ha-icon icon="mdi:content-copy"></ha-icon>
                    </button>
                  </div>
                `,
              )}
            </div>`
          : nothing}
      </div>
    `;
  }

  private _renderFooter(d: ClassFundData) {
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

    const d = readClassFund(stateObj);
    if (!d.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isClassFundSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Třídní fond (chybí atributy "items" a "balance").
          </div>
        </div>
      </ha-card>`;
    }

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._config.show_summary !== false ? this._renderSummary(d) : nothing}
          ${this._renderItems(d)} ${this._renderPayment(d.paymentInfo)} ${this._renderFooter(d)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariClassFundCard;
  }
}

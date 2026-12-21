/*
  Bakaláři – Předvídač (LitElement)
  ---------------------------------
  Usage in Lovelace:

  - type: custom:bakalari-predictor-card
    entity: sensor.bakalari_vsechny_znamky_superdite
    name: "Předvídač"
    default_subject: ""        # subject id, empty = first subject by name
    show_current_marks: true   # recent marks of the subject as chips
    max_marks: 5               # how many marks can be added at once
    weights: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

  Expected entity (bakalari-ha 1.10.0+): sensor "Všechny známky - <dítě>"
    - state: number of subjects
    - attributes: child_key, mapping_names {id: {name, abbr}},
      sensor_map {subject_key: entity_id}, friendly_names, summary
  The per-subject sensors found through `sensor_map` give the current average
  (`subject.wavg`, `subject.avg`) and the recent marks. The prediction comes
  from the service `bakalari.predict_average` (school server, Předvídač).
*/

import { registerCard } from "./bakalari-base";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { live } from "lit/directives/live.js";
import styles from "./bakalari-predictor/styles";
import { gradeClass } from "./bakalari-grades-all/grade-utils";
import { formatTimeOnly } from "./shared/format";
import { spinner } from "./shared/icons";
import { runWithPending, toast_msg } from "./shared/utils";
import {
  type CurrentMark,
  type MarkRow,
  type PredictedMark,
  type Prediction,
  type PredictorIndex,
  CUSTOM_MARK,
  DEFAULT_WEIGHTS,
  MARK_OPTIONS,
  buildServiceMarks,
  currentAverage,
  defaultSubjectId,
  deltaInfo,
  errorMessage,
  findSubjectSensor,
  formatAverage,
  formatDelta,
  isMarksIndexSensor,
  marksWord,
  newRow,
  normalizeWeights,
  parsePrediction,
  readIndex,
  readRecentMarks,
  readSubjectStats,
  subjectLabel,
  suggestWeight,
} from "./bakalari-predictor/utils";

export const CARD_TYPE = "bakalari-predictor-card";
export const CARD_NAME = "Bakaláři – Předvídač";

registerCard(
  CARD_TYPE,
  CARD_NAME,
  "Co udělá další známka s průměrem: předvídač průměru podle Bakalářů.",
);

export interface Config {
  type?: string;
  entity: string;
  name?: string;
  title?: string; // alias
  default_subject?: string;
  show_current_marks?: boolean;
  max_marks?: number;
  weights?: number[];
}

export const DEFAULTS: Omit<Config, "entity"> = {
  name: "Předvídač",
  default_subject: "",
  show_current_marks: true,
  max_marks: 5,
  weights: [...DEFAULT_WEIGHTS],
};

@customElement(CARD_TYPE)
export class BakalariPredictorCard extends LitElement {
  @property({ attribute: false }) accessor hass: any;

  @state() private accessor _config: Config = { entity: "", ...DEFAULTS };
  /** Subject chosen in the select, empty until the user picks one. */
  @state() private accessor _subjectId: string = "";
  @state() private accessor _rows: MarkRow[] = [];
  @state() private accessor _pending: boolean = false;
  @state() private accessor _result: Prediction | null = null;
  /** Counter of compute requests; a response for an older request is dropped. */
  private _requestId = 0;
  @state() private accessor _error: string = "";

  static styles = styles;

  static getConfigForm() {
    return {
      assertConfig: (config: any) => {
        if (!config?.entity) throw new Error("Název entity je vyžadován");
      },
    };
  }

  static async getConfigElement() {
    await import("./bakalari-predictor/editor");
    return document.createElement("bakalari-predictor-editor");
  }

  /** Pick the first marks index sensor of the integration when the card is added. */
  static getStubConfig(hass?: any): Config {
    const states: Record<string, any> = hass?.states ?? {};
    const found = Object.keys(states).find(
      (id) => id.startsWith("sensor.") && isMarksIndexSensor(states[id]),
    );
    return {
      type: `custom:${CARD_TYPE}`,
      entity: found ?? "sensor.bakalari_vsechny_znamky",
      ...DEFAULTS,
    };
  }

  getGridOptions() {
    return { rows: "auto", columns: 12, min_columns: 6 };
  }

  setConfig(config: Config) {
    if (!config?.entity) {
      throw new Error("Nastav 'entity' na senzor Všechny známky (atribut 'sensor_map').");
    }
    this._config = {
      ...DEFAULTS,
      ...config,
      weights: normalizeWeights(config.weights ?? DEFAULTS.weights),
      type: `custom:${CARD_TYPE}`,
    };
    this._subjectId = "";
    this._rows = [];
    this._result = null;
    this._error = "";
  }

  getCardSize() {
    return 5;
  }

  private _name(): string {
    return this._config.name || this._config.title || "Předvídač";
  }

  private _locale(): string | undefined {
    return this.hass?.locale?.language || undefined;
  }

  private _weights(): number[] {
    return normalizeWeights(this._config.weights);
  }

  private _maxMarks(): number {
    const n = Math.round(Number(this._config.max_marks ?? 5));
    return Number.isFinite(n) && n >= 1 ? n : 5;
  }

  // ---------- Data ----------

  private _index(): PredictorIndex {
    return readIndex(this.hass?.states?.[this._config.entity]);
  }

  private _activeSubject(index: PredictorIndex): string {
    if (this._subjectId && index.subjects.some((s) => s.id === this._subjectId)) {
      return this._subjectId;
    }
    return defaultSubjectId(index.subjects, this._config.default_subject);
  }

  private _subjectState(index: PredictorIndex, subjectId: string): any {
    const id = findSubjectSensor(index, this.hass?.states, subjectId);
    return id ? this.hass?.states?.[id] : undefined;
  }

  // ---------- Actions ----------

  private _onSubject(ev: Event) {
    const value = (ev.currentTarget as HTMLSelectElement).value;
    if (value === this._subjectId) return;
    this._subjectId = value;
    this._invalidate();
  }

  /** The inputs changed: a shown or pending prediction no longer matches them. */
  private _invalidate() {
    this._requestId += 1;
    this._result = null;
    this._error = "";
  }

  private _addRow(marks: CurrentMark[]) {
    if (this._rows.length >= this._maxMarks()) return;
    const weight = this._rows.length
      ? this._rows[this._rows.length - 1].weight
      : suggestWeight(marks, this._weights());
    this._rows = [...this._rows, newRow(weight)];
    this._invalidate();
  }

  private _removeRow(i: number) {
    this._rows = this._rows.filter((_, idx) => idx !== i);
    this._invalidate();
  }

  private _patchRow(i: number, patch: Partial<MarkRow>) {
    this._rows = this._rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    this._invalidate();
  }

  private async _compute(index: PredictorIndex, subjectId: string) {
    if (this._pending || !this.hass) return;
    const built = buildServiceMarks(this._rows);
    if (built.error) {
      this._error = built.error;
      return;
    }
    this._error = "";
    const requestId = ++this._requestId;
    try {
      const result = await runWithPending(
        (v) => (this._pending = v),
        this.hass.callWS({
          type: "call_service",
          domain: "bakalari",
          service: "predict_average",
          service_data: {
            child_key: index.childKey,
            subject_id: subjectId,
            marks: built.marks,
          },
          return_response: true,
        }),
      );
      // The subject changed while the server was computing: the prediction
      // belongs to the previous subject and must not be shown.
      if (requestId !== this._requestId) return;
      const prediction = parsePrediction(result);
      if (!prediction) {
        throw new Error("Server vrátil neočekávanou odpověď.");
      }
      this._result = prediction;
    } catch (err: any) {
      if (requestId !== this._requestId) return;
      const msg = errorMessage(err);
      this._result = null;
      this._error = msg;
      toast_msg(this, `Předvídač: ${msg}`, 4000);
    }
  }

  // ---------- Render parts ----------

  private _renderChip(m: CurrentMark | PredictedMark, predicted = false) {
    const cls = m.isPoints ? "" : gradeClass(m.text);
    const title = [m.caption, m.weight !== null ? `váha ${m.weight}` : ""]
      .filter(Boolean)
      .join(" · ");
    return html`<span
      class=${classMap({ mark: true, predicted, [cls]: !!cls })}
      title=${title}
      aria-label=${`${predicted ? "Předpověď " : "Známka "}${m.text}${
        m.weight !== null ? `, váha ${m.weight}` : ""
      }`}
      >${m.text}${m.weight !== null ? html`<sup>${m.weight}</sup>` : nothing}${predicted
        ? html`<span class="tag">předpověď</span>`
        : nothing}</span
    >`;
  }

  private _renderSubjectSelect(index: PredictorIndex, subjectId: string) {
    return html`
      <div class="subject">
        <span class="label">Předmět</span>
        <div class="field">
          <select
            class="select"
            aria-label="Předmět"
            .value=${live(subjectId)}
            @change=${this._onSubject}
          >
            ${index.subjects.map(
              (s) =>
                html`<option value=${s.id} ?selected=${s.id === subjectId}>
                  ${subjectLabel(s)}${s.abbr && s.name ? ` (${s.abbr})` : ""}
                </option>`,
            )}
          </select>
        </div>
      </div>
    `;
  }

  private _renderCurrent(avg: number | null, count: number | null, marks: CurrentMark[]) {
    const locale = this._locale();
    const showMarks = this._config.show_current_marks !== false && marks.length > 0;
    return html`
      <div class="current">
        <div class="line">
          <span class="label">Současný průměr</span>
          ${avg !== null
            ? html`<span class="value">${formatAverage(avg, locale)}</span>`
            : html`<span class="value none">neznámý</span>`}
          ${count !== null && count > 0
            ? html`<span class="meta">${count} ${marksWord(count)}</span>`
            : nothing}
        </div>
        ${showMarks
          ? html`<div class="chips">${marks.map((m) => this._renderChip(m))}</div>`
          : nothing}
      </div>
    `;
  }

  private _renderRow(row: MarkRow, i: number, weights: number[]) {
    const custom = row.mark === CUSTOM_MARK;
    return html`
      <div class=${classMap({ row: true, custom })}>
        <span class="ordinal">${i + 1}.</span>
        <div class="field">
          <select
            class="select"
            aria-label=${`Známka ${i + 1}`}
            .value=${live(row.mark)}
            @change=${(e: Event) =>
              this._patchRow(i, { mark: (e.currentTarget as HTMLSelectElement).value })}
          >
            ${MARK_OPTIONS.map(
              (m) => html`<option value=${m} ?selected=${m === row.mark}>${m}</option>`,
            )}
            <option value=${CUSTOM_MARK} ?selected=${custom}>jiná</option>
          </select>
        </div>
        ${custom
          ? html`<input
              class="input"
              type="text"
              inputmode="text"
              maxlength="10"
              placeholder="např. 8 b."
              aria-label=${`Vlastní známka ${i + 1}`}
              .value=${live(row.custom)}
              @input=${(e: Event) =>
                this._patchRow(i, { custom: (e.currentTarget as HTMLInputElement).value })}
            />`
          : nothing}
        <div class="field">
          <select
            class="select"
            aria-label=${`Váha známky ${i + 1}`}
            .value=${live(String(row.weight))}
            @change=${(e: Event) =>
              this._patchRow(i, { weight: Number((e.currentTarget as HTMLSelectElement).value) })}
          >
            ${weights.map(
              (w) =>
                html`<option value=${String(w)} ?selected=${w === row.weight}>váha ${w}</option>`,
            )}
          </select>
        </div>
        <button
          type="button"
          class="btn icon-btn"
          title="Odebrat známku"
          aria-label=${`Odebrat známku ${i + 1}`}
          @click=${() => this._removeRow(i)}
        >
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
    `;
  }

  private _renderRows(marks: CurrentMark[]) {
    const weights = this._weights();
    const max = this._maxMarks();
    const full = this._rows.length >= max;
    return html`
      <div class="rows">
        <div class="head">
          <span class="label">Přidané známky</span>
          <span class="count">${this._rows.length} z ${max}</span>
        </div>
        ${this._rows.map((r, i) => this._renderRow(r, i, weights))}
        ${this._rows.length
          ? nothing
          : html`<div class="note">Přidejte známku, kterou dítě čeká, a spočítejte průměr.</div>`}
        <div class="actions">
          <button
            type="button"
            class="btn ghost"
            ?disabled=${full}
            title=${full ? `Nejvýše ${max} ${marksWord(max)} najednou` : "Přidat známku"}
            @click=${() => this._addRow(marks)}
          >
            <ha-icon icon="mdi:plus"></ha-icon> Přidat známku
          </button>
        </div>
      </div>
    `;
  }

  private _renderResult(current: number | null) {
    const r = this._result;
    if (!r) return nothing;
    const locale = this._locale();
    const predictedText = r.average !== null ? formatAverage(r.average, locale) : r.averageText;
    const d = deltaInfo(current, r.average);
    const added = r.marks.filter((m) => m.isPredicted).length;
    return html`
      <div class=${classMap({ result: true, [d.tone]: d.tone !== "none" })} aria-live="polite">
        <div class="compare">
          ${current !== null
            ? html`<div class="col">
                  <span class="label">Nyní</span>
                  <span class="num">${formatAverage(current, locale)}</span>
                </div>
                <span class="arrow" aria-hidden="true">→</span>`
            : nothing}
          <div class="col">
            <span class="label">Nový průměr${added ? ` (+${added} ${marksWord(added)})` : ""}</span>
            <span class="num big">${predictedText || "?"}</span>
          </div>
          ${d.delta !== null
            ? html`<span class=${classMap({ delta: true, [d.tone]: true })}
                >${formatDelta(d.delta, locale)}</span
              >`
            : nothing}
        </div>
        ${r.averageText
          ? html`<div class="server">
              Průměr podle Bakalářů: <strong>${r.averageText}</strong>${r.subjectAbbr
                ? ` (${r.subjectAbbr})`
                : ""}
            </div>`
          : nothing}
        ${r.marks.length
          ? html`<div class="chips">${r.marks.map((m) => this._renderChip(m, m.isPredicted))}</div>`
          : nothing}
        ${r.predictionEnabled
          ? nothing
          : html`<div class="note warn">Škola má předvídač pro tento předmět vypnutý.</div>`}
        ${r.subjectNote ? html`<div class="note">${r.subjectNote}</div>` : nothing}
      </div>
    `;
  }

  private _renderFooter(index: PredictorIndex) {
    const updated = index.lastUpdated
      ? formatTimeOnly(index.lastUpdated, { locale: this._locale() })
      : "";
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

    const index = this._index();
    if (!index.available) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Senzor je nedostupný.</div></div>
      </ha-card>`;
    }
    if (!isMarksIndexSensor(stateObj)) {
      return html`<ha-card .header=${name}>
        <div class="wrap">
          <div class="error">
            Entita "${entityId}" není senzor Všechny známky (chybí atributy "sensor_map" a
            "mapping_names").
          </div>
        </div>
      </ha-card>`;
    }
    if (!index.subjects.length) {
      return html`<ha-card .header=${name}>
        <div class="wrap"><div class="empty">Žádné předměty.</div></div>
      </ha-card>`;
    }

    const subjectId = this._activeSubject(index);
    const subjectState = this._subjectState(index, subjectId);
    const stats = readSubjectStats(subjectState);
    const current = currentAverage(stats);
    const marks = readRecentMarks(subjectState);

    return html`
      <ha-card .header=${name}>
        <div class="wrap">
          ${this._renderSubjectSelect(index, subjectId)}
          ${this._renderCurrent(current, stats.count ?? (marks.length || null), marks)}
          ${this._renderRows(marks)}
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              ?disabled=${this._pending || !this._rows.length}
              @click=${() => this._compute(index, subjectId)}
            >
              ${this._pending ? spinner("icon", 18) : nothing}
              ${this._pending ? "Počítám" : "Spočítat"}
            </button>
            ${index.childKey ? nothing : html`<span class="hint">Chybí child_key senzoru.</span>`}
          </div>
          ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
          ${this._renderResult(current)} ${this._renderFooter(index)}
        </div>
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [CARD_TYPE]: BakalariPredictorCard;
  }
}

/**
 * Data helpers for the Bakaláři – Předvídač card.
 *
 * The card reads the marks index sensor "Všechny známky - <dítě>" of the
 * bakalari-ha integration (1.10.0+) for the list of subjects and the map of
 * per-subject sensors, the per-subject sensor for the current average and the
 * recent marks, and asks the school server through the
 * `bakalari.predict_average` service what the average would be with extra
 * marks. Nothing here touches Lit or the DOM.
 */

export interface SubjectOption {
  /** Subject id as the integration and the service know it. */
  id: string;
  name: string;
  abbr: string;
}

export interface PredictorIndex {
  available: boolean;
  childKey: string;
  /** Subjects sorted by name, Czech collation. */
  subjects: SubjectOption[];
  /** `subject_key` -> entity id of the per-subject sensor. */
  sensorMap: Record<string, string>;
  lastUpdated: string | null;
}

export interface SubjectStats {
  count: number | null;
  avg: number | null;
  wavg: number | null;
}

/** One mark of the per-subject sensor, reduced to what the chips need. */
export interface CurrentMark {
  id: string;
  text: string;
  weight: number | null;
  date: string | null;
  caption: string;
  isPoints: boolean;
}

/** One row of the input form. */
export interface MarkRow {
  /** Selected option, `CUSTOM_MARK` when the free text input is used. */
  mark: string;
  /** Free text used when `mark === CUSTOM_MARK`. */
  custom: string;
  weight: number;
}

export interface PredictedMark {
  text: string;
  weight: number | null;
  caption: string;
  date: string | null;
  isPoints: boolean;
  isPredicted: boolean;
}

export interface Prediction {
  subjectId: string;
  subjectAbbr: string;
  subjectName: string;
  average: number | null;
  /** Server text, trimmed. Authoritative when `average` is missing. */
  averageText: string;
  marks: PredictedMark[];
  pointsOnly: boolean;
  predictionEnabled: boolean;
  temporaryMark: string;
  subjectNote: string;
}

export type DeltaTone = "better" | "worse" | "same" | "none";

export interface DeltaInfo {
  delta: number | null;
  tone: DeltaTone;
}

/** Marks offered in the select; anything else goes through the free text input. */
export const MARK_OPTIONS: readonly string[] = ["1", "1-", "2", "2-", "3", "3-", "4", "4-", "5"];

/** Select value that switches a row to the free text input. */
export const CUSTOM_MARK = "__custom__";

export const DEFAULT_WEIGHTS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const collator = new Intl.Collator("cs", { sensitivity: "base" });

/* ------------------------------ Index sensor ------------------------------ */

/** True when the sensor looks like the marks index sensor of the integration. */
export function isMarksIndexSensor(stateObj: any): boolean {
  const a = stateObj?.attributes;
  return (
    !!a &&
    typeof a.sensor_map === "object" &&
    a.sensor_map !== null &&
    typeof a.mapping_names === "object" &&
    a.mapping_names !== null
  );
}

/** Read the marks index sensor into a typed structure. */
export function readIndex(stateObj: any): PredictorIndex {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const mapping: Record<string, any> =
    attrs.mapping_names && typeof attrs.mapping_names === "object" ? attrs.mapping_names : {};
  const subjects: SubjectOption[] = Object.entries(mapping)
    .map(([id, v]) => ({
      id: String(id).trim(),
      name: String(v?.name ?? "").trim(),
      abbr: String(v?.abbr ?? "").trim(),
    }))
    .filter((s) => s.id)
    .sort((a, b) => collator.compare(subjectLabel(a), subjectLabel(b)));
  const sensorMap: Record<string, string> = {};
  if (attrs.sensor_map && typeof attrs.sensor_map === "object") {
    for (const [k, v] of Object.entries(attrs.sensor_map as Record<string, unknown>)) {
      if (typeof v === "string" && v) sensorMap[String(k)] = v;
    }
  }
  return {
    available,
    childKey: String(attrs.child_key ?? ""),
    subjects,
    sensorMap,
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

export function subjectLabel(s: SubjectOption): string {
  return s.name || s.abbr || s.id;
}

/** Pick the default subject: the configured id when it exists, otherwise the first by name. */
export function defaultSubjectId(subjects: SubjectOption[], preferred?: string): string {
  const want = String(preferred ?? "").trim();
  if (want && subjects.some((s) => s.id === want)) return want;
  return subjects[0]?.id ?? "";
}

/** Same slug rule the integration uses for unique ids (`sensor_map` keys). */
export function sanitizeKey(id: string): string {
  return String(id ?? "").replace(/[^a-zA-Z0-9_-]/g, "_");
}

/**
 * Entity id of the per-subject sensor for a subject id.
 * `sensor_map` is keyed by the sanitized subject key, with a fallback scan
 * over the mapped sensors' `subject.subject_id` for exotic ids.
 */
export function findSubjectSensor(
  index: PredictorIndex,
  states: Record<string, any> | undefined,
  subjectId: string,
): string | null {
  const id = String(subjectId ?? "").trim();
  if (!id) return null;
  const direct = index.sensorMap[id] ?? index.sensorMap[sanitizeKey(id)];
  if (direct) return direct;
  if (!states) return null;
  for (const entityId of Object.values(index.sensorMap)) {
    const sid = states[entityId]?.attributes?.subject?.subject_id;
    if (sid != null && String(sid).trim() === id) return entityId;
  }
  return null;
}

/* ------------------------------ Subject sensor ------------------------------ */

function asNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function readSubjectStats(stateObj: any): SubjectStats {
  const subj = stateObj?.attributes?.subject;
  if (!subj || typeof subj !== "object") return { count: null, avg: null, wavg: null };
  return {
    count: asNumber(subj.count),
    avg: asNumber(subj.avg),
    wavg: asNumber(subj.wavg),
  };
}

/** The average shown as "current": weighted when the sensor has it, plain otherwise. */
export function currentAverage(stats: SubjectStats): number | null {
  return stats.wavg ?? stats.avg;
}

function markText(raw: any): string {
  return String(raw?.mark_text || raw?.points_text || "").trim();
}

function markWeight(raw: any): number | null {
  const w = asNumber(raw?.weight ?? raw?.coef ?? raw?.coefficient);
  return w !== null && w > 0 ? w : null;
}

/** Recent marks of the per-subject sensor, newest first, without empty ones. */
export function readRecentMarks(stateObj: any): CurrentMark[] {
  const src = stateObj?.attributes?.recent;
  if (!Array.isArray(src)) return [];
  const marks: CurrentMark[] = [];
  for (const raw of src) {
    const text = markText(raw);
    if (!text) continue;
    marks.push({
      id: String(raw?.id ?? ""),
      text,
      weight: markWeight(raw),
      date: typeof raw?.date === "string" ? raw.date : null,
      caption: String(raw?.caption ?? raw?.theme ?? "").trim(),
      isPoints: raw?.is_points === true,
    });
  }
  return marks.sort((a, b) => {
    const at = a.date ? new Date(a.date).getTime() : 0;
    const bt = b.date ? new Date(b.date).getTime() : 0;
    return bt - at;
  });
}

/**
 * Weight preselected for a new row: the most frequent weight of the recent
 * marks when it is offered, otherwise the first offered weight.
 */
export function suggestWeight(marks: CurrentMark[], weights: readonly number[]): number {
  const offered = weights.length ? weights : DEFAULT_WEIGHTS;
  const freq = new Map<number, number>();
  for (const m of marks) {
    if (m.weight !== null && offered.includes(m.weight)) {
      freq.set(m.weight, (freq.get(m.weight) ?? 0) + 1);
    }
  }
  let best: number | null = null;
  let bestCount = 0;
  for (const [w, c] of freq) {
    if (c > bestCount) {
      best = w;
      bestCount = c;
    }
  }
  return best ?? offered[0];
}

/** Sanitized list of weights from the config: positive integers, unique, ascending. */
export function normalizeWeights(raw: unknown): number[] {
  const list = Array.isArray(raw) ? raw : [];
  const out = new Set<number>();
  for (const v of list) {
    const n = Math.round(Number(v));
    if (Number.isFinite(n) && n >= 1) out.add(n);
  }
  return out.size ? Array.from(out).sort((a, b) => a - b) : [...DEFAULT_WEIGHTS];
}

/* ------------------------------ Form rows ------------------------------ */

export function newRow(weight: number): MarkRow {
  return { mark: MARK_OPTIONS[0], custom: "", weight };
}

/** Text of the mark a row stands for, trimmed, empty when nothing is entered. */
export function rowMarkText(row: MarkRow): string {
  return row.mark === CUSTOM_MARK ? row.custom.trim() : row.mark.trim();
}

/**
 * Service payload for the rows, or a Czech error when a row is incomplete.
 * The server accepts any text as a mark (points, letters), so only emptiness
 * and the weight are checked here.
 */
export function buildServiceMarks(
  rows: MarkRow[],
):
  | { marks: Array<{ mark: string; weight: number }>; error: null }
  | { marks: null; error: string } {
  if (!rows.length) return { marks: null, error: "Přidejte alespoň jednu známku." };
  const marks: Array<{ mark: string; weight: number }> = [];
  for (let i = 0; i < rows.length; i++) {
    const text = rowMarkText(rows[i]);
    if (!text) return { marks: null, error: `Vyplňte známku v řádku ${i + 1}.` };
    const weight = Math.round(Number(rows[i].weight));
    if (!Number.isFinite(weight) || weight < 1) {
      return { marks: null, error: `Váha v řádku ${i + 1} musí být celé číslo od 1.` };
    }
    marks.push({ mark: text, weight });
  }
  return { marks, error: null };
}

/* ------------------------------ Service response ------------------------------ */

/**
 * Read the prediction out of a `call_service` WebSocket result.
 * The result is `{ context, response }`; a bare dict is accepted too.
 */
export function parsePrediction(result: any): Prediction | null {
  const body =
    result && typeof result === "object" && "response" in result ? result.response : result;
  if (!body || typeof body !== "object") return null;
  if (!("average" in body) && !("average_text" in body) && !("marks" in body)) return null;
  const marks: PredictedMark[] = (Array.isArray(body.marks) ? body.marks : [])
    .map((m: any) => ({
      text: markText(m),
      weight: markWeight(m),
      caption: String(m?.caption ?? "").trim(),
      date: typeof m?.date === "string" ? m.date : null,
      isPoints: m?.is_points === true,
      isPredicted: m?.is_predicted === true || m?.id == null,
    }))
    .filter((m: PredictedMark) => m.text);
  return {
    subjectId: String(body.subject_id ?? ""),
    subjectAbbr: String(body.subject_abbr ?? ""),
    subjectName: String(body.subject_name ?? ""),
    average: asNumber(body.average),
    averageText: String(body.average_text ?? "").trim(),
    marks,
    pointsOnly: body.points_only === true,
    predictionEnabled: body.prediction_enabled !== false,
    temporaryMark: String(body.temporary_mark ?? "").trim(),
    subjectNote: String(body.subject_note ?? "").trim(),
  };
}

/** Message of a failed service call, Czech fallback when there is none. */
export function errorMessage(err: any): string {
  const msg = err?.message || err?.body?.message || err?.error?.message;
  return typeof msg === "string" && msg.trim() ? msg.trim() : "Předvídač se nepodařilo zavolat.";
}

/* ------------------------------ Numbers ------------------------------ */

/** Average with two decimals in the locale (Czech comma). */
export function formatAverage(n: number | null, locale?: string): string {
  if (n === null || !Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat(locale || "cs-CZ", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return n.toFixed(2).replace(".", ",");
  }
}

/** Lower average is better: the delta is "better" when the average goes down. */
export function deltaInfo(current: number | null, predicted: number | null): DeltaInfo {
  if (current === null || predicted === null) return { delta: null, tone: "none" };
  const delta = Math.round((predicted - current) * 100) / 100;
  if (Math.abs(delta) < 0.005) return { delta: 0, tone: "same" };
  return { delta, tone: delta < 0 ? "better" : "worse" };
}

/** Signed delta with the proper minus sign, e.g. "+0,30" or "−0,14". */
export function formatDelta(delta: number | null, locale?: string): string {
  if (delta === null) return "";
  const abs = formatAverage(Math.abs(delta), locale);
  if (delta === 0) return `±${abs}`;
  return `${delta < 0 ? "\u2212" : "+"}${abs}`;
}

/** Czech plural for marks: 1 známka, 2 známky, 5 známek. */
export function marksWord(n: number): string {
  if (n === 1) return "známka";
  if (n >= 2 && n <= 4) return "známky";
  return "známek";
}

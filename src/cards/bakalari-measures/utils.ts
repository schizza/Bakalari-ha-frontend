/**
 * Data helpers for the Bakaláři – Výchovná opatření card.
 *
 * The card reads the measures sensor of the bakalari-ha integration (1.10.0+).
 * The sensor state is the total count of praises and reprimands over the whole
 * study, the `measures` attribute carries the list (newest first, up to 100),
 * `by_school_year` the counts per school year. Nothing here imports Lit.
 */

/** One item of the sensor's `measures` attribute (and `latest`). */
export interface Measure {
  /** Stable key for list rendering, derived from the fields and the position. */
  key: string;
  school_year: string;
  /** "1" or "2". */
  semester: string;
  /** YYYY-MM-DD or null. */
  date: string | null;
  type_id: string;
  type_label: string;
  text: string;
  is_praise: boolean;
}

export interface YearCounts {
  praises: number;
  reprimands: number;
}

export interface MeasuresData {
  available: boolean;
  /** Total count (sensor state), null before the first fetch. */
  total: number | null;
  praises: number;
  reprimands: number;
  latest: Measure | null;
  measures: Measure[];
  /** School year -> counts, newest year first in insertion order. */
  bySchoolYear: Record<string, YearCounts>;
  lastUpdated: string | null;
}

export type MeasureFilter = "all" | "praises" | "reprimands";

export interface YearGroup {
  key: string;
  label: string;
  counts: YearCounts;
  items: Measure[];
}

/* ------------------------------ Reading data ------------------------------ */

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "true";
}

function asInt(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function asStr(v: unknown): string {
  return v === null || v === undefined ? "" : String(v);
}

/** Normalize one measure from the attribute, dropping anything without a type or text. */
export function normalizeMeasure(raw: any, index = 0): Measure | null {
  if (!raw || typeof raw !== "object") return null;
  const type_label = asStr(raw.type_label).trim();
  const text = asStr(raw.text).trim();
  const type_id = asStr(raw.type_id).trim();
  if (!type_label && !text && !type_id) return null;
  const date = raw.date ? asStr(raw.date).slice(0, 10) : null;
  const school_year = asStr(raw.school_year);
  const semester = asStr(raw.semester);
  return {
    key: `${school_year}|${semester}|${date ?? ""}|${type_id}|${index}`,
    school_year,
    semester,
    date,
    type_id,
    type_label: type_label || (asBool(raw.is_praise) ? "Pochvala" : "Kázeňské opatření"),
    text,
    is_praise: asBool(raw.is_praise),
  };
}

/** Read the measures sensor into a typed structure. */
export function readMeasures(stateObj: any): MeasuresData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const total = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  const measures = (Array.isArray(attrs.measures) ? attrs.measures : [])
    .map((raw: any, i: number) => normalizeMeasure(raw, i))
    .filter((m: Measure | null): m is Measure => m !== null);
  const bySchoolYear: Record<string, YearCounts> = {};
  if (attrs.by_school_year && typeof attrs.by_school_year === "object") {
    for (const [year, counts] of Object.entries<any>(attrs.by_school_year)) {
      bySchoolYear[year] = {
        praises: asInt(counts?.praises),
        reprimands: asInt(counts?.reprimands),
      };
    }
  }
  return {
    available,
    total,
    praises: asInt(attrs.praises),
    reprimands: asInt(attrs.reprimands),
    latest: normalizeMeasure(attrs.latest, -1),
    measures,
    bySchoolYear,
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/** True when the sensor looks like the measures sensor of the integration. */
export function isMeasuresSensor(stateObj: any): boolean {
  const attrs = stateObj?.attributes;
  return Array.isArray(attrs?.measures) && attrs?.praises !== undefined;
}

/* ------------------------------ Filtering and grouping ------------------------------ */

export function passesFilter(m: Measure, filter: MeasureFilter): boolean {
  if (filter === "praises") return m.is_praise;
  if (filter === "reprimands") return !m.is_praise;
  return true;
}

export function filterMeasures(items: Measure[], filter: MeasureFilter): Measure[] {
  return items.filter((m) => passesFilter(m, filter));
}

/** Sort key for a school year "2018/19" -> 2018, 0 when unparseable. */
function yearStart(year: string): number {
  const m = year.match(/^(\d{4})/);
  return m ? Number(m[1]) : 0;
}

/** Sort newest first by date, then by school year and semester. */
export function sortMeasures(items: Measure[]): Measure[] {
  return [...items].sort((a, b) => {
    const ya = yearStart(a.school_year);
    const yb = yearStart(b.school_year);
    if (ya !== yb) return yb - ya;
    if (a.semester !== b.semester) return b.semester.localeCompare(a.semester);
    const da = a.date ?? "";
    const db = b.date ?? "";
    if (da !== db) return db.localeCompare(da);
    return 0;
  });
}

/** Counts of the items themselves, used when `by_school_year` lacks the year. */
export function countKinds(items: Measure[]): YearCounts {
  let praises = 0;
  let reprimands = 0;
  for (const m of items) {
    if (m.is_praise) praises += 1;
    else reprimands += 1;
  }
  return { praises, reprimands };
}

/**
 * Group measures by school year keeping the order of the items (newest first).
 * Counts come from `by_school_year` of the whole study when the year is known
 * there, otherwise from the items shown.
 */
export function groupByYear(
  items: Measure[],
  bySchoolYear: Record<string, YearCounts>,
): YearGroup[] {
  const groups = new Map<string, Measure[]>();
  for (const m of items) {
    const key = m.school_year || "?";
    const list = groups.get(key);
    if (list) list.push(m);
    else groups.set(key, [m]);
  }
  return [...groups.entries()].map(([year, list]) => ({
    key: year,
    label: year === "?" ? "Bez školního roku" : year,
    counts: bySchoolYear[year] ?? countKinds(list),
    items: list,
  }));
}

/* ------------------------------ Formatting ------------------------------ */

/** "12. 3. 2025" in the given locale, "" without a date. */
export function fmtMeasureDate(date: string | null, locale?: string): string {
  if (!date) return "";
  const d = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(d.getTime())) return date;
  try {
    return d.toLocaleDateString(locale || "cs-CZ", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
  } catch {
    return date;
  }
}

/** "1. pol." / "2. pol.", "" when the semester is unknown. */
export function semesterBadge(semester: string): string {
  return semester === "1" || semester === "2" ? `${semester}. pol.` : "";
}

/** Czech plural for praises: 1 pochvala, 2 pochvaly, 5 pochval. */
export function praisesWord(n: number): string {
  if (n === 1) return "pochvala";
  if (n >= 2 && n <= 4) return "pochvaly";
  return "pochval";
}

/** Czech plural for reprimands: 1 kázeňské opatření, 2 kázeňská opatření, 5 kázeňských opatření. */
export function reprimandsWord(n: number): string {
  if (n === 1) return "kázeňské opatření";
  if (n >= 2 && n <= 4) return "kázeňská opatření";
  return "kázeňských opatření";
}

/** "2 pochvaly · 1 kázeňské opatření", only the kinds the filter shows and that are non-zero. */
export function countsLabel(counts: YearCounts, filter: MeasureFilter): string {
  const parts: string[] = [];
  if (filter !== "reprimands" && counts.praises > 0) {
    parts.push(`${counts.praises} ${praisesWord(counts.praises)}`);
  }
  if (filter !== "praises" && counts.reprimands > 0) {
    parts.push(`${counts.reprimands} ${reprimandsWord(counts.reprimands)}`);
  }
  return parts.join(" · ");
}

/** Czech "… a N další/dalších". */
export function moreWord(n: number): string {
  return n >= 5 ? "dalších" : "další";
}

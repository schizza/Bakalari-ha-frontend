/**
 * Data helpers for the Bakaláři – Vysvědčení card.
 *
 * The card reads the final marks sensor of the bakalari-ha integration (1.10.0+).
 * The sensor state is the average of the last closed term, the attributes carry
 * `latest` (last closed term with full marks), `current` (open term, if any),
 * `history` (all terms without marks) and `terms` (all terms with marks as a
 * map abbrev -> mark). Nothing here imports Lit, so it stays unit testable.
 */

import { parseGradeNumber } from "../bakalari-grades-all/grade-utils";

/** One mark of `latest.marks` / `current.marks`. */
export interface CertMark {
  subject_id: string;
  abbrev: string;
  name: string;
  mark: string;
}

/** Shape of `latest` and `current`. */
export interface CertTerm {
  school_year: string;
  semester: string;
  semester_name: string;
  label: string;
  grade: number | null;
  grade_name: string;
  year_in_school: number | null;
  closed: boolean;
  repeated: boolean;
  achievement_text: string;
  marks_average: number | null;
  absent_hours: number | null;
  not_excused_hours: number | null;
  certificate_date: string | null;
  marks: CertMark[];
}

/** One item of `history`. */
export interface HistoryTerm {
  school_year: string;
  semester: string;
  label: string;
  closed: boolean;
  marks_average: number | null;
  absent_hours: number | null;
  not_excused_hours: number | null;
  achievement_text: string;
}

/** One item of `terms`. */
export interface TermMarks {
  school_year: string;
  semester: string;
  label: string;
  closed: boolean;
  marks_average: number | null;
  /** Subject abbrev -> mark text. */
  marks: Record<string, string>;
}

export interface CertificatesData {
  available: boolean;
  /** Average of the last closed term (sensor state), null when unknown. */
  average: number | null;
  termsCount: number | null;
  schoolYears: string[];
  latest: CertTerm | null;
  current: CertTerm | null;
  history: HistoryTerm[];
  terms: TermMarks[];
  lastUpdated: string | null;
}

/** One tile of the marks grid. */
export interface MarkTile {
  key: string;
  /** Primary text: subject name when known, otherwise the abbrev. */
  title: string;
  /** Secondary text: the abbrev when the title is the full name. */
  subtitle: string;
  mark: string;
  /** Rounded numeric value 1..5, null for N, U or words. */
  numeric: number | null;
  behaviour: boolean;
}

/** One column of the average trend. */
export interface TrendPoint {
  key: string;
  label: string;
  shortLabel: string;
  average: number;
  /** 0..1, higher for a better (lower) average. */
  level: number;
  selected: boolean;
}

export type DefaultTerm = "latest" | string;

/* ------------------------------ Reading data ------------------------------ */

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "true";
}

function asNum(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function asStr(v: unknown): string {
  return v === null || v === undefined ? "" : String(v);
}

function normalizeMark(raw: any): CertMark | null {
  if (!raw || typeof raw !== "object") return null;
  const mark = asStr(raw.mark).trim();
  const abbrev = asStr(raw.abbrev).trim();
  const name = asStr(raw.name).trim();
  const subject_id = asStr(raw.subject_id).trim();
  if (!mark && !abbrev && !name) return null;
  return { subject_id, abbrev, name, mark };
}

export function normalizeTerm(raw: any): CertTerm | null {
  if (!raw || typeof raw !== "object") return null;
  const school_year = asStr(raw.school_year);
  const semester = asStr(raw.semester);
  if (!school_year && !semester) return null;
  return {
    school_year,
    semester,
    semester_name: asStr(raw.semester_name) || (semester ? `${semester}.` : ""),
    label: asStr(raw.label) || termLabel(school_year, semester),
    grade: asNum(raw.grade),
    grade_name: asStr(raw.grade_name),
    year_in_school: asNum(raw.year_in_school),
    closed: asBool(raw.closed),
    repeated: asBool(raw.repeated),
    achievement_text: asStr(raw.achievement_text).trim(),
    marks_average: asNum(raw.marks_average),
    absent_hours: asNum(raw.absent_hours),
    not_excused_hours: asNum(raw.not_excused_hours),
    certificate_date: raw.certificate_date ? asStr(raw.certificate_date) : null,
    marks: (Array.isArray(raw.marks) ? raw.marks : [])
      .map(normalizeMark)
      .filter((m: CertMark | null): m is CertMark => m !== null),
  };
}

function normalizeHistory(raw: any): HistoryTerm | null {
  if (!raw || typeof raw !== "object") return null;
  const school_year = asStr(raw.school_year);
  const semester = asStr(raw.semester);
  if (!school_year && !semester) return null;
  return {
    school_year,
    semester,
    label: asStr(raw.label) || termLabel(school_year, semester),
    closed: asBool(raw.closed),
    marks_average: asNum(raw.marks_average),
    absent_hours: asNum(raw.absent_hours),
    not_excused_hours: asNum(raw.not_excused_hours),
    achievement_text: asStr(raw.achievement_text).trim(),
  };
}

function normalizeTermMarks(raw: any): TermMarks | null {
  if (!raw || typeof raw !== "object") return null;
  const school_year = asStr(raw.school_year);
  const semester = asStr(raw.semester);
  if (!school_year && !semester) return null;
  const marks: Record<string, string> = {};
  if (raw.marks && typeof raw.marks === "object" && !Array.isArray(raw.marks)) {
    for (const [k, v] of Object.entries(raw.marks)) {
      const mark = asStr(v).trim();
      if (mark) marks[k] = mark;
    }
  }
  return {
    school_year,
    semester,
    label: asStr(raw.label) || termLabel(school_year, semester),
    closed: asBool(raw.closed),
    marks_average: asNum(raw.marks_average),
    marks,
  };
}

/** Read the final marks sensor into a typed structure. */
export function readCertificates(stateObj: any): CertificatesData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const average = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  return {
    available,
    average,
    termsCount: asNum(attrs.terms_count),
    schoolYears: Array.isArray(attrs.school_years) ? attrs.school_years.map(asStr) : [],
    latest: normalizeTerm(attrs.latest),
    current: normalizeTerm(attrs.current),
    history: (Array.isArray(attrs.history) ? attrs.history : [])
      .map(normalizeHistory)
      .filter((t: HistoryTerm | null): t is HistoryTerm => t !== null),
    terms: (Array.isArray(attrs.terms) ? attrs.terms : [])
      .map(normalizeTermMarks)
      .filter((t: TermMarks | null): t is TermMarks => t !== null),
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/** True when the sensor looks like the final marks sensor of the integration. */
export function isCertificatesSensor(stateObj: any): boolean {
  const attrs = stateObj?.attributes;
  return Array.isArray(attrs?.terms) && attrs?.terms_count !== undefined;
}

/* ------------------------------ Terms ------------------------------ */

/** Stable key of a term, shared by `latest`, `history` and `terms`. */
export function termKey(t: { school_year: string; semester: string }): string {
  return `${t.school_year}|${t.semester}`;
}

/** "2018/19, 1. pololetí" when the server label is missing. */
export function termLabel(schoolYear: string, semester: string): string {
  const sem = semester ? `${semester}. pololetí` : "";
  return [schoolYear, sem].filter(Boolean).join(", ");
}

/** "25/26 I" for the trend axis. */
export function shortTermLabel(t: { school_year: string; semester: string }): string {
  const year = t.school_year.replace(/^(\d{2})(\d{2})\/(\d{2})$/, "$2/$3");
  const sem = t.semester === "1" ? "I" : t.semester === "2" ? "II" : t.semester;
  return [year, sem].filter(Boolean).join(" ");
}

/** Closed terms with marks, oldest first, the ones the switcher moves between. */
export function closedTerms(d: CertificatesData): TermMarks[] {
  return d.terms.filter((t) => t.closed && Object.keys(t.marks).length > 0);
}

/**
 * Index of the term to show first: the newest closed term for "latest",
 * otherwise the term whose label or short label matches (case-insensitive).
 */
export function selectTermIndex(terms: TermMarks[], wanted: DefaultTerm | undefined): number {
  if (!terms.length) return -1;
  const w = String(wanted ?? "latest")
    .trim()
    .toLowerCase();
  if (w && w !== "latest") {
    const idx = terms.findIndex(
      (t) => t.label.toLowerCase() === w || shortTermLabel(t).toLowerCase() === w,
    );
    if (idx >= 0) return idx;
  }
  return terms.length - 1;
}

/** History entry of a term (averages and absence live there for every term). */
export function historyFor(d: CertificatesData, t: TermMarks): HistoryTerm | null {
  const key = termKey(t);
  return d.history.find((h) => termKey(h) === key) ?? null;
}

/** True when the term is the last closed one (`latest`). */
export function isLatestTerm(d: CertificatesData, t: TermMarks): boolean {
  return !!d.latest && termKey(d.latest) === termKey(t);
}

/* ------------------------------ Marks ------------------------------ */

const BEHAVIOUR_ABBREVS = new Set(["c", "ch", "chov"]);

/** True for the behaviour (chování) subject. */
export function isBehaviourAbbrev(abbrev: string): boolean {
  return BEHAVIOUR_ABBREVS.has(abbrev.trim().toLowerCase());
}

/** Subject names known from the full terms, keyed by abbrev. */
export function subjectNames(d: CertificatesData): Map<string, string> {
  const names = new Map<string, string>();
  for (const term of [d.current, d.latest]) {
    for (const m of term?.marks ?? []) {
      if (m.abbrev && m.name) names.set(m.abbrev, m.name);
    }
  }
  return names;
}

/** Rounded 1..5 for numeric marks, null for N, U and words. */
export function markNumeric(mark: string): number | null {
  const n = parseGradeNumber(mark);
  return n === null ? null : Math.round(n);
}

function tile(key: string, abbrev: string, name: string, mark: string): MarkTile {
  const title = name || abbrev || "?";
  return {
    key,
    title,
    subtitle: name && abbrev && abbrev !== name ? abbrev : "",
    mark,
    numeric: markNumeric(mark),
    behaviour: isBehaviourAbbrev(abbrev),
  };
}

/**
 * Tiles of the selected term. The latest term uses the full `latest.marks`
 * (server order, names included); older terms only have abbrev -> mark, so
 * names come from the subjects known in `latest` / `current`.
 * Behaviour goes first, the rest keeps the server order.
 */
export function marksFor(d: CertificatesData, t: TermMarks): MarkTile[] {
  const names = subjectNames(d);
  let tiles: MarkTile[];
  if (isLatestTerm(d, t) && d.latest && d.latest.marks.length) {
    tiles = d.latest.marks.map((m, i) =>
      tile(`${m.subject_id || m.abbrev || i}`, m.abbrev, m.name, m.mark),
    );
  } else {
    tiles = Object.entries(t.marks).map(([abbrev, mark]) =>
      tile(abbrev, abbrev, names.get(abbrev) ?? "", mark),
    );
  }
  const behaviour = tiles.filter((x) => x.behaviour);
  const rest = tiles.filter((x) => !x.behaviour);
  return [...behaviour, ...rest];
}

/* ------------------------------ Trend ------------------------------ */

/** Map an average 1.0..5.0 to a bar level 1..0.12 (lower average = taller bar). */
export function averageLevel(avg: number): number {
  const clamped = Math.min(5, Math.max(1, avg));
  const level = 1 - (clamped - 1) / 4;
  return Math.max(0.12, level);
}

/** Closed terms with an average, oldest first, for the trend strip. */
export function trendPoints(d: CertificatesData, selected: TermMarks | null): TrendPoint[] {
  const selectedKey = selected ? termKey(selected) : "";
  return d.history
    .filter((h) => h.closed && h.marks_average !== null)
    .map((h) => ({
      key: termKey(h),
      label: h.label,
      shortLabel: shortTermLabel(h),
      average: h.marks_average as number,
      level: averageLevel(h.marks_average as number),
      selected: termKey(h) === selectedKey,
    }));
}

/* ------------------------------ Formatting ------------------------------ */

/** "1,25" in the given locale, "" for null. */
export function fmtAverage(avg: number | null, locale?: string): string {
  if (avg === null || !Number.isFinite(avg)) return "";
  try {
    return new Intl.NumberFormat(locale || "cs-CZ", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(avg);
  } catch {
    return avg.toFixed(2);
  }
}

/** "31. 1. 2019" from an ISO date string, "" when invalid. */
export function fmtCertDate(iso: string | null, locale?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  try {
    return d.toLocaleDateString(locale || "cs-CZ", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

/** Tone of the achievement chip from the achievement text. */
export type AchievementTone = "good" | "bad" | "neutral";

export function achievementTone(text: string): AchievementTone {
  const t = text.toLowerCase();
  if (!t) return "neutral";
  if (t.includes("neprospěl") || t.includes("nehodnocen")) return "bad";
  if (t.includes("vyznamenán")) return "good";
  return "neutral";
}

/** "2026/27, 1." for the open term notice. */
export function openTermLabel(t: CertTerm): string {
  const sem = t.semester_name || (t.semester ? `${t.semester}.` : "");
  return [t.school_year, sem].filter(Boolean).join(", ");
}

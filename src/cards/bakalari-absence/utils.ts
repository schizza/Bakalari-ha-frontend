/**
 * Data helpers for the Bakaláři – Absence card.
 *
 * The card reads `sensor.bakalari_..._absence` from the bakalari-ha
 * integration (1.8.0+). The sensor state is the overall missed share in
 * percent, or `unknown` when the school does not expose the per-subject data.
 * All percentages in the attributes are already in percent (18 = 18 %).
 */

export type CounterKey =
  | "excused"
  | "unexcused"
  | "unsolved"
  | "late"
  | "soon"
  | "school"
  | "distance_teaching";

/** Visual tone of a counter chip. */
export type Tone = "neutral" | "good" | "warn" | "bad";

export interface CounterDef {
  key: CounterKey;
  /** Key used inside per_day items (the API names). */
  dayKey: "ok" | "missed" | "unsolved" | "late" | "soon" | "school" | "distance_teaching";
  label: string;
  short: string;
  tone: Tone;
}

/** Counters in display order with Czech labels. */
export const COUNTERS: readonly CounterDef[] = [
  { key: "excused", dayKey: "ok", label: "Omluvené", short: "oml.", tone: "good" },
  { key: "unexcused", dayKey: "missed", label: "Neomluvené", short: "neoml.", tone: "bad" },
  { key: "unsolved", dayKey: "unsolved", label: "Nerozhodnuté", short: "neroz.", tone: "warn" },
  { key: "late", dayKey: "late", label: "Pozdní příchody", short: "pozdě", tone: "neutral" },
  { key: "soon", dayKey: "soon", label: "Brzké odchody", short: "dříve", tone: "neutral" },
  { key: "school", dayKey: "school", label: "Školní akce", short: "akce", tone: "neutral" },
  {
    key: "distance_teaching",
    dayKey: "distance_teaching",
    label: "Distanční výuka",
    short: "dist.",
    tone: "neutral",
  },
] as const;

export interface AbsenceSubject {
  name: string;
  lessons_count: number;
  base: number;
  late: number;
  soon: number;
  school: number;
  distance_teaching: number;
  /** Percent (22.7 = 22.7 %), null when no lesson was taught yet. */
  percentage: number | null;
}

export interface AbsenceDay {
  date: string;
  ok: number;
  missed: number;
  unsolved: number;
  late: number;
  soon: number;
  school: number;
  distance_teaching: number;
  absent: number;
}

export interface AbsenceData {
  available: boolean;
  /** Overall percent or null (school does not expose the per-subject data). */
  percentage: number | null;
  threshold: number | null;
  overThreshold: boolean | null;
  hasSubjects: boolean;
  lessonsTotal: number | null;
  absencesTotal: number | null;
  absentTotal: number;
  counters: Record<CounterKey, number>;
  subjects: AbsenceSubject[];
  days: AbsenceDay[];
  lastSyncOk: boolean;
  lastUpdated: string | undefined;
  childKey: string;
}

/** Coerce to a finite number or null. */
export function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Coerce to an integer counter (0 for anything unusable). */
export function int(v: unknown): number {
  return Math.max(0, Math.trunc(num(v) ?? 0));
}

/** Read and normalise the sensor state object into AbsenceData. */
export function readAbsence(stateObj: any): AbsenceData {
  const attrs: Record<string, any> = stateObj?.attributes ?? {};
  const state = String(stateObj?.state ?? "");
  const available = state !== "unavailable";
  const percentage = available ? num(state) : null;

  const counters = {} as Record<CounterKey, number>;
  for (const c of COUNTERS) counters[c.key] = int(attrs[c.key]);

  const subjects: AbsenceSubject[] = (Array.isArray(attrs.per_subject) ? attrs.per_subject : [])
    .filter((s: any) => s && typeof s === "object")
    .map((s: any) => ({
      name: String(s.name ?? "").trim() || "?",
      lessons_count: int(s.lessons_count),
      base: int(s.base),
      late: int(s.late),
      soon: int(s.soon),
      school: int(s.school),
      distance_teaching: int(s.distance_teaching),
      percentage: num(s.percentage),
    }));

  const days: AbsenceDay[] = (Array.isArray(attrs.per_day) ? attrs.per_day : [])
    .filter((d: any) => d && typeof d === "object" && d.date)
    .map((d: any) => ({
      date: String(d.date),
      ok: int(d.ok),
      missed: int(d.missed),
      unsolved: int(d.unsolved),
      late: int(d.late),
      soon: int(d.soon),
      school: int(d.school),
      distance_teaching: int(d.distance_teaching),
      absent: int(d.absent ?? int(d.ok) + int(d.missed) + int(d.unsolved)),
    }));

  return {
    available,
    percentage,
    threshold: num(attrs.percentage_threshold),
    overThreshold: typeof attrs.over_threshold === "boolean" ? attrs.over_threshold : null,
    hasSubjects: !!attrs.has_subjects || subjects.length > 0,
    lessonsTotal: num(attrs.lessons_total),
    absencesTotal: num(attrs.absences_total),
    absentTotal: int(attrs.absent_total),
    counters,
    subjects,
    days,
    lastSyncOk: !(
      attrs.last_sync_ok === false || String(attrs.last_sync_ok).toLowerCase() === "false"
    ),
    lastUpdated: stateObj?.last_updated,
    childKey: String(attrs.child_key ?? ""),
  };
}

export type Level = "none" | "ok" | "warn" | "over";

/**
 * Severity of a percentage relative to the school's threshold.
 * "warn" starts at 80 % of the threshold so the colour changes before the
 * limit is actually crossed.
 */
export function levelFor(pct: number | null, threshold: number | null): Level {
  if (pct === null) return "none";
  if (threshold === null || threshold <= 0) return "ok";
  if (pct >= threshold) return "over";
  if (pct >= threshold * 0.8) return "warn";
  return "ok";
}

/**
 * Width of a progress bar in percent for the given value.
 * The scale ends at twice the threshold so the threshold marker sits in the
 * middle; values beyond the scale are clamped.
 */
export function barWidth(pct: number | null, threshold: number | null): number {
  if (pct === null) return 0;
  const scale = barScale(threshold, pct);
  return Math.max(0, Math.min(100, (pct / scale) * 100));
}

/** Position of the threshold marker in percent of the bar, null without a threshold. */
export function markerPos(threshold: number | null, pct: number | null): number | null {
  if (threshold === null || threshold <= 0) return null;
  return Math.min(100, (threshold / barScale(threshold, pct)) * 100);
}

function barScale(threshold: number | null, pct: number | null): number {
  const t = threshold !== null && threshold > 0 ? threshold * 2 : 50;
  return Math.max(t, (pct ?? 0) * 1.1, 1);
}

/** Format a percent value in the given locale, e.g. "16,7 %". */
export function fmtPct(v: number | null, locale?: string, digits = 1): string {
  if (v === null || !Number.isFinite(v)) return "—";
  try {
    return (
      new Intl.NumberFormat(locale || "cs-CZ", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(v) + " %"
    );
  } catch {
    return `${v.toFixed(digits)} %`;
  }
}

/** Format an ISO date as "po 4. 3." (weekday + day + month). */
export function fmtDay(iso: string, locale?: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(locale || "cs-CZ", {
      weekday: "short",
      day: "numeric",
      month: "numeric",
    });
  } catch {
    return iso;
  }
}

/** Czech plural for "hodina". */
export function hours(n: number): string {
  const a = Math.abs(n);
  if (a === 1) return `${n} hodina`;
  if (a >= 2 && a <= 4) return `${n} hodiny`;
  return `${n} hodin`;
}

export type SubjectSort = "percentage" | "name" | "base";

/** Sort subjects for display; worst first for percentage and base. */
export function sortSubjects(list: AbsenceSubject[], by: SubjectSort): AbsenceSubject[] {
  const arr = list.slice();
  if (by === "name") {
    arr.sort((a, b) => a.name.localeCompare(b.name, "cs", { sensitivity: "base" }));
  } else if (by === "base") {
    arr.sort((a, b) => b.base - a.base || a.name.localeCompare(b.name, "cs"));
  } else {
    arr.sort(
      (a, b) =>
        (b.percentage ?? -1) - (a.percentage ?? -1) ||
        b.base - a.base ||
        a.name.localeCompare(b.name, "cs"),
    );
  }
  return arr;
}

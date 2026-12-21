/**
 * Data helpers for the Bakaláři – Suplování card.
 *
 * The card reads the substitutions sensor of the bakalari-ha integration
 * (1.10.0+). The sensor state is the number of changes today and tomorrow,
 * the `changes` attribute carries the compact list of timetable changes in
 * the server window (14 days from Monday of the current week). Everything here
 * is pure and takes `now`/`today` as a parameter so it can be tested.
 */

/** One item of the sensor's `changes` attribute. */
export interface SubstitutionChange {
  /** YYYY-MM-DD */
  day: string;
  /** Lesson label as written by the school, e.g. "2. hod" or "3. - 4. hod". */
  hours: string | null;
  /** H:MM or null. */
  begin_time: string | null;
  /** H:MM or null. */
  end_time: string | null;
  /** Subject abbreviation. */
  subject: string | null;
  /** Server change type: Substitution, RoomChanged, Absence, Removed, Added, Canceled. */
  change_type: string | null;
  display_type: string | null;
  description: string | null;
  room: string | null;
  group: string | null;
  is_cancelled: boolean;
}

export interface SubstitutionsData {
  available: boolean;
  /** Sensor state: changes today and tomorrow, null before the first fetch. */
  count: number | null;
  dateFrom: string | null;
  dateTo: string | null;
  changes: SubstitutionChange[];
  lastUpdated: string | null;
}

/** Visual category of a change, drives the badge text and colour. */
export type ChangeKind = "substitution" | "room" | "absence" | "cancelled" | "added" | "other";

export interface ChangeKindInfo {
  kind: ChangeKind;
  /** Czech badge text. */
  label: string;
}

export interface SubstitutionGroup {
  /** YYYY-MM-DD */
  key: string;
  /** "Dnes", "Zítra" or the weekday label. */
  label: string;
  /** Secondary date label, set for today and tomorrow. */
  date: string;
  /** Days from today. */
  offset: number;
  items: SubstitutionChange[];
}

export interface SubstitutionSummary {
  today: number;
  tomorrow: number;
  cancelled: number;
}

/* ------------------------------ Reading data ------------------------------ */

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "true";
}

function asText(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s : null;
}

/** Normalize one change from the attribute, dropping anything without a valid day. */
export function normalizeChange(raw: any): SubstitutionChange | null {
  if (!raw || typeof raw !== "object") return null;
  const day = dateOnly(raw.day);
  if (!day) return null;
  const changeType = asText(raw.change_type);
  return {
    day,
    hours: asText(raw.hours),
    begin_time: asText(raw.begin_time),
    end_time: asText(raw.end_time),
    subject: asText(raw.subject),
    change_type: changeType,
    display_type: asText(raw.display_type) ?? changeType,
    description: asText(raw.description),
    room: asText(raw.room),
    group: asText(raw.group),
    is_cancelled: asBool(raw.is_cancelled) || changeType === "Canceled" || changeType === "Removed",
  };
}

/** Read the substitutions sensor into a typed structure. */
export function readSubstitutions(stateObj: any): SubstitutionsData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const count = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  const changes = (Array.isArray(attrs.changes) ? attrs.changes : [])
    .map(normalizeChange)
    .filter((c: SubstitutionChange | null): c is SubstitutionChange => c !== null);
  return {
    available,
    count,
    dateFrom: dateOnly(attrs.date_from),
    dateTo: dateOnly(attrs.date_to),
    changes: sortChanges(changes),
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/** True when the sensor looks like the substitutions sensor of the integration. */
export function isSubstitutionsSensor(stateObj: any): boolean {
  const attrs = stateObj?.attributes;
  return Array.isArray(attrs?.changes) && attrs?.tomorrow !== undefined;
}

/* ------------------------------ Dates ------------------------------ */

/** YYYY-MM-DD part of a string, or null. */
export function dateOnly(v: unknown): string | null {
  if (typeof v !== "string" || v.length < 10) return null;
  const d = v.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

/** Local date of `now` as YYYY-MM-DD. */
export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole days between two YYYY-MM-DD keys (b - a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** Minutes since midnight for "H:MM", or null when the text is not a time. */
export function timeToMinutes(t: string | null): number | null {
  if (!t) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(t.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Weekday and day.month in the given locale, e.g. "středa 11. 3.". */
export function fmtDay(date: string, locale?: string, withWeekday = true): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  try {
    return dt.toLocaleDateString(locale || "cs-CZ", {
      weekday: withWeekday ? "long" : undefined,
      day: "numeric",
      month: "numeric",
    });
  } catch {
    return `${d}. ${m}.`;
  }
}

/** "8:55 – 9:40", a single time when only one end is known, or empty. */
export function timeRange(c: SubstitutionChange): string {
  if (c.begin_time && c.end_time) return `${c.begin_time} – ${c.end_time}`;
  return c.begin_time || c.end_time || "";
}

/* ------------------------------ Sorting / filtering ------------------------------ */

/** First number in the lesson label ("3. - 4. hod" -> 3), used when times are missing. */
function lessonNumber(hours: string | null): number | null {
  if (!hours) return null;
  const m = /(\d+)/.exec(hours);
  return m ? Number(m[1]) : null;
}

/** Sort by day, then begin time (unknown last), then lesson number, then subject. */
export function sortChanges(items: SubstitutionChange[]): SubstitutionChange[] {
  return items.slice().sort((a, b) => {
    if (a.day !== b.day) return a.day < b.day ? -1 : 1;
    const ta = timeToMinutes(a.begin_time);
    const tb = timeToMinutes(b.begin_time);
    if (ta !== tb) {
      if (ta === null) return 1;
      if (tb === null) return -1;
      return ta - tb;
    }
    const la = lessonNumber(a.hours);
    const lb = lessonNumber(b.hours);
    if (la !== lb) {
      if (la === null) return 1;
      if (lb === null) return -1;
      return la - lb;
    }
    return (a.subject ?? "").localeCompare(b.subject ?? "", "cs");
  });
}

/**
 * Keep changes from today on. With `days` > 0 only the next `days` calendar
 * days are kept, today included (days = 1 shows today only).
 */
export function filterChanges(
  items: SubstitutionChange[],
  days: number,
  today: string = todayKey(),
): SubstitutionChange[] {
  const max = Math.max(0, Math.floor(Number(days) || 0));
  return items.filter((c) => {
    const offset = daysBetween(today, c.day);
    if (offset < 0) return false;
    return max === 0 || offset < max;
  });
}

/** Counts for the summary chips, computed from the visible changes. */
export function summarize(
  items: SubstitutionChange[],
  today: string = todayKey(),
): SubstitutionSummary {
  let t = 0;
  let tm = 0;
  let c = 0;
  for (const ch of items) {
    const offset = daysBetween(today, ch.day);
    if (offset === 0) t += 1;
    else if (offset === 1) tm += 1;
    if (ch.is_cancelled) c += 1;
  }
  return { today: t, tomorrow: tm, cancelled: c };
}

/* ------------------------------ Grouping ------------------------------ */

export function groupByDay(
  items: SubstitutionChange[],
  locale?: string,
  today: string = todayKey(),
): SubstitutionGroup[] {
  const groups = new Map<string, SubstitutionGroup>();
  for (const c of items) {
    let g = groups.get(c.day);
    if (!g) {
      const offset = daysBetween(today, c.day);
      const full = fmtDay(c.day, locale);
      let label = cap(full);
      let date = "";
      if (offset === 0) {
        label = "Dnes";
        date = full;
      } else if (offset === 1) {
        label = "Zítra";
        date = full;
      }
      g = { key: c.day, label, date, offset, items: [] };
      groups.set(c.day, g);
    }
    g.items.push(c);
  }
  // Items are sorted by day, so insertion order is the display order.
  return Array.from(groups.values());
}

/* ------------------------------ Change types ------------------------------ */

/** Map the server change type to a Czech badge and a visual category. */
export function changeKind(c: SubstitutionChange): ChangeKindInfo {
  const type = (c.change_type || c.display_type || "").trim();
  switch (type) {
    case "Substitution":
      return { kind: "substitution", label: "Suplování" };
    case "RoomChanged":
      return { kind: "room", label: "Změna učebny" };
    case "Absence":
      return { kind: "absence", label: "Školní akce" };
    case "Removed":
    case "Canceled":
      return { kind: "cancelled", label: "Odpadá" };
    case "Added":
      return { kind: "added", label: "Přidáno" };
  }
  if (c.is_cancelled) return { kind: "cancelled", label: "Odpadá" };
  return { kind: "other", label: type };
}

/** Stable key for a change inside the list (the sensor has no ids). */
export function changeKey(c: SubstitutionChange, index: number): string {
  return [c.day, c.hours, c.change_type, c.subject, c.group, c.description, index].join("|");
}

/* ------------------------------ Text ------------------------------ */

/** Empty-state text when the day filter hides everything. */
export function emptyFilteredText(days: number): string {
  const n = Math.max(0, Math.floor(Number(days) || 0));
  if (n <= 0) return "Žádné změny v rozvrhu.";
  if (n === 1) return "Dnes žádné změny v rozvrhu.";
  if (n === 2) return "Dnes ani zítra žádné změny v rozvrhu.";
  return `V nejbližších ${n} dnech žádné změny.`;
}

export function cap(s: string): string {
  return s ? s.charAt(0).toLocaleUpperCase("cs") + s.slice(1) : s;
}

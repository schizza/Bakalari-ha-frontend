/**
 * Data helpers for the Bakaláři – Akce card.
 *
 * The card reads the events sensor of the bakalari-ha integration (1.10.0+).
 * The sensor state is the number of upcoming event dates, the `events`
 * attribute carries them sorted by start (one entry per date of an event, so
 * the same `id` can appear more than once). Everything here is pure and takes
 * `now` as a parameter so it can be tested.
 */

/** One item of the sensor's `events` attribute (and of `next`). */
export interface SchoolEvent {
  id: string;
  title: string;
  description: string;
  note: string;
  type: string;
  /** ISO 8601 with offset, local time. */
  start: string;
  /** ISO 8601 with offset, local time. */
  end: string;
  whole_day: boolean;
  classes: string[];
  teachers: string[];
  rooms: string[];
}

export interface EventsData {
  available: boolean;
  /** Sensor state: upcoming dates, null before the first fetch. */
  count: number | null;
  events: SchoolEvent[];
  lastUpdated: string | null;
}

export type GroupBy = "day" | "month" | "none";

export interface EventGroup {
  key: string;
  label: string;
  items: SchoolEvent[];
}

/** Calendar leaf shown on the left of an item. */
export interface DateLeaf {
  day: string;
  month: string;
  weekday: string;
}

/* ------------------------------ Reading data ------------------------------ */

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "true";
}

function asStrings(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x ?? "").trim()).filter(Boolean);
}

/** Normalize one event from the attribute, dropping anything without a start. */
export function normalizeEvent(raw: any): SchoolEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const start = typeof raw.start === "string" ? raw.start : "";
  if (!start || !parseIso(start)) return null;
  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? "").trim() || "Akce",
    description: String(raw.description ?? "").trim(),
    note: String(raw.note ?? "").trim(),
    type: String(raw.type ?? "").trim(),
    start,
    end: typeof raw.end === "string" && parseIso(raw.end) ? raw.end : start,
    whole_day: asBool(raw.whole_day),
    classes: asStrings(raw.classes),
    teachers: asStrings(raw.teachers),
    rooms: asStrings(raw.rooms),
  };
}

/** Read the events sensor into a typed structure. */
export function readEvents(stateObj: any): EventsData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const count = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  const events = (Array.isArray(attrs.events) ? attrs.events : [])
    .map(normalizeEvent)
    .filter((e: SchoolEvent | null): e is SchoolEvent => e !== null);
  return {
    available,
    count,
    events: sortEvents(events),
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/** True when the sensor looks like the events sensor of the integration. */
export function isEventsSensor(stateObj: any): boolean {
  const attrs = stateObj?.attributes;
  return Array.isArray(attrs?.events) && attrs?.upcoming_count !== undefined;
}

/* ------------------------------ Dates ------------------------------ */

export function parseIso(s: string | null | undefined): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d : null;
}

/** Local date of `d` as YYYY-MM-DD. */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Whole days between two YYYY-MM-DD keys (b - a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function startKey(ev: SchoolEvent): string {
  return dateKey(parseIso(ev.start) as Date);
}

export function endKey(ev: SchoolEvent): string {
  return dateKey(parseIso(ev.end) ?? (parseIso(ev.start) as Date));
}

/** True when the event spans more than one calendar day. */
export function isMultiDay(ev: SchoolEvent): boolean {
  return startKey(ev) !== endKey(ev);
}

/** Days from today to the start of the event, negative while it runs. */
export function daysUntil(ev: SchoolEvent, now: Date = new Date()): number {
  return daysBetween(dateKey(now), startKey(ev));
}

/**
 * Relative label: "probíhá", "dnes", "zítra", "za 3 dny", "za 12 dní",
 * "za 2 týdny", "za 2 měsíce". Empty when the event is already over.
 */
export function relativeLabel(ev: SchoolEvent, now: Date = new Date()): string {
  const start = parseIso(ev.start) as Date;
  const end = parseIso(ev.end) ?? start;
  if (end.getTime() < now.getTime()) return "";
  const days = daysUntil(ev, now);
  if (days < 0) return "probíhá";
  if (days === 0) return !ev.whole_day && start.getTime() <= now.getTime() ? "probíhá" : "dnes";
  if (days === 1) return "zítra";
  if (days <= 4) return `za ${days} dny`;
  if (days < 14) return `za ${days} dní`;
  if (days < 60) {
    const weeks = Math.floor(days / 7);
    return weeks <= 4 ? `za ${weeks} týdny` : `za ${weeks} týdnů`;
  }
  const months = Math.floor(days / 30);
  return months <= 4 ? `za ${months} měsíce` : `za ${months} měsíců`;
}

function safeDate(d: Date, locale: string | undefined, opts: Intl.DateTimeFormatOptions): string {
  try {
    return d.toLocaleDateString(locale || "cs-CZ", opts);
  } catch {
    return `${d.getDate()}. ${d.getMonth() + 1}.`;
  }
}

function safeTime(d: Date, locale: string | undefined): string {
  try {
    return d.toLocaleTimeString(locale || "cs-CZ", { hour: "numeric", minute: "2-digit" });
  } catch {
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

/** "12. 3." */
export function fmtShortDate(d: Date, locale?: string): string {
  return safeDate(d, locale, { day: "numeric", month: "numeric" });
}

/** "čtvrtek 12. 3." */
export function fmtDayLong(d: Date, locale?: string): string {
  return safeDate(d, locale, { weekday: "long", day: "numeric", month: "numeric" });
}

/** "čtvrtek 12. 3. 2026" */
export function fmtDayFull(d: Date, locale?: string): string {
  return safeDate(d, locale, {
    weekday: "long",
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}

/** "březen 2026" */
export function fmtMonth(d: Date, locale?: string): string {
  return safeDate(d, locale, { month: "long", year: "numeric" });
}

/** Calendar leaf parts: day number, short month, short weekday. */
export function dateLeaf(ev: SchoolEvent, locale?: string): DateLeaf {
  const d = parseIso(ev.start) as Date;
  return {
    day: String(d.getDate()),
    month: safeDate(d, locale, { month: "short" }).replace(/\.$/, ""),
    weekday: safeDate(d, locale, { weekday: "short" }).replace(/\.$/, ""),
  };
}

/**
 * The "when" line of an item:
 * - whole day, single day: "" (the card shows a "celý den" badge)
 * - whole day, more days: "10. 3. – 12. 3."
 * - timed, single day: "8:00 – 10:45"
 * - timed, more days: "12. 3. 8:00 – 13. 3. 10:45"
 */
export function fmtWhen(ev: SchoolEvent, locale?: string): string {
  const s = parseIso(ev.start) as Date;
  const e = parseIso(ev.end) ?? s;
  const multi = isMultiDay(ev);
  if (ev.whole_day) {
    return multi ? `${fmtShortDate(s, locale)} – ${fmtShortDate(e, locale)}` : "";
  }
  if (multi) {
    return `${fmtShortDate(s, locale)} ${safeTime(s, locale)} – ${fmtShortDate(e, locale)} ${safeTime(e, locale)}`;
  }
  const ts = safeTime(s, locale);
  const te = safeTime(e, locale);
  return ts === te ? ts : `${ts} – ${te}`;
}

/**
 * Full date line for the "next" tile:
 * - "čtvrtek 12. 3. 2026 · 8:00 – 10:45"
 * - "úterý 10. 3. 2026 · celý den"
 * - "pondělí 23. 3. – pátek 27. 3." (whole day, more days)
 * - "pondělí 15. 6. 7:00 – úterý 16. 6. 18:00" (timed, more days)
 */
export function fmtNextLine(ev: SchoolEvent, locale?: string): string {
  const s = parseIso(ev.start) as Date;
  const e = parseIso(ev.end) ?? s;
  if (isMultiDay(ev)) {
    if (ev.whole_day) return `${fmtDayLong(s, locale)} – ${fmtDayLong(e, locale)}`;
    return `${fmtDayLong(s, locale)} ${safeTime(s, locale)} – ${fmtDayLong(e, locale)} ${safeTime(e, locale)}`;
  }
  const when = ev.whole_day ? "celý den" : fmtWhen(ev, locale);
  return `${fmtDayFull(s, locale)} · ${when}`;
}

/* ------------------------------ Sorting / filtering ------------------------------ */

export function sortEvents(items: SchoolEvent[]): SchoolEvent[] {
  return items.slice().sort((a, b) => {
    const ta = (parseIso(a.start) as Date).getTime();
    const tb = (parseIso(b.start) as Date).getTime();
    if (ta !== tb) return ta - tb;
    // whole day first, then by title
    if (a.whole_day !== b.whole_day) return a.whole_day ? -1 : 1;
    return a.title.localeCompare(b.title, "cs");
  });
}

/**
 * Keep events that have not ended yet. With `days` > 0 only events starting
 * within the next `days` calendar days are kept (today included); an event
 * that already runs is always kept.
 */
export function filterEvents(
  items: SchoolEvent[],
  days: number,
  now: Date = new Date(),
): SchoolEvent[] {
  const max = Math.max(0, Math.floor(Number(days) || 0));
  const nowMs = now.getTime();
  return items.filter((ev) => {
    const end = parseIso(ev.end) ?? (parseIso(ev.start) as Date);
    if (end.getTime() < nowMs) return false;
    if (max === 0) return true;
    return daysUntil(ev, now) < max;
  });
}

/* ------------------------------ Grouping ------------------------------ */

export function groupEvents(
  items: SchoolEvent[],
  by: GroupBy,
  locale?: string,
  now: Date = new Date(),
): EventGroup[] {
  if (by === "none") {
    return items.length ? [{ key: "all", label: "", items }] : [];
  }
  const groups = new Map<string, EventGroup>();
  for (const ev of items) {
    const s = parseIso(ev.start) as Date;
    let key: string;
    let label: string;
    if (by === "month") {
      key = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, "0")}`;
      label = cap(fmtMonth(s, locale));
    } else {
      key = startKey(ev);
      const offset = daysBetween(dateKey(now), key);
      if (offset < 0) label = "Probíhá";
      else if (offset === 0) label = "Dnes";
      else if (offset === 1) label = "Zítra";
      else label = cap(fmtDayLong(s, locale));
      if (offset < 0) key = "running";
    }
    const g = groups.get(key) ?? { key, label, items: [] };
    g.items.push(ev);
    groups.set(key, g);
  }
  // Items are sorted by start, so insertion order is the display order.
  return Array.from(groups.values());
}

/** Stable key for an event date inside the list. */
export function eventKey(ev: SchoolEvent, index: number): string {
  return `${ev.id || index}|${ev.start}`;
}

/** Empty-state text when the day filter hides everything. */
export function emptyFilteredText(days: number): string {
  const n = Math.max(0, Math.floor(Number(days) || 0));
  if (n <= 0) return "Žádné nadcházející akce.";
  if (n === 1) return "Dnes žádná akce.";
  if (n === 2) return "Dnes ani zítra žádná akce.";
  return `V nejbližších ${n} dnech žádné akce.`;
}

export function cap(s: string): string {
  return s ? s.charAt(0).toLocaleUpperCase("cs") + s.slice(1) : s;
}

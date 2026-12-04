/**
 * Data helpers for the Bakaláři – Úkoly card.
 *
 * The card reads the homeworks sensor of the bakalari-ha integration (1.9.0+).
 * The sensor state is the server's count of homeworks still to be done, the
 * `homeworks` attribute carries the cached list. Ticking an item goes through
 * the `todo.*` entity of the same child via `todo.update_item`, so the card
 * never talks to Bakaláři directly.
 */

export interface HomeworkEntity {
  id?: string;
  abbrev?: string;
  name?: string;
}

export interface HomeworkAttachment {
  id?: string;
  name?: string;
  type?: string;
  size?: number;
}

/** One item of the sensor's `homeworks` attribute (library `Homework.as_dict()`). */
export interface Homework {
  id: string;
  date_start?: string | null;
  date_end?: string | null;
  content?: string;
  notice?: string;
  /** Student's own tick. */
  finished?: boolean;
  /** Set by the teacher. */
  done?: boolean;
  /** Set by the teacher, no further changes expected. */
  closed?: boolean;
  electronic?: boolean;
  hour?: number | null;
  school_class?: HomeworkEntity | null;
  group?: HomeworkEntity | null;
  subject?: HomeworkEntity | null;
  teacher?: HomeworkEntity | null;
  attachments?: HomeworkAttachment[];
  is_new?: boolean;
}

export interface StateFilter {
  /** Show homeworks the student ticked as finished. */
  finished: boolean;
  /** Show homeworks the teacher marked as done. */
  done: boolean;
  /** Show homeworks the teacher closed. */
  closed: boolean;
}

export type GroupBy = "due" | "subject" | "none";

/** Relative position of the due date against today. */
export type DueKind = "overdue" | "today" | "tomorrow" | "soon" | "later" | "none";

export interface DueInfo {
  kind: DueKind;
  /** YYYY-MM-DD or null when the homework has no due date. */
  date: string | null;
  /** Days from today, negative when overdue, null without a due date. */
  days: number | null;
}

export interface HomeworkGroup {
  key: string;
  label: string;
  /** Set for groups by due date, drives the colour of the header. */
  due?: DueInfo;
  items: Homework[];
}

export interface HomeworksData {
  available: boolean;
  /** Server count of homeworks to be done, null before the first fetch. */
  activeCount: number | null;
  items: Homework[];
  lastUpdated: string | null;
}

/* ------------------------------ Reading data ------------------------------ */

function asBool(v: unknown): boolean {
  return v === true || v === 1 || v === "true";
}

/** Normalize one homework from the attribute, dropping anything without an id. */
export function normalizeHomework(raw: any): Homework | null {
  if (!raw || typeof raw !== "object") return null;
  const id = raw.id != null ? String(raw.id) : "";
  if (!id) return null;
  return {
    id,
    date_start: raw.date_start ?? null,
    date_end: raw.date_end ?? null,
    content: String(raw.content ?? ""),
    notice: String(raw.notice ?? ""),
    finished: asBool(raw.finished),
    done: asBool(raw.done),
    closed: asBool(raw.closed),
    electronic: asBool(raw.electronic),
    hour: typeof raw.hour === "number" ? raw.hour : null,
    school_class: raw.school_class ?? null,
    group: raw.group ?? null,
    subject: raw.subject ?? null,
    teacher: raw.teacher ?? null,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    is_new: asBool(raw.is_new),
  };
}

/** Read the homeworks sensor into a typed structure. */
export function readHomeworks(stateObj: any): HomeworksData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const activeCount = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  const items = (Array.isArray(attrs.homeworks) ? attrs.homeworks : [])
    .map(normalizeHomework)
    .filter((h: Homework | null): h is Homework => h !== null);
  return {
    available,
    activeCount,
    items,
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/** True when the sensor looks like the homeworks sensor of the integration. */
export function isHomeworksSensor(stateObj: any): boolean {
  return Array.isArray(stateObj?.attributes?.homeworks);
}

/* ------------------------------ Filtering ------------------------------ */

/**
 * Hide a homework when any of its set flags is switched off in the filter.
 * A homework without any flag is active and always visible.
 */
export function passesFilter(hw: Homework, filter: StateFilter): boolean {
  if (hw.closed && !filter.closed) return false;
  if (hw.done && !filter.done) return false;
  if (hw.finished && !filter.finished) return false;
  return true;
}

/**
 * True when the homework still waits for the student: not ticked by the
 * student, not marked done and not closed by the teacher. Matches what the
 * server counts in `count-actual`.
 */
export function isPendingWork(hw: Homework): boolean {
  return !hw.finished && !hw.done && !hw.closed;
}

/** Sort by due date ascending, items without a due date last, then by subject. */
export function sortHomeworks(items: Homework[]): Homework[] {
  return items.slice().sort((a, b) => {
    const da = dateOnly(a.date_end);
    const db = dateOnly(b.date_end);
    if (da !== db) {
      if (!da) return 1;
      if (!db) return -1;
      return da < db ? -1 : 1;
    }
    const sa = subjectLabel(a);
    const sb = subjectLabel(b);
    if (sa !== sb) return sa.localeCompare(sb, "cs");
    return a.id.localeCompare(b.id);
  });
}

/* ------------------------------ Dates ------------------------------ */

/** YYYY-MM-DD part of an ISO string, or null. */
export function dateOnly(iso?: string | null): string | null {
  if (!iso || typeof iso !== "string" || iso.length < 10) return null;
  const d = iso.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

/** Today's local date as YYYY-MM-DD. */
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
  const ta = Date.UTC(ay, am - 1, ad);
  const tb = Date.UTC(by, bm - 1, bd);
  return Math.round((tb - ta) / 86_400_000);
}

export function dueInfo(hw: Homework, today: string = todayKey()): DueInfo {
  const date = dateOnly(hw.date_end);
  if (!date) return { kind: "none", date: null, days: null };
  const days = daysBetween(today, date);
  let kind: DueKind;
  if (days < 0) kind = "overdue";
  else if (days === 0) kind = "today";
  else if (days === 1) kind = "tomorrow";
  else if (days <= 7) kind = "soon";
  else kind = "later";
  return { kind, date, days };
}

/** Short relative label: "po termínu", "dnes", "zítra", "za 3 dny", or empty. */
export function relativeDueLabel(info: DueInfo): string {
  if (info.days === null) return "";
  if (info.days < 0) return info.days === -1 ? "včera" : `před ${-info.days} dny`;
  if (info.days === 0) return "dnes";
  if (info.days === 1) return "zítra";
  if (info.days <= 4) return `za ${info.days} dny`;
  return `za ${info.days} dní`;
}

/** Weekday and day.month in the given locale, e.g. "pátek 5. 12.". */
export function fmtDueDate(date: string, locale?: string, withWeekday = true): string {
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

/* ------------------------------ Grouping ------------------------------ */

export function subjectLabel(hw: Homework): string {
  return hw.subject?.name || hw.subject?.abbrev || "";
}

export function groupHomeworks(
  items: Homework[],
  by: GroupBy,
  locale?: string,
  today: string = todayKey(),
): HomeworkGroup[] {
  if (by === "none") {
    return items.length ? [{ key: "all", label: "", items }] : [];
  }

  const groups = new Map<string, HomeworkGroup>();

  if (by === "subject") {
    for (const hw of items) {
      const label = subjectLabel(hw) || "Bez předmětu";
      const key = `s:${label}`;
      const g = groups.get(key) ?? { key, label, items: [] };
      g.items.push(hw);
      groups.set(key, g);
    }
    return Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label, "cs"));
  }

  // by due date: overdue items share one group, the rest is one group per day
  for (const hw of items) {
    const info = dueInfo(hw, today);
    let key: string;
    let label: string;
    if (info.kind === "none") {
      key = "d:none";
      label = "Bez termínu";
    } else if (info.kind === "overdue") {
      key = "d:overdue";
      label = "Po termínu";
    } else {
      key = `d:${info.date}`;
      const rel = relativeDueLabel(info);
      const base = fmtDueDate(info.date as string, locale);
      label =
        info.kind === "today" || info.kind === "tomorrow" ? `${cap(rel)} · ${base}` : cap(base);
    }
    const g = groups.get(key) ?? { key, label, due: info, items: [] };
    g.items.push(hw);
    groups.set(key, g);
  }
  // Items are already sorted by due date, so insertion order is the display order.
  return Array.from(groups.values());
}

function cap(s: string): string {
  return s ? s.charAt(0).toLocaleUpperCase("cs") + s.slice(1) : s;
}

/* ------------------------------ To-do entity ------------------------------ */

/**
 * Find the `todo.*` entity of the same child as the sensor.
 *
 * The integration creates both entities on the child's device, so the entity
 * registry (`hass.entities`) links them through `device_id`. Falls back to the
 * only bakalari to-do entity when the registry is not available.
 */
export function findTodoEntity(hass: any, sensorId: string): string | null {
  const reg: Record<string, any> = hass?.entities ?? {};
  const deviceId = reg[sensorId]?.device_id;
  if (deviceId) {
    const match = Object.keys(reg).find(
      (id) => id.startsWith("todo.") && reg[id]?.device_id === deviceId,
    );
    if (match) return match;
  }
  const bakalariTodos = Object.keys(reg).filter(
    (id) => id.startsWith("todo.") && reg[id]?.platform === "bakalari",
  );
  return bakalariTodos.length === 1 ? bakalariTodos[0] : null;
}

/* ------------------------------ Text ------------------------------ */

export function escapeHtml(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function allowedUrl(href: string): boolean {
  try {
    const u = new URL(href, "https://example.invalid/");
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Escape plain text, keep line breaks and turn bare http(s) URLs into links.
 * Homework content from Bakaláři is plain text with CRLF line breaks.
 */
export function textToHtml(text: string): string {
  const esc = escapeHtml(text).replace(/\r\n|\r|\n/g, "<br>");
  return esc.replace(/\b(https?:\/\/[^\s<]+)/g, (m) => {
    const clean = m.replace(/[.,;:!?)]+$/, "");
    const tail = m.slice(clean.length);
    if (!allowedUrl(clean)) return m;
    return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${tail}`;
  });
}

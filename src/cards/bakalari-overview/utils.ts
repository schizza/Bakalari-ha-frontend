/**
 * Data helpers for the Bakaláři – Přehled card.
 *
 * The card shows one child at a glance and reads only the sensors the
 * bakalari-ha integration already creates. The entities are resolved from the
 * entity registry (`hass.entities`) through the child's device, so the user
 * picks a device and nothing else. Every entity can be overridden in the
 * config for setups without a registry entry (template sensors, tests).
 */

import { type Homework, dueInfo, isPendingWork, readHomeworks } from "../bakalari-homeworks/utils";
import { isEventsSensor } from "../bakalari-events/utils";
import { isMeasuresSensor } from "../bakalari-measures/utils";
import { isSubstitutionsSensor } from "../bakalari-substitutions/utils";

/* ------------------------------ Entities ------------------------------ */

export type EntityRole =
  | "homeworks"
  | "messages"
  | "marks"
  | "last_mark"
  | "absence"
  | "timetable"
  | "substitutions"
  | "events"
  | "measures"
  | "at_school";

export const ROLES: readonly EntityRole[] = [
  "homeworks",
  "messages",
  "marks",
  "last_mark",
  "absence",
  "timetable",
  "substitutions",
  "events",
  "measures",
  "at_school",
] as const;

/**
 * Roles the integration creates for every child (bakalari-ha 1.9.0+). The
 * others depend on the modules the school has enabled, so their absence is
 * not reported as "missing".
 */
export const CORE_ROLES: readonly EntityRole[] = [
  "homeworks",
  "messages",
  "marks",
  "last_mark",
  "absence",
  "timetable",
] as const;

export type EntityMap = Partial<Record<EntityRole, string>>;

/** Classify an integration sensor by the attributes it carries. */
export function roleOf(stateObj: any): EntityRole | null {
  const a = stateObj?.attributes;
  if (!a || typeof a !== "object") return null;
  if (Array.isArray(a.homeworks)) return "homeworks";
  if (Array.isArray(a.messages)) return "messages";
  if (a.sensor_map && typeof a.sensor_map === "object") return "marks";
  if (a.last !== undefined && a.recent === undefined && a.sensor_map === undefined)
    return "last_mark";
  if (a.per_day !== undefined) return "absence";
  if (a.timetable !== undefined) return "timetable";
  if (isSubstitutionsSensor(stateObj)) return "substitutions";
  if (isEventsSensor(stateObj)) return "events";
  if (isMeasuresSensor(stateObj)) return "measures";
  if (
    a.device_class === "presence" &&
    String(stateObj?.entity_id ?? "").startsWith("binary_sensor.")
  )
    return "at_school";
  return null;
}

/**
 * Resolve the child's entities: explicit overrides win, the rest is found on
 * the device through the entity registry and classified by attributes.
 */
export function resolveEntities(
  hass: any,
  device: string | undefined,
  overrides: EntityMap,
): EntityMap {
  const out: EntityMap = {};
  for (const r of ROLES) if (overrides[r]) out[r] = overrides[r];
  if (!device) return out;
  const reg: Record<string, any> = hass?.entities ?? {};
  const states: Record<string, any> = hass?.states ?? {};
  const candidates: Partial<Record<EntityRole, string[]>> = {};
  for (const id of Object.keys(reg)) {
    if (!(id.startsWith("sensor.") || id.startsWith("binary_sensor."))) continue;
    if (reg[id]?.device_id !== device) continue;
    const role = roleOf(states[id]);
    if (role) (candidates[role] ??= []).push(id);
  }
  for (const r of ROLES) {
    if (out[r]) continue;
    const list = (candidates[r] ?? [])
      .slice()
      .sort((a, b) => penalty(states[a], a) - penalty(states[b], b));
    if (list[0]) out[r] = list[0];
  }
  return out;
}

/**
 * The noticeboard sensor has the same attributes as the messages sensor and
 * only differs by name, so it must lose when both are present.
 */
function penalty(stateObj: any, id: string): number {
  const name = `${stateObj?.attributes?.friendly_name ?? ""} ${id}`;
  return /n[áa]st[ěe]nk|noticeboard/i.test(name) ? 1 : 0;
}

/** Device ids of the integration, from the entity registry. */
export function bakalariDevices(hass: any): string[] {
  const reg: Record<string, any> = hass?.entities ?? {};
  const seen = new Set<string>();
  for (const id of Object.keys(reg)) {
    const e = reg[id];
    if (e?.platform === "bakalari" && e?.device_id) seen.add(e.device_id);
  }
  return Array.from(seen);
}

/** Child's name from the device ("Bakaláři – Jméno" with the prefix stripped). */
export function childNameFromDevice(hass: any, device: string | undefined): string {
  if (!device) return "";
  const d = hass?.devices?.[device];
  const raw = String(d?.name_by_user || d?.name || "").trim();
  return raw.replace(/^Bakaláři\s*[–-]\s*/u, "").trim();
}

/* ------------------------------ Homeworks ------------------------------ */

export interface HomeworksSummary {
  available: boolean;
  /** Server count of homeworks to be done, null before the first fetch. */
  active: number | null;
  overdue: number;
  today: number;
  tomorrow: number;
  /** Pending homeworks due today or tomorrow, soonest first. */
  upcoming: Homework[];
}

export function summarizeHomeworks(stateObj: any): HomeworksSummary {
  const d = readHomeworks(stateObj);
  const pending = d.items.filter(isPendingWork);
  const kinds = pending.map((hw) => ({ hw, info: dueInfo(hw) }));
  const upcoming = kinds
    .filter(
      (k) => k.info.kind === "today" || k.info.kind === "tomorrow" || k.info.kind === "overdue",
    )
    .sort((a, b) => (a.info.days ?? 0) - (b.info.days ?? 0))
    .map((k) => k.hw);
  return {
    available: d.available,
    active: d.activeCount,
    overdue: kinds.filter((k) => k.info.kind === "overdue").length,
    today: kinds.filter((k) => k.info.kind === "today").length,
    tomorrow: kinds.filter((k) => k.info.kind === "tomorrow").length,
    upcoming,
  };
}

/* ------------------------------ Messages ------------------------------ */

export interface MessagesSummary {
  available: boolean;
  total: number;
  unread: number;
  /** Title and sender of the newest unread message, if any. */
  latestUnread: { title: string; sender: string } | null;
}

export function summarizeMessages(stateObj: any): MessagesSummary {
  const available = String(stateObj?.state ?? "") !== "unavailable";
  const list: any[] = Array.isArray(stateObj?.attributes?.messages)
    ? stateObj.attributes.messages
    : [];
  const unread = list.filter((m) => m && m.read === false);
  unread.sort((a, b) => String(b.sent ?? "").localeCompare(String(a.sent ?? "")));
  const first = unread[0];
  return {
    available,
    total: list.length,
    unread: unread.length,
    latestUnread: first
      ? { title: String(first.title || "Bez předmětu"), sender: String(first.sender || "") }
      : null,
  };
}

/* ------------------------------ Marks ------------------------------ */

export interface LastMark {
  text: string;
  subject: string;
  theme: string;
  caption: string;
  date: string | null;
  isNew: boolean;
}

export function readLastMark(stateObj: any): LastMark | null {
  const last = stateObj?.attributes?.last;
  if (!last || typeof last !== "object") return null;
  const text = String(last.mark_text || last.points_text || last.caption || "").trim();
  if (!text) return null;
  return {
    text,
    subject: String(last.subject_name || last.subject_abbr || "").trim(),
    theme: String(last.theme || "").trim(),
    caption: String(last.caption || "").trim(),
    date: last.date ? String(last.date) : null,
    isNew: last.is_new === true,
  };
}

export interface MarksSummary {
  available: boolean;
  totalMarks: number | null;
  wavg: number | null;
  avg: number | null;
}

export function summarizeMarks(stateObj: any): MarksSummary {
  const available = String(stateObj?.state ?? "") !== "unavailable";
  const s = stateObj?.attributes?.summary ?? {};
  const n = (v: unknown) => {
    const x = Number(v);
    return v === null || v === undefined || v === "" || !Number.isFinite(x) ? null : x;
  };
  return { available, totalMarks: n(s.total_marks), wavg: n(s.wavg), avg: n(s.avg) };
}

/* ------------------------------ Timetable ------------------------------ */

export interface Lesson {
  /** Ordinal of the hour as the school numbers it, when known. */
  order: number | null;
  start: string;
  end: string;
  subject: string;
  subjectName: string;
  room: string;
  teacher: string;
  changed: boolean;
  changeText: string;
  /** Lesson removed by a change (cancelled). */
  cancelled: boolean;
}

export interface SchoolDay {
  /** YYYY-MM-DD */
  date: string;
  dayType: string;
  description: string;
  lessons: Lesson[];
}

function normHM(s: unknown): string {
  const [h, m] = String(s ?? "")
    .split(":")
    .map((x) => x.trim());
  return `${String(Number(h) || 0).padStart(2, "0")}:${String(Number(m) || 0).padStart(2, "0")}`;
}

/** Read every day of the cached timetable, keyed by date. */
export function readDays(stateObj: any): Map<string, SchoolDay> {
  const data = stateObj?.attributes?.timetable;
  const weeks: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.weeks)
      ? data.weeks
      : data
        ? [data]
        : [];
  const out = new Map<string, SchoolDay>();
  for (const w of weeks) {
    const hours: Record<string, any> = w?.hours ?? {};
    const subjects: Record<string, any> = w?.subjects ?? {};
    const teachers: Record<string, any> = w?.teachers ?? {};
    const rooms: Record<string, any> = w?.rooms ?? {};
    const hourById: Record<string, any> = {};
    for (const [id, h] of Object.entries(hours)) hourById[String((h as any)?.id ?? id).trim()] = h;
    // ordinal by start time, so "1." is the earliest hour of the school's grid
    const ordered = Object.values(hourById)
      .map((h: any) => normHM(h?.begin_time))
      .sort();
    const orderByStart: Record<string, number> = {};
    ordered.forEach((s, i) => {
      if (orderByStart[s] === undefined) orderByStart[s] = i + 1;
    });

    for (const d of Array.isArray(w?.days) ? w.days : []) {
      const dateStr = String(d?.date || d?.day || d?.datetime || "");
      const date = dateStr.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const lessons: Lesson[] = [];
      for (const a of Array.isArray(d?.atoms) ? d.atoms : []) {
        const h = hourById[String(a?.hour_id ?? "").trim()];
        if (!h) continue;
        const subj = a?.subject_id != null ? subjects[String(a.subject_id).trim()] : null;
        const teacher = a?.teacher_id != null ? teachers[String(a.teacher_id).trim()] : null;
        const room = a?.room_id != null ? rooms[String(a.room_id).trim()] : null;
        const change = a?.change && typeof a.change === "object" ? a.change : null;
        const changeText = change
          ? String(change.description || change.type_name || change.type_abbrev || "").trim()
          : "";
        const typeAbbrev = String(change?.type_abbrev ?? change?.type_name ?? "").toLowerCase();
        const cancelled =
          !!change &&
          !subj &&
          (typeAbbrev.includes("odpad") ||
            typeAbbrev === "canceled" ||
            typeAbbrev === "cancelled" ||
            typeAbbrev === "removed");
        const start = normHM(h.begin_time);
        lessons.push({
          order: orderByStart[start] ?? null,
          start,
          end: normHM(h.end_time),
          // without a subject the chip shows the kind of change, the detail goes to the list
          subject: String(
            subj?.abbrev ||
              subj?.name ||
              (change ? change.type_abbrev || change.type_name || "Změna" : ""),
          ).trim(),
          subjectName: String(subj?.name || "").trim(),
          room: String(room?.abbrev || room?.name || "").trim(),
          teacher: String(teacher?.abbrev || teacher?.name || "").trim(),
          changed: !!change,
          changeText,
          cancelled,
        });
      }
      lessons.sort((x, y) => x.start.localeCompare(y.start));
      const existing = out.get(date);
      const day: SchoolDay = {
        date,
        dayType: normDayType(d?.day_type || d?.dayType),
        description: String(d?.description || "").trim(),
        lessons: existing ? dedupe([...existing.lessons, ...lessons]) : lessons,
      };
      out.set(date, day);
    }
  }
  return out;
}

function dedupe(lessons: Lesson[]): Lesson[] {
  const seen = new Set<string>();
  const out: Lesson[] = [];
  for (const l of lessons) {
    const k = `${l.start}|${l.subject}|${l.room}|${l.teacher}|${l.changeText}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(l);
  }
  return out.sort((x, y) => x.start.localeCompare(y.start));
}

/**
 * Bakaláři sends "holidays" (plural) for school breaks and "celebration" for
 * public holidays; the timetable card accepts both spellings, so do we.
 */
function normDayType(raw: unknown): string {
  const t = String(raw || "").toLowerCase();
  if (t === "holidays") return "holiday";
  return t;
}

/**
 * The nearest day after `from` that has at least one lesson that is not
 * cancelled, within the cached window. Holidays and celebrations are skipped,
 * they only matter when they are today.
 */
export function nextSchoolDay(days: Map<string, SchoolDay>, from: string): SchoolDay | null {
  const keys = Array.from(days.keys())
    .filter((k) => k > from)
    .sort();
  for (const k of keys) {
    const d = days.get(k) as SchoolDay;
    if (d.lessons.some((l) => !l.cancelled)) return d;
  }
  return null;
}

/* ------------------------------ Misc ------------------------------ */

/** Czech plural for lessons: 1 hodina, 2 hodiny, 5 hodin. */
export function lessonsWord(n: number): string {
  if (n === 1) return "hodina";
  if (n >= 2 && n <= 4) return "hodiny";
  return "hodin";
}

/** Czech plural for homeworks: 1 úkol, 2 úkoly, 5 úkolů. */
export function homeworksWord(n: number): string {
  if (n === 1) return "úkol";
  if (n >= 2 && n <= 4) return "úkoly";
  return "úkolů";
}

/** Czech "… a N další/dalších". */
export function moreWord(n: number): string {
  return n >= 5 ? "dalších" : "další";
}

/** Czech plural for messages: 1 zpráva, 2 zprávy, 5 zpráv. */
export function messagesWord(n: number): string {
  if (n === 1) return "zpráva";
  if (n >= 2 && n <= 4) return "zprávy";
  return "zpráv";
}

/** Newest `last_updated` across the given state objects. */
export function newestUpdate(stateObjs: any[]): string | null {
  let best: string | null = null;
  for (const s of stateObjs) {
    const v = s?.last_updated;
    if (typeof v === "string" && (!best || v > best)) best = v;
  }
  return best;
}

/* ------------------------------ Presence ------------------------------ */

export interface PresenceSummary {
  available: boolean;
  /** true = at school, false = not at school, null = unknown. */
  atSchool: boolean | null;
}

export function summarizePresence(stateObj: any): PresenceSummary {
  const state = String(stateObj?.state ?? "");
  if (state === "unavailable") return { available: false, atSchool: null };
  if (state === "on") return { available: true, atSchool: true };
  if (state === "off") return { available: true, atSchool: false };
  return { available: true, atSchool: null };
}

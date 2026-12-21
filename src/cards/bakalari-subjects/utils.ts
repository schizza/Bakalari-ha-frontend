/**
 * Data helpers for the Bakaláři – Předměty a učitelé card.
 *
 * The card reads the subjects sensor "Předměty - <dítě>" of the bakalari-ha
 * integration (1.10.0+): `subjects` with their teacher and `teachers` with the
 * abbreviations of the subjects they teach. Nothing here touches Lit or the DOM.
 */

export interface Teacher {
  id: string;
  name: string;
  abbrev: string;
  email: string;
  web: string;
  phones: string[];
  /** Abbreviations of the subjects the teacher teaches (teachers list only). */
  subjects: string[];
}

export interface Subject {
  id: string;
  abbrev: string;
  name: string;
  teacher: Teacher | null;
}

export interface SubjectsData {
  available: boolean;
  childKey: string;
  /** Count from the sensor state, null before the first fetch. */
  count: number | null;
  subjects: Subject[];
  teachers: Teacher[];
  lastSyncOk: boolean;
  lastUpdated: string | null;
}

export type View = "subjects" | "teachers";

export type ContactKind = "email" | "phone" | "web";

export interface ContactLink {
  kind: ContactKind;
  href: string;
  /** Visible / title text. */
  label: string;
  icon: string;
}

/* ------------------------------ Reading data ------------------------------ */

function str(v: unknown): string {
  return String(v ?? "").trim();
}

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.map(str).filter(Boolean) : [];
}

export function normalizeTeacher(raw: any): Teacher | null {
  if (!raw || typeof raw !== "object") return null;
  const name = str(raw.name);
  const id = str(raw.id);
  if (!name && !id) return null;
  return {
    id,
    name,
    abbrev: str(raw.abbrev),
    email: str(raw.email),
    web: str(raw.web),
    phones: strList(raw.phones),
    subjects: strList(raw.subjects),
  };
}

export function normalizeSubject(raw: any): Subject | null {
  if (!raw || typeof raw !== "object") return null;
  const id = str(raw.id);
  const name = str(raw.name);
  const abbrev = str(raw.abbrev);
  if (!id && !name && !abbrev) return null;
  return { id, abbrev, name, teacher: normalizeTeacher(raw.teacher) };
}

/** True when the sensor looks like the subjects sensor of the integration. */
export function isSubjectsSensor(stateObj: any): boolean {
  const a = stateObj?.attributes;
  return !!a && Array.isArray(a.subjects) && Array.isArray(a.teachers);
}

/** Read the subjects sensor into a typed structure. */
export function readSubjects(stateObj: any): SubjectsData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const n = Number(state);
  const count = available && state !== "unknown" && Number.isFinite(n) ? n : null;
  const subjects = (Array.isArray(attrs.subjects) ? attrs.subjects : [])
    .map(normalizeSubject)
    .filter((s: Subject | null): s is Subject => s !== null);
  const teachers = (Array.isArray(attrs.teachers) ? attrs.teachers : [])
    .map(normalizeTeacher)
    .filter((t: Teacher | null): t is Teacher => t !== null);
  return {
    available,
    childKey: str(attrs.child_key),
    count,
    subjects,
    teachers,
    lastSyncOk: attrs.last_sync_ok !== false,
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

export function subjectTitle(s: Subject): string {
  return s.name || s.abbrev || s.id;
}

/* ------------------------------ Search ------------------------------ */

/** Lower case without diacritics, for matching "cestina" against "Čeština". */
export function fold(s: string): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matches(haystack: string[], needle: string): boolean {
  return haystack.some((h) => fold(h).includes(needle));
}

/** Subjects whose name, abbreviation or teacher matches the query (diacritics-insensitive). */
export function filterSubjects(list: Subject[], query: string): Subject[] {
  const q = fold(query);
  if (!q) return list;
  return list.filter((s) =>
    matches([s.name, s.abbrev, s.teacher?.name ?? "", s.teacher?.abbrev ?? ""], q),
  );
}

/** Teachers whose name, abbreviation or any subject matches the query. */
export function filterTeachers(list: Teacher[], query: string): Teacher[] {
  const q = fold(query);
  if (!q) return list;
  return list.filter((t) => matches([t.name, t.abbrev, ...t.subjects], q));
}

/* ------------------------------ Contacts ------------------------------ */

/** `tel:` target: digits and a leading plus, nothing else. */
export function telHref(phone: string): string {
  const cleaned = String(phone ?? "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

/** `http(s)` target for a teacher web, adds the scheme when the school omits it. */
export function webHref(web: string): string {
  const w = String(web ?? "").trim();
  if (!w) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(w) ? w : `https://${w}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

export function mailHref(email: string): string {
  const e = String(email ?? "").trim();
  return e && e.includes("@") ? `mailto:${e}` : "";
}

/** Clickable contacts of a teacher in a fixed order: e-mail, phones, web. */
export function contactLinks(t: Teacher | null | undefined): ContactLink[] {
  if (!t) return [];
  const out: ContactLink[] = [];
  const mail = mailHref(t.email);
  if (mail) out.push({ kind: "email", href: mail, label: t.email, icon: "mdi:email-outline" });
  for (const p of t.phones) {
    const href = telHref(p);
    if (href) out.push({ kind: "phone", href, label: p, icon: "mdi:phone-outline" });
  }
  const web = webHref(t.web);
  if (web) out.push({ kind: "web", href: web, label: t.web, icon: "mdi:web" });
  return out;
}

/* ------------------------------ Words ------------------------------ */

/** Czech plural: 1 předmět, 2 předměty, 5 předmětů. */
export function subjectsWord(n: number): string {
  if (n === 1) return "předmět";
  if (n >= 2 && n <= 4) return "předměty";
  return "předmětů";
}

/** Czech plural: 1 učitel, 2 učitelé, 5 učitelů. */
export function teachersWord(n: number): string {
  if (n === 1) return "učitel";
  if (n >= 2 && n <= 4) return "učitelé";
  return "učitelů";
}

/**
 * Data helpers for the Bakaláři – Třídní fond card.
 *
 * The card reads the payments sensor "Třídní fond - <dítě>" of the bakalari-ha
 * integration (1.10.0+): the balance as state, the newest 60 items, the month
 * summaries and the bank details for a deposit. Nothing here touches Lit or
 * the DOM.
 */

export interface FundItem {
  /** YYYY-MM-DD */
  date: string;
  description: string;
  amount: number;
  isIncome: boolean;
}

export interface FundMonth {
  /** YYYY-MM */
  label: string;
  /** First day of the month, YYYY-MM-DD. */
  date: string;
  monthlyBalance: number | null;
  income: number | null;
  expense: number | null;
  count: number | null;
}

export interface PaymentInfo {
  bankAccount: string;
  variableSymbol: string;
  specificSymbol: string;
  amount: number | null;
  message: string;
  instructions: string;
}

export interface ClassFundData {
  available: boolean;
  childKey: string;
  student: string;
  balance: number | null;
  spent: number | null;
  totalIncome: number | null;
  totalExpense: number | null;
  /** Newest first, as the sensor delivers them. */
  items: FundItem[];
  months: FundMonth[];
  paymentInfo: PaymentInfo | null;
  lastSyncOk: boolean;
  lastUpdated: string | null;
}

export interface MonthGroup {
  /** YYYY-MM */
  key: string;
  /** "září 2024" */
  label: string;
  /** Month balance from the sensor's `months`, sum of the shown items otherwise. */
  balance: number | null;
  items: FundItem[];
}

export type FundTone = "ok" | "low" | "negative";

/** Row of the payment block, in display order. */
export interface PaymentRow {
  key: keyof PaymentInfo;
  label: string;
  value: string;
}

/** The proper minus sign used in amounts. */
export const MINUS = "\u2212";

/* ------------------------------ Reading data ------------------------------ */

function str(v: unknown): string {
  return String(v ?? "").trim();
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** YYYY-MM-DD part of a date string, or empty. */
export function dateKey(v: unknown): string {
  const s = str(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
}

export function normalizeItem(raw: any): FundItem | null {
  if (!raw || typeof raw !== "object") return null;
  const amount = num(raw.amount);
  if (amount === null) return null;
  return {
    date: dateKey(raw.date),
    description: str(raw.description),
    amount,
    isIncome: typeof raw.is_income === "boolean" ? raw.is_income : amount > 0,
  };
}

export function normalizeMonth(raw: any): FundMonth | null {
  if (!raw || typeof raw !== "object") return null;
  const label = str(raw.label);
  const date = dateKey(raw.date);
  if (!label && !date) return null;
  return {
    label: label || date.slice(0, 7),
    date: date || `${label}-01`,
    monthlyBalance: num(raw.monthly_balance),
    income: num(raw.income),
    expense: num(raw.expense),
    count: num(raw.count),
  };
}

export function normalizePaymentInfo(raw: any): PaymentInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const info: PaymentInfo = {
    bankAccount: str(raw.bank_account),
    variableSymbol: str(raw.variable_symbol),
    specificSymbol: str(raw.specific_symbol),
    amount: num(raw.amount),
    message: str(raw.message),
    instructions: str(raw.instructions),
  };
  const hasAny =
    info.bankAccount ||
    info.variableSymbol ||
    info.specificSymbol ||
    info.message ||
    info.instructions;
  return hasAny ? info : null;
}

/** True when the sensor looks like the class fund sensor of the integration. */
export function isClassFundSensor(stateObj: any): boolean {
  const a = stateObj?.attributes;
  return !!a && Array.isArray(a.items) && a.balance !== undefined;
}

/** Read the class fund sensor into a typed structure. */
export function readClassFund(stateObj: any): ClassFundData {
  const state = String(stateObj?.state ?? "");
  const attrs = stateObj?.attributes ?? {};
  const available = state !== "unavailable";
  const balance = num(attrs.balance) ?? (state !== "unknown" ? num(state) : null);
  const items = (Array.isArray(attrs.items) ? attrs.items : [])
    .map(normalizeItem)
    .filter((i: FundItem | null): i is FundItem => i !== null);
  const months = (Array.isArray(attrs.months) ? attrs.months : [])
    .map(normalizeMonth)
    .filter((m: FundMonth | null): m is FundMonth => m !== null);
  return {
    available,
    childKey: str(attrs.child_key),
    student: str(attrs.student),
    balance,
    spent: num(attrs.spent),
    totalIncome: num(attrs.total_income),
    totalExpense: num(attrs.total_expense),
    items,
    months,
    paymentInfo: normalizePaymentInfo(attrs.payment_info),
    lastSyncOk: attrs.last_sync_ok !== false,
    lastUpdated: stateObj?.last_updated ?? null,
  };
}

/* ------------------------------ Tone ------------------------------ */

/** Hero tone: negative balance is an error, below the configured floor a warning. */
export function fundTone(balance: number | null, lowBalance: number): FundTone {
  if (balance === null) return "ok";
  if (balance < 0) return "negative";
  const low = Number(lowBalance);
  if (Number.isFinite(low) && low > 0 && balance < low) return "low";
  return "ok";
}

/* ------------------------------ Formatting ------------------------------ */

/**
 * Whole crowns in the locale, e.g. "1 000 Kč". Negative amounts get the
 * proper minus sign regardless of what the locale data uses.
 */
export function formatCzk(n: number | null, locale?: string): string {
  if (n === null || !Number.isFinite(n)) return "";
  const abs = Math.abs(n);
  let text: string;
  try {
    text = new Intl.NumberFormat(locale || "cs-CZ", {
      style: "currency",
      currency: "CZK",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(abs);
  } catch {
    text = `${Math.round(abs)} Kč`;
  }
  return n < 0 ? `${MINUS}${text}` : text;
}

/** Amount with an explicit sign: "+550 Kč", "−440 Kč", "0 Kč". */
export function formatSignedCzk(n: number | null, locale?: string): string {
  if (n === null || !Number.isFinite(n)) return "";
  const text = formatCzk(n, locale);
  return n > 0 ? `+${text}` : text;
}

/** Day and month without the year, e.g. "4. 9.". */
export function fmtDay(date: string, locale?: string): string {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  try {
    return new Date(y, m - 1, d).toLocaleDateString(locale || "cs-CZ", {
      day: "numeric",
      month: "numeric",
    });
  } catch {
    return `${d}. ${m}.`;
  }
}

/** Month name with the year, e.g. "září 2024". */
export function fmtMonth(key: string, locale?: string): string {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  try {
    return new Date(y, m - 1, 1).toLocaleDateString(locale || "cs-CZ", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return key;
  }
}

/* ------------------------------ Grouping ------------------------------ */

/**
 * Group items by month, newest first, keeping the item order. The month
 * balance comes from the sensor's `months` when available, so a list cut by
 * `limit` still shows the whole month's balance.
 */
export function groupByMonth(
  items: FundItem[],
  months: FundMonth[],
  locale?: string,
): MonthGroup[] {
  const byLabel = new Map(months.map((m) => [m.label, m]));
  const groups = new Map<string, MonthGroup>();
  for (const it of items) {
    const key = it.date ? it.date.slice(0, 7) : "";
    const g = groups.get(key) ?? {
      key,
      label: key ? fmtMonth(key, locale) : "Bez data",
      balance: byLabel.get(key)?.monthlyBalance ?? null,
      items: [],
    };
    g.items.push(it);
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    if (g.balance === null) {
      g.balance = Math.round(g.items.reduce((sum, it) => sum + it.amount, 0) * 100) / 100;
    }
  }
  return Array.from(groups.values());
}

/* ------------------------------ Payment info ------------------------------ */

/** Rows of the payment block, skipping empty values. */
export function paymentRows(info: PaymentInfo): PaymentRow[] {
  const rows: PaymentRow[] = [];
  if (info.bankAccount)
    rows.push({ key: "bankAccount", label: "Číslo účtu", value: info.bankAccount });
  if (info.variableSymbol) {
    rows.push({ key: "variableSymbol", label: "Variabilní symbol", value: info.variableSymbol });
  }
  if (info.specificSymbol) {
    rows.push({ key: "specificSymbol", label: "Specifický symbol", value: info.specificSymbol });
  }
  if (info.message)
    rows.push({ key: "message", label: "Zpráva pro příjemce", value: info.message });
  if (info.amount !== null && info.amount > 0) {
    rows.push({ key: "amount", label: "Částka", value: String(info.amount) });
  }
  return rows;
}

/* ------------------------------ Words ------------------------------ */

/** Czech plural: 1 pohyb, 2 pohyby, 5 pohybů. */
export function itemsWord(n: number): string {
  if (n === 1) return "pohyb";
  if (n >= 2 && n <= 4) return "pohyby";
  return "pohybů";
}

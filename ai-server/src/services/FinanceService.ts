/**
 * The pilot's books (storage/finance.json): money teachers pay for the AI
 * tools, and money paid to the services the system runs on (DeepInfra,
 * Hostinger, the domain ...). All amounts are in ZMW.
 *
 * Fees: granting a teacher access counts as a payment of the term fee
 * (ZMW 300 unless the superAdmin changes it) for the current school term.
 * Once per teacher per term: withdrawing and granting again in the same term
 * records nothing new. A teacher who prefers to pay monthly is granted for
 * one month instead: that records the month fee (ZMW 100 unless changed) and
 * the last day it covers (one month from the grant). Access does not end when
 * a term or a month ends; the console lists granted teachers who are not
 * covered today (no fee for the current term and no month still running).
 *
 * Nothing is ever deleted. A wrong entry is voided with a reason and stays
 * in the books (shown struck through, left out of the totals), so every
 * kwacha can be accounted for.
 */
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { FeeApp, FeePayment, Fees, FinanceData, FinanceSummary, FinanceView, SchoolTerm, ServicePayment, TeacherRecord } from "../types.js";

export type FeePeriod = "term" | "month";
import { AppError } from "../utils/errors.js";
import { JsonStore } from "../utils/JsonStore.js";

export const DEFAULT_TERM_FEE = 300;
export const DEFAULT_MONTH_FEE = 100;
/**
 * The stand-alone Catalyst AI app (December 2026): K130 a month, K300 a term,
 * so paying for the term (about three months) is the better deal.
 */
export const DEFAULT_STANDALONE_FEES = { termFee: 300, monthFee: 130 } as const;

/** The school term a date falls in: Term 1 Jan–Apr, Term 2 May–Aug, Term 3 Sep–Dec (as in the school app). */
export function termOf(date: Date): { term: SchoolTerm; year: number } {
  const m = date.getMonth();
  return { term: m <= 3 ? "Term 1" : m <= 7 ? "Term 2" : "Term 3", year: date.getFullYear() };
}

/** "2026-11-24" in local time (the school's day, not UTC). */
export function ymd(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** The last day a month paid for on `start` covers: one month on, less a day (24 Nov → 23 Dec; 31 Jan → 27 Feb). */
export function monthCoveredUntil(start: string): string {
  const [y, m, d] = start.split("-").map(Number);
  const next = new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate()), 12);
  next.setDate(next.getDate() - 1);
  return ymd(next);
}

const nextDay = (day: string): string => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return ymd(d);
};

const isMonth = (p: FeePayment) => p.period === "month";
/** The last day covered by the teacher's live month payments ("" if none). */
const lastMonthEnd = (payments: FeePayment[], uid: string) =>
  payments.filter((p) => p.teacherUid === uid && isMonth(p)).map((p) => p.paidUntil ?? "").sort().pop() ?? "";

const termKey = (t: { term: SchoolTerm; year: number }) => `${t.year} ${t.term}`;
const live = <T extends { voided?: unknown }>(rows: T[]) => rows.filter((r) => !r.voided);

const empty = (): FinanceData => ({ termFee: DEFAULT_TERM_FEE, monthFee: DEFAULT_MONTH_FEE, payments: [], expenses: [] });

export function summarize(data: FinanceData, teachers: TeacherRecord[], now: Date): FinanceSummary {
  const current = termOf(now);
  const payments = live(data.payments);
  const expenses = live(data.expenses);
  const received = payments.reduce((s, p) => s + p.amount, 0);
  const paidOut = expenses.reduce((s, e) => s + e.amount, 0);

  // Per term, newest first. Expenses are placed in the term of the day they were paid.
  const terms = new Map<string, { term: SchoolTerm; year: number; received: number; paidOut: number; teachers: number }>();
  const payers = new Map<string, Set<string>>();
  const row = (t: { term: SchoolTerm; year: number }) => {
    const key = termKey(t);
    if (!terms.has(key)) terms.set(key, { ...t, received: 0, paidOut: 0, teachers: 0 });
    return terms.get(key)!;
  };
  row(current);
  for (const p of payments) {
    const r = row(p);
    r.received += p.amount;
    const key = termKey(p);
    if (!payers.has(key)) payers.set(key, new Set());
    payers.get(key)!.add(p.teacherUid); // a teacher who pays month by month counts once
    r.teachers = payers.get(key)!.size;
  }
  for (const e of expenses) row(termOf(new Date(`${e.paidOn}T12:00:00`))).paidOut += e.amount;

  const today = ymd(now);
  const termPaid = new Set(payments.filter((p) => !isMonth(p) && p.term === current.term && p.year === current.year).map((p) => p.teacherUid));
  const monthRunning = (uid: string) => lastMonthEnd(payments, uid) >= today && lastMonthEnd(payments, uid) !== "";
  // test-mode teachers (TEMPORARY) have access without paying: not listed as owing
  const granted = teachers.filter((t) => t.access === "granted" && !t.testMode);
  const unpaid = granted
    .filter((t) => !termPaid.has(t.uid) && !monthRunning(t.uid))
    .map((t) => ({ uid: t.uid, name: t.name, email: t.email, ...(lastMonthEnd(payments, t.uid) ? { lastMonthEnded: lastMonthEnd(payments, t.uid) } : {}) }));
  const monthly = granted
    .filter((t) => !termPaid.has(t.uid) && monthRunning(t.uid))
    .map((t) => ({ uid: t.uid, name: t.name, email: t.email, paidUntil: lastMonthEnd(payments, t.uid) }))
    .sort((a, b) => a.paidUntil.localeCompare(b.paidUntil));

  return {
    currentTerm: current,
    received,
    paidOut,
    balance: received - paidOut,
    byTerm: [...terms.values()].sort((a, b) => b.year - a.year || b.term.localeCompare(a.term)),
    unpaid,
    monthly,
  };
}

export class FinanceService {
  private store: JsonStore<FinanceData>;

  /**
   * `schoolProject`: the school app's Firebase project. A teacher from any other
   * project signed up in the stand-alone Catalyst AI app and pays its fees.
   */
  constructor(dataDir: string, private clock: () => Date = () => new Date(), private schoolProject = "") {
    this.store = new JsonStore(path.join(dataDir, "finance.json"), empty);
  }

  private async data(): Promise<FinanceData> {
    const d = await this.store.read();
    d.termFee ??= DEFAULT_TERM_FEE;
    d.monthFee ??= DEFAULT_MONTH_FEE;
    d.payments ??= [];
    d.expenses ??= [];
    return d;
  }

  /** Which fees a teacher pays: the stand-alone app's, or the school app's. */
  appOf(project: string | undefined): FeeApp {
    return project && this.schoolProject && project !== this.schoolProject ? "standalone" : "school";
  }

  private feesIn(d: FinanceData, app: FeeApp): Fees {
    if (app === "standalone") return { ...DEFAULT_STANDALONE_FEES, ...d.standalone };
    return { termFee: d.termFee, monthFee: d.monthFee ?? DEFAULT_MONTH_FEE };
  }

  /** The fees teachers pay (ZMW): shown on the Catalyst AI website and in the teacher apps. */
  async fees(app: FeeApp = "school"): Promise<Fees> {
    return this.feesIn(await this.data(), app);
  }

  /**
   * What one teacher's payments cover today, for their own Settings page:
   * this term, a month that is still running, or nothing (same rules as the
   * "Not paid" list in summarize()).
   */
  async coverFor(uid: string): Promise<
    | { kind: "term"; term: SchoolTerm; year: number }
    | { kind: "month"; paidUntil: string }
    | { kind: "none"; lastMonthEnded?: string }
  > {
    const d = await this.data();
    const now = this.clock();
    const current = termOf(now);
    const mine = live(d.payments).filter((p) => p.teacherUid === uid);
    if (mine.some((p) => !isMonth(p) && p.term === current.term && p.year === current.year)) return { kind: "term", ...current };
    const until = lastMonthEnd(mine, uid);
    if (until && until >= ymd(now)) return { kind: "month", paidUntil: until };
    return until ? { kind: "none", lastMonthEnded: until } : { kind: "none" };
  }

  async view(teachers: TeacherRecord[]): Promise<FinanceView> {
    const d = await this.data();
    const byNewest = <T extends { recordedAt: string }>(a: T, b: T) => b.recordedAt.localeCompare(a.recordedAt);
    return {
      termFee: d.termFee,
      monthFee: d.monthFee ?? DEFAULT_MONTH_FEE,
      standalone: this.feesIn(d, "standalone"),
      payments: [...d.payments].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn) || byNewest(a, b)),
      expenses: [...d.expenses].sort((a, b) => b.paidOn.localeCompare(a.paidOn) || byNewest(a, b)),
      summary: summarize(d, teachers, this.clock()),
    };
  }

  /**
   * A teacher was just granted access: record the fee, unless they are already
   * covered. `term` (the default) records the term fee for the current term,
   * once per term. `month` records the month fee for one month from today,
   * unless a term fee or a month still running already covers them.
   * Returns the new entry, if any.
   */
  async recordGrant(teacher: TeacherRecord, period: FeePeriod = "term"): Promise<FeePayment | null> {
    await this.data();
    return this.store.update((d) => {
      const now = this.clock();
      const t = termOf(now);
      const today = ymd(now);
      const live_ = live(d.payments);
      const termPaid = live_.some((p) => p.teacherUid === teacher.uid && !isMonth(p) && p.term === t.term && p.year === t.year);
      const base = {
        id: randomUUID(), teacherUid: teacher.uid, teacherName: teacher.name, teacherEmail: teacher.email,
        term: t.term, year: t.year, receivedOn: today, recordedAt: now.toISOString(), source: "grant" as const,
      };
      const fees = this.feesIn(d, this.appOf(teacher.project));
      let payment: FeePayment;
      if (period === "month") {
        const running = lastMonthEnd(live_, teacher.uid);
        if (termPaid || (running && running >= today)) return null;
        payment = { ...base, amount: fees.monthFee, period: "month", paidUntil: monthCoveredUntil(today) };
      } else {
        if (termPaid) return null;
        payment = { ...base, amount: fees.termFee, period: "term" };
      }
      d.payments.push(payment);
      return payment;
    });
  }

  /**
   * A payment entered by hand (a teacher already granted, or a late payment).
   * A month payment starts today, or the day after the month a teacher is
   * still running, so paying early does not lose days.
   */
  async addPayment(input: { teacher: TeacherRecord; term: SchoolTerm; year: number; period?: FeePeriod; amount?: number; receivedOn?: string; reference?: string; note?: string }): Promise<FeePayment> {
    await this.data();
    return this.store.update((d) => {
      const { teacher, term, year } = input;
      const period: FeePeriod = input.period ?? "term";
      if (period === "term" && live(d.payments).some((p) => p.teacherUid === teacher.uid && !isMonth(p) && p.term === term && p.year === year))
        throw new AppError(409, `${teacher.name} has already paid for ${term} ${year}. Void that entry first to replace it.`, "already_paid");
      const now = this.clock();
      const receivedOn = input.receivedOn ?? ymd(now);
      let monthFields: { paidUntil: string } | undefined;
      if (period === "month") {
        const running = lastMonthEnd(live(d.payments), teacher.uid);
        monthFields = { paidUntil: monthCoveredUntil(running >= receivedOn ? nextDay(running) : receivedOn) };
      }
      const payment: FeePayment = {
        id: randomUUID(), teacherUid: teacher.uid, teacherName: teacher.name, teacherEmail: teacher.email,
        term, year, amount: input.amount ?? (period === "month" ? this.feesIn(d, this.appOf(teacher.project)).monthFee : this.feesIn(d, this.appOf(teacher.project)).termFee), receivedOn, recordedAt: now.toISOString(),
        source: "manual", period, ...monthFields, ...(input.reference ? { reference: input.reference } : {}), ...(input.note ? { note: input.note } : {}),
      };
      d.payments.push(payment);
      return payment;
    });
  }

  async addExpense(input: { paidOn: string; provider: string; description: string; amount: number; reference?: string }): Promise<ServicePayment> {
    await this.data();
    return this.store.update((d) => {
      const expense: ServicePayment = {
        id: randomUUID(), paidOn: input.paidOn, provider: input.provider, description: input.description, amount: input.amount,
        recordedAt: this.clock().toISOString(), ...(input.reference ? { reference: input.reference } : {}),
      };
      d.expenses.push(expense);
      return expense;
    });
  }

  /** Voids an entry (a fee payment or a provider payment). It stays in the books, out of the totals. */
  async void(kind: "payment" | "expense", id: string, reason: string): Promise<FeePayment | ServicePayment> {
    await this.data();
    return this.store.update((d) => {
      const rows: Array<FeePayment | ServicePayment> = kind === "payment" ? d.payments : d.expenses;
      const entry = rows.find((r) => r.id === id);
      if (!entry) throw new AppError(404, "That entry was not found.", "not_found");
      if (entry.voided) throw new AppError(409, "That entry is already voided.", "already_voided");
      entry.voided = { at: this.clock().toISOString(), reason };
      return entry;
    });
  }

  /**
   * TEMPORARY (testing): deletes a fee payment for good, for entries made while
   * testing with accounts that never paid. Real mistakes should be voided instead.
   * Remove with the DELETE /finance/payments/:id route when testing is over.
   */
  async deletePayment(id: string): Promise<void> {
    await this.data();
    await this.store.update((d) => {
      const index = d.payments.findIndex((p) => p.id === id);
      if (index === -1) throw new AppError(404, "That entry was not found.", "not_found");
      d.payments.splice(index, 1);
    });
  }

  /** The fee for one term. Entries already recorded keep the amount they were recorded with. */
  async setTermFee(amount: number, app: FeeApp = "school"): Promise<number> {
    await this.data();
    return this.store.update((d) => {
      if (app === "standalone") return (d.standalone = { ...this.feesIn(d, "standalone"), termFee: amount }).termFee;
      return (d.termFee = amount);
    });
  }

  /** The fee for one month. Entries already recorded keep the amount they were recorded with. */
  async setMonthFee(amount: number, app: FeeApp = "school"): Promise<number> {
    await this.data();
    return this.store.update((d) => {
      if (app === "standalone") return (d.standalone = { ...this.feesIn(d, "standalone"), monthFee: amount }).monthFee;
      return (d.monthFee = amount);
    });
  }
}

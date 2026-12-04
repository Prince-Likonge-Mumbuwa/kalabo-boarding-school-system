import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { TeacherRecord } from "../types.js";
import { FinanceService, monthCoveredUntil, termOf } from "./FinanceService.js";

const teacher = (uid: string, access: TeacherRecord["access"] = "granted"): TeacherRecord => ({
  uid, email: `${uid}@school.zm`, name: `Teacher ${uid.toUpperCase()}`, access, firstSeenAt: "", lastSeenAt: "",
});

describe("finances", () => {
  let dir: string;
  let now: Date;
  let finance: FinanceService;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "finance-"));
    now = new Date(2026, 10, 24, 9, 0); // 24 Nov 2026: Term 3
    finance = new FinanceService(dir, () => now);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("knows the school terms", () => {
    expect(termOf(new Date(2026, 0, 5))).toEqual({ term: "Term 1", year: 2026 });
    expect(termOf(new Date(2026, 3, 30))).toEqual({ term: "Term 1", year: 2026 });
    expect(termOf(new Date(2026, 4, 1))).toEqual({ term: "Term 2", year: 2026 });
    expect(termOf(new Date(2026, 8, 1))).toEqual({ term: "Term 3", year: 2026 });
  });

  it("a grant records ZMW 300 for the current term, once per term", async () => {
    const a = teacher("a");
    const first = await finance.recordGrant(a);
    expect(first).toMatchObject({ amount: 300, term: "Term 3", year: 2026, receivedOn: "2026-11-24", source: "grant" });
    // Withdrawn and granted again in the same term: nothing new.
    expect(await finance.recordGrant(a)).toBeNull();
    // Next term the fee is due again.
    now = new Date(2027, 0, 10);
    expect(await finance.recordGrant(a)).toMatchObject({ term: "Term 1", year: 2027 });
    const view = await finance.view([a]);
    expect(view.summary.received).toBe(600);
  });

  it("lists granted teachers who have not paid this term", async () => {
    const paid = teacher("p");
    const unpaid = teacher("u");
    const waiting = teacher("w", "pending");
    await finance.recordGrant(paid);
    const { summary } = await finance.view([paid, unpaid, waiting]);
    expect(summary.unpaid.map((t) => t.uid)).toEqual(["u"]);
  });

  it("totals income and provider payments; a voided entry stays listed but leaves the totals", async () => {
    const a = teacher("a");
    const b = teacher("b");
    await finance.recordGrant(a);
    const pb = await finance.addPayment({ teacher: b, term: "Term 3", year: 2026, reference: "MTN 123" });
    await finance.addExpense({ paidOn: "2026-11-20", provider: "DeepInfra", description: "API credit", amount: 260.5 });
    let view = await finance.view([a, b]);
    expect(view.summary).toMatchObject({ received: 600, paidOut: 260.5, balance: 339.5 });
    expect(view.summary.byTerm[0]).toMatchObject({ term: "Term 3", year: 2026, received: 600, paidOut: 260.5, teachers: 2 });

    await finance.void("payment", pb.id, "Entered twice");
    view = await finance.view([a, b]);
    expect(view.summary.received).toBe(300);
    expect(view.payments.find((p) => p.id === pb.id)?.voided?.reason).toBe("Entered twice");
    expect(view.summary.unpaid.map((t) => t.uid)).toEqual(["b"]);
  });

  it("refuses a second payment for the same teacher and term", async () => {
    const a = teacher("a");
    await finance.recordGrant(a);
    await expect(finance.addPayment({ teacher: a, term: "Term 3", year: 2026 })).rejects.toThrow(/already paid/);
  });

  it("a new fee applies to new entries only", async () => {
    const a = teacher("a");
    const b = teacher("b");
    await finance.recordGrant(a);
    await finance.setTermFee(350);
    await finance.recordGrant(b);
    const { payments } = await finance.view([a, b]);
    expect(payments.map((p) => [p.teacherUid, p.amount]).sort()).toEqual([["a", 300], ["b", 350]]);
  });

  it("keeps the books on disk", async () => {
    await finance.recordGrant(teacher("a"));
    const again = new FinanceService(dir, () => now);
    expect((await again.view([])).summary.received).toBe(300);
  });
});

describe("paying by the month", () => {
  let dir: string;
  let now: Date;
  let finance: FinanceService;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "finance-"));
    now = new Date(2026, 10, 24, 9, 0); // 24 Nov 2026: Term 3
    finance = new FinanceService(dir, () => now);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("a month runs from the day it is paid to the day before the same date next month", () => {
    expect(monthCoveredUntil("2026-11-24")).toBe("2026-12-23");
    expect(monthCoveredUntil("2026-12-31")).toBe("2027-01-30");
    expect(monthCoveredUntil("2027-01-31")).toBe("2027-02-27");
    expect(monthCoveredUntil("2026-01-01")).toBe("2026-01-31");
  });

  it("granting for a month records the month fee, not the term fee", async () => {
    const a = teacher("a");
    const p = await finance.recordGrant(a, "month");
    expect(p).toMatchObject({ amount: 100, period: "month", paidUntil: "2026-12-23", receivedOn: "2026-11-24", source: "grant", term: "Term 3", year: 2026 });
    // Withdrawn and granted again while the month is still running: nothing new.
    expect(await finance.recordGrant(a, "month")).toBeNull();
    const { summary } = await finance.view([a]);
    expect(summary.received).toBe(100);
    expect(summary.unpaid).toEqual([]);
    expect(summary.monthly).toEqual([{ uid: "a", name: "Teacher A", email: "a@school.zm", paidUntil: "2026-12-23" }]);
  });

  it("the month ends: the teacher is listed as not paid, with when it ended; a new month is recorded", async () => {
    const a = teacher("a");
    await finance.recordGrant(a, "month");
    now = new Date(2026, 11, 23, 18, 0); // the last covered day
    expect((await finance.view([a])).summary.unpaid).toEqual([]);
    now = new Date(2026, 11, 24, 8, 0);
    expect((await finance.view([a])).summary.unpaid).toEqual([{ uid: "a", name: "Teacher A", email: "a@school.zm", lastMonthEnded: "2026-12-23" }]);
    expect(await finance.recordGrant(a, "month")).toMatchObject({ amount: 100, paidUntil: "2027-01-23" });
    const { summary } = await finance.view([a]);
    expect(summary.received).toBe(200);
    // one teacher paying twice is still one teacher in the term count
    expect(summary.byTerm.find((t) => t.term === "Term 3")?.teachers).toBe(1);
  });

  it("a term fee covers the whole term, so a month is not charged on top of it", async () => {
    const a = teacher("a");
    await finance.recordGrant(a); // term
    expect(await finance.recordGrant(a, "month")).toBeNull();
  });

  it("a teacher who paid a month can still pay the term fee later", async () => {
    const a = teacher("a");
    await finance.recordGrant(a, "month");
    expect(await finance.recordGrant(a)).toMatchObject({ amount: 300, period: "term" });
    const { summary } = await finance.view([a]);
    expect(summary.received).toBe(400);
    expect(summary.monthly).toEqual([]); // covered by the term now
    expect(summary.unpaid).toEqual([]);
  });

  it("older entries without a period are term payments", async () => {
    fs.writeFileSync(path.join(dir, "finance.json"), JSON.stringify({
      termFee: 300,
      payments: [{ id: "x", teacherUid: "a", teacherName: "Teacher A", teacherEmail: "a@school.zm", term: "Term 3", year: 2026, amount: 300, receivedOn: "2026-09-10", recordedAt: "2026-09-10T08:00:00.000Z", source: "grant" }],
      expenses: [],
    }));
    const f = new FinanceService(dir, () => now);
    const view = await f.view([teacher("a")]);
    expect(view.monthFee).toBe(100); // old books get the default month fee
    expect(view.summary.unpaid).toEqual([]);
    expect(await f.recordGrant(teacher("a"), "month")).toBeNull();
  });

  it("an entry made by hand: a month starts today, or the day after the month still running", async () => {
    const a = teacher("a");
    const first = await finance.addPayment({ teacher: a, term: "Term 3", year: 2026, period: "month", reference: "MTN 77" });
    expect(first).toMatchObject({ amount: 100, period: "month", paidUntil: "2026-12-23", reference: "MTN 77", source: "manual" });
    // paid early again: runs on from the end of the first month
    const second = await finance.addPayment({ teacher: a, term: "Term 3", year: 2026, period: "month" });
    expect(second.paidUntil).toBe("2027-01-23");
    // a term payment is still once per term
    await finance.addPayment({ teacher: a, term: "Term 3", year: 2026 });
    await expect(finance.addPayment({ teacher: a, term: "Term 3", year: 2026 })).rejects.toThrow(/already paid/);
  });

  it("the month fee can be changed; recorded entries keep their amount", async () => {
    const a = teacher("a");
    const b = teacher("b");
    await finance.recordGrant(a, "month");
    await finance.setMonthFee(120);
    await finance.recordGrant(b, "month");
    const view = await finance.view([a, b]);
    expect(view.monthFee).toBe(120);
    expect(view.payments.map((p) => [p.teacherUid, p.amount]).sort()).toEqual([["a", 100], ["b", 120]]);
  });

  it("a voided month payment leaves the totals and the teacher is not covered by it", async () => {
    const a = teacher("a");
    const p = await finance.recordGrant(a, "month");
    await finance.void("payment", p!.id, "Entered twice");
    const { summary } = await finance.view([a]);
    expect(summary.received).toBe(0);
    expect(summary.unpaid.map((t) => t.uid)).toEqual(["a"]);
    expect(summary.monthly).toEqual([]);
  });
});

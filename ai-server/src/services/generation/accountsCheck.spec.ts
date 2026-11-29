import { describe, expect, it } from "vitest";
import { amountOf, checkAccountsTables, writeLike } from "./accountsCheck.js";

const cashBook = (bankCd: string, bankTotalL: string, bankTotalR: string, bankBd: string) => `### Question 2
**(b)**
**Dr  Cash Book  Cr**
| Date | Details | Disc. | Cash | Bank | Date | Details | Disc. | Cash | Bank |
|---|---|--:|--:|--:|---|---|--:|--:|--:|
| May 1 | Balance b/d | | 1 200 | 8 500 | May 3 | Purchases | | 800 | |
| May 5 | B. Mwila ✓ | 50 | | 950 | May 6 | K. Banda ✓ | 30 | | 1 170 |
| | | | | | May 31 | Balance c/d ✓ | | 400 | ${bankCd} |
| | | **50** | **1 200** | **${bankTotalL}** | | | **30** | **1 200** | **${bankTotalR}** |
| Jun 1 | Balance b/d ✓ | | 400 | ${bankBd} | | | | | |`;

describe("amounts", () => {
  it("reads the ways an amount is written", () => {
    expect(amountOf("12 000")).toBe(12000);
    expect(amountOf("K12,000.00")).toBe(12000);
    expect(amountOf("**55 000**")).toBe(55000);
    expect(amountOf("(2 000)")).toBe(-2000);
    expect(amountOf("950 ✓")).toBe(950);
    expect(amountOf("Bank")).toBeNull();
    expect(amountOf("2025 Jan 1")).toBeNull();
    expect(amountOf("")).toBeNull();
  });
  it("writes an amount the way the cell was written", () => {
    expect(writeLike("**9 540**", 9450, " ")).toBe("**9 450**");
    expect(writeLike("K1,200.00", 1300, ",")).toBe("K1,300.00");
    expect(writeLike("(2 000)", 2500, " ")).toBe("(2 500)");
  });
});

describe("ledger accounts and cash books", () => {
  it("leaves a correct cash book as it is", () => {
    const doc = cashBook("8 280", "9 450", "9 450", "8 280");
    const r = checkAccountsTables(doc);
    expect(r.fixed).toEqual([]);
    expect(r.problems).toEqual([]);
    expect(r.content).toBe(doc);
  });
  it("corrects a wrong balance c/d, both totals and the balance b/d", () => {
    const r = checkAccountsTables(cashBook("8 380", "9 450", "9 550", "8 380"));
    expect(r.problems).toEqual([]);
    expect(r.content).toContain("| May 31 | Balance c/d ✓ | | 400 | 8 280 |");
    expect(r.content).toContain("| **30** | **1 200** | **9 450** |");
    expect(r.content).toContain("| Jun 1 | Balance b/d ✓ | | 400 | 8 280 |");
    expect(r.fixed.join(" ")).toMatch(/Question 2.*Bank column balance c\/d corrected from 8 380 to 8 280/);
  });
  it("totals discount columns without balancing them", () => {
    const doc = cashBook("8 280", "9 450", "9 450", "8 280").replace("| **50** |", "| **60** |");
    const r = checkAccountsTables(doc);
    expect(r.content).toContain("| **50** |");
    expect(r.fixed.join(" ")).toMatch(/Disc\. column total corrected from 60 to 50/);
  });
  it("balances a simple account and reports one that cannot be balanced", () => {
    const ok = `**Dr  Motor Vehicles Account  Cr**
| Date | Details | K | Date | Details | K |
|---|---|--:|---|---|--:|
| 2025 Jan 1 | Balance b/d | 40 000 | 2025 Dec 31 | Balance c/d | 50 000 |
| Mar 4 | Bank | 15 000 | | | |
| | | **55 000** | | | **50 000** |
| 2026 Jan 1 | Balance b/d | 50 000 | | | |`;
    const r = checkAccountsTables(ok);
    expect(r.content).toContain("| Balance c/d | 55 000 |");
    expect(r.content).toContain("| **55 000** | | | **55 000** |");
    expect(r.content).toContain("| 2026 Jan 1 | Balance b/d | 55 000 |");
    const bad = `| Details | K | Details | K |
|---|--:|---|--:|
| Sales | 4 000 | Income statement | 3 900 |
| | **4 000** | | **4 000** |`;
    const b = checkAccountsTables(bad);
    expect(b.problems.join(" ")).toMatch(/does not balance: debit entries add up to 4 000, credit entries to 3 900/);
  });
  it("checks each partner's column of a current account", () => {
    const doc = `| Details | Tamara K | Bina K | Details | Tamara K | Bina K |
|---|--:|--:|---|--:|--:|
| Drawings | 12 000 | 9 000 | Balance b/d | 2 000 | 1 000 |
| Balance c/d | 20 000 | 13 000 | Interest on capital | 5 000 | 3 000 |
| | | | Share of profit | 24 000 | 16 000 |
| | **32 000** | **22 000** | | **31 000** | **20 000** |`;
    const r = checkAccountsTables(doc);
    expect(r.content).toContain("| Balance c/d | 19 000 | 11 000 |");
    expect(r.content).toContain("| | **31 000** | **20 000** | | **31 000** | **20 000** |");
  });
});

describe("trial balances and journals", () => {
  it("corrects a total that is not the sum of its column", () => {
    const doc = `**T. Mulenga Trial Balance as at 28 February 2026**
| Details | Dr K | Cr K |
|---|--:|--:|
| Capital | | 50 000 |
| Premises | 40 000 | |
| Bank | 10 000 | |
| **Totals** | **55 000** | **50 000** |`;
    const r = checkAccountsTables(doc);
    expect(r.content).toContain("| **Totals** | **50 000** | **50 000** |");
    expect(r.problems).toEqual([]);
  });
  it("reports a trial balance that does not agree", () => {
    const doc = `| Details | Dr K | Cr K |
|---|--:|--:|
| Capital | | 50 000 |
| Premises | 40 000 | |
| **Totals** | **40 000** | **50 000** |`;
    expect(checkAccountsTables(doc).problems.join(" ")).toMatch(/does not agree: debits add up to 40 000, credits to 50 000/);
  });
  it("accepts balanced journal entries with narrations", () => {
    const doc = `| Date | Details | Dr K | Cr K |
|---|---|--:|--:|
| Jan 1 | Office equipment | 12 000 | |
| | Uptown I.T Ltd | | 12 000 |
| | *Bought computers on credit* | | |
| Jan 9 | Drawings | 360 | |
| | Purchases | | 360 |`;
    const r = checkAccountsTables(doc);
    expect(r.fixed).toEqual([]);
    expect(r.problems).toEqual([]);
  });
  it("leaves other tables alone", () => {
    const doc = `| Question | Answer | Why |
|---|---|---|
| 1 | B | 20 + 30 = 50 |
| 2 | C | historical cost |

| Details | K | K |
|---|--:|--:|
| Sales | | 120 000 |
| Less: Returns inwards | | (2 000) |`;
    const r = checkAccountsTables(doc);
    expect(r.content).toBe(doc);
    expect(r.problems).toEqual([]);
  });
});

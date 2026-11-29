/**
 * The arithmetic check for Principles of Accounts documents.
 *
 * A language model lays out a ledger account or a trial balance well, but it
 * adds up badly: a cash book whose Bank column totals K9 450 on one side and
 * K9 540 on the other, a balance c/d that is K100 out, a trial balance whose
 * "Totals" row is not the sum of the column. A marker using that key would
 * mark learners wrong for being right.
 *
 * This file re-adds every table it recognises, the way a teacher would, and
 * corrects what can be corrected without guessing:
 *
 *   ledger accounts and cash books (two-sided tables: | Date | Details | K | Date | Details | K |,
 *   or | Date | Details | Disc. | Cash | Bank | … the same again |):
 *     - the "Balance c/d" is worked out again (the other side's total less the
 *       rest of its own side) and corrected if wrong;
 *     - both totals become that same figure;
 *     - the "Balance b/d" under the totals becomes the balance c/d;
 *     - discount columns are only totalled, never balanced;
 *     - an account with no balance c/d whose two sides do not agree is
 *       reported, not changed (which entry is wrong cannot be known);
 *   Dr/Cr tables (trial balances, journals: | Details | Dr K | Cr K |):
 *     - a "Totals" row that is not the sum of its column is corrected;
 *     - if the debit and credit totals still differ, it is reported.
 *
 * Statements set out vertically (| Details | K | K |) are left to the
 * chief-examiner check (keyCheck.ts): their arithmetic depends on which lines
 * are subtotals, which the table does not say.
 *
 * Pure: no AI call. routes/teacher.ts runs it on the marking key of an
 * Accounts test (never on the question paper, where a trial balance to be
 * redrafted is wrong on purpose) and on Accounts learner notes and lesson plans.
 */

export interface AccountsCheck {
  content: string;
  /** What was corrected, for the teacher ("Question 2: Cash Book — Bank balance c/d corrected from 8 380 to 8 280"). */
  fixed: string[];
  /** What is wrong and could not be corrected safely. */
  problems: string[];
}

interface Row {
  /** Index of the line in the document. */
  line: number;
  cells: string[];
}

interface Table {
  header: Row;
  rows: Row[];
  /** A name for messages: the bold title line or heading just above the table. */
  title: string;
  /** "Question 3", from the last "### Question n" heading above the table. */
  where: string;
}

const cellsOf = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const isTableLine = (line: string) => /^\s*\|.*\|\s*$/.test(line);
const isRule = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

/** The words of a cell, without Markdown, ticks or mark labels. */
const words = (cell: string) =>
  cell.replace(/\*+/g, "").replace(/[✓✔√]/g, "").replace(/\(\s*\d\s*(?:marks?)?\s*\)/gi, "").replace(/<br\s*\/?>/gi, " ").trim();

/** A cell's amount: "12 000", "K12,000.00", "**55 000**", "(2 000)" (a deduction) → number; anything else → null. */
export function amountOf(cell: string): number | null {
  let t = words(cell).replace(/^K\s*/i, "").replace(/\s*O\/D$/i, "");
  let negative = false;
  const bracket = /^\((.*)\)$/.exec(t);
  if (bracket) { t = bracket[1].trim().replace(/^K\s*/i, ""); negative = true; }
  t = t.replace(/[−–]/g, "-");
  // thousands written with spaces (12 000) or commas (12,000), never both a space and a comma-decimal
  if (!/^-?\d{1,3}(?:[ ,  ]\d{3})*(?:\.\d{1,2})?$|^-?\d+(?:\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t.replace(/[ ,  ]/g, ""));
  return Number.isFinite(n) ? (negative ? -n : n) : null;
}

/** Writes `value` the way `like` was written: bold, K, brackets, separator and decimals kept. */
export function writeLike(like: string, value: number, separator: string): string {
  const bold = /^\s*\*\*.*\*\*\s*$/.test(like);
  const inner = like.replace(/\*+/g, "").trim();
  const k = /^\(?\s*K/i.test(inner) ? "K" : "";
  const decimals = /\.\d{2}\)?\s*$/.test(inner) || !Number.isInteger(Math.round(value * 100) / 100) ? 2 : 0;
  const bracket = /^\(.*\)$/.test(inner);
  const abs = Math.abs(value);
  const [whole, frac] = abs.toFixed(decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  let text = `${k}${grouped}${frac ? `.${frac}` : ""}`;
  if (bracket || value < 0) text = `(${text})`;
  return bold ? `**${text}**` : text;
}

const TEXT_HEADER = /^(?:date|details?|particulars|narration|description|item|items|folio|fo|f|l\/?f|ref\.?|inv\.?(?: ?no\.?)?|invoice(?: no\.?)?|account|accounts|name|s\/n|no\.?)$/i;
const CARRIED = /\bc\s*\/\s*[df]\b|carried\s+(?:down|forward)/i;
const BROUGHT = /\bb\s*\/\s*[df]\b|brought\s+(?:down|forward)/i;
const TOTAL_WORD = /^\s*(?:totals?|grand total)\s*$/i;

/** The tables of a document, with where they are. */
function tablesIn(lines: string[]): Table[] {
  const tables: Table[] = [];
  let where = "";
  for (let i = 0; i < lines.length; i++) {
    const q = /^#{2,4}\s*(?:\*\*)?(?:Question\s+)?(\d{1,3}\b[^#\n]*)/i.exec(lines[i]);
    if (q && /^#{2,4}\s*(?:\*\*)?Question/i.test(lines[i])) where = `Question ${q[1].replace(/\*+/g, "").trim()}`;
    if (!isTableLine(lines[i]) || !isRule(lines[i + 1] ?? "")) continue;
    const header: Row = { line: i, cells: cellsOf(lines[i]) };
    const rows: Row[] = [];
    let j = i + 2;
    for (; j < lines.length && isTableLine(lines[j]); j++) rows.push({ line: j, cells: cellsOf(lines[j]) });
    let title = "";
    for (let b = i - 1; b >= Math.max(0, i - 3); b--) {
      const t = lines[b].replace(/[*#]/g, "").replace(/\b(?:Dr|Cr)\b/g, "").replace(/\s+/g, " ").trim();
      if (t) { title = t; break; }
    }
    tables.push({ header, rows, title, where });
    i = j - 1;
  }
  return tables;
}

/** The separator the table uses between thousands: a space unless it uses commas. */
const separatorOf = (rows: Row[]) => (rows.some((r) => r.cells.some((c) => /\d,\d{3}/.test(c))) ? "," : " ");

/** Replaces one cell of a table line. */
function setCell(lines: string[], row: Row, col: number, text: string) {
  row.cells[col] = text;
  lines[row.line] = `|${row.cells.map((c) => (c ? ` ${c} ` : " ")).join("|")}|`;
}

const label = (t: Table) => [t.where, t.title].filter(Boolean).join(": ") || "a table";
const show = (n: number) => writeLike("", n, " ");

// ── Two-sided accounts (ledger, cash book, current accounts) ──────────────

/** The column where the right-hand side starts, when the header is the same list twice. */
function halfOf(header: string[]): number | null {
  const n = header.length;
  if (n < 4 || n % 2) return null;
  const h = n / 2;
  const norm = (c: string) => words(c).toLowerCase().replace(/\s+/g, " ");
  for (let k = 0; k < h; k++) if (norm(header[k]) !== norm(header[k + h])) return null;
  // at least one text column and one money column on each side
  const left = header.slice(0, h).map(words);
  if (!left.some((c) => TEXT_HEADER.test(c)) || left.every((c) => TEXT_HEADER.test(c))) return null;
  return h;
}

function checkTwoSided(t: Table, lines: string[], out: AccountsCheck): boolean {
  const h = halfOf(t.header.cells);
  if (h === null) return false;
  const sep = separatorOf(t.rows);
  const heads = t.header.cells.slice(0, h).map(words);
  const textCols = heads.map((c, k) => (TEXT_HEADER.test(c) ? k : -1)).filter((k) => k >= 0);
  const moneyCols = heads.map((c, k) => (TEXT_HEADER.test(c) ? -1 : k)).filter((k) => k >= 0);
  const detail = (r: Row, side: 0 | 1) => textCols.map((k) => words(r.cells[k + side * h] ?? "")).join(" ").trim();
  const amt = (r: Row, col: number) => amountOf(r.cells[col] ?? "");

  // The totals row: no details (or "Total") on either side, an amount on both sides of some column.
  const totalAt = t.rows.findIndex(
    (r, idx) =>
      idx > 0 &&
      [0, 1].every((s) => !detail(r, s as 0 | 1) || TOTAL_WORD.test(detail(r, s as 0 | 1))) &&
      moneyCols.some((m) => amt(r, m) !== null && amt(r, m + h) !== null),
  );
  if (totalAt < 0) return true; // not balanced off: nothing to check
  const entries = t.rows.slice(0, totalAt);
  const total = t.rows[totalAt];
  const after = t.rows.slice(totalAt + 1);

  for (const m of moneyCols) {
    const L = m;
    const R = m + h;
    const column = heads[m] || "K";
    const name = moneyCols.length > 1 ? `${column} column` : "account";
    const sumSide = (col: number, skip?: Row) => entries.reduce((s, r) => (r === skip ? s : s + (amt(r, col) ?? 0)), 0);
    const fixTotal = (col: number, value: number) => {
      const was = amt(total, col);
      if (was === null || Math.abs(was - value) < 0.005) return;
      setCell(lines, total, col, writeLike(total.cells[col], value, sep));
      out.fixed.push(`${label(t)} — ${name} total corrected from ${show(was)} to ${show(value)}`);
    };

    if (/disc/i.test(column)) {
      // discount columns are totalled on each side, never balanced
      fixTotal(L, sumSide(L));
      fixTotal(R, sumSide(R));
      continue;
    }

    // the balance carried down, on either side
    const cd = ([0, 1] as const)
      .map((s) => ({ s, row: entries.find((r) => CARRIED.test(detail(r, s)) && amt(r, s ? R : L) !== null) }))
      .find((x) => x.row);
    if (cd?.row) {
      const own = cd.s ? R : L;
      const other = cd.s ? L : R;
      const otherSum = sumSide(other);
      const rest = sumSide(own, cd.row);
      const should = Math.round((otherSum - rest) * 100) / 100;
      const was = amt(cd.row, own)!;
      if (should < 0) {
        out.problems.push(`${label(t)} — the ${name} balance c/d is on the wrong side (the ${cd.s ? "credit" : "debit"} side is already larger by ${show(-should)})`);
        continue;
      }
      if (Math.abs(was - should) >= 0.005) {
        setCell(lines, cd.row, own, writeLike(cd.row.cells[own], should, sep));
        out.fixed.push(`${label(t)} — ${name} balance c/d corrected from ${show(was)} to ${show(should)}`);
      }
      fixTotal(L, otherSum);
      fixTotal(R, otherSum);
      // the balance brought down, on the opposite side, below the totals
      const bd = after.find((r) => BROUGHT.test(detail(r, cd.s ? 0 : 1)) && amt(r, other) !== null);
      if (bd) {
        const bdWas = amt(bd, other)!;
        if (Math.abs(bdWas - should) >= 0.005) {
          setCell(lines, bd, other, writeLike(bd.cells[other], should, sep));
          out.fixed.push(`${label(t)} — ${name} balance b/d corrected from ${show(bdWas)} to ${show(should)}`);
        }
      }
      continue;
    }

    // no balance c/d: the two sides must already agree
    const l = sumSide(L);
    const r = sumSide(R);
    if (amt(total, L) === null && amt(total, R) === null) continue;
    if (Math.abs(l - r) < 0.005) {
      fixTotal(L, l);
      fixTotal(R, r);
    } else {
      out.problems.push(`${label(t)} — the ${name} does not balance: debit entries add up to ${show(l)}, credit entries to ${show(r)}`);
    }
  }
  return true;
}

// ── Dr/Cr tables (trial balance, journal) ──────────────────────────────────

function checkDebitCredit(t: Table, lines: string[], out: AccountsCheck): boolean {
  const heads = t.header.cells.map(words);
  const dr = heads.findIndex((c) => /^(?:dr|debit)\b/i.test(c) || /\bdr\b/i.test(c));
  const cr = heads.findIndex((c) => /^(?:cr|credit)\b/i.test(c) || /\bcr\b/i.test(c));
  if (dr < 0 || cr < 0 || dr === cr) return false;
  const sep = separatorOf(t.rows);
  const amt = (r: Row, col: number) => amountOf(r.cells[col] ?? "");
  const isTotal = (r: Row) => r.cells.slice(0, Math.min(dr, cr)).some((c) => TOTAL_WORD.test(words(c))) || (r.cells.slice(0, Math.min(dr, cr)).every((c) => !words(c)) && /\*\*/.test(r.cells[dr] + r.cells[cr]));
  const totalAt = t.rows.findIndex(isTotal);
  const entries = totalAt < 0 ? t.rows : t.rows.slice(0, totalAt);
  const sum = (col: number) => entries.reduce((s, r) => s + (amt(r, col) ?? 0), 0);
  const d = Math.round(sum(dr) * 100) / 100;
  const c = Math.round(sum(cr) * 100) / 100;
  const isJournal = /\bdate\b/i.test(heads.join(" ")) || /journal/i.test(t.title);
  const what = isJournal ? "journal" : /trial balance/i.test(t.title) ? "trial balance" : "table";
  if (totalAt >= 0) {
    const total = t.rows[totalAt];
    for (const [col, value, side] of [[dr, d, "debit"], [cr, c, "credit"]] as const) {
      const was = amt(total, col);
      if (was !== null && Math.abs(was - value) >= 0.005) {
        setCell(lines, total, col, writeLike(total.cells[col], value, sep));
        out.fixed.push(`${label(t)} — ${what} ${side} total corrected from ${show(was)} to ${show(value)}`);
      }
    }
  }
  if (entries.length >= 2 && Math.abs(d - c) >= 0.005)
    out.problems.push(`${label(t)} — the ${what} does not agree: debits add up to ${show(d)}, credits to ${show(c)}`);
  return true;
}

/**
 * Re-adds every ledger account, cash book, journal and trial balance in a
 * piece of Markdown and corrects the totals and balances that are wrong.
 */
export function checkAccountsTables(content: string): AccountsCheck {
  const lines = content.split("\n");
  const out: AccountsCheck = { content, fixed: [], problems: [] };
  for (const t of tablesIn(lines)) {
    if (!t.rows.length) continue;
    if (checkTwoSided(t, lines, out)) continue;
    checkDebitCredit(t, lines, out);
  }
  out.content = lines.join("\n");
  return out;
}

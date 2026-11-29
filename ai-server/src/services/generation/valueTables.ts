/**
 * "Complete the table of values" questions (Mathematics):
 *
 *   13. The variables x and y are connected by y = x³ − 5x² − x + 5.
 *   (a) Complete the table below.
 *       | x | −2 | −1 | 0 | 1 | 2 | 3 | 4 | 5 |
 *       | y |    |  0 | 5 | 0 | −9 |   |   | 0 |
 *
 * The AI sometimes prints the table with wrong values, or with every cell already
 * filled in (nothing left to complete), and the key then gives only one or two
 * values. The server works every value out from the equation itself:
 *  - in the paper, a value given wrongly is left blank for the learner to find; if
 *    nothing at all is left to find, three values are blanked out (fixPaperTables);
 *  - in the key, the completed table is written in full (keyTables).
 * Pure: no AI call. Used by routes/teacher.ts, before the marks and key checks
 * (paper) and with the answer figures (key).
 */
import { functionOf, functionsAsked, plain, questionsOf } from "./answerFigures.js";
import { splitKey } from "./keyCheck.js";

type Row = { line: number; cells: string[] };
interface Table { start: number; end: number; xRow: Row; yRow: Row; xs: number[] }

const cellsOf = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
const isRule = (line: string) => /^\s*\|?\s*:?-{2,}/.test(line);
const valueOf = (cell: string): number | null => {
  const t = plain(cell).replace(/[−–]/g, "-").replace(/\s+/g, "");
  return /^-?\d+(?:\.\d+)?$/.test(t) ? Number(t) : null;
};
/** Shown as the paper shows numbers: "−21", "2.25". */
const show = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return (r < 0 ? "−" : "") + String(Math.abs(r));
};
const wrap = (cell: string, text: string) => (/\$/.test(cell) || !cell ? `$${text.replace("−", "-")}$` : text);

/** The first x/y table of values in a piece of Markdown. */
function tableIn(lines: string[]): Table | null {
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith("|")) continue;
    let j = i;
    while (j < lines.length && lines[j].trim().startsWith("|")) j++;
    const rows: Row[] = [];
    for (let k = i; k < j; k++) if (!isRule(lines[k])) rows.push({ line: k, cells: cellsOf(lines[k]) });
    const head = (r: Row) => plain(r.cells[0] ?? "").replace(/\s+/g, "").toLowerCase();
    const xRow = rows.find((r) => head(r) === "x");
    const yRow = rows.find((r) => /^(y|f\(x\))$/.test(head(r)));
    if (xRow && yRow) {
      const xs = xRow.cells.slice(1).map(valueOf);
      if (xs.length >= 3 && xs.every((v) => v !== null)) return { start: i, end: j, xRow, yRow, xs: xs as number[] };
    }
    i = j;
  }
  return null;
}

const asksTable = (text: string) => /complete (?:the|this)?\s*table|table of values/i.test(plain(text));

/** The paper's tables of values made right: wrong values blanked, something left to complete. */
export function fixPaperTables(content: string): { content: string; fixed: string[] } {
  const parts = splitKey(content);
  const paper = parts ? parts.paper : content;
  let out = paper;
  const fixed: string[] = [];
  for (const q of [...questionsOf(paper)].reverse()) {
    if (!asksTable(q.body)) continue;
    const fn = functionsAsked(plain(q.body))[0];
    const f = fn && functionOf(fn.expr);
    const lines = q.body.split("\n");
    const t = tableIn(lines);
    if (!f || !t) continue;
    const truth = t.xs.map((x) => f(x));
    const cells = t.xs.map((_, k) => t.yRow.cells[k + 1] ?? "");
    const wrong: number[] = [];
    let blanks = 0;
    cells.forEach((c, k) => {
      const v = valueOf(c);
      if (v === null) { blanks++; return; }
      if (Math.abs(v - truth[k]) > 0.051) wrong.push(k);
    });
    const blank = new Set(wrong);
    if (blanks + blank.size === 0) [0, Math.floor(cells.length / 2), cells.length - 1].forEach((k) => blank.add(k));
    if (!blank.size) continue;
    const row = [t.yRow.cells[0], ...cells.map((c, k) => (blank.has(k) ? "" : c))];
    lines[t.yRow.line] = `| ${row.join(" | ")} |`;
    out = out.slice(0, q.start) + lines.join("\n") + out.slice(q.end);
    fixed.push(wrong.length
      ? `Question ${q.n}: ${wrong.length} wrong value${wrong.length === 1 ? "" : "s"} in the table removed for learners to work out`
      : `Question ${q.n}: the table had every value filled in; three are now left for learners to complete`);
  }
  if (!fixed.length) return { content, fixed };
  return { content: parts ? [out, parts.key, parts.rest].filter(Boolean).join("\n\n") : out, fixed: fixed.reverse() };
}

/** The key gets every table of values completed in full (unless it already has it right). */
export function keyTables(content: string): { content: string; added: string[] } {
  const parts = splitKey(content);
  if (!parts) return { content, added: [] };
  let key = parts.key;
  const added: string[] = [];
  for (const q of questionsOf(parts.paper)) {
    if (!asksTable(q.body)) continue;
    const fn = functionsAsked(plain(q.body))[0];
    const f = fn && functionOf(fn.expr);
    const t = tableIn(q.body.split("\n"));
    const kq = questionsOf(key).find((k) => k.n === q.n);
    if (!f || !t || !kq) continue;
    const truth = t.xs.map((x) => f(x));
    if (truth.some((v) => !Number.isFinite(v))) continue;
    // Already complete and right in the key?
    const have = tableIn(kq.body.split("\n"));
    if (have && have.xs.length === t.xs.length && have.yRow.cells.slice(1).every((c, k) => { const v = valueOf(c); return v !== null && Math.abs(v - truth[k]) <= 0.051; })) continue;
    const x = t.xRow.cells;
    const sample = t.yRow.cells.find((c, k) => k > 0 && c) ?? x[1] ?? "";
    const table = [
      `| ${x.join(" | ")} |`,
      `|${x.map(() => "---").join("|")}|`,
      `| ${[t.yRow.cells[0], ...truth.map((v) => wrap(sample, show(v)))].join(" | ")} |`,
    ];
    const lines = kq.body.split("\n");
    // Replace a partial table the key wrote; else put it under the part about the table, or the heading.
    if (have) lines.splice(have.start, have.end - have.start, ...table);
    else {
      const at = lines.findIndex((l, k) => k > 0 && /table/i.test(l));
      const part = lines.findIndex((l, k) => k > 0 && /^\s*(?:\*\*)?\(a\)/.test(l));
      const after = at > 0 ? at : part > 0 ? part : 0;
      lines.splice(after + 1, 0, "", "Completed table:", "", ...table, "");
    }
    key = key.slice(0, kq.start) + lines.join("\n") + key.slice(kq.end);
    added.push(`Question ${q.n}: completed table of values`);
  }
  return { content: [parts.paper, key, parts.rest].filter(Boolean).join("\n\n"), added };
}

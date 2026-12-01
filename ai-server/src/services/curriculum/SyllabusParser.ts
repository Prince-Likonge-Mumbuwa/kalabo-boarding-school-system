/**
 * Reads a CDC (Curriculum Development Centre) syllabus PDF into a curriculum map.
 *
 * The CDC syllabi lay their content out in one five-column table:
 *
 *   TOPIC | SUB-TOPIC | SPECIFIC COMPETENCES | LEARNING ACTIVITIES | EXPECTED STANDARD(S)
 *
 * and number everything, which is what makes an exact parse possible:
 *   1.1      topic          (first digit = the Form)
 *   1.1.1    sub-topic
 *   1.1.1.1  specific competence
 *
 * How it works, page by page:
 *   1. find the header row and use its words to work out where each column starts;
 *   2. put every piece of text in its column, then join pieces on the same height into lines;
 *   3. lines starting with a code open a new topic / sub-topic / competence;
 *   4. activity and standard lines belong to the competence whose code sits at or
 *      above them on the page; lines above the first code on a page continue the
 *      competence from the previous page (tables run across pages).
 *
 * The result is a draft: the superAdmin reviews it before teachers see it.
 */
import { subjectNamesFor } from "../rag/subjectGroups.js";
import type { PageItems, TextItem } from "../rag/PDFProcessor.js";
import { isOutcomeSyllabus, parseOutcomeSyllabus } from "./OutcomeSyllabusParser.js";

export interface MapCompetence {
  code: string; // 1.1.1.1
  text: string;
  activities: string[];
  standards: string[];
  page: number;
  /**
   * Outcomes-based syllabi only (the 2013 Grade 10–12 books, OutcomeSyllabusParser.ts):
   * the KNOWLEDGE, SKILLS and VALUES columns beside the specific outcome. Those
   * books print no learning activities or expected standards.
   */
  knowledge?: string[];
  skills?: string[];
  values?: string[];
}

export interface MapSubTopic {
  code: string; // 1.1.1
  name: string;
  competences: MapCompetence[];
}

export interface MapTopic {
  code: string; // 1.1
  name: string;
  form: number; // 1–4, from the first digit of the code
  /** The last Form of a topic printed for several Forms ("3-4.1.1" → form 3, toForm 4; Literature in English). */
  toForm?: number;
  subTopics: MapSubTopic[];
}

export interface ParsedSyllabus {
  topics: MapTopic[];
  /** Things the reviewer should look at: missing names, empty competences, odd codes. */
  warnings: string[];
  /** Pages that held table content. */
  tablePages: number[];
  /** How completely the syllabus was read (checkCoverage). */
  coverage: Coverage;
}

/** What the reader checked about its own result, for the reviewer and the library screen. */
export interface Coverage {
  /** Competences read. */
  competences: number;
  /** Of those, how many have their text, at least one learning activity and an expected standard. */
  complete: number;
  /** Competence codes printed at the start of a line in the PDF, and how many of them were not read. */
  printed: number;
  missed: string[];
  /** Codes skipped in a numbering run (sub-topic 2.3.2 between 2.3.1 and 2.3.3): often content on an unreadable page. */
  gaps: string[];
  /** Pages inside the syllabus table with no readable text (scanned, or a broken font). */
  unreadablePages: number[];
}

type Column = "topic" | "subTopic" | "competence" | "activities" | "standards";
const COLUMNS: Column[] = ["topic", "subTopic", "competence", "activities", "standards"];

const HEADER_WORDS: Array<[Column, RegExp]> = [
  ["topic", /^TOPICS?$/],
  ["subTopic", /^SUB-?\s?TOPICS?$/],
  ["competence", /^SPECIFIC\s+COMPETENCES?$/],
  ["activities", /^LEARNING\s+ACTIVITIES$/],
  ["standards", /^EXPECTED\s+STANDARDS?$/],
];

/** A code of exactly `parts` numbers at the start of a line ("1.1.1.1 Apply …"), with an optional final dot. */
// The first part may be a range of Forms: "3-4.1.1.1" (Literature in English prints its text study for Forms 3 and 4 together).
const codeRe = (parts: number) => new RegExp(`^(\\d{1,2}(?:-\\d{1,2})?(?:\\.\\d{1,2}){${parts - 1}})\\.?(?![.\\d])\\s*(.*)$`);
// Most syllabi number topic 1.1, sub-topic 1.1.1, competence 1.1.1.1. Some go one
// level deeper (Literature in English, Zambian Languages: competence 1.1.1.1.1):
// parseSyllabus sets these from the document (codeDepth).
let TOPIC_CODE = codeRe(2);
let SUB_CODE = codeRe(3);
let COMP_CODE = codeRe(4);
/** A topic printed with ".0" at the depth of a sub-topic ("1.1.0 Concepts …" in Biology and French). */
let TOPIC_ZERO_CODE = /^(\d{1,2}\.\d{1,2})\.0\.?(?![.\d])\s*(.*)$/;
const parentOf = (code: string) => code.split(".").slice(0, -1).join(".");
/** A code ending in ".0" ("1.1.0"): a topic heading. */
const ZERO_TAIL = /^\d{1,2}(?:\.\d{1,2})*\.0\.?(?![.\d])/;

/** How many numbers a competence code has in this document: 5 when such codes are common, otherwise 4. */
function codeDepth(pages: PageItems[]): number {
  const count = new Map<number, number>();
  for (const page of pages)
    for (const item of page.items) {
      const m = clean(item.str).match(/^(\d{1,2}(?:-\d{1,2})?(?:\.\d{1,2}){1,5})\.?(?![.\d])/);
      if (m) count.set(m[1].split(".").length, (count.get(m[1].split(".").length) ?? 0) + 1);
    }
  const four = count.get(4) ?? 0;
  const five = count.get(5) ?? 0;
  return five >= 5 && five >= four / 2 ? 5 : 4;
}

/** Bullet glyphs survive extraction as blanks or odd symbols. */
// also the boxes, arrows and ticks some syllabi use ("❑" in A-Level Computer Science)
const BULLET_CHARS = "•·▪●○◦❑❒■□➢➤►▶◆♦✓✔\\u0080-\\u009f\\uf000-\\uf8ff";
const BULLET_ONLY = new RegExp(`^[\\s${BULLET_CHARS}\\-–.,\\u0000-\\u001f]*$`);
const LEADING_BULLET = new RegExp(`^[${BULLET_CHARS}]\\s*`);
const HAS_BULLET = new RegExp(`[${BULLET_CHARS}]`);

/** A piece that is only a table heading, in capitals as printed ("SUB -TOPIC", "SPECIFIC COMPETENCES"). */
// Not lone everyday words ("ACTIVITIES", "TOPIC"): topic names in capitals use them ("FITNESS" "ACTIVITIES").
const HEADER_PIECE = /^(SUB\s*[^A-Z0-9\s]?\s*TOPICS?|SPECIFIC(\s+C?OMPETENC(E|ES|IES))?|C?OMPETENC(E|ES|IES)|(SUGGESTED|LEARNING)\s+ACTIVITIES|EXPECTED(\s+STANDARDS?)?)$/;

/** Letters that symbol fonts print instead of a bullet glyph (see toLines). */
const LETTER_BULLET = /^[xzƔāv§]$/;
const LETTER_BULLET_LEAD = /^[xzƔā]\s+(?=[A-Z(])/;

interface Line {
  y: number;
  text: string;
  bullet: boolean;
}

const clean = (s: string) =>
  s
    .replace(/«/g, "…") // an ellipsis the font repair cannot place
    .replace(/[\u0080-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Words cut at the end of a narrow cell ("PRODUCTIV" / "ITY") are rejoined when
 * the joined word appears elsewhere in the same document and one half does not.
 */
const TWO_LETTER_WORDS = new Set("am an as at be by do go he if in is it me my no of on or so to up us we ai os pc ui ux".split(" "));
let vocabulary = new Map<string, number>(); // word → how often it appears
/** Compares two codes part by part ("3.8.2" after "3.8.1", "1.10" after "1.9"). */
function compareCodes(a: string, b: string): number {
  const pa = a.split(/[.-]/).map(Number), pb = b.split(/[.-]/).map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] ?? -1) !== (pb[i] ?? -1)) return (pa[i] ?? -1) - (pb[i] ?? -1);
  return 0;
}
/** "dra wing" → how often the two words stand side by side (a word the book always prints broken, Art and Design 2024 "DRA WING"). */
let pairs = new Map<string, number>();
/** Printed competence codes the reader gave another number (so the coverage check does not report them as missed). */
let recoded = new Set<string>();
/** The codes they were given. */
let movedInto = new Set<string>();
function joinText(a: string, b: string): string {
  a = clean(a);
  b = clean(b);
  if (!a) return b;
  if (!b) return a;
  if (/[A-Za-z]-$/.test(a) && /^[a-z]/.test(b)) return a + b; // "cyber-" + "security"
  const tail = a.match(/([A-Za-z]+)$/)?.[1];
  const head = b.match(/^([A-Za-z]+)/)?.[1];
  if (tail && head) {
    const whole = (tail + head).toLowerCase();
    const rare = (w: string) => {
      const lower = w.toLowerCase();
      if (lower.length <= 2) return !TWO_LETTER_WORDS.has(lower);
      return (vocabulary.get(lower) ?? 0) <= 3;
    };
    if (vocabulary.has(whole) && (rare(tail) || rare(head))) return a + b;
  }
  return `${a} ${b}`;
}
const joinAll = (parts: string[]) => parts.reduce((acc, p) => joinText(acc, p), "");

interface Header {
  /** x of each header word */
  xs: number[];
  /** where most text of each column starts (after calibrate) */
  edges: (number | null)[];
  /** where each column starts */
  starts: number[];
  headerY: number;
}

/**
 * Header words as other syllabi print them, for findLooseColumns: split over
 * two pieces or two lines ("SPECIFIC" / "COMPETENCES", "EXPECTED" / "STANDARD"),
 * other names for the topic column ("CONCEPTS" in Biology, "NOTION" in French),
 * "COMPETENCIES", "SUB - TOPIC". Each pattern is tested on one whole piece.
 */
const LOOSE_HEADER_WORDS: Array<[Column, RegExp]> = [
  // any one symbol between the words: "SUB-TOPIC", "SUB - TOPIC", "SUB ± TOPIC" (a hyphen in a broken font)
  ["subTopic", /^SUB\s*[^A-Z0-9\s]?\s*(TOPICS?|CONCEPTS?|NOTIONS?|THEMES?|STRANDS?|UNITS?)$/],
  ["topic", /^(MAIN\s+)?(TOPICS?|CONCEPTS?|NOTIONS?|THEMES?|STRANDS?|UNITS?)$/],
  ["competence", /^(SPECIFIC(\s+(COMPETENC(E|ES|IES|Y)|OUTCOMES?))?|COMPETENC(E|ES|IES|Y))$/],
  ["activities", /^(SUGGESTED\s+)?(LEARNING\s+)?ACTIVITIES$|^(SUGGESTED\s+)?LEARNING$/],
  ["standards", /^(EXPECTED(\s+STANDARDS?)?|STANDARDS?)$/],
];

/**
 * Pieces on the same line that touch (less than 12 points apart) joined into
 * one, for reading headers printed as separate pieces: "SUB" "–" "TOPIC"
 * (A-Level Computer Science).
 */
function joinTouching(items: TextItem[]): TextItem[] {
  const sorted = items.filter((i) => clean(i.str)).sort((a, b) => a.y - b.y || a.x - b.x);
  const out: TextItem[] = [];
  let tail = ""; // the last piece joined, as printed
  for (const item of sorted) {
    const last = out[out.length - 1];
    const text = clean(item.str);
    // only around a very short piece ("SUB", "–"), so whole headings side by side stay apart
    const short = tail.length <= 3 || text.length <= 3;
    if (last && short && Math.abs(last.y - item.y) < 2 && item.x - (last.x + last.width) < 12 && item.x >= last.x)
      out[out.length - 1] = { ...last, str: `${clean(last.str)} ${text}`, width: item.x + item.width - last.x };
    else out.push({ ...item });
    tail = text;
  }
  return out;
}

/**
 * The header row when the exact words are not found: pieces matching
 * LOOSE_HEADER_WORDS within one band of the page (up to 30 points tall, for
 * headers printed on two lines), each column at its leftmost piece. The topic
 * column may be missing (some syllabi print the topic as a banner above the
 * table): it then starts at the left edge.
 */
function findLooseColumns(page: PageItems): Header | null {
  const hits: Array<{ column: Column; x: number; y: number }> = [];
  for (const item of joinTouching(page.items)) {
    const text = clean(item.str).toUpperCase();
    const hit = LOOSE_HEADER_WORDS.find(([, re]) => re.test(text));
    if (hit) hits.push({ column: hit[0], x: item.x, y: item.y });
  }
  // The band with the most different columns, anchored on each hit in turn.
  let best: typeof hits = [];
  for (const anchor of hits) {
    const band = hits.filter((h) => h.y >= anchor.y && h.y - anchor.y <= 30);
    if (new Set(band.map((h) => h.column)).size > new Set(best.map((h) => h.column)).size) best = band;
  }
  const columns = new Set(best.map((h) => h.column));
  if (columns.size < 4 || (columns.size === 4 && columns.has("topic"))) return null; // only the topic column may be missing
  const xs = COLUMNS.map((c) => {
    const own = best.filter((h) => h.column === c);
    return own.length ? Math.min(...own.map((h) => h.x)) : 0;
  });
  // the columns must run left to right
  for (let i = 1; i < xs.length; i++) if (xs[i] <= xs[i - 1]) return null;
  const starts = xs.map((x, i) => (i === 0 ? -Infinity : (xs[i - 1] + x) / 2));
  return { xs, starts, edges: COLUMNS.map(() => null), headerY: Math.max(...best.map((h) => h.y)) };
}

/** The left edge of each column, from the header row; null when the page has no header. */
function findColumns(page: PageItems): Header | null {
  const found = new Map<Column, { x: number; y: number }>();
  for (const item of page.items) {
    const text = clean(item.str).toUpperCase();
    for (const [column, re] of HEADER_WORDS) {
      if (re.test(text) && !found.has(column)) found.set(column, { x: item.x, y: item.y });
    }
  }
  if (found.size < 5) return null;
  const xs = COLUMNS.map((c) => found.get(c)!.x);
  // First guess: header words sit roughly in the middle of their columns, so a
  // column starts halfway between its own header and the previous one.
  // calibrate() then tightens this from where the text really starts.
  const starts = xs.map((x, i) => (i === 0 ? -Infinity : (xs[i - 1] + x) / 2));
  return { xs, starts, edges: COLUMNS.map(() => null), headerY: Math.max(...[...found.values()].map((v) => v.y)) };
}

/**
 * Long lines sometimes spill past the halfway guess ("…hardware using" ending
 * inside the next column). Across the whole document most lines of a column
 * start at the same left edge, so each column's start is moved up to just
 * before that edge; the odd spill-over then falls back into its own column.
 */
function calibrate(pages: PageItems[], tables: Map<number, Header>): void {
  // measured from each page's own header word, because the table sits at a
  // slightly different place on every page
  const lefts: number[][] = COLUMNS.map(() => []);
  for (const page of pages) {
    const header = tables.get(page.pageNumber);
    if (!header) continue;
    for (const item of page.items) {
      if (item.y <= header.headerY + 4 || item.y >= page.height - 62 || BULLET_ONLY.test(item.str)) continue;
      const i = COLUMNS.indexOf(columnOf(item.x, header.starts));
      lefts[i].push(item.x - header.xs[i]);
    }
  }
  const edge = lefts.map((xs) => {
    if (xs.length < 8) return null;
    const sorted = [...xs].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * 0.1)];
  });
  // the single most common starting position: where ordinary lines of the column begin
  const usual = lefts.map((xs) => {
    if (xs.length < 8) return null;
    const counts = new Map<number, number>();
    for (const x of xs) counts.set(Math.round(x / 3), (counts.get(Math.round(x / 3)) ?? 0) + 1);
    const [bin] = [...counts].sort((a, b) => b[1] - a[1])[0];
    return bin * 3;
  });
  for (const header of tables.values()) {
    for (let i = 1; i < COLUMNS.length; i++) {
      const e = edge[i];
      const u = usual[i];
      if (u !== null) header.edges[i] = header.xs[i] + u;
      // only ever move a start to the right, and never past the column's own edge
      if (e === null) continue;
      const start = header.xs[i] + e - 8;
      if (start > header.starts[i] && start < header.xs[i]) header.starts[i] = start;
    }
  }
}

function columnOf(x: number, starts: number[]): Column {
  let index = 0;
  for (let i = 0; i < starts.length; i++) if (x >= starts[i] - 2) index = i;
  return COLUMNS[index];
}

/** Join the pieces of one column into lines, top to bottom. */
function toLines(items: TextItem[]): Line[] {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: TextItem[][] = [];
  for (const item of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - item.y) < 3.5) row.push(item);
    else rows.push([item]);
  }
  const lines: Line[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const firstText = row.findIndex((i) => !BULLET_ONLY.test(i.str));
    // a bullet is a real glyph before the text; blank spacer pieces do not count
    const glyph = row.slice(0, firstText === -1 ? row.length : firstText).some((i) => HAS_BULLET.test(i.str));
    if (firstText === -1) {
      if (!glyph) continue;
      // a bullet on its own line: the text that follows starts a new item
      lines.push({ y: row[0].y, text: "", bullet: true });
      continue;
    }
    let text = clean(row.slice(firstText).map((i) => i.str).join(" "));
    let bullet = glyph;
    // Bullets printed as letters from a symbol font: "x" (Biology, History), "z" (French),
    // "Ɣ" and "ā" (Hospitality). A lone one before the line's text, or at the start of
    // the text before a capital ("x Explaining …"), is a bullet, not a word.
    const piece = clean(row[firstText].str);
    const next = row[firstText + 1];
    if (LETTER_BULLET.test(piece) && next && next.x - (row[firstText].x + row[firstText].width) < 30 && /^[A-Z(]/.test(clean(next.str))) {
      bullet = true;
      text = clean(row.slice(firstText + 1).map((i) => i.str).join(" "));
    } else if (LETTER_BULLET_LEAD.test(text)) {
      bullet = true;
      text = text.replace(LETTER_BULLET_LEAD, "");
    }
    const lead = row[firstText].str.trimStart().match(LEADING_BULLET) ?? text.match(LEADING_BULLET);
    if (lead) {
      bullet = true;
      text = text.slice(lead[0].length);
    }
    lines.push({ y: row[0].y, text, bullet });
  }
  return lines;
}

/**
 * Group activity/standard lines into separate statements. Bullets mark the
 * start of each one; some pages have none, and there a new statement starts
 * after a full stop, or (for activities) at a line opening with an "-ing" verb,
 * which is how the CDC words every learning activity ("Discussing…", "Creating…").
 */
function statements(lines: Line[], kind: "activities" | "standards"): string[] {
  const out: string[] = [];
  const bulleted = lines.some((l) => l.bullet);
  let pendingBullet = false;
  for (const line of lines) {
    if (!line.text) {
      pendingBullet = true;
      continue;
    }
    const prev = out[out.length - 1] ?? "";
    const starts = bulleted
      ? line.bullet || pendingBullet
      : (/[.!?]$/.test(prev) && /^[A-Z]/.test(line.text)) || (kind === "activities" && /^[A-Z][a-z]+ing\b/.test(line.text));
    if (out.length === 0 || starts) out.push(line.text);
    else out[out.length - 1] = joinText(out[out.length - 1], line.text);
    pendingBullet = false;
  }
  return out.map((s) => s.replace(/\s+([,.;:])/g, "$1").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/[\s.…]+$/, (m) => (m.includes(".") ? "." : ""))).filter(Boolean);
}

/** Split lines into the part before the first anchor (continuation) and one part per anchor. */
function byAnchor<T extends { y: number }>(lines: Line[], anchors: T[]): { before: Line[]; parts: Map<T, Line[]> } {
  const before: Line[] = [];
  const parts = new Map<T, Line[]>(anchors.map((a) => [a, []]));
  for (const line of lines) {
    let owner: T | undefined;
    for (const a of anchors) if (a.y <= line.y + 3) owner = a;
    if (owner) parts.get(owner)!.push(line);
    else before.push(line);
  }
  return { before, parts };
}

/**
 * The codes mark the columns exactly: every competence code ("1.5.1.1") starts
 * the competence column and every sub-topic code ("1.5.1") the sub-topic
 * column. Header words are often centred over columns whose width changes
 * from page to page (Religious Education), so a guess from the header can put
 * a code on the wrong side. Where the codes on this page disagree with the
 * guess, the column starts just before the leftmost code instead.
 */
function anchorOnCodes(body: TextItem[], starts: number[]): number[] {
  const left = (re: RegExp, before = Infinity) => {
    // "1.1.0" is a topic heading (Biology, Agricultural Science), never a sub-topic code
    const xs = body.filter((i) => i.x < before && re.test(clean(i.str)) && !ZERO_TAIL.test(clean(i.str))).map((i) => i.x).sort((a, b) => a - b);
    if (!xs.length) return null;
    // The column's codes share one left edge; a misprinted code elsewhere (Food and
    // Nutrition prints sub-topic 3.1.2 as "3.1.2.1" in the sub-topic column) must not move it.
    // A stray code sits a whole column away (about 100 points); ordinary indents differ by 20 or so.
    const median = xs[Math.floor(xs.length / 2)];
    return Math.min(...xs.filter((x) => x >= median - 60));
  };
  const out = [...starts];
  const comp = COLUMNS.indexOf("competence");
  const sub = COLUMNS.indexOf("subTopic");
  const compX = left(COMP_CODE, starts[comp + 1]);
  if (compX !== null && compX > starts[sub] + 20) out[comp] = compX - 3;
  const subX = left(SUB_CODE, out[comp]);
  if (subX !== null && subX > starts[sub - 1] + 20 && subX < out[comp] - 20) out[sub] = subX - 3;
  return out;
}

/**
 * The reader checks its own work: every competence code printed in the PDF
 * should have been read; numbers in a run should not jump (1.2.1, 1.2.3 means
 * 1.2.2 is missing); and pages inside the table should have readable text.
 * Nothing here changes the map: it tells the reviewer what to add by hand.
 */
function checkCoverage(pages: PageItems[], topics: MapTopic[], tablePages: number[]): Coverage {
  const comps = topics.flatMap((t) => t.subTopics.flatMap((s) => s.competences));
  const read = new Set(comps.map((c) => c.code));
  const printed = new Map<string, number>(); // code → page
  for (const page of pages)
    for (const item of page.items) {
      const text = clean(item.str);
      const m = text.match(COMP_CODE);
      if (m && !ZERO_TAIL.test(text) && !printed.has(m[1])) printed.set(m[1], page.pageNumber);
    }
  const missed = [...printed].filter(([code]) => !read.has(code) && !recoded.has(code)).map(([code, page]) => `${code} (page ${page})`);

  // Jumps in numbering: topics within a Form, sub-topics within a topic, competences within a sub-topic.
  const gaps: string[] = [];
  const checkRun = (codes: string[]) => {
    const byParent = new Map<string, number[]>();
    for (const code of codes) {
      const parts = code.split(".");
      const parent = parts.slice(0, -1).join(".");
      byParent.set(parent, [...(byParent.get(parent) ?? []), Number(parts[parts.length - 1])]);
    }
    for (const [parent, numbers] of byParent) {
      const have = [...new Set(numbers)].sort((a, b) => a - b);
      const top = have[have.length - 1];
      const missing = top - have.length;
      // one misprinted code ("2.21" for "2.2.1") makes a long jump: report the jump once
      if (missing > 3) gaps.push(`${parent}.${top} (numbering jumps from ${parent}.${have[have.length - 2] ?? 0}; misprinted?)`);
      else for (let n = 1; n < top; n++) if (!have.includes(n) && !recoded.has(`${parent}.${n}`)) gaps.push(`${parent}.${n}`);
    }
  };
  checkRun(topics.map((t) => t.code));
  checkRun(topics.flatMap((t) => t.subTopics.map((s) => s.code)));
  checkRun(comps.map((c) => c.code));

  // Pages between the first and last table page with no readable text.
  const first = Math.min(...tablePages);
  const last = Math.max(...tablePages);
  // An empty page between tables is usually a picture or a divider ("FORM 2"):
  // it only matters when numbers are also missing.
  const unreadablePages = (gaps.length === 0 ? [] : pages)
    .filter((p) => p.pageNumber > first && p.pageNumber < last && !tablePages.includes(p.pageNumber))
    .filter((p) => {
      const text = p.items.map((i) => i.str).join("");
      const letters = (text.match(/[A-Za-z]/g) ?? []).length;
      const controls = (text.match(/[\u0003-\u0008\u000b\u000c\u000e-\u001f]/g) ?? []).length;
      return p.items.length === 0 || controls > letters / 3;
    })
    .map((p) => p.pageNumber);

  return {
    competences: comps.length,
    complete: comps.filter((c) => c.text && c.activities.length && c.standards.length).length,
    printed: printed.size,
    missed,
    gaps,
    unreadablePages,
  };
}

/** The coverage check in words, first in the reviewer's list. */
function coverageWarnings(c: Coverage): string[] {
  const out: string[] = [];
  const list = (xs: string[]) => (xs.length > 12 ? `${xs.slice(0, 12).join(", ")} and ${xs.length - 12} more` : xs.join(", "));
  if (c.missed.length) out.push(`Printed in the PDF but not read: competence ${list(c.missed)}. Add them by hand.`);
  if (c.gaps.length) out.push(`Numbers skipped: ${list(c.gaps)}. Check the syllabus: they may be on a page that could not be read, or misprinted.`);
  if (c.unreadablePages.length) out.push(`Pages with no readable text (scanned or a broken font): ${c.unreadablePages.join(", ")}. Add what they hold by hand.`);
  return out;
}

/**
 * The book's running header and footer ("ART AND DESIGN SYLLABUS - Ordinary Level
 * Secondary Education: FORMS 1 - 4"): the same text, at least 12 characters, on
 * 40% or more of the pages that hold competence codes. Some books print it inside
 * the table area, where it was read into topic and sub-topic names.
 */
function runningText(pages: PageItems[]): Set<string> {
  const tablePages = pages.filter((p) => p.items.some((i) => /^\d{1,2}(?:-\d{1,2})?(\.\d{1,2}){3,4}\b/.test(clean(i.str))));
  // same text AT THE SAME HEIGHT: words that simply recur in the content ("successfully.") move about
  const onPages = new Map<string, Set<number>>();
  for (const page of tablePages)
    for (const item of page.items) {
      const text = clean(item.str);
      if (text.length < 12) continue;
      const key = `${Math.round(item.y / 4)}|${text}`;
      if (!onPages.has(key)) onPages.set(key, new Set());
      onPages.get(key)!.add(page.pageNumber);
    }
  const enough = Math.max(3, tablePages.length * 0.4);
  return new Set([...onPages].filter(([, set]) => set.size >= enough).map(([key]) => key.slice(key.indexOf("|") + 1)));
}

/** One syllabus inside a PDF that holds several (Commerce and Principles of Accounts share one book). */
interface Part {
  title: string;
  pages: PageItems[];
}

/** The competence codes at the start of pieces on a page, in reading order. */
const pageCodes = (page: PageItems) =>
  [...page.items]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((i) => clean(i.str).match(/^(\d{1,2}(?:\.\d{1,2}){3,4})\.?(?![.\d])/)?.[1])
    .filter((c): c is string => Boolean(c));

/** A title page: a few large words in capitals ("PRINCIPLES OF ACCOUNTS"), not "FORM 1". */
function titleOf(page: PageItems): string | null {
  const words = page.items.map((i) => clean(i.str)).filter(Boolean);
  if (words.length === 0 || words.length > 8) return null;
  const lines = words.filter((w) => /^[A-Z][A-Z &,'-]{4,60}$/.test(w) && !/^FORMS?\b|^GRADE\b|^FORM \d/.test(w));
  return lines[0] ?? null;
}

/**
 * Splits a PDF holding more than one syllabus into parts: a part ends where the
 * competence codes start again at Form 1 after reaching a later Form. Each
 * part takes the title page just before it, if there is one.
 */
function splitParts(pages: PageItems[]): Part[] {
  const starts: number[] = [0];
  let highestForm = 0;
  let codesInPart = 0;
  for (let i = 0; i < pages.length; i++) {
    const codes = pageCodes(pages[i]);
    if (!codes.length) continue;
    const form = Number(codes[0].split(".")[0]);
    if (form === 1 && highestForm >= 2 && codesInPart >= 10) {
      // the new part starts after the last page with codes, so its title and key-competence pages go with it
      let from = i;
      while (from > starts[starts.length - 1] + 1 && pageCodes(pages[from - 1]).length === 0) from--;
      starts.push(from);
      highestForm = 0;
      codesInPart = 0;
    }
    highestForm = Math.max(highestForm, ...codes.map((c) => Number(c.split(".")[0])));
    codesInPart += codes.length;
  }
  return starts.map((from, n) => {
    const slice = pages.slice(from, starts[n + 1] ?? pages.length);
    const firstCodes = slice.findIndex((p) => pageCodes(p).length > 0);
    const title = slice.slice(0, Math.max(0, firstCodes)).map(titleOf).filter(Boolean).pop() ?? "";
    return { title, pages: slice };
  });
}

/** How well a part fits the document's subject: subject words found in its title and topic names. */
function fit(subject: string, part: Part, result: ParsedSyllabus): number {
  // the subject's other names count too: "POA" or "Accounts" find the Principles of Accounts part (subjectGroups.ts)
  const words = [...new Set(subjectNamesFor(subject).join(" ").toLowerCase().match(/[a-z]{4,}/g) ?? [])];
  const text = `${part.title} ${result.topics.map((t) => t.name).join(" ")}`.toLowerCase();
  return words.filter((w) => text.includes(w)).length + (part.title.toLowerCase().includes(subject.toLowerCase()) ? 5 : 0);
}

/**
 * Reads a syllabus PDF into a draft map. When the PDF holds more than one
 * syllabus (codes start again), the part that fits `subject` (the document's
 * subject label) is read, and a warning names the others.
 */
export function parseSyllabus(pages: PageItems[], subject = ""): ParsedSyllabus {
  const result = parseCompetenceSyllabus(pages, subject);
  // The 2013 outcomes-based books (THEME | TOPIC | SPECIFIC OUTCOMES | KNOWLEDGE | SKILLS | VALUES)
  // have no competence table: read them with their own reader. Competence syllabi never get here.
  if (result.topics.length === 0 && isOutcomeSyllabus(pages)) {
    const outcomes = parseOutcomeSyllabus(pages, subject);
    if (outcomes.topics.length) return outcomes;
  }
  return result;
}

function parseCompetenceSyllabus(pages: PageItems[], subject: string): ParsedSyllabus {
  const parts = splitParts(pages);
  if (parts.length === 1) return parseOne(pages);
  const read = parts.map((part) => ({ part, result: parseOne(part.pages) })).filter((r) => r.result.topics.length > 0);
  if (read.length <= 1) return read[0]?.result ?? parseOne(pages);
  const range = (p: Part) => `pages ${p.pages[0].pageNumber}–${p.pages[p.pages.length - 1].pageNumber}`;
  const name = (p: Part, i: number) => p.title ? tidyName(p.title) : `part ${i + 1}`;
  const best = read.reduce((a, b) => (fit(subject, b.part, b.result) > fit(subject, a.part, a.result) ? b : a));
  const others = read.filter((r) => r !== best).map((r) => `${name(r.part, read.indexOf(r))} (${range(r.part)})`);
  best.result.warnings.unshift(
    `This PDF holds ${read.length} syllabi. This map is ${name(best.part, read.indexOf(best))} (${range(best.part)}); also in the PDF: ${others.join(", ")}. To map another, upload the same PDF again labelled with that subject.`,
  );
  return best.result;
}

function parseOne(pages: PageItems[]): ParsedSyllabus {
  const topics = new Map<string, MapTopic>();
  const subTopics = new Map<string, MapSubTopic>();
  const warnings: string[] = [];
  const tablePages: number[] = [];

  let starts: number[] | null = null;
  let lastCompetence: MapCompetence | null = null;
  let lastSubTopic: MapSubTopic | null = null;
  let lastTopicName: { topic: MapTopic } | null = null;
  /** A sub-topic name printed without its code under a new topic (see Sub-topics below). */
  let uncoded: string[] = [];
  /** Misprinted sub-topic codes and the code they were read as (see Sub-topics below). */
  const renumbered = new Map<string, string>();

  const topicFor = (code: string): MapTopic => {
    let topic = topics.get(code);
    if (!topic) {
      const [from, to] = code.split(".")[0].split("-").map(Number);
      topic = { code, name: "", form: from, ...(to > from ? { toForm: to } : {}), subTopics: [] };
      topics.set(code, topic);
    }
    return topic;
  };
  const subTopicFor = (code: string): MapSubTopic => {
    let sub = subTopics.get(code);
    if (!sub) {
      sub = { code, name: "", competences: [] };
      subTopics.set(code, sub);
      topicFor(parentOf(code)).subTopics.push(sub);
    }
    return sub;
  };

  const running = runningText(pages);
  const depth = codeDepth(pages);
  TOPIC_CODE = codeRe(depth - 2);
  SUB_CODE = codeRe(depth - 1);
  COMP_CODE = codeRe(depth);
  TOPIC_ZERO_CODE = new RegExp(`^(\\d{1,2}(?:\\.\\d{1,2}){${depth - 3}})\\.0\\.?(?![.\\d])\\s*(.*)$`);
  vocabulary = new Map();
  pairs = new Map();
  recoded = new Set();
  movedInto = new Set();
  for (const page of pages)
    for (const item of page.items) {
      const words = item.str.toLowerCase().match(/[a-z]{2,}/g) ?? [];
      words.forEach((word, i) => {
        vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
        if (i) pairs.set(`${words[i - 1]} ${word}`, (pairs.get(`${words[i - 1]} ${word}`) ?? 0) + 1);
      });
    }
  const headers = new Map<number, Header>();
  for (const page of pages) {
    const header = findColumns(page);
    if (header) headers.set(page.pageNumber, header);
  }
  // Calibrated from the exact headers only: they sit in the same place on every
  // page. Loose headers are often centred over columns whose width changes from
  // page to page, so one offset for the whole document would misplace their edges.
  calibrate(pages, headers);
  // Pages without the exact header words: try the looser ones (split over two
  // pieces or lines, other names). Commerce, Food and Nutrition and Musical Arts
  // mix both kinds of page; Religious Education has the exact words on one page only.
  // Their edges are the halfway guess, then corrected from the codes (anchorOnCodes).
  const loose = new Map<number, Header>();
  for (const page of pages) {
    if (headers.has(page.pageNumber)) continue;
    const header = findLooseColumns(page);
    if (header) loose.set(page.pageNumber, header);
  }
  // Loose headers that sit in the same place on every page (Food and Nutrition,
  // Hospitality) can be calibrated together like exact ones; ones that move
  // about (Religious Education) cannot.
  const steady = COLUMNS.slice(1).every((_, i) => {
    const xs = [...loose.values()].map((h) => h.xs[i + 1]);
    return xs.length > 0 && Math.max(...xs) - Math.min(...xs) <= 15;
  });
  if (steady) calibrate(pages, loose);
  for (const [page, header] of loose) headers.set(page, header);

  for (const page of pages) {
    const header = headers.get(page.pageNumber) ?? null;
    const text = page.items.map((i) => i.str).join(" ");
    if (header) starts = header.starts;
    else if (!starts || !/\b\d+\.\d+\.\d+\.\d+\b/.test(text)) continue; // a cover, intro or summary page

    const top = header ? header.headerY + 4 : 0;
    const bottom = page.height - 62; // the running footer and page number
    const columns = new Map<Column, TextItem[]>(COLUMNS.map((c) => [c, []]));
    // A header row repeated lower down the page (the table starts again), and the
    // running header or footer of the book, are not content.
    // Text under 2 points high is a watermark drawn as lettering (Art and Design 2024 crosses every page
    // with a faint diagonal "/ȱ5"); a bare page number low on the page sits just above the footer cut.
    const body = page.items.filter(
      (item) =>
        item.y > top && item.y < bottom && item.str.length > 0 && !HEADER_PIECE.test(clean(item.str)) && !running.has(clean(item.str)) &&
        !(item.height > 0 && item.height < 2) && !(/^\d{1,3}$/.test(clean(item.str)) && item.y > page.height - 90),
    );
    const pageStarts = anchorOnCodes(body, starts);
    for (const item of body) {
      let x = item.x;
      if (BULLET_ONLY.test(item.str) || LETTER_BULLET.test(clean(item.str))) {
        // a bullet goes with the text just to its right
        const next = body
          .filter((o) => o !== item && !BULLET_ONLY.test(o.str) && Math.abs(o.y - item.y) < 3.5 && o.x > item.x && o.x - item.x < 30)
          .sort((a, b) => a.x - b.x)[0];
        if (next) x = next.x;
      }
      columns.get(columnOf(x, pageStarts))!.push(item);
    }
    const edges = header?.edges ?? COLUMNS.map(() => null);
    // Text that runs on from the column to its left (same line, starting right
    // where that text ends) belongs to the column to its left.
    // (Only for the wide text columns: topic and sub-topic cells are narrow and
    // their words sit right against the next column.)
    for (let i = COLUMNS.length - 1; i >= 3; i--) {
      const here = columns.get(COLUMNS[i])!;
      const left = columns.get(COLUMNS[i - 1])!;
      const edge = edges[i];
      const spill = here.filter((item) =>
        // text at the column's usual left edge is the column's own
        (edge === null || item.x < edge - 6) &&
        !BULLET_ONLY.test(item.str) &&
        !LETTER_BULLET.test(clean(item.str)) && // a bullet starts its own column's text
        left.some((l) => l.str.trim() && Math.abs(l.y - item.y) < 3.5 && l.x < item.x && l.x + l.width >= item.x - 6),
      );
      for (const item of spill) {
        here.splice(here.indexOf(item), 1);
        left.push(item);
      }
    }
    const lines = new Map<Column, Line[]>(COLUMNS.map((c) => [c, toLines(columns.get(c)!)]));
    if (COLUMNS.every((c) => lines.get(c)!.every((l) => !l.text))) continue;
    // Codes misprinted with a space or a letter I ("3. 1.0", "2.4. 2", "2.3.I",
    // Agricultural Science 2024) are read as the codes they stand for.
    for (const column of ["topic", "subTopic", "competence"] as const)
      for (const line of lines.get(column)!) line.text = mendCode(line.text);
    tablePages.push(page.pageNumber);

    // Topics: names only. Which topic a sub-topic belongs to comes from its code.
    const topicAnchors: Array<{ y: number; code: string }> = [];
    for (const line of lines.get("topic")!) {
      if (!line.text) continue;
      const m = line.text.match(TOPIC_CODE) ?? line.text.match(TOPIC_ZERO_CODE);
      if (m) {
        topicAnchors.push({ y: line.y, code: m[1] });
        const topic = topicFor(m[1]);
        topic.name = joinText(topic.name, m[2]);
        lastTopicName = { topic };
      } else if (lastTopicName) {
        lastTopicName.topic.name = joinText(lastTopicName.topic.name, line.text);
      }
    }
    lastTopicName = null; // names never continue onto the next page

    // Sub-topics
    const subAnchors: Array<{ y: number; sub: MapSubTopic; rest: string }> = [];
    for (const line of lines.get("subTopic")!) {
      let m = line.text.match(SUB_CODE);
      // A sub-topic printed with its first competence's number (Food and Nutrition 2024 prints
      // sub-topic 3.1.2 as "3.1.2.1 Food Hygiene"): read as that sub-topic when it has no name yet.
      if (!m) {
        const long = line.text.match(COMP_CODE);
        const sub = long ? parentOf(long[1]) : "";
        if (long && long[2] && !ZERO_TAIL.test(line.text) && !subTopics.get(sub)?.name) {
          warnings.push(`Sub-topic ${sub} is printed with a competence number ("${long[1]} ${long[2]}", page ${page.pageNumber}); it was read as sub-topic ${sub}. Check it.`);
          m = [line.text, sub, long[2]] as unknown as RegExpMatchArray;
        }
      }
      if (!m || ZERO_TAIL.test(line.text)) continue;
      let code = m[1];
      // Misprinted codes (Physics 2024 prints Renewable Energy's 4.4.1 as "4.2.1",
      // a code already used): when the code is already taken and the topic on this
      // row is another one, number the sub-topic under the row's topic instead.
      const rowTopic = [...topicAnchors].reverse().find((t) => t.y <= line.y + 3);
      if (subTopics.has(code) && rowTopic && !code.startsWith(`${rowTopic.code}.`)) {
        const fixed = `${rowTopic.code}.${topicFor(rowTopic.code).subTopics.length + 1}`;
        warnings.push(`Sub-topic code ${code} is printed twice; the one under topic ${rowTopic.code} (page ${page.pageNumber}) was read as ${fixed}. Check it.`);
        renumbered.set(code, fixed);
        code = fixed;
      } else if (!rowTopic || code.startsWith(`${rowTopic.code}.`)) {
        renumbered.delete(code);
      }
      // A sub-topic code printed again for the next sub-topic (Art and Design 2024 prints "3.8.1
      // Photography" and, a page later, "3.8.1 Filming" beside competence 3.8.2.1): when the code is
      // already named and the competence on its row belongs to a later sub-topic of the same topic,
      // the row is that sub-topic.
      const rowComp = lines.get("competence")!.map((l) => ({ l, m: l.text.match(COMP_CODE) })).find(({ l, m }) => m && Math.abs(l.y - line.y) < 6);
      const compSub = rowComp?.m ? parentOf(rowComp.m[1]) : "";
      if (compSub && compSub !== code && subTopics.get(code)?.name && parentOf(compSub) === parentOf(code) && compareCodes(compSub, code) > 0 && !subTopics.get(compSub)?.name) {
        warnings.push(`Sub-topic code ${code} is printed again on page ${page.pageNumber} beside competence ${rowComp!.m![1]}; that row was read as sub-topic ${compSub}. Check it.`);
        code = compSub;
      }
      subAnchors.push({ y: line.y, sub: subTopicFor(code), rest: m[2] });
    }
    {
      const { before, parts } = byAnchor(lines.get("subTopic")!.filter((l) => l.text), subAnchors);
      // Text at the top of a page carries on the last sub-topic's name, unless a
      // new topic starts on the page at or above it: then it is the name of that
      // topic's first sub-topic, printed without its code (History 2024: "The
      // History of Copper mining in Zambia", 3.1.1). It is given to that sub-topic
      // once its competences are read, below.
      const newTopicY = topicAnchors.length ? Math.min(...topicAnchors.map((t) => t.y)) : Infinity;
      const carried = before.filter((l) => l.y < newTopicY - 3);
      uncoded = before.filter((l) => l.y >= newTopicY - 3).map((l) => l.text);
      if (lastSubTopic) lastSubTopic.name = joinAll([lastSubTopic.name, ...carried.map((l) => l.text)]);
      for (const [anchor, own] of parts) {
        const rest = own.filter((l) => !SUB_CODE.test(l.text) && l.y !== anchor.y).map((l) => l.text);
        anchor.sub.name = joinAll([anchor.sub.name, anchor.rest, ...rest]);
        lastSubTopic = anchor.sub;
      }
    }

    // Competences
    const compAnchors: Array<{ y: number; comp: MapCompetence; rest: string }> = [];
    for (const line of lines.get("competence")!) {
      let m = line.text.match(COMP_CODE);
      // A competence printed with a sub-topic's code (Civic Education 2024 prints Child Abuse 3.4.1's
      // competence "3.4.2 Apply ways of protecting oneself", and Teenage Pregnancies 3.4.3's "3.4.4"):
      // a sub-topic-length code in the competence column, beside a sub-topic of the same topic with a
      // lower code, is that sub-topic's next competence. The printed code is not a missing sub-topic.
      if (!m) {
        const short = line.text.match(SUB_CODE);
        // the sub-topic on the row, or above it on the page ("3.6.4 Communicate responsibly online"
        // under "3.6.3 Use different media", both Media in Governance 3.6.2's)
        const rowSub = short && [...subAnchors].reverse().find((a) => a.y <= line.y + 6);
        if (short && rowSub && parentOf(rowSub.sub.code) === parentOf(short[1]) && compareCodes(short[1], rowSub.sub.code) > 0 && !subTopics.get(short[1])?.name) {
          const fixed = `${rowSub.sub.code}.${rowSub.sub.competences.length + 1}`;
          warnings.push(`Competence beside sub-topic ${rowSub.sub.code} is printed "${short[1]}" (page ${page.pageNumber}); it was read as ${fixed}. Check it.`);
          recoded.add(short[1]);
          m = [line.text, fixed, short[2]] as unknown as RegExpMatchArray;
        }
      }
      if (!m) continue;
      let code = m[1];
      let subCode = parentOf(code);
      // On the same row as a sub-topic with another code: the competence code is
      // misprinted (Physics 2024: Electric Cells 3.3.2's competence is printed
      // "3.2.1.1", a Static Electricity code) or its sub-topic was renumbered above.
      const rowSub = subAnchors.find((a) => Math.abs(a.y - line.y) < 6);
      const moved = renumbered.get(subCode);
      // Or it carries a code from ANOTHER topic while the sub-topic beside it has none yet (Civic
      // Education 2024 prints Electoral Systems 2.2.3's competence "2.3.1.1", the code of the next
      // topic's first competence, which is printed again a page later).
      // A later topic's code moves; an earlier topic's code moves only when its own sub-topic already has
      // another competence (Religious Education prints Wealth 3.5.1's first competence "3.4.3.2"). An earlier
      // sub-topic's ONLY competence level with the next row stays (Fashion and Fabrics 3.1.1.1).
      const ownHasOther = !!subTopics.get(subCode)?.competences.some((c) => c.code !== code);
      const otherTopic = !!rowSub && parentOf(subCode) !== parentOf(rowSub.sub.code) && (compareCodes(subCode, rowSub.sub.code) > 0 || ownHasOther) && rowSub.sub.competences.length === 0;
      if (rowSub && rowSub.sub.code !== subCode && (moved === rowSub.sub.code || otherTopic || subTopics.get(subCode)?.competences.some((c) => c.code === code))) {
        const fixed = `${rowSub.sub.code}.${rowSub.sub.competences.length + 1}`;
        if (otherTopic) recoded.add(code);
        if (moved !== rowSub.sub.code)
          warnings.push(otherTopic
            ? `Competence beside sub-topic ${rowSub.sub.code} carries another topic's code, ${code} (page ${page.pageNumber}); it was read as ${fixed}. Check it.`
            : `Competence code ${code} is printed twice; the one beside sub-topic ${rowSub.sub.code} (page ${page.pageNumber}) was read as ${fixed}. Check it.`);
        code = fixed;
        subCode = rowSub.sub.code;
      } else if (moved && !rowSub) {
        code = `${moved}.${code.split(".")[3]}`;
        subCode = moved;
      } else {
        // Competences numbered under the sub-topic before (Art and Design 2024 numbers the competences of
        // 1.2.3 and 1.2.4 "1.2.2.2"–"1.2.2.4"): when the nearest sub-topic at or above the row is a LATER
        // sub-topic of the same topic, and the code's own sub-topic already has a competence, the
        // competence belongs to the sub-topic beside it. Only while that sub-topic has no competence printed
        // under its own code: Religious Education 2024 prints 1.2.1.3 below 1.2.2.1 on purpose.
        const above = [...subAnchors].reverse().find((a) => a.y <= line.y + 3);
        const own = subTopics.get(subCode);
        if (above && above.sub.code !== subCode && parentOf(above.sub.code) === parentOf(subCode) && compareCodes(above.sub.code, subCode) > 0 && own?.competences.length && !own.competences.some((c) => c.code === code && c.page === page.pageNumber && c.text) && above.sub.competences.every((c) => movedInto.has(c.code))) {
          const fixed = `${above.sub.code}.${above.sub.competences.length + 1}`;
          warnings.push(`Competence ${code} sits beside sub-topic ${above.sub.code} (page ${page.pageNumber}); it was read as ${fixed}. Check it.`);
          recoded.add(code);
          movedInto.add(fixed);
          code = fixed;
          subCode = above.sub.code;
        }
      }
      const sub = subTopicFor(subCode);
      let comp = sub.competences.find((c) => c.code === code);
      if (!comp) {
        comp = { code, text: "", activities: [], standards: [], page: page.pageNumber };
        sub.competences.push(comp);
      }
      compAnchors.push({ y: line.y, comp, rest: m[2] });
    }
    {
      const { before, parts } = byAnchor(lines.get("competence")!.filter((l) => l.text), compAnchors);
      if (lastCompetence) lastCompetence.text = joinAll([lastCompetence.text, ...before.map((l) => l.text)]);
      for (const [anchor, own] of parts) {
        const rest = own.filter((l) => !COMP_CODE.test(l.text) && !(l.y === anchor.y && SUB_CODE.test(l.text))).map((l) => l.text);
        anchor.comp.text = joinAll([anchor.comp.text, anchor.rest, ...rest]);
      }
    }

    // Activities and expected standards hang off the competences.
    for (const column of ["activities", "standards"] as const) {
      const { before, parts } = byAnchor(lines.get(column)!, compAnchors);
      const add = (comp: MapCompetence | null, own: Line[], continues: boolean) => {
        if (!comp || own.length === 0) return;
        const list = column === "activities" ? comp.activities : comp.standards;
        const found = statements(own, column);
        // A table row cut by the page break carries on the last statement,
        // unless the new page opens with a bullet.
        if (continues && list.length && found.length && !own.find((l) => l.text)?.bullet && !own[0]?.bullet) {
          list[list.length - 1] = joinText(list[list.length - 1], found.shift()!);
        }
        list.push(...found);
      };
      add(lastCompetence, before, true);
      for (const [anchor, own] of parts) add(anchor.comp, own, false);
    }
    if (compAnchors.length) lastCompetence = compAnchors[compAnchors.length - 1].comp;
    if (uncoded.length) {
      const first = compAnchors.map((a) => subTopics.get(parentOf(a.comp.code))).find((s) => s && !s.name);
      if (first) {
        first.name = joinAll(uncoded);
        warnings.push(`Sub-topic ${first.code} is printed without its code (page ${page.pageNumber}); its name was read from beside it. Check it.`);
      }
      uncoded = [];
    }
  }

  // Order everything by code and check it over.
  const byCode = (a: { code: string }, b: { code: string }) => {
    const x = a.code.split(".").map(parseFloat); // "3-4" sorts as 3
    const y = b.code.split(".").map(parseFloat);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
    return 0;
  };
  const list = [...topics.values()].sort(byCode);
  list.forEach((topic, i) => {
    // A topic with no heading of its own whose sub-topics carry on the topic
    // before it in the same Form (History 2024 numbers UNIP's later sub-topics
    // 3.6.1–3.6.5 under 3.5's table, with no 3.6 heading).
    const before = list[i - 1];
    if (topic.name.trim()) return;
    // A heading the table reading missed (A Level Computer Science prints
    // "5.19 Cloud Computing" right at the foot of a page) is taken from the text.
    const printed = printedHeading(pages, topic.code);
    if (printed) {
      topic.name = printed;
      warnings.push(`Topic ${topic.code}'s name was read from the text outside the table ("${tidyName(printed)}"). Check it.`);
    } else if (before && before.form === topic.form && before.name.trim()) {
      topic.name = before.name;
      warnings.push(`Topic ${topic.code} has no heading in the syllabus; its sub-topics carry on topic ${before.code}, so it was given that name. Check it.`);
    }
  });
  for (const topic of list) {
    topic.subTopics.sort(byCode);
    // the Form number printed again against the name ("2.6 2CONSUMER PROTECTION", Commerce 2024)
    topic.name = topic.name.replace(new RegExp(`^\\s*${topic.form}(?=[A-Z]{3})`), "");
    topic.name = fixMisprints(tidyName(mendDash(unscrambleWords(topic.name))), `Topic ${topic.code}`, warnings);
    if (!topic.name) warnings.push(`Topic ${topic.code} has no name.`);
    // Forms 1–4 (O Level) and 5–6 (A Level)
    if (topic.form < 1 || topic.form > 6) warnings.push(`Topic ${topic.code} does not start with a Form number 1–6.`);
    for (const sub of topic.subTopics) {
      sub.competences.sort(byCode);
      sub.name = fixMisprints(tidyName(mendDash(unscrambleWords(sub.name))), `Sub-topic ${sub.code}`, warnings);
      if (!sub.name) warnings.push(`Sub-topic ${sub.code} has no name.`);
      if (sub.competences.length === 0) warnings.push(`Sub-topic ${sub.code} has no specific competences.`);
      for (const comp of sub.competences) {
        comp.text = mendDash(unscrambleWords(comp.text.replace(/\s+([,.;:])/g, "$1").trim()));
        comp.activities = comp.activities.map((a) => mendDash(unscrambleWords(a)));
        comp.standards = comp.standards.map((a) => mendDash(unscrambleWords(a)));
        if (!comp.text) warnings.push(`Competence ${comp.code} has no text (page ${comp.page}).`);
        if (comp.activities.length === 0) warnings.push(`Competence ${comp.code} has no learning activities (page ${comp.page}).`);
        if (comp.standards.length === 0) warnings.push(`Competence ${comp.code} has no expected standard (page ${comp.page}).`);
      }
    }
  }
  const coverage = checkCoverage(pages, list, tablePages);
  warnings.push(...coverageWarnings(coverage));
  return { topics: list, warnings, tablePages, coverage };
}

/**
 * Words still stored 29 places lower by a CorelDRAW font ("OLIH" for "life",
 * "DSSURSULDWHO\\" for "appropriately"): too short for textRepair's letter test.
 * A word is changed back only when its real form is a common word elsewhere in
 * the same syllabus and more common than the scrambled form.
 */
/**
 * A topic heading printed anywhere in the PDF ("5.19 Cloud Computing", in the
 * table or the contents list), for a topic whose name the table reading missed.
 * The code may be its own piece of text with the name in the next piece.
 */
function printedHeading(pages: PageItems[], code: string): string {
  const esc = code.replace(/[.-]/g, "\\$&");
  const whole = new RegExp(`^${esc}\\.?\\s+([A-Za-z][A-Za-z ,'’&()-]{2,}?)\\s*(?:\\.{3,}.*)?$`);
  const alone = new RegExp(`^${esc}\\.?$`);
  for (const page of pages)
    for (const item of page.items) {
      const s = clean(item.str);
      const m = s.match(whole);
      if (m) return m[1].trim();
      if (alone.test(s)) {
        const next = page.items
          .filter((o) => clean(o.str) && Math.abs(o.y - item.y) < 3.5 && o.x > item.x && o.x - (item.x + item.width) < 30)
          .sort((a, b) => a.x - b.x)[0];
        const name = next && clean(next.str).replace(/\s*\.{3,}.*$/, "");
        if (name && /^[A-Za-z][A-Za-z ,'’&()-]{2,}$/.test(name)) return name.trim();
      }
    }
  return "";
}

/**
 * A code at the start of a line, misprinted with a space after a dot or a
 * letter I or l for the figure 1, written as the code it stands for:
 * "3. 1.0 SOIL" → "3.1.0 SOIL", "2.4. 2 Animal" → "2.4.2 Animal",
 * "2.3.I Climate" → "2.3.1 Climate". Other lines are left as they are.
 */
export function mendCode(text: string): string {
  const m = text.match(/^(\d{1,2}(?:-\d{1,2})?(?:\.\s?(?:\d{1,2}|[Il](?=[.\s]|$))){1,4})(?=[.\s]|$)/);
  if (!m || !/\.\s|[Il]/.test(m[1])) return text;
  return m[1].replace(/\s/g, "").replace(/\.[Il](?=\.|$)/g, ".1") + text.slice(m[1].length);
}

/** The dash some fonts store as "±" between words: "Man ± made" → "Man-made", "Design ± CAD" → "Design – CAD". */
const mendDash = (text: string) => text.replace(/([A-Za-z])\s*±\s*(made)\b/gi, "$1-$2").replace(/([A-Za-z)])\s*±\s*([A-Za-z(])/g, "$1 – $2");

function unscrambleWords(text: string): string {
  // whole words only: never part of a word that has other letters ("DffL[HV" stays)
  const out = text.replace(/(?<![A-Za-z\\[\]^])[D-Z\\[\]^]{3,}(?![A-Za-z\\[\]^])/g, (word) => {
    const real = [...word].map((c) => String.fromCodePoint(c.codePointAt(0)! + 29)).join("");
    if (!/^[a-z]+$/.test(real)) return word;
    const seen = vocabulary.get(real) ?? 0;
    return seen >= 3 && seen > (vocabulary.get(word.toLowerCase()) ?? 0) ? real : word;
  });
  // A capitalised word: its capital is stored as a symbol or digit ("=DPELD" = "Zambia", "3URMHFW" =
  // "Project", "0R]DPELTXH" = "Mozambique"; History, Geography, Civic Education and others, 2024).
  // Changed back only when the real word is used in normal text elsewhere in the syllabus, so a real
  // abbreviation in brackets ("(NPK", "(SQL", "(HIV") is never touched.
  return out.replace(/(?<![A-Za-z0-9\\[\]^])[$%&'*+,\-./0-9:;<=][D-Z\\[\]^]{2,}(?![A-Za-z\\[\]^])/g, (word) => {
    const real = [...word].map((c) => String.fromCodePoint(c.codePointAt(0)! + 29)).join("");
    if (!/^[A-Z][a-z]{2,}$/.test(real)) return word;
    return (vocabulary.get(real.toLowerCase()) ?? 0) >= 1 ? real : word;
  });
}

/** True when b is a with one letter added, dropped or changed. */
/** True when b is a with two neighbouring letters swapped ("entreprenuership" / "entrepreneurship"). */
function swappedOnce(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  const diff = [...a].map((c, i) => (c === b[i] ? -1 : i)).filter((i) => i >= 0);
  return diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
}

function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length < b.length ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
}

/** How often a word's family appears: every word starting with its stem (all but its last 4 letters, at least 6). */
function familyCount(word: string): number {
  const stem = word.slice(0, Math.max(6, word.length - 4));
  let k = 0;
  for (const [w, n] of vocabulary) if (w.startsWith(stem)) k += n;
  return k;
}

/**
 * Corrects a misprinted word in a topic or sub-topic name ("Lectromagnetism"
 * in the 2024 Physics syllabus, "Agricuture" in Agricultural Science): a word
 * of 6+ letters whose family hardly appears in the syllabus, when a word one
 * letter different has a family at least 3 times as common ("electromagnet",
 * "electromagnetic" … appear 15 times; "lectromagnet…" only in the misprint).
 * Singular/plural pairs ("kinematic"/"kinematics") are left alone. A capital
 * that slipped across a space ("cellS tructure") is put back first. Every
 * correction is reported as a warning, so the person reviewing the map sees it.
 */
/**
 * A word broken over two lines of the topic column ("ENTREPRENE / URSHIP"), when the whole
 * word is used elsewhere in the book and neither half is; also a word printed broken every
 * time ("DRA WING", Art and Design 2024), whose halves are only ever seen together.
 */
function joinBrokenWords(name: string): string {
  const parts = name.split(" ");
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i], b = parts[i + 1];
    if (b === undefined || !/^[A-Za-z]{3,}$/.test(a) || !/^[A-Za-z]{3,}$/.test(b)) { out.push(a); continue; }
    const whole = (a + b).toLowerCase();
    const common = (w: string) => (vocabulary.get(w.toLowerCase()) ?? 0) > 2;
    // A half counts as a word of its own only where it is not standing next to the other half.
    const together = pairs.get(`${a.toLowerCase()} ${b.toLowerCase()}`) ?? 0;
    const alone = (w: string) => (vocabulary.get(w.toLowerCase()) ?? 0) - together > 2;
    let joined = "";
    if (!alone(a) && !alone(b)) {
      if (common(whole)) joined = a + (a === a.toUpperCase() ? b.toUpperCase() : b.toLowerCase());
      // a misprint of a word the book uses, one letter out or two letters swapped ("ENTREPRENUE / RSHIP")
      else if (whole.length >= 8) {
        const right = [...vocabulary.keys()].find((w) => w.length >= 8 && common(w) && (oneEditApart(whole, w) || swappedOnce(whole, w)));
        if (right) joined = a.charAt(0) + (a === a.toUpperCase() ? right.slice(1).toUpperCase() : right.slice(1));
      }
    }
    if (joined) { out.push(joined); i++; } else out.push(a);
  }
  return out.join(" ");
}

function fixMisprints(name: string, where: string, warnings: string[]): string {
  name = name
    // the column heading read into a name ("Food Laboratory SUB ± TOPIC", Food and Nutrition 2024)
    .replace(/\s*\bSUB\s*[±\-–]?\s*TOPICS?\s*$/i, "")
    // a word printed twice ("Grains and Cereals cereals")
    .replace(/\b([A-Za-z]{3,}) \1\b/gi, "$1");
  name = joinBrokenWords(name);
  const before = name;
  name = name.replace(/\b([a-z]{2,})([A-Z]) ([a-z]{2,})\b/g, (m, a: string, cap: string, b: string) =>
    vocabulary.has(a) && vocabulary.has((cap + b).toLowerCase()) ? `${a} ${cap}${b}` : m);
  if (name !== before) warnings.push(`${where}: corrected "${before}" to "${name}" (a letter printed on the wrong side of a space). Check it.`);
  return name.replace(/[A-Za-z]{6,}/g, (word) => {
    const lower = word.toLowerCase();
    const seen = vocabulary.get(lower) ?? 0;
    if (seen > 2) return word;
    const own = familyCount(lower);
    let best = "", bestScore = 0;
    for (const [w, k] of vocabulary) {
      if (!oneEditApart(lower, w)) continue;
      // Words that differ only in their last letter are real pairs (trade/trader, kinematic/kinematics).
      if (w.slice(0, -1) === lower || lower.slice(0, -1) === w || (w.length === lower.length && w.slice(0, -1) === lower.slice(0, -1))) continue;
      // So are words that differ by an extra FIRST letter (particle/article, English 2024 "Adverb Particle"):
      // a misprint drops a letter ("Lectromagnetism") far more often than it adds one at the front.
      if (lower.length === w.length + 1 && lower.slice(1) === w) continue;
      // The other spelling is much commoner, as a word or as a family of words.
      const fam = familyCount(w);
      const commoner = (k >= 3 && k >= 3 * Math.max(1, seen)) || (fam >= 3 && fam >= 3 * own);
      if (commoner && k + fam > bestScore) { best = w; bestScore = k + fam; }
    }
    if (!best) return word;
    // Keep the word's capitals: "Lectromagnetism" → "Electromagnetism", "LECTRO…" → "ELECTRO…".
    const fixed = word === word.toUpperCase() ? best.toUpperCase() : /^[A-Z]/.test(word) ? best.charAt(0).toUpperCase() + best.slice(1) : best;
    warnings.push(`${where}: corrected the misprint "${word}" to "${fixed}" (the word used elsewhere in the syllabus). Check it.`);
    return fixed;
  });
}

/** "INTRODUCTION TO ICT" → "Introduction to ICT"; leaves mixed-case names alone. */
function tidyName(name: string): string {
  // pieces that were cut inside one stored string ("COMPUTI NG")
  const n = clean(name)
    .split(" ")
    .reduce((acc, word) => joinText(acc, word), "")
    .replace(/[.:\s]+$/, "")
    // a stray letter printed after the name (Civic Education 2024: "Zambia's Political Development  i")
    .replace(/([a-z]{3,})\s+[b-hj-z]$|([a-z]{3,})\s+i$/, "$1$2")
    // a word's last letter cut off onto its own ("Entrepreneuria l Activities")
    .replace(/\b([A-Za-z]{5,}[aeiou])\s([lnrst])\b(?=\s+[A-Z])/g, "$1$2")
    // a prefix broken from its word at the hyphen ("NON- PROFIT", "Socio- Economic", "E- Commerce");
    // other "word- Word" pieces are a dash between two ideas ("Nutrition- Types of Nutrition") and stay
    .replace(/\b(non|pre|post|sub|multi|socio|agro|self|inter|anti|semi|co|e|pan|human|object|climate|time)- (?=[A-Za-z])/gi, "$1-");
  if (!n || n !== n.toUpperCase()) return n;
  const small = new Set(["AND", "OF", "TO", "IN", "THE", "FOR", "ON", "A", "AN", "WITH", "OR"]);
  const keep = new Set(["ICT", "IT", "CPU", "HTML", "CSS", "SQL", "IOT", "AI", "OS", "LAN", "WAN", "PC", "ICTS", "UI", "UX", "GUI", "URL", "WWW", "API", "DBMS"]);
  return n
    .split(" ")
    .map((w, i) => {
      const core = w.replace(/[^A-Z]/g, "");
      if (keep.has(core)) return w;
      if (i > 0 && small.has(w)) return w.toLowerCase();
      // each part of "ORGANISATIONS/CLUB" and "NON-PROFIT" starts with a capital
      return w.replace(/[A-Z][A-Z'’]*/g, (p) => p.charAt(0) + p.slice(1).toLowerCase());
    })
    .join(" ")
    .replace(/:\s*(\w)/g, (_m, c: string) => `: ${c.toUpperCase()}`);
}

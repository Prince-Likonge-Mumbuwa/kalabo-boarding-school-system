/**
 * Reads an OUTCOMES-BASED CDC syllabus (the 2013 Grade 10–12 books, e.g.
 * "HOME ECONOMICS SYLLABUS GRADES 10 - 12") into the same curriculum map the
 * competence reader (SyllabusParser.ts) makes.
 *
 * Those books lay their content out in a six-column table:
 *
 *   THEME | TOPIC | SPECIFIC OUTCOMES | KNOWLEDGE | SKILLS | VALUES
 *   10.1    10.1.1  10.1.1.1
 *
 * (some 2013 books call the first two columns TOPIC and SUB-TOPIC). In the map:
 *   theme 10.1           -> topic        (form = 10: the first number is the Grade)
 *   topic 10.1.1         -> sub-topic
 *   specific outcome     -> competence   (its text)
 *   knowledge / skills / values -> the competence's knowledge, skills and values
 *
 * The 2013 books print no learning activities or expected standards, so those
 * stay empty; the prompts (syllabusContext.ts) tell the AI to write them from
 * the outcome, its knowledge and its skills.
 *
 * Knowledge, skills and values are printed as bullet lists that run down the
 * page beside the outcomes, roughly level with the outcome they belong to. A
 * bullet belongs to the outcome whose code sits at or above it (the same rule
 * the competence reader uses for activities).
 *
 * The structure comes from the OUTCOME codes, not the printed theme and topic
 * codes: "10.1.1 Sanitation" printed beside outcome 10.1.2.1 is read as
 * sub-topic 10.1.2, because the outcomes below it say so.
 *
 * One PDF can hold several syllabi (Home Economics: Home Management, Fashion
 * and Fabrics, Food and Nutrition, each numbered 10.x to 12.x). The document's
 * subject picks the part, and a warning names the others, as for Commerce and
 * Principles of Accounts.
 *
 * Only used when the competence reader finds no table (parseSyllabus).
 */
import { subjectNamesFor } from "../rag/subjectGroups.js";
import type { PageItems, TextItem } from "../rag/PDFProcessor.js";
import type { Coverage, MapCompetence, MapSubTopic, MapTopic, ParsedSyllabus } from "./SyllabusParser.js";

type Col = "theme" | "topic" | "outcome" | "knowledge" | "skills" | "values";

/** Bullets: Wingdings glyphs come through as "?" or private-use characters. */
const BULLET = /^[?•·▪●○◦❑❒■□➢➤►▶◆♦✓✔-\u0080-\u009f-]$/;
const BULLET_LEAD = /^[?•·▪●○◦❑❒■□➢➤►▶◆♦✓✔-\u0080-\u009f]\s*/;
/** "10.1.1.1", "10.1.1.1.", "10.3 .1" (a misprint with a space). */
const CODE_AT_START = /^(\d{1,2}(?:\s?\.\s?\d{1,2}){1,3})\.?(?![.\d])\s*(.*)$/;

const clean = (s: string) => s.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
const mendCode = (code: string) => code.replace(/\s+/g, "");
/**
 * A code printed with its last number cut off by a space ("12.2.2 2.Explain",
 * "12.3.1 1 Identify", "12.3 1. Marketing"): read as one code ("12.2.2.2 Explain").
 * Only when the result has `parts` numbers, the depth of the column it is in.
 */
function mendSplitCode(text: string, parts: number): string {
  const m = text.match(/^(\d{1,2}(?:\.\d{1,2}){1,2})\s+(\d{1,2})\.?\s*(?=[A-Za-z])/);
  if (!m || depth(m[1]) + 1 !== parts) return text;
  return `${m[1]}.${m[2]} ${text.slice(m[0].length)}`;
}
const sameName = (a: string, b: string) => a.toLowerCase().replace(/[^a-z]+/g, "") === b.toLowerCase().replace(/[^a-z]+/g, "");
const depth = (code: string) => code.split(".").length;
const parentOf = (code: string) => code.split(".").slice(0, -1).join(".");

/** The headings that mark an outcomes table page. */
function headerOf(page: PageItems): { bottom: number; x: Partial<Record<Col | "outcomeHead", number>> } | null {
  // Headings are printed in capitals at the top of the table; the same words in
  // the body ("skills", "values") are not headings. The topmost match wins.
  const top = (re: RegExp) =>
    page.items.filter((i) => re.test(clean(i.str)) && i.y < page.height * 0.4).sort((a, b) => a.y - b.y)[0];
  const outcomes = top(/^(SPECIFIC\s+)?OUTCOMES?$/);
  const knowledge = top(/^KNOWLEDGE$/);
  const skills = top(/^SKILLS$/);
  const values = top(/^(VALUES|VALUES\s*\/\s*ATTITUDES|ATTITUDES)$/);
  if (!outcomes || !knowledge || !skills || !values) return null;
  const ys = [outcomes.y, knowledge.y, skills.y, values.y];
  if (Math.max(...ys) - Math.min(...ys) > 30) return null; // not one header row
  const bottom = Math.max(...ys) + 4;
  return { bottom, x: { outcomeHead: outcomes.x, knowledge: knowledge.x, skills: skills.x, values: values.x } };
}

interface Columns {
  topic: number; // left edge of the TOPIC (sub-topic) column
  outcome: number;
  knowledge: number;
  skills: number;
  values: number;
}

/**
 * Column edges for one page. Taken from where things are actually printed:
 * the codes (topic and outcome columns) and the bullets (knowledge, skills,
 * values), which sit a little left of their centred headings.
 */
function columnsOf(page: PageItems, head: NonNullable<ReturnType<typeof headerOf>>): Columns | null {
  const body = page.items.filter((i) => i.y > head.bottom);
  const codesOf = (parts: number) =>
    body.map((i) => ({ i, m: clean(i.str).match(CODE_AT_START) })).filter((x) => x.m && depth(mendCode(x.m[1])) === parts).map((x) => x.i.x);
  const outcomeXs = codesOf(4).filter((x) => x < head.x.knowledge!);
  const topicXs = codesOf(3).filter((x) => outcomeXs.length === 0 || x < Math.min(...outcomeXs) - 20);
  const bullets = body.filter((i) => BULLET.test(clean(i.str)) || BULLET_LEAD.test(i.str)).map((i) => i.x);
  const outcome = outcomeXs.length ? Math.min(...outcomeXs) - 4 : head.x.outcomeHead! - 15;
  const topic = topicXs.length ? Math.min(...topicXs) - 4 : Math.max(0, outcome - 110);
  // a bullet column starts at its leftmost bullet, when that is left of the heading
  const edge = (from: number, to: number, heading: number) => {
    const xs = bullets.filter((x) => x > from && x < to);
    return Math.min(heading, ...(xs.length ? [Math.min(...xs)] : [])) - 3;
  };
  const knowledge = edge(outcome + 60, head.x.skills! - 20, head.x.knowledge!);
  const skills = edge(knowledge + 60, head.x.values! - 10, head.x.skills!);
  const values = edge(skills + 40, page.width, head.x.values!);
  if (!(topic < outcome && outcome < knowledge && knowledge < skills && skills < values)) return null;
  return { topic, outcome, knowledge, skills, values };
}

const colOf = (x: number, c: Columns): Col =>
  x >= c.values ? "values" : x >= c.skills ? "skills" : x >= c.knowledge ? "knowledge" : x >= c.outcome ? "outcome" : x >= c.topic ? "topic" : "theme";

interface Line {
  y: number;
  text: string;
  bullet: boolean;
}

/** Joins the pieces of one column into lines (pieces on the same height). */
function linesOf(items: TextItem[]): Line[] {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: TextItem[][] = [];
  for (const item of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - item.y) <= 3) row.push(item);
    else rows.push([item]);
  }
  const out: Line[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let bullet = false;
    const parts: string[] = [];
    for (const piece of row) {
      const s = clean(piece.str);
      if (!s) continue;
      if (BULLET.test(s)) {
        bullet = true;
        continue;
      }
      if (BULLET_LEAD.test(s) && parts.length === 0) bullet = true;
      parts.push(s.replace(BULLET_LEAD, ""));
    }
    const text = parts.join(" ").trim();
    if (text) out.push({ y: row[0].y, text, bullet });
    else if (bullet) out.push({ y: row[0].y, text: "", bullet: true }); // a bullet whose text is a little lower
  }
  // a lone bullet starts the line just below it
  for (let i = out.length - 1; i >= 0; i--)
    if (!out[i].text && out[i].bullet) {
      if (out[i + 1] && !out[i + 1].bullet) out[i + 1].bullet = true;
      out.splice(i, 1);
    }
  return out;
}

/** Joins two lines of one cell, mending a word broken at the end of a narrow column ("Communicat" + "ing"). */
function joiner(vocabulary: Map<string, number>) {
  return (a: string, b: string): string => {
    if (!a) return b;
    if (!b) return a;
    const last = a.match(/([A-Za-z]+)$/)?.[1];
    const first = b.match(/^([a-z]+)/)?.[1];
    if (last && first) {
      const whole = (last + first).toLowerCase();
      const known = (w: string) => (vocabulary.get(w.toLowerCase()) ?? 0) >= 2;
      if (vocabulary.has(whole) && (!known(last) || !known(first))) return a + b;
      // a word ending carried to the next line ("Communicat" + "ing")
      if (/^(ing|ings|ed|tion|tions|ment|ments|ness|ly|ies|ive|ity|ance|ence|ous|al)$/.test(first) && !known(last) && last.length >= 3) return a + b;
    }
    // "ENTREPRENEUR-" + "SHIP", "house-" + "hold": one word when the book uses it whole
    const cut = a.match(/([A-Za-z]+)-$/)?.[1];
    const rest = b.match(/^([A-Za-z]+)/)?.[1];
    if (cut && rest && vocabulary.has((cut + rest).toLowerCase())) return a.slice(0, -1) + (a === a.toUpperCase() ? b : b.toLowerCase().slice(0, rest.length) + b.slice(rest.length));
    if (/-$/.test(a) && /^[a-z]/.test(b)) return a.slice(0, -1) + b;
    return `${a} ${b}`;
  };
}

/** Words used in the book, with counts: lets the joiner tell "lay" + "out" (one word) from "the" + "house". */
function vocabularyOf(pages: PageItems[]): Map<string, number> {
  const words = new Map<string, number>();
  for (const p of pages)
    for (const i of p.items) for (const w of clean(i.str).toLowerCase().match(/[a-z]{2,}/g) ?? []) words.set(w, (words.get(w) ?? 0) + 1);
  return words;
}

/** Statements in a bullet column: a bullet starts one, other lines continue it. */
function statements(lines: Line[], join: (a: string, b: string) => string): { y: number; text: string }[] {
  const out: { y: number; text: string }[] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (line.bullet || !last) out.push({ y: line.y, text: line.text });
    else last.text = join(last.text, line.text);
  }
  return out.map((s) => ({ ...s, text: tidy(s.text) })).filter((s) => s.text.length > 1);
}

const tidy = (s: string) =>
  s
    .replace(/\s+([,.;:)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+/g, " ")
    .trim();

/** "HOME AND COMMUNITY" -> "Home and Community" (theme names are printed in capitals). */
function titleCase(name: string): string {
  if (name !== name.toUpperCase()) return name;
  const small = new Set(["and", "of", "the", "in", "for", "to", "a", "an", "on", "at", "by", "or"]);
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

interface Part {
  title: string;
  pages: PageItems[];
}

/** "GRADE 10 - FOOD AND NUTRITION" on a divider page -> "Food and Nutrition". */
function partTitle(page: PageItems): string {
  for (const item of page.items) {
    const m = clean(item.str).match(/^GRADES?\s*1[0-2]\s*[-–—]\s*([A-Z][A-Z &,]*[A-Z])$/);
    if (m) return titleCase(m[1].replace(/\s+/g, " ").trim());
  }
  return "";
}

/** Outcome codes on a table page (codes at the start of a piece, four numbers). */
function outcomeCodes(page: PageItems): string[] {
  const out: string[] = [];
  for (const item of page.items) {
    const m = clean(item.str).match(CODE_AT_START);
    if (m && depth(mendCode(m[1])) === 4) out.push(mendCode(m[1]));
  }
  return out;
}

/** Splits the book where the Grades start again (12 -> 10): one part per syllabus. */
function splitParts(pages: PageItems[]): Part[] {
  const parts: Part[] = [{ title: "", pages: [] }];
  let highest = 0;
  let count = 0;
  let pendingTitle = "";
  for (const page of pages) {
    const title = headerOf(page) ? "" : partTitle(page);
    const codes = headerOf(page) ? outcomeCodes(page) : [];
    const grade = codes.length ? Number(codes[0].split(".")[0]) : 0;
    if (grade && grade < highest && count >= 10) {
      parts.push({ title: pendingTitle, pages: [] });
      highest = 0;
      count = 0;
    }
    if (title && !pendingTitle) pendingTitle = title;
    if (codes.length) {
      if (!parts[parts.length - 1].title) parts[parts.length - 1].title = pendingTitle;
      pendingTitle = "";
    }
    // a divider page naming the next part ("GRADE 10 - FASHION AND FABRICS") is remembered for it
    if (title && codes.length === 0 && count > 0) pendingTitle = title;
    parts[parts.length - 1].pages.push(page);
    for (const c of codes) highest = Math.max(highest, Number(c.split(".")[0]));
    count += codes.length;
  }
  return parts.filter((p) => p.pages.some((pg) => headerOf(pg)));
}

/** Reads one syllabus (one part of the book). */
function parsePart(pages: PageItems[], vocabulary: Map<string, number>): ParsedSyllabus {
  const join = joiner(vocabulary);
  const topics = new Map<string, MapTopic>();
  const subs = new Map<string, MapSubTopic>();
  const comps = new Map<string, MapCompetence>();
  const warnings: string[] = [];
  const tablePages: number[] = [];
  const printed = new Map<string, number>();
  /** Codes printed in the PDF that were read under another number (they are not "missed"). */
  const recoded = new Set<string>();

  const competence = (code: string, page: number): MapCompetence => {
    let c = comps.get(code);
    if (c) return c;
    const subCode = parentOf(code);
    const topicCode = parentOf(subCode);
    let topic = topics.get(topicCode);
    if (!topic) {
      topic = { code: topicCode, name: "", form: Number(topicCode.split(".")[0]), subTopics: [] };
      topics.set(topicCode, topic);
    }
    let sub = subs.get(subCode);
    if (!sub) {
      sub = { code: subCode, name: "", competences: [] };
      subs.set(subCode, sub);
      topic.subTopics.push(sub);
    }
    c = { code, text: "", activities: [], standards: [], knowledge: [], skills: [], values: [], page };
    comps.set(code, c);
    sub.competences.push(c);
    return c;
  };

  let last: MapCompetence | null = null; // the outcome a page's first rows continue
  let pendingTheme = ""; // a theme name printed before its first outcome
  let pendingTopic = "";

  for (const page of pages) {
    const head = headerOf(page);
    if (!head) continue;
    const cols = columnsOf(page, head);
    if (!cols) {
      warnings.push(`Page ${page.pageNumber}: the table's columns could not be worked out. Check what it holds.`);
      continue;
    }
    tablePages.push(page.pageNumber);
    const byCol: Record<Col, TextItem[]> = { theme: [], topic: [], outcome: [], knowledge: [], skills: [], values: [] };
    for (const item of page.items) {
      if (item.y <= head.bottom || !clean(item.str)) continue;
      if (item.y > page.height - 40 && /^\d{1,3}$|SYLLABUS/i.test(clean(item.str))) continue; // footer: page number, book title
      byCol[colOf(item.x, cols)].push(item);
    }

    // Theme (topic) and topic (sub-topic) names: the text in their column, with
    // the code printed beside them (only a label: the outcomes decide the numbers).
    const names = (col: "theme" | "topic") => {
      const blocks: { y: number; code: string; text: string }[] = [];
      for (const line of linesOf(byCol[col])) {
        const m = mendSplitCode(line.text, col === "theme" ? 2 : 3).match(CODE_AT_START);
        const text = m ? m[2] : line.text;
        if (m || !blocks.length) blocks.push({ y: line.y, code: m ? mendCode(m[1]) : "", text });
        else blocks[blocks.length - 1].text = join(blocks[blocks.length - 1].text, text);
      }
      return blocks.map((b) => ({ ...b, text: tidy(b.text) })).filter((b) => b.text);
    };
    const themeBlocks = names("theme");
    const topicBlocks = names("topic");

    // A sub-topic code printed again with another name ("10.4.2 Cleaning materials"
    // after "10.4.2 Household utensils and equipment") is a new sub-topic: it takes
    // the next free number in its topic, and so do the outcomes under it.
    const reprinted: { from: number; code: string; as: string }[] = [];
    const outcomeRows = linesOf(byCol.outcome)
      .map((l) => ({ y: l.y, m: mendSplitCode(l.text, 4).match(CODE_AT_START) }))
      .filter((r) => r.m && depth(mendCode(r.m[1])) === 4)
      .map((r) => ({ y: r.y, code: mendCode(r.m![1]) }));
    for (const b of topicBlocks) {
      const old = b.code && depth(b.code) === 3 ? subs.get(b.code) : undefined;
      if (!old?.name || !old.competences.length || sameName(old.name, b.text)) continue;
      // only when the outcomes beside it are numbered under the reprinted code
      if (parentOf(outcomeRows.find((r) => r.y >= b.y - 4)?.code ?? "") !== b.code) continue;
      const as = nextFree(parentOf(b.code), new Set([...subs.keys(), ...reprinted.map((r) => r.as)]));
      reprinted.push({ from: b.y, code: b.code, as });
      warnings.push(`Sub-topic code ${b.code} is printed twice (page ${page.pageNumber}: "${b.text}"); it was read as ${as}. Check it.`);
    }

    // Outcomes: a line starting with a four-part code opens one.
    const anchors: { y: number; c: MapCompetence }[] = [];
    let current: MapCompetence | null = last;
    let previousY = head.bottom;
    for (const line of linesOf(byCol.outcome)) {
      const m = mendSplitCode(line.text, 4).match(CODE_AT_START);
      let code = m ? mendCode(m[1]) : "";
      // An outcome printed with a sub-topic-length number ("11.1.1 Identify types of seams"
      // in Fashion and Fabrics Grade 11): an outcome of the sub-topic printed beside it.
      if (m && depth(code) === 3 && /^[A-Z]/.test(m[2])) {
        const beside = [...topicBlocks].reverse().find((b) => b.code && b.y <= line.y + 4);
        const sub = beside ? (depth(beside.code) === 3 ? beside.code : `${beside.code}.1`) : current ? parentOf(current.code) : "";
        if (sub) {
          const as = `${sub}.${code.split(".").pop()}`;
          warnings.push(`Outcome printed as ${code} (a sub-topic number, page ${page.pageNumber}); it was read as ${as}. Check it.`);
          code = as;
        }
      }
      if (m && depth(code) === 4) {
        const printedCode = code;
        const moved = [...reprinted].reverse().find((r) => r.code === parentOf(code) && line.y >= r.from - 4);
        if (moved) code = `${moved.as}.${code.split(".").pop()}`;
        // Numbered under another sub-topic of the same topic with no new sub-topic printed
        // beside it ("12.2.2.2" straight after 12.2.1.1): the next outcome of the current sub-topic.
        const here = current ? parentOf(current.code) : "";
        const nameBeside = topicBlocks.some((b) => b.y > previousY + 4 && b.y <= line.y + 4) || (anchors.length === 0 && !!pendingTopic);
        // (also one numbered under an EARLIER sub-topic: "10.1.1.4" after 10.1.2.3 in Food and Nutrition)
        const backwards = here && cmp(parentOf(code), here) < 0;
        if (current && !moved && parentOf(code) !== here && parentOf(parentOf(code)) === parentOf(here) && !nameBeside && (backwards || !subs.get(parentOf(code))?.name)) {
          code = nextFree(here, new Set(comps.keys()));
          warnings.push(`Outcome ${printedCode} (page ${page.pageNumber}) sits under sub-topic ${here} with no new sub-topic beside it; it was read as ${code}. Check it.`);
        }
        // The same code printed for two outcomes: the second takes the next free number.
        if (comps.has(code)) {
          const again = nextFree(parentOf(code), new Set(comps.keys()));
          warnings.push(`Outcome code ${code} is printed twice (page ${page.pageNumber}); the second was read as ${again}. Check it.`);
          code = again;
        }
        current = competence(code, page.pageNumber);
        if (!printed.has(printedCode)) printed.set(printedCode, page.pageNumber);
        recoded.add(printedCode);
        anchors.push({ y: line.y, c: current });
        current.text = join(current.text, m[2]);
        previousY = line.y;
      } else if (current) current.text = join(current.text, line.text);
    }

    /** The outcome a row at height y belongs to: the last code at or above it, else the one carried from the page before. */
    const ownerAt = (y: number): MapCompetence | null => {
      let owner: MapCompetence | null = null;
      for (const a of anchors) if (a.y <= y + 4) owner = a.c;
      return owner ?? last;
    };
    /** The first outcome at or below y (where a theme or topic name printed on that row belongs). */
    const firstBelow = (y: number): MapCompetence | null => anchors.find((a) => a.y >= y - 4)?.c ?? null;

    for (const col of ["knowledge", "skills", "values"] as const) {
      // the first statement on a page may carry on from the page before (no bullet)
      for (const s of statements(linesOf(byCol[col]), join)) {
        const owner = ownerAt(s.y);
        if (owner) owner[col]!.push(s.text);
      }
    }

    for (const b of themeBlocks) {
      const owner = firstBelow(b.y);
      const topic = owner ? topics.get(parentOf(parentOf(owner.code))) : null;
      if (topic && !topic.name) topic.name = titleCase(b.text);
      else if (!owner) pendingTheme = join(pendingTheme, b.text);
    }
    for (const b of topicBlocks) {
      const owner = firstBelow(b.y);
      const sub = owner ? subs.get(parentOf(owner.code)) : null;
      if (sub && !sub.name) sub.name = b.text;
      else if (!owner) pendingTopic = join(pendingTopic, b.text);
    }
    // names printed at the foot of the page before, with their outcomes on this one
    const first = anchors[0]?.c;
    if (first) {
      const sub = subs.get(parentOf(first.code))!;
      const topic = topics.get(parentOf(sub.code))!;
      if (pendingTopic && !sub.name) sub.name = tidy(pendingTopic);
      if (pendingTheme && !topic.name) topic.name = titleCase(tidy(pendingTheme));
      pendingTopic = "";
      pendingTheme = "";
    }
    if (anchors.length) last = anchors[anchors.length - 1].c;
  }

  // Order, tidy, and say what needs a look.
  const sorted = [...topics.values()].sort((a, b) => cmp(a.code, b.code));
  for (const t of sorted) {
    t.subTopics.sort((a, b) => cmp(a.code, b.code));
    // a theme printed once and carried on under a new number takes the name before it
    if (!t.name) {
      const before = sorted[sorted.indexOf(t) - 1];
      warnings.push(`Topic ${t.code} has no name${before?.name ? `; it was given "${before.name}" (the topic before). Check it` : ""}.`);
      if (before?.name && before.form === t.form) t.name = before.name;
    }
    for (const s of t.subTopics) {
      s.competences.sort((a, b) => cmp(a.code, b.code));
      if (!s.name) warnings.push(`Sub-topic ${s.code} has no name.`);
      for (const c of s.competences) {
        c.text = tidy(c.text);
        if (!c.text) warnings.push(`Outcome ${c.code} has no text.`);
      }
    }
  }
  const coverage = coverageOf(sorted, new Map([...printed].filter(([code]) => !recoded.has(code) || comps.has(code))));
  return { topics: sorted, warnings: [...coverageWarnings(coverage), ...warnings], tablePages, coverage };
}

/** The first unused number under `parent` ("10.4" with 10.4.1–10.4.3 taken -> "10.4.4"). */
function nextFree(parent: string, taken: Set<string>): string {
  let n = 1;
  while (taken.has(`${parent}.${n}`)) n++;
  return `${parent}.${n}`;
}

function cmp(a: string, b: string): number {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}

/** The same self-check as the competence reader: codes not read, numbers skipped. */
function coverageOf(topics: MapTopic[], printed: Map<string, number>): Coverage {
  const comps = topics.flatMap((t) => t.subTopics.flatMap((s) => s.competences));
  const read = new Set(comps.map((c) => c.code));
  const gaps: string[] = [];
  const run = (codes: string[]) => {
    const byParent = new Map<string, number[]>();
    for (const code of codes) byParent.set(parentOf(code), [...(byParent.get(parentOf(code)) ?? []), Number(code.split(".").pop())]);
    for (const [parent, numbers] of byParent) {
      const top = Math.max(...numbers);
      if (top - numbers.length > 3) gaps.push(`${parent}.${top} (numbering jumps; misprinted?)`);
      else for (let n = 1; n < top; n++) if (!numbers.includes(n)) gaps.push(`${parent}.${n}`);
    }
  };
  run(topics.map((t) => t.code));
  run(topics.flatMap((t) => t.subTopics.map((s) => s.code)));
  run(comps.map((c) => c.code));
  return {
    competences: comps.length,
    complete: comps.filter((c) => c.text && (c.knowledge?.length ?? 0) > 0).length,
    printed: printed.size,
    missed: [...printed].filter(([code]) => !read.has(code)).map(([code, page]) => `${code} (page ${page})`),
    gaps,
    unreadablePages: [],
  };
}

function coverageWarnings(c: Coverage): string[] {
  const list = (xs: string[]) => (xs.length > 12 ? `${xs.slice(0, 12).join(", ")} and ${xs.length - 12} more` : xs.join(", "));
  const out: string[] = [];
  if (c.missed.length) out.push(`Printed in the PDF but not read: outcome ${list(c.missed)}. Add them by hand.`);
  if (c.gaps.length) out.push(`Numbers skipped: ${list(c.gaps)}. Check the syllabus: they may be misprinted.`);
  return out;
}

/** True when the PDF is an outcomes-based syllabus (has a SPECIFIC OUTCOMES / KNOWLEDGE / SKILLS / VALUES table). */
export function isOutcomeSyllabus(pages: PageItems[]): boolean {
  return pages.some((p) => headerOf(p) !== null);
}

/**
 * Reads an outcomes-based syllabus. With several syllabi in one PDF, the part
 * that fits `subject` is read; a warning names the others.
 */
export function parseOutcomeSyllabus(pages: PageItems[], subject = ""): ParsedSyllabus {
  const vocabulary = vocabularyOf(pages);
  const parts = splitParts(pages);
  const empty: ParsedSyllabus = { topics: [], warnings: [], tablePages: [], coverage: { competences: 0, complete: 0, printed: 0, missed: [], gaps: [], unreadablePages: [] } };
  if (parts.length === 0) return empty;
  const read = parts.map((part) => ({ part, result: parsePart(part.pages, vocabulary) })).filter((r) => r.result.topics.length > 0);
  if (read.length === 0) return empty;
  if (read.length === 1) return read[0].result;

  const words = [...new Set(subjectNamesFor(subject).join(" ").toLowerCase().replace(/&/g, " and ").match(/[a-z]{4,}/g) ?? [])];
  const key = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z]+/g, " ").trim();
  const fit = (p: Part) => (key(p.title) === key(subject) ? 100 : 0) + words.filter((w) => key(p.title).includes(w)).length;
  const best = read.reduce((a, b) => (fit(b.part) > fit(a.part) ? b : a));
  const range = (p: Part) => `pages ${p.pages[0].pageNumber}–${p.pages[p.pages.length - 1].pageNumber}`;
  const name = (p: Part, i: number) => p.title || `part ${i + 1}`;
  const others = read.filter((r) => r !== best).map((r) => `${name(r.part, read.indexOf(r))} (${range(r.part)})`);
  best.result.warnings.unshift(
    `This PDF holds ${read.length} syllabi. This map is ${name(best.part, read.indexOf(best))} (${range(best.part)}); also in the PDF: ${others.join(", ")}. To map another, upload the same PDF again labelled with that subject (for example "${read.find((r) => r !== best)!.part.title || "the other subject"}").`,
  );
  return best.result;
}

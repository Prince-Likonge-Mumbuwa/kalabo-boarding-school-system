/**
 * The marking key answers what each question asks the learner to DO.
 *
 * A key that says "Graph drawn", "Table completed" or "Loci constructed" is no use
 * to a marker: the key must show what the learner should produce. After the key
 * has been checked and the server has added the drawings it can make itself
 * (answerFigures.ts, valueTables.ts), every question is read once more for its
 * command words, and its key entry must hold the matching kind of answer:
 *
 *   draw / construct / illustrate / sketch / plot / shade  →  a ```figure of the finished drawing
 *   complete (copy and complete) the table                  →  the completed table, every value
 *   measure                                                 →  the measured value with its tolerance (± …)
 *   label / name the parts                                  →  the labels, part by part
 *   prepare / draw up / write up / journalise an account,   →  the whole format as a table
 *     book, journal, trial balance or statement (Accounts,
 *     Commerce invoices and budgets)
 *
 *   explain / describe / discuss (any subject)              →  each point's development written out, never a
 *                                                              placeholder such as "brief explanation of why this matters ✓"
 *
 * keyGaps lists what is missing. completeKeyEntries asks the AI, in one short call,
 * to rewrite only those key entries with what they lack (drawings are first left to
 * drawMissingFigures, which is cheaper). Whatever is still missing is told to the
 * teacher. Used by routes/teacher.ts for every test, every subject.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import { isAbortError, logError } from "../../utils/errors.js";
import { ASKS_DRAWING, figuresIn, plain, questionsOf } from "./answerFigures.js";
import { figureGuide } from "./figures.js";
import { splitKey } from "./keyCheck.js";

export interface KeyGap {
  question: number;
  /** "drawing", "table", "measurement", "labels", "format", "development". */
  kind: "drawing" | "table" | "measurement" | "labels" | "format" | "development";
  /** What the key must show, in words for the AI and the teacher. */
  need: string;
}

const TASKS: { kind: KeyGap["kind"]; asks: RegExp; has: (key: string) => boolean; need: string; only?: RegExp }[] = [
  { kind: "drawing", asks: ASKS_DRAWING, has: (k) => figuresIn(k).length > 0,
    need: "the finished drawing as a ```figure block (every region's number, every arc and locus, the plotted curve, the labels)" },
  { kind: "table", asks: /\b(?:copy and )?complete\s+(?:the|this|a)?\s*(?:following\s+)?table\b|\bfill in the table\b/i, has: (k) => /^\s*\|.*\|\s*$/m.test(k),
    need: "the completed table, written out in full with every value" },
  { kind: "measurement", asks: /\bmeasure\b(?![^.\n]*\bhow\b)/i, has: (k) => /±|\\pm|accept\s+\d/i.test(plain(k)) || figuresIn(k).some((f) => f.type === "construction"),
    need: "the measured value with its unit and tolerance, e.g. 8.9 cm ± 0.2 cm or 47° ± 2°" },
  { kind: "labels", asks: /\b(?:label|name)\s+(?:the\s+)?(?:parts?|structures?|features?)\s+(?:labelled|marked)\b|\bidentify\s+the\s+parts?\s+(?:labelled|marked)\b/i,
    has: (k) => (plain(k).match(/^\s*(?:[-*]\s*)?\(?[A-H](?:\)|\.|:|\s*[-–—=])/gm) ?? []).length >= 2 || /\|\s*(?:\*\*)?[A-H](?:\*\*)?\s*\|/.test(k),
    need: "each labelled part named, letter by letter (A – …, B – …), with its mark" },
  // Principles of Accounts (and Commerce documents): "Prepare the trial balance", "Write up the cash book",
  // "Show the journal entries", "Draw up the suspense account" — the key must show the format, not describe it.
  { kind: "format", only: /account|\bpoa\b|book[- ]?keeping|commerce/i,
    asks: /\b(?:prepare|draw up|write up|redraft|rewrite|show|record|enter|complete|post|journalise|balance)\b[^.?\n]{0,80}?\b(?:accounts?|cash ?book|day ?book|journal(?: entries)?|ledger|trial balance|statement of (?:profit|financial position|affairs)|income statement|balance sheet|appropriation|reconciliation statement|invoice|budget|wage sheet)\b/i,
    has: (k) => /^\s*\|.*\|\s*$/m.test(k),
    need: "the finished format as a Markdown table in the ECZ layout (every entry, its amount on the correct side, the totals and the balance), not a description" },
  // Every subject: a 2-mark "explain" point must give the explanation itself. The AI turns "the point and its
  // development" into a placeholder ("brief explanation of how this raises income ✓ (1)") that a marker cannot use.
  { kind: "development", asks: /./,
    has: (k) => !PLACEHOLDER.test(plain(k)),
    need: "every marking point written out in full with its development in words (the explanation, example or effect itself, e.g. 'Collect property rates ✓ (1): every owner pays them each year, giving the council a steady income ✓ (1)'), never a placeholder such as 'brief explanation of …' or 'development of the point'" },
];

/** A marking point that names its development instead of giving it. */
export const PLACEHOLDER = /\b(?:brief|short|suitable|relevant|valid|correct)\s+(?:explanation|description|justification|development|elaboration|illustration|example)\b|\b(?:explanation|development|justification|elaboration) of (?:the|this|that|why|how)\b[^\n]{0,80}✓|\bany (?:relevant|valid) (?:explanation|development)\b/i;

/** What each question asks the learner to do that its key entry does not show. */
export function keyGaps(content: string, subject = ""): KeyGap[] {
  const parts = splitKey(content);
  if (!parts) return [];
  const keyQs = questionsOf(parts.key);
  const gaps: KeyGap[] = [];
  for (const q of questionsOf(parts.paper)) {
    const k = keyQs.find((x) => x.n === q.n);
    if (!k) continue; // a question with no key entry at all is the key check's job (missingAnswers)
    const words = plain(q.body);
    for (const t of TASKS) if ((!t.only || t.only.test(subject)) && t.asks.test(words) && !t.has(k.body)) gaps.push({ question: q.n, kind: t.kind, need: t.need });
  }
  return gaps;
}

const SYSTEM = (subject: string) => `You complete entries of a ${subject} marking key. For each question given, the draft key entry does not show what the learner must produce. Rewrite that entry so it does, and so that every answer in it is correct.

RULES:
- Keep everything correct in the draft entry: its parts, marks, worked steps and any \`\`\`figure block, copied exactly.
- Add what is MISSING, in the part that asks for it: a marking point's development written out in words where the draft only names it ("brief explanation of …"); the finished drawing as a \`\`\`figure block; the completed table in full (a Markdown table, every value); a measured value with its unit and tolerance; the name of every labelled part; a prepared account, book, journal or statement written out in full as a Markdown table in the ECZ layout, with correct totals that agree.
- The marks of each part stay as the paper gives them.
- Output, for each question in order, a line "### Question n" then the whole rewritten entry. Nothing else: no notes, no thinking aloud.

${figureGuide(subject, "some")}`;

/** One short AI call: the key entries with gaps, rewritten whole. Unchanged if the reply is unusable. */
export async function completeKeyEntries(writer: Writer, content: string, gaps: KeyGap[], subject: string, signal?: AbortSignal): Promise<{ content: string; fixed: number[] }> {
  const parts = splitKey(content);
  if (!parts || !gaps.length) return { content, fixed: [] };
  const numbers = [...new Set(gaps.map((g) => g.question))];
  const paper = questionsOf(parts.paper).filter((q) => numbers.includes(q.n));
  const keyQs = questionsOf(parts.key);
  try {
    const reply = await writer.generate({
      system: SYSTEM(subject),
      user: paper.map((q) => `QUESTION:\n${q.body.trim()}\n\nDRAFT KEY ENTRY:\n${(keyQs.find((k) => k.n === q.n)?.body ?? "").trim()}\n\nMISSING: ${gaps.filter((g) => g.question === q.n).map((g) => g.need).join("; ")}.`).join("\n\n---\n\n"),
      signal,
      job: "keyCheck",
    });
    let key = parts.key;
    const fixed: number[] = [];
    for (const block of questionsOf(reply)) {
      if (!numbers.includes(block.n)) continue;
      const kq = questionsOf(key).find((k) => k.n === block.n);
      if (!kq) continue;
      let body = block.body.trim();
      // Never lose a drawing the entry already had (the server's own drawings are exact).
      const before = [...kq.body.matchAll(/```figure\s*\n[\s\S]*?```/g)].map((m) => m[0]);
      const missing = before.filter((f) => !body.includes(f.replace(/```figure\s*\n|```/g, "").trim()));
      if (missing.length && figuresIn(body).length < figuresIn(kq.body).length) {
        const lines = body.split("\n");
        lines.splice(1, 0, "", ...missing, "");
        body = lines.join("\n");
      }
      // Keep the key's own heading line.
      body = kq.body.split("\n")[0] + "\n" + body.split("\n").slice(1).join("\n");
      key = key.slice(0, kq.start) + body + "\n\n" + key.slice(kq.end).replace(/^\n+/, "");
      fixed.push(block.n);
    }
    return { content: [parts.paper, key, parts.rest].filter(Boolean).join("\n\n"), fixed };
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("complete-key", err);
    return { content, fixed: [] };
  }
}

/** For the teacher: "Question 12 (the measured value…); Question 14 (the completed table…)". */
export const describeGaps = (gaps: KeyGap[]) =>
  [...new Set(gaps.map((g) => g.question))].map((n) => `Question ${n} (${gaps.filter((g) => g.question === n).map((g) => ({ drawing: "the drawing", table: "the completed table", measurement: "the measured value", labels: "the labels", format: "the prepared account or statement", development: "each point explained in full" })[g.kind]).join(", ")})`).join("; ");

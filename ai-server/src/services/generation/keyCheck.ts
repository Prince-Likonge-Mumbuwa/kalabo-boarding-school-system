/**
 * The marking-key check, for every subject's test paper (not CBC tasks, which
 * are scored on a rubric).
 *
 * Once the paper is written, a second call asks the model to act as the
 * chief examiner. It solves every question again on its own, from the
 * question paper alone, and rewrites the Marking Key:
 *   - every wrong answer in the draft is corrected;
 *   - Mathematics and Physics: every calculation as worked steps, one equation
 *     per line, each with its mark (M1, A1, B1), then "Answer:"; every
 *     construction, locus, graph, region or Venn diagram the learner draws
 *     gets a figure of the complete correct answer;
 *   - other subjects: the multiple-choice answers in a table, then marking
 *     points with their marks, "accept" and "reject" notes, and worked steps
 *     for any calculation.
 * Then a completeness check: every question number in the paper must have
 * an answer in the key. Any left out are written by one more short call and
 * put in their place.
 * The server then draws, measures and checks figures as usual
 * (figures/process.ts).
 *
 * If a call fails or returns something unusable, the key before it is kept:
 * the teacher always gets a document.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import { isAbortError, logError } from "../../utils/errors.js";
import { cleanDocument } from "./cleanup.js";
import { cbcKindOf, type Inputs } from "./prompts.js";
import { figureGuide } from "./figures.js";
import { isWorkedSubject, keyFormatFor } from "./eczStyle.js";

export { isWorkedSubject };

export const needsKeyCheck = (feature: string, inputs: Inputs) =>
  feature === "assessment" && !cbcKindOf(inputs) && process.env.KEY_CHECK !== "off";

const KEY_START = /^##\s+Marking Key\b[^\n]*$/im;

/** The paper, the key and whatever follows the key (the specification grid). */
export function splitKey(content: string): { paper: string; key: string; rest: string } | null {
  const start = content.search(KEY_START);
  if (start < 0) return null;
  const lineEnd = content.indexOf("\n", start);
  const body = lineEnd < 0 ? content.length : lineEnd + 1;
  const next = content.slice(body).search(/^##\s(?!#)/m);
  const end = next < 0 ? content.length : body + next;
  return { paper: content.slice(0, start).trimEnd(), key: content.slice(start, end).trim(), rest: content.slice(end).trim() };
}

const SYSTEM = (subject: string) => `You are the chief examiner of the Examinations Council of Zambia for ${subject}. You check a teacher's draft marking key before it is used.

RULES:
- Solve every question again yourself, carefully, using only the QUESTION PAPER (every figure in it is exact). Do not trust the draft key: work out each answer again. Where the draft is wrong, write the correct answer.
- Answer EVERY question in the paper, in order, none left out, including every multiple-choice question.
- Keep the question numbers, parts and mark values of the paper. The marks for a part must add up to the marks the paper gives it.
- Do all your thinking silently. Your output is the finished marking key, written once: no notes, no doubts, no "Wait", "Let's", "Actually", no second version, no commentary.
- Copy any \`\`\`figure block from the draft key that is correct exactly as it is. Wherever the learner must draw, construct, illustrate, plot, shade, sketch or label a diagram, the key shows the finished drawing as a \`\`\`figure block (the Venn diagram with every region's number, the construction with its arcs and loci, the plotted graph, the labelled diagram), never only "diagram drawn". Where the learner completes a table, the key writes the whole completed table.
- Output Markdown starting with the line "## Marking Key" and nothing after the key.

${keyFormatFor(subject)}

${figureGuide(subject, "some")}`;

/** The question numbers in a paper: "### Question 7", "**7.**", "7." or "7)" at the start of a line, after the instructions. */
export function paperQuestions(paper: string): number[] {
  const firstSection = paper.search(/^##\s+(?!Paper Details|Instructions)/im);
  const body = firstSection < 0 ? paper : paper.slice(firstSection);
  const found = new Set<number>();
  for (const m of body.matchAll(/^\s*(?:#{2,4}\s*)?(?:\*\*)?(?:Question\s+)?(\d{1,3})(?:\*\*)?\s*(?:[.):]|\*\*|\s*$|\s+[A-Z(])/gim)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 150) found.add(n);
  }
  if (!found.size) return [];
  const max = Math.max(...found);
  // Questions are numbered continuously: when most numbers up to the highest were found, expect them all.
  return found.size >= max * 0.6 ? Array.from({ length: max }, (_, k) => k + 1) : [...found].sort((a, b) => a - b);
}

/** The question numbers a key answers: headings, table rows of multiple-choice answers, numbered lines. */
export function keyQuestions(key: string): Set<number> {
  const out = new Set<number>();
  for (const m of key.matchAll(/^#{2,4}\s*Questions?\s+(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/gim)) {
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let n = a; n <= b && n - a < 60; n++) out.add(n);
  }
  for (const m of key.matchAll(/^\|\s*(?:\*\*)?(?:Q(?:uestion)?\s*)?(\d{1,3})(?:\*\*)?\s*\|/gim)) out.add(Number(m[1]));
  for (const m of key.matchAll(/^\s*(?:\*\*)?(\d{1,3})[.)](?:\*\*)?\s+\S/gm)) out.add(Number(m[1]));
  return out;
}

export const missingAnswers = (paper: string, key: string) => { const have = keyQuestions(key); return paperQuestions(paper).filter((n) => !have.has(n)); };

/** Puts "### Question n" blocks in number order (the multiple-choice table and anything without a number stay first). */
function orderQuestions(key: string): string {
  const [head, ...blocks] = key.split(/^(?=###\s)/m);
  const num = (b: string) => { const m = /^###\s*Question\s+(\d+)/i.exec(b); return m ? Number(m[1]) : -1; };
  const fixed = blocks.filter((b) => num(b) < 0), numbered = blocks.filter((b) => num(b) >= 0).sort((a, b) => num(a) - num(b));
  return [head, ...fixed, ...numbered].map((b) => b.trimEnd()).join("\n\n");
}

/** Writes the key entries for questions the key left out, and puts them in place. */
async function fillMissing(writer: Writer, paper: string, key: string, missing: number[], inputs: Inputs, signal?: AbortSignal): Promise<string> {
  const answer = await writer.generate({
    system: SYSTEM(inputs.subject),
    user: `QUESTION PAPER (${inputs.subject}, ${inputs.className || inputs.level}, ${inputs.marks} marks):
"""
${paper}
"""

The marking key has no answer for question${missing.length > 1 ? "s" : ""} ${missing.join(", ")}. Write the marking key entries for ONLY ${missing.length > 1 ? "these questions" : "this question"}, each under its own "### Question n" heading (a multiple-choice question too: its letter and why), in the same format. Start with "## Marking Key".`,
    signal,
    job: "keyCheck",
  });
  const cleaned = cleanDocument(answer).content;
  const blocks = cleaned.split(/^(?=###\s)/m).filter((b) => { const m = /^###\s*Question\s+(\d+)/i.exec(b); return m && missing.includes(Number(m[1])); });
  return blocks.length ? orderQuestions(`${key}\n\n${blocks.join("\n\n")}`) : key;
}

export async function checkMarkingKey(writer: Writer, content: string, inputs: Inputs, signal?: AbortSignal): Promise<{ content: string; changed: boolean }> {
  const parts = splitKey(content);
  if (!parts) return { content, changed: false };
  try {
    const answer = await writer.generate({
      system: SYSTEM(inputs.subject),
      user: `QUESTION PAPER (${inputs.subject}, ${inputs.className || inputs.level}, ${inputs.marks} marks):
"""
${parts.paper}
"""

${(() => { const q = paperQuestions(parts.paper); return q.length ? `The paper has ${q.length} questions (${q[0]} to ${q[q.length - 1]}): the key answers every one.\n\n` : ""; })()}DRAFT MARKING KEY (it may contain mistakes, missing answers, missing working or missing figures):
"""
${parts.key}
"""

Write the corrected, complete Marking Key.`,
      signal,
      job: "keyCheck",
    });
    const cleaned = cleanDocument(answer).content;
    const at = cleaned.search(KEY_START);
    if (at < 0) return { content, changed: false };
    const key = cleaned.slice(at).replace(/\n##\s+(?!#)(?!Marking Key)[\s\S]*$/i, "").trim();
    // Unusable: much shorter than the draft, or fewer questions answered.
    const answered = (k: string) => keyQuestions(k).size;
    let best = key.length < parts.key.length * 0.5 || answered(key) < answered(parts.key) ? parts.key : key;
    let changed = best !== parts.key;
    // Completeness: every question in the paper has an answer.
    const missing = missingAnswers(parts.paper, best);
    if (missing.length) {
      const filled = await fillMissing(writer, parts.paper, best, missing, inputs, signal);
      if (filled !== best) { best = filled; changed = true; }
    }
    return { content: [parts.paper, best, parts.rest].filter(Boolean).join("\n\n"), changed };
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("key-check", err);
    return { content, changed: false };
  }
}

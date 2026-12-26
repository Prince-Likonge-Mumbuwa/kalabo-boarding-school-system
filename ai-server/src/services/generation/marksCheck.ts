/**
 * The marks check for test papers: do the marks add up?
 *
 * A Mathematics test came back with "Section A … Total: 15 marks" over
 * questions worth 7 + 6 + 8 = 21, "Section B … 35 marks" over 15 + 8 + 8 = 31,
 * and 52 marks in all for a 50-mark paper. Nothing caught it.
 *
 * auditMarks reads the question paper and adds up, the way a teacher would:
 *   - each question: its parts' marks "[2]" against its own "[Total: 7 marks]";
 *   - each section: its questions against the total under its heading, and
 *     against what the teacher asked for in the form (questions and marks);
 *   - the paper: everything against the total marks asked for.
 * fixMarks asks the model once to correct only the marks (and, if a section
 * has too many or too few questions, the questions), keeping every question's
 * wording and figures; the corrected paper is used only if it adds up better.
 * routes/teacher.ts runs this before the marking-key check, so the key is
 * written to the corrected marks.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import { isAbortError, logError } from "../../utils/errors.js";
import { cleanDocument } from "./cleanup.js";
import type { Inputs } from "./prompts.js";
import type { SectionPlan } from "./syllabusContext.js";

interface QuestionMarks { n: number; parts: number; stated: number | null; counted: number | null }
interface SectionMarks { letter: string; title: string; stated: number | null; questions: QuestionMarks[]; perQuestion: number | null }
export interface MarksReport { problems: string[]; sections: SectionMarks[]; total: number | null }

const QUESTION_START = /^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+)?(\d{1,3})(?:\*\*)?\s*[.):]?(?:\*\*)?\s+\S/i;
const TOTAL = /\[\s*Total\s*:?\s*(\d{1,3})\s*marks?\s*\]/gi;
// A part's marks: "[2]" or "[2 marks]" (not "[Total: …]").
const PART = /\[\s*(\d{1,2})\s*(?:marks?)?\s*\]/gi;

/** Reads the marks of a question paper (the part before "## Marking Key"). */
export function readMarks(paper: string): SectionMarks[] {
  const sections: SectionMarks[] = [];
  let section: SectionMarks | null = null;
  let question: QuestionMarks | null = null;
  let before = true; // in a section, before its first question
  for (const line of paper.split("\n")) {
    const head = /^##\s+Section\s+([A-Z])\b[:.\s-]*(.*)$/i.exec(line);
    if (head) {
      section = { letter: head[1].toUpperCase(), title: head[2].trim(), stated: null, questions: [], perQuestion: null };
      const inHead = /\(\s*(\d{1,3})\s*marks?\s*\)/i.exec(line);
      if (inHead) section.stated = Number(inHead[1]);
      sections.push(section);
      question = null; before = true;
      continue;
    }
    if (/^##\s(?!#)/.test(line)) { section = null; question = null; continue; } // Paper Details, Instructions …
    if (!section) continue;
    const q = QUESTION_START.exec(line);
    // A numbered line is a new question only when its number comes next (so "1." inside a list of steps is not).
    const next = (section.questions.at(-1)?.n ?? lastNumber(sections)) + 1;
    if (q && Number(q[1]) === next) {
      question = { n: next, parts: 0, stated: null, counted: null };
      section.questions.push(question);
      before = false;
    }
    if (before) {
      const t = /Total\s*:?\s*(\d{1,3})\s*marks/i.exec(line);
      if (t && section.stated === null) section.stated = Number(t[1]);
      const each = /each\s+question\s+carries\s+(\d)\s+marks?/i.exec(line) ?? /(\d)\s+marks?\s+each/i.exec(line);
      if (each) section.perQuestion = Number(each[1]);
      continue;
    }
    if (!question) continue;
    // "[Total: 10 marks]" alone on a line after a section's last question is the SECTION's total
    // when it equals the total under the section's heading and not the question's own parts.
    const alone = /^\s*\[\s*Total\s*:?\s*(\d{1,3})\s*marks?\s*\]\s*$/i.exec(line);
    if (alone && section.stated === Number(alone[1]) && question.parts && question.parts !== Number(alone[1])) continue;
    for (const m of line.matchAll(TOTAL)) question.stated = Number(m[1]);
    for (const m of line.replace(TOTAL, "").matchAll(PART)) question.parts += Number(m[1]);
  }
  for (const s of sections) for (const q of s.questions) q.counted = q.parts || q.stated || s.perQuestion || null;
  return sections;
}
const lastNumber = (sections: SectionMarks[]) => { for (let i = sections.length - 1; i >= 0; i--) { const q = sections[i].questions.at(-1); if (q) return q.n; } return 0; };

/** Everything that does not add up. */
export function auditMarks(paper: string, wanted: { total?: number; plan?: SectionPlan[] | null }): MarksReport {
  const sections = readMarks(paper);
  const problems: string[] = [];
  let total: number | null = 0;
  sections.forEach((s, k) => {
    for (const q of s.questions) if (q.stated !== null && q.parts && q.parts !== q.stated) problems.push(`Question ${q.n}: its parts add up to ${q.parts} marks but it says [Total: ${q.stated} marks].`);
    const known = s.questions.every((q) => q.counted !== null);
    const sum = known ? s.questions.reduce((t, q) => t + (q.counted ?? 0), 0) : null;
    if (sum === null) total = null; else if (total !== null) total += sum;
    if (sum !== null && s.stated !== null && sum !== s.stated) problems.push(`Section ${s.letter}: its questions add up to ${sum} marks (${s.questions.map((q) => `Q${q.n} = ${q.counted}`).join(", ")}) but the section says ${s.stated} marks.`);
    const plan = wanted.plan?.[k];
    if (plan) {
      if (s.questions.length && s.questions.length !== plan.questions) problems.push(`Section ${s.letter} should have ${plan.questions} question(s) but has ${s.questions.length}.`);
      if (sum !== null && sum !== plan.marks) problems.push(`Section ${s.letter} should be worth ${plan.marks} marks but its questions add up to ${sum}.`);
    }
  });
  if (wanted.plan && sections.length && sections.length !== wanted.plan.length) problems.push(`The paper should have ${wanted.plan.length} section(s) but has ${sections.length}.`);
  if (total !== null && sections.length && wanted.total && total !== wanted.total) problems.push(`The whole paper adds up to ${total} marks but it should be ${wanted.total}.`);
  return { problems: [...new Set(problems)], sections, total };
}

const SYSTEM = `You are the chief examiner of the Examinations Council of Zambia. A teacher's question paper has marks that do not add up. You correct the marks and nothing else.

RULES:
- Keep every question's wording, numbering, parts and figures exactly as they are. Copy every \`\`\`figure block unchanged.
- Change only the marks in square brackets, each question's [Total: n marks] and each section's total, so that every part, question and section adds up and the sections and the whole paper have exactly the marks required.
- Give marks the ECZ way: about one mark per step or point a learner must show; a simple one-step part is worth 1 or 2 marks; never pile many marks on one short task.
- Only if a section has too many or too few questions, remove the extra question or add one in the same style, then renumber the questions continuously.
- Do all your thinking silently. Output the corrected question paper only, starting with its first ## heading and ending before "## Marking Key". No notes, no commentary.`;

/** One AI call to correct the marks; the corrected paper is used only if it adds up better. */
export async function fixMarks(writer: Writer, paper: string, report: MarksReport, inputs: Inputs, plan: SectionPlan[] | null, signal?: AbortSignal): Promise<{ paper: string; fixed: boolean; left: string[] }> {
  const required = [
    ...(plan ?? []).map((p, k) => `Section ${String.fromCharCode(65 + k)}: exactly ${p.questions} question(s), ${p.marks} marks.`),
    inputs.marks ? `The whole paper: ${inputs.marks} marks.` : "",
  ].filter(Boolean).join("\n");
  try {
    const answer = await writer.generate({
      system: SYSTEM,
      user: `QUESTION PAPER (${inputs.subject}, ${inputs.className || inputs.level}):
"""
${paper}
"""

WHAT DOES NOT ADD UP:
${report.problems.map((p) => `- ${p}`).join("\n")}

REQUIRED:
${required}

Write the corrected question paper.`,
      signal,
      job: "keyCheck", // the same kind of short checking call as the key check
    });
    const cleaned = cleanDocument(answer).content.replace(/\n##\s+Marking Key\b[\s\S]*$/i, "").trim();
    const first = cleaned.search(/^##\s/m);
    const fixedPaper = first < 0 ? "" : cleaned.slice(first);
    const after = auditMarks(fixedPaper, { total: Number(inputs.marks) || undefined, plan });
    // Usable: the same sections, not much shorter, every figure kept, and fewer problems.
    const figures = (s: string) => (s.match(/```figure/g) ?? []).length;
    const sections = (s: string) => (s.match(/^##\s+Section\b/gim) ?? []).length;
    if (fixedPaper.length < paper.length * 0.7 || figures(fixedPaper) < figures(paper) || sections(fixedPaper) !== sections(paper) || after.problems.length >= report.problems.length)
      return { paper, fixed: false, left: report.problems };
    return { paper: fixedPaper, fixed: true, left: after.problems };
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("marks-check", err);
    return { paper, fixed: false, left: report.problems };
  }
}

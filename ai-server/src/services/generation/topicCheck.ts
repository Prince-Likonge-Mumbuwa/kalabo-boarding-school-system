/**
 * The topic check for test papers: does every question stay inside the topics
 * the teacher picked?
 *
 * A teacher picks, say, "2.3 Spreadsheets" and the paper comes back with a
 * question on networks or on computer history. The model drifts because the
 * subject guides, the ECZ style notes and the figure examples it is given
 * mention many topics, and the curriculum excerpts found for the chosen
 * topics often carry neighbouring ones too.
 *
 *   1. readQuestions splits the question paper into its numbered questions.
 *   2. findOffTopic asks the light model one short question: which of these
 *      need knowledge from outside the allowed topics? (JSON answer.)
 *   3. replaceOffTopic asks the writer to write a new question, on the allowed
 *      topics, for each one found: same number, same marks, same kind
 *      (multiple choice stays multiple choice). A new question is used only if
 *      its marks match the old one; its Specification Grid row is updated.
 *      The marking-key check that runs next (keyCheck.ts) answers it.
 *
 * routes/teacher.ts runs this after the marks check and before the key check.
 * Anything it could not replace is told to the teacher.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import type { MapTopic } from "../curriculum/SyllabusParser.js";
import { isAbortError, logError } from "../../utils/errors.js";
import type { Inputs } from "./prompts.js";
import { splitKey } from "./keyCheck.js";

export interface Question { n: number; start: number; end: number; text: string }
export interface OffTopic { n: number; why: string }

/** A question's first line: "1.", "**2.**", "### Question 3", "4)" … */
const QUESTION_START = /^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+)?(\d{1,3})(?:\*\*)?\s*[.):]?(?:\*\*)?\s+\S/i;
/** A part's marks "[2]" or "[2 marks]" (not "[Total: …]"). */
const PART = /\[\s*(\d{1,2})\s*(?:marks?)?\s*\]/gi;
const TOTAL = /\[\s*Total\s*:?\s*(\d{1,3})\s*marks?\s*\]/i;
const FIGURE = /```figure[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/g;

/**
 * The numbered questions of a question paper (the part before "## Marking Key"),
 * with where each starts and ends. Questions are numbered continuously, so a
 * numbered line is a new question only when its number comes next.
 */
export function readQuestions(paper: string): Question[] {
  const found: { n: number; start: number; end: number }[] = [];
  let current: { n: number; start: number; end: number } | null = null;
  let at = 0, inFence = false;
  for (const line of paper.split("\n")) {
    const lineEnd = at + line.length;
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (!inFence) {
      if (/^##\s(?!#)/.test(line)) current = null; // a new section or part of the paper ends the question
      const q = QUESTION_START.exec(line);
      const expected = (found.at(-1)?.n ?? 0) + 1;
      if (q && Number(q[1]) === expected) { current = { n: expected, start: at, end: lineEnd }; found.push(current); }
    }
    // A question runs to its last line with marks ("[2]", "[Total: 8 marks]") or its last option (A–D),
    // so a section total or a note after it is never taken as part of it.
    if (current && (/\[\s*(?:Total\s*:?\s*)?\d{1,3}\s*(?:marks?)?\s*\]/i.test(line) || /^\s*\(?\*{0,2}[A-D]\*{0,2}[).]\s+\S/.test(line) || line.trim() === "```"))
      current.end = lineEnd;
    at = lineEnd + 1;
  }
  return found.map((q) => ({ ...q, text: paper.slice(q.start, q.end) }));
}

/** The marks a question is worth: its parts' marks, or its stated total. */
export function marksOf(question: string): number {
  const total = TOTAL.exec(question);
  let sum = 0;
  for (const m of question.replace(new RegExp(TOTAL.source, "gi"), "").matchAll(PART)) sum += Number(m[1]);
  return sum || (total ? Number(total[1]) : 0);
}

const isMultipleChoice = (q: string) => (q.match(/^\s*\(?\*{0,2}[A-D]\*{0,2}[).]\s+\S/gm) ?? []).length >= 4;

/** A figure block shown to the checker as one short line (its JSON is long and says nothing about the topic). */
const shortFigures = (s: string) => s.replace(FIGURE, (_m, raw: string) => {
  try {
    const f = JSON.parse(raw) as { type?: string; title?: string; scene?: string };
    return `[Figure: ${[f.type, f.scene, f.title].filter(Boolean).join(", ")}]`;
  } catch { return "[Figure]"; }
});

/**
 * The topics the paper may test, as a list for the AI: the chosen topics (by
 * code, or by name when the form sent no codes) with their sub-topics, from the
 * curriculum (this year's and earlier years' for carry-over). Falls back to the
 * names the teacher's form sent.
 */
export function allowedTopics(inputs: Inputs, curriculum: { topics: MapTopic[]; earlier?: MapTopic[] } | null): string {
  const all = [...(curriculum?.earlier ?? []), ...(curriculum?.topics ?? [])];
  const codes = (inputs.topicCodes ?? "").split(/[,;\s]+/).map((c) => c.trim()).filter(Boolean);
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const names = (inputs.topics ?? "").split(/[;,\n]+/).map(norm).filter(Boolean);
  const picked = codes.length
    ? all.filter((t) => codes.includes(t.code))
    : all.filter((t) => names.some((n) => n === norm(t.name) || n.endsWith(norm(t.name)) || norm(t.name).endsWith(n)));
  if (!picked.length) return `- ${inputs.topics}`;
  return picked.map((t) => `- ${t.code} ${t.name}${t.subTopics.length ? `: ${t.subTopics.map((s) => `${s.code} ${s.name}`).join("; ")}` : ""}`).join("\n");
}

const CHECK_SYSTEM = `You check whether the questions of a school test stay inside the topics the teacher selected. Reply with JSON only, no other text.`;

/** Asks the light model which questions go outside the allowed topics. */
export async function findOffTopic(writer: Writer, questions: Question[], topics: string, inputs: Inputs, signal?: AbortSignal): Promise<OffTopic[]> {
  const list = questions.map((q) => `QUESTION ${q.n}:\n${shortFigures(q.text).trim().slice(0, 1500)}`).join("\n\n");
  const reply = await writer.generate({
    system: CHECK_SYSTEM,
    user: `Subject: ${inputs.subject}, ${inputs.level}

ALLOWED TOPICS (the only topics this test may assess):
${topics}

THE QUESTIONS:
${list}

A question is OFF-TOPIC when a learner needs knowledge from outside the allowed topics and their sub-topics to answer it: another topic of the syllabus, another Form's work, or another subject. Judge by what the learner must KNOW, not by the setting: an everyday Zambian setting, reading a table or a figure, or simple arithmetic is fine. A question with several parts is off-topic if any part is.

Reply exactly: {"off":[{"q":<question number>,"why":"<the topic it tests instead, in a few words>"}]}
Reply {"off":[]} when every question is inside the allowed topics.`,
    signal,
    job: "topicCheck",
  });
  const json = /\{[\s\S]*\}/.exec(reply)?.[0];
  if (!json) return [];
  try {
    const parsed = JSON.parse(json) as { off?: { q?: unknown; why?: unknown }[] };
    const known = new Set(questions.map((q) => q.n));
    const seen = new Set<number>();
    return (parsed.off ?? [])
      .map((o) => ({ n: Number(o.q), why: String(o.why ?? "").slice(0, 120) }))
      .filter((o) => known.has(o.n) && !seen.has(o.n) && seen.add(o.n));
  } catch { return []; }
}

const REPAIR_SYSTEM = (subject: string) => `You are an experienced ECZ examiner for ${subject}. Some questions in a teacher's test went outside the topics the teacher selected. You write a replacement for each, inside the selected topics only.`;

/** Reads "=== QUESTION 3 ===" … "=== OBJECTIVE 3 ===" blocks from the writer's reply. */
function readReplacements(reply: string): Map<number, { question: string; objective: string }> {
  const out = new Map<number, { question: string; objective: string }>();
  const parts = reply.split(/^\s*===\s*(QUESTION|OBJECTIVE)\s+(\d{1,3})\s*===\s*$/im);
  for (let i = 1; i + 2 < parts.length + 1; i += 3) {
    const kind = (parts[i] ?? "").toUpperCase(), n = Number(parts[i + 1]), body = (parts[i + 2] ?? "").trim();
    if (!n || !body) continue;
    const entry = out.get(n) ?? { question: "", objective: "" };
    if (kind === "QUESTION") entry.question = body.replace(/\n##\s[\s\S]*$/, "").trim();
    else entry.objective = body.split("\n")[0].trim();
    out.set(n, entry);
  }
  return out;
}

/**
 * Puts a new question's Learning Objective into its row of the Specification Grid
 * (| Question | Marks | Specific Competence (code) | Learning Objective Tested | Level |),
 * and its competence code too when the objective starts with one ("2.3.2 Entering formulas").
 */
function updateGridRow(rest: string, n: number, objective: string): string {
  if (!objective) return rest;
  const code = /^(\d+(?:\.\d+){1,3})\b/.exec(objective)?.[1];
  const row = new RegExp(`^(\\|\\s*(?:Q(?:uestion)?\\s*)?${n}\\s*\\|[^|\\n]*\\|)([^|\\n]*)\\|[^|\\n]*(\\|)`, "im");
  return rest.replace(row, (_m, head: string, competence: string, bar: string) =>
    `${head}${code ? ` ${code} ` : competence}| ${objective.replace(/\|/g, "/")} ${bar}`);
}

export interface TopicReport { content: string; replaced: OffTopic[]; left: OffTopic[]; checked: boolean }

/**
 * The whole check: finds questions outside the selected topics and replaces
 * them. Never makes the paper worse: a replacement with different marks or of
 * another kind is not used, and the question is listed for the teacher instead.
 */
export async function checkTopics(writer: Writer, content: string, inputs: Inputs, topics: string, signal?: AbortSignal,
  onStatus?: (message: string) => void): Promise<TopicReport> {
  const none: TopicReport = { content, replaced: [], left: [], checked: false };
  const parts = splitKey(content);
  const paper = parts ? parts.paper : content;
  const questions = readQuestions(paper);
  if (questions.length < 2) return none;
  let off: OffTopic[];
  try {
    off = await findOffTopic(writer, questions, topics, inputs, signal);
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("topic-check", err);
    return none;
  }
  if (!off.length) return { ...none, checked: true };
  // A checker that rejects most of the paper has probably misread the topics: tell the teacher, change nothing.
  if (off.length > Math.max(2, Math.ceil(questions.length * 0.6))) return { content, replaced: [], left: off, checked: true };

  onStatus?.(`Replacing ${off.length} question${off.length === 1 ? "" : "s"} that went outside the selected topics…`);
  const byNumber = new Map(questions.map((q) => [q.n, q]));
  const wanted = off.map((o) => {
    const q = byNumber.get(o.n)!;
    return `QUESTION ${o.n} (worth ${marksOf(q.text)} marks${isMultipleChoice(q.text) ? ", multiple choice" : ""}; it tests ${o.why || "another topic"}):\n${q.text.trim()}`;
  }).join("\n\n");
  let reply = "";
  try {
    reply = await writer.generate({
      system: REPAIR_SYSTEM(inputs.subject ?? "this subject"),
      user: `Subject: ${inputs.subject}, ${inputs.level}

ALLOWED TOPICS (the only topics this test may assess):
${topics}

THE WHOLE QUESTION PAPER (for its style, its numbering and so as not to repeat a question already in it):
"""
${paper}
"""

QUESTIONS TO REPLACE:
${wanted}

For each question to replace, write a NEW question that tests one of the allowed topics and sub-topics only, and is not like any other question in the paper. Keep exactly:
- its number and the way it is set out (bold, sub-parts (a), (b), (i), (ii) each on a line of its own with its marks in square brackets at the end);
- its marks: the same total, split into parts the same way where you can;
- its kind: multiple choice stays multiple choice (four options A–D on separate lines, one correct answer); a structured question stays structured; a calculation stays a calculation;
- a figure only if the old question had one, as a \`\`\`figure block in the same format.
Do not write any answers or marking key.

Reply with only these blocks, one pair per question, nothing else:
=== QUESTION <number> ===
<the new question, starting with its number>
=== OBJECTIVE <number> ===
<one line: the learning objective it tests, with the sub-topic code if there is one>`,
      signal,
      job: "topicRepair",
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("topic-repair", err);
    return { content, replaced: [], left: off, checked: true };
  }

  const found = readReplacements(reply);
  const replaced: OffTopic[] = [], left: OffTopic[] = [];
  let newPaper = paper, rest = parts?.rest ?? "";
  // Replace from the last question up, so earlier positions stay right.
  for (const o of [...off].sort((a, b) => b.n - a.n)) {
    const old = byNumber.get(o.n)!;
    const got = found.get(o.n);
    let text = got?.question ?? "";
    if (text && !QUESTION_START.test(text.split("\n")[0])) text = `${o.n}. ${text}`;
    const ok = text
      && marksOf(text) === marksOf(old.text)
      && isMultipleChoice(text) === isMultipleChoice(old.text)
      && (text.match(/```figure/g) ?? []).length <= (old.text.match(/```figure/g) ?? []).length + 1;
    if (!ok) { left.push(o); continue; }
    newPaper = newPaper.slice(0, old.start) + text.trim() + newPaper.slice(old.end);
    rest = updateGridRow(rest, o.n, got!.objective);
    replaced.push(o);
  }
  if (!replaced.length) return { content, replaced, left: off, checked: true };
  const out = parts ? [newPaper.trimEnd(), parts.key, rest].filter(Boolean).join("\n\n") : newPaper;
  return { content: out, replaced: replaced.reverse(), left: left.reverse(), checked: true };
}

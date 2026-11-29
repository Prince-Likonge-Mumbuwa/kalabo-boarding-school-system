/**
 * The paper check for History, Agricultural Science, Additional Mathematics,
 * Art and Design, Civic Education, Religious Education, Geography and
 * Fashion and Fabrics: catches what a model gets wrong when it sets these papers in
 * the ECZ form, has it fixed, and checks again, before the teacher sees it.
 *
 * It runs after the chief-examiner key check (keyCheck.ts), on the finished
 * paper and key, like the English check (languageCheck.ts):
 *
 *   1. MEASURED by the server, no AI (auditStudyPaper):
 *      All three
 *        - no multiple choice unless the teacher's sections asked for it
 *          (ECZ sets none in these papers);
 *        - every letter a question asks about ("the parts labelled A to E",
 *          "the kingdom marked X") is on the figure the question shows;
 *        - "Figure 2" in a question means a Figure 2 is printed;
 *        - a section with a choice says how many questions to answer;
 *          an EITHER question has its OR.
 *      History
 *        - every stimulus question in Sections A and B opens with its source
 *          (a figure, a passage, a table or a timeline), and a passage is long
 *          enough to answer from;
 *        - every essay's key lists enough marking points for its marks
 *          (2 marks a point, so at least half as many points as marks);
 *        - no date after this year.
 *      Agricultural Science
 *        - every Section A question is built on a figure or data;
 *        - every "Calculate" has worked steps in the key.
 *      Additional Mathematics
 *        - every question's key ends its parts with "**Answer:**".
 *      Civic Education
 *        - multiple choice only for a Grade 10–12 or GCE class (the 2030/1
 *          paper has it) or when the teacher's sections ask for it;
 *        - for a Form class (the ECSEOL paper), every item opens with its
 *          scenario (a story of 40 words or more, a figure or a table), and a
 *          Section A item tells candidates to answer task (a) or task (b);
 *        - every essay's key lists enough marking points for its marks;
 *        - no date after this year.
 *      Religious Education
 *        - no multiple choice (none in any RE paper);
 *        - for a Form class (the ECSEOL paper), every item opens with its
 *          scenario or a scripture passage with its reference, and a section
 *          with two items says how many to answer;
 *        - no date after this year.
 *      Geography
 *        - multiple choice only for a Grade 10–12 or GCE class (Paper 1) or
 *          when the teacher's sections ask for it;
 *        - for a Form class (the ECSEOL paper), every item opens with its
 *          scenario or figure, and a section with two items says how many to
 *          answer;
 *        - every "Calculate" has worked steps in the key;
 *        - no date after this year.
 *      Fashion and Fabrics
 *        - no multiple choice (none in any Fashion and Fabrics paper);
 *        - a pattern-sketching or drafting question gives the measurements
 *          (in cm) or size to draft to, in a Form or a Grade paper;
 *        - for a Form class, every Section B item opens with its scenario;
 *        - a section with a choice says how many to answer (Form: "Answer ONE
 *          item"; Grade Paper 1 structured section: "Answer any three").
 *      Art and Design
 *        - a picture study shows its picture;
 *        - a practical test (Paper 2 form) offers a choice of subjects, says
 *          how long, on what paper and in what media, and its key is a marking
 *          grid of criteria whose marks add up to the paper's total.
 *   2. FIXED: the problems go to one repair call that rewrites only the
 *      faulty items; the result is checked again, up to MAX_ROUNDS times, and
 *      used only if it leaves fewer problems and keeps the paper whole.
 *      Anything still wrong is told to the teacher.
 *
 * STUDY_CHECK=off in .env switches it off.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import { isAbortError, logError } from "../../utils/errors.js";
import { cleanDocument } from "./cleanup.js";
import { splitKey } from "./keyCheck.js";
import type { Inputs } from "./prompts.js";
import { isAdditionalMaths } from "./additionalMathsGuide.js";
import { isHistory } from "./historyGuide.js";
import { isAgriculture } from "./agricultureGuide.js";
import { isArtDesign } from "./artDesignGuide.js";
import { isCivicEducation } from "./civicEducationGuide.js";
import { isReligiousEducation } from "./religiousEducationGuide.js";
import { isGeography } from "./geographyGuide.js";
import { isFashionFabrics } from "./fashionFabricsGuide.js";

export const MAX_ROUNDS = 2;

export const needsStudyCheck = (feature: string, inputs: Inputs) =>
  feature === "assessment" && (isHistory(inputs.subject) || isAgriculture(inputs.subject) || isAdditionalMaths(inputs.subject) || isArtDesign(inputs.subject) || isCivicEducation(inputs.subject) || isReligiousEducation(inputs.subject) || isGeography(inputs.subject) || isFashionFabrics(inputs.subject)) && process.env.STUDY_CHECK !== "off";

// ── Reading the paper ──────────────────────────────────────────────────────

export interface Question { n: number; section: string; sectionTitle: string; text: string }
interface Section { letter: string; title: string; intro: string }

const QUESTION_START = /^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+)?(\d{1,3})(?:\*\*)?\s*[.):]?(?:\*\*)?\s+\S/i;

/** The questions of a paper, in order, with the section each is in (numbered straight through, as the layout asks). */
export function readQuestions(paper: string): { questions: Question[]; sections: Section[] } {
  const questions: Question[] = [];
  const sections: Section[] = [];
  let section: Section | null = null;
  let current: Question | null = null;
  let inFigure = false;
  for (const line of paper.split("\n")) {
    if (/^\s*```/.test(line)) inFigure = !inFigure;
    const head = !inFigure && /^##\s+Section\s+([A-Z])\b[:.\s-]*(.*)$/i.exec(line);
    if (head) {
      section = { letter: head[1].toUpperCase(), title: head[2].trim(), intro: "" };
      sections.push(section);
      current = null;
      continue;
    }
    if (!inFigure && /^##\s(?!#)/.test(line)) {
      // A paper numbered straight through with no lettered sections (Additional Mathematics):
      // any heading other than the details and instructions holds questions.
      const title = line.replace(/^##\s+/, "").trim();
      section = /paper details|instructions/i.test(title) ? null : { letter: "", title, intro: "" };
      if (section) sections.push(section);
      current = null;
      continue;
    }
    if (!section) continue;
    const q = !inFigure && QUESTION_START.exec(line);
    if (q && Number(q[1]) === (questions.at(-1)?.n ?? 0) + 1) {
      current = { n: Number(q[1]), section: section.letter, sectionTitle: section.title, text: "" };
      questions.push(current);
    }
    if (current) current.text += `${line}\n`;
    else section.intro += `${line}\n`;
  }
  return { questions, sections };
}

/** The key's entry for question n: from its "### Question n" heading to the next heading. */
export function keyFor(key: string, n: number): string {
  const m = new RegExp(`^#{2,4}\\s*(?:\\*\\*)?Question\\s+${n}\\b[^\\n]*\\n([\\s\\S]*?)(?=^#{2,4}\\s|$(?![\\s\\S]))`, "mi").exec(key);
  return m ? m[1] : "";
}

/** The ```figure blocks in a piece of text, parsed (blocks that are not JSON are skipped). */
function figures(text: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  for (const m of text.matchAll(/```figure\s*\n([\s\S]*?)```/g)) {
    try { out.push(JSON.parse(m[1]) as Record<string, unknown>); } catch { /* the figure check reports bad JSON */ }
  }
  return out;
}

/** Every letter a figure puts on the drawing: labels, map features, points, blanks, corners. */
export function figureLetters(fig: Record<string, unknown>): Set<string> {
  const letters = new Set<string>();
  const add = (v: unknown) => { if (typeof v === "string" && /^[A-Z][0-9]?$/.test(v.trim())) letters.add(v.trim()); };
  const walk = (v: unknown, key = "") => {
    if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
      if (k === "labels" && x && typeof x === "object" && !Array.isArray(x)) Object.values(x).forEach(add);
      else if (k === "blanks" && x && typeof x === "object" && !Array.isArray(x)) Object.keys(x).forEach(add);
      else if (k === "label" || k === "blank" || k === "corners" || k === "agroLabels") Array.isArray(x) ? x.forEach(add) : typeof x === "object" && x ? Object.values(x).forEach(add) : add(x);
      else walk(x, k);
    }
  };
  walk(fig);
  // Mermaid boxes written as a single letter ("C[A]").
  if (typeof fig.mermaid === "string") for (const m of fig.mermaid.matchAll(/\[\s*([A-Z][0-9]?)\s*\]/g)) letters.add(m[1]);
  return letters;
}

/** The letters a question asks about: "labelled A to E", "marked X", "parts A, B and C". */
export function askedLetters(text: string): string[] {
  const out = new Set<string>();
  const plain = text.replace(/```figure[\s\S]*?```/g, " ").replace(/\*\*/g, "");
  for (const m of plain.matchAll(/\b(?:labelled|labeled|marked|lettered|shown as|parts?|structures?|features?|places?|kingdoms?|regions?|stages?|strokes?)\s+((?:[A-Z][0-9]?)(?:\s*(?:,|and|to|-|–)\s*[A-Z][0-9]?)*)\b/g)) {
    const list = m[1];
    const range = /^([A-Z])\s*(?:to|-|–)\s*([A-Z])$/.exec(list.trim());
    if (range) {
      const a = range[1].charCodeAt(0), b = range[2].charCodeAt(0);
      if (b > a && b - a < 10) for (let c = a; c <= b; c++) out.add(String.fromCharCode(c));
      continue;
    }
    for (const l of list.split(/\s*(?:,|and|to|-|–)\s*/)) if (/^[A-Z][0-9]?$/.test(l)) out.add(l);
  }
  // "A" and "I" alone are words, not letters, unless the question asks for a range.
  return [...out].filter((l) => !(["A", "I"].includes(l) && !/\b(?:labelled|marked)\s+A\b/.test(plain)));
}

const isMultipleChoiceLine = (line: string) => /^\s*(?:\*\*)?[A-D][.)](?:\*\*)?\s+\S/.test(line);
const hasMultipleChoice = (paper: string) => {
  const lines = paper.split("\n");
  let run = 0;
  for (const line of lines) {
    run = isMultipleChoiceLine(line) ? run + 1 : line.trim() ? 0 : run;
    if (run >= 4) return true;
  }
  return /##\s+Section\s+[A-Z][:.\s-]*Multiple Choice/i.test(paper);
};
const NUMBER_WORDS = "one|two|three|four|five|six|any|all|\\d";
const saysHowMany = (s: string) => new RegExp(`\\banswer\\s+(?:any\\s+)?(?:${NUMBER_WORDS})\\b|\\bchoose\\s+(?:${NUMBER_WORDS})\\b`, "i").test(s);
const words = (s: string) => (s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).length;

/** A key shows working when it has an operation, not just a bulleted answer ("- 12 °C"). */
const showsWorking = (k: string) => /=|×|÷|\+|−|\d\s*-\s*\d/.test(k.replace(/^\s*[-*]\s+/gm, ""));

// ── The audit ──────────────────────────────────────────────────────────────

export function auditStudyPaper(content: string, inputs: Inputs, now = new Date()): string[] {
  const parts = splitKey(content);
  if (!parts) return ['The marking key is missing: add "## Marking Key" with an answer for every question.'];
  const { paper, key } = parts;
  const { questions, sections } = readQuestions(paper);
  const problems: string[] = [];
  const subject = inputs.subject ?? "";
  // A Grade 10–12 or GCE class sits the old-syllabus papers; Civic Education 2030/1 opens with multiple choice.
  const gradeClass = /\b(?:grade|gce)\b/i.test(`${inputs.className ?? ""} ${inputs.level ?? ""}`);
  /** An ECSEOL item opens with a scenario: a story of 40 words or more, a figure, a table, or a scripture passage with its reference. */
  const hasScenario = (q: Question, min = 40) => {
    const opening = q.text.split(/^\s*(?:\*\*)?\(?a\)/m)[0].replace(/^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+|Item\s+)?\d{1,3}(?:\*\*)?\s*[.):]?/i, "").replace(/```[\s\S]*?```/g, "");
    const quoted = q.text.split("\n").filter((l) => /^\s*>/.test(l)).join(" ");
    const scripture = /\b\d{1,3}\s*:\s*\d{1,3}/.test(opening) && words(opening) >= 20;
    return figures(q.text).length > 0 || /\|.*\|/.test(q.text) || words(quoted) >= min || words(opening) >= min || scripture;
  };
  /** An essay's key lists at least one marking point per 2 marks. */
  const essayPoints = (q: Question) => {
    const marks = [...q.text.matchAll(/\[\s*(\d{1,2})\s*(?:marks?)?\s*\]/gi)].reduce((n, m) => n + Number(m[1]), 0);
    const points = keyFor(key, q.n).split("\n").filter((l) => /^\s*(?:[-*]|\d+[.)])\s+\S/.test(l)).length;
    if (marks >= 8 && points < Math.ceil(marks / 2))
      problems.push(`Question ${q.n} is an essay worth ${marks} marks, but its key lists only ${points} marking point${points === 1 ? "" : "s"}: list at least ${Math.ceil(marks / 2)} points (2 marks a point), each a fact with its explanation.`);
  };
  /** No year after this one, except targets (Vision 2030, Agenda 2063). */
  const futureYear = (year: number) => {
    for (const m of content.matchAll(/\b(1[0-9]{3}|20[0-9]{2})\b(?!\s*(?:BC|BCE|km|m\b|kg|mm|marks?))/g)) {
      const before = content.slice(Math.max(0, (m.index ?? 0) - 12), m.index);
      if (Number(m[1]) > year && !/K\s?$/.test(before) && !/(?:Agenda|Vision|by|until|target)\s*$/i.test(before)) { problems.push(`The paper gives the year ${m[1]}, which is in the future: check the date.`); break; }
    }
  };
  const askedForMcq = /multiple/i.test(`${inputs.sections ?? ""} ${inputs.kind ?? ""}`) || ((isCivicEducation(subject) || isGeography(subject)) && gradeClass);

  // All three subjects
  if (!askedForMcq && hasMultipleChoice(paper)) problems.push(`The paper has multiple-choice questions, but ECZ sets none in ${subject}: replace them with questions in the ECZ form for the subject.`);
  const printed = (paper.match(/```figure/g) ?? []).length;
  for (const q of questions) {
    const figs = figures(q.text);
    const before = figures(sections.find((s) => s.letter === q.section)?.intro ?? "");
    const letters = new Set([...figs, ...before].flatMap((f) => [...figureLetters(f)]));
    const asked = askedLetters(q.text);
    const missing = asked.filter((l) => !letters.has(l));
    if (asked.length && (figs.length || before.length) && missing.length)
      problems.push(`Question ${q.n} asks about ${missing.map((l) => `"${l}"`).join(", ")}, but the figure does not show ${missing.length === 1 ? "that letter" : "those letters"}: put every letter the question names on the figure (in "labels", or "label" on a map feature).`);
    if (asked.length && !figs.length && !before.length && !/\|.*\|/.test(q.text))
      problems.push(`Question ${q.n} asks about parts lettered ${asked.join(", ")}, but has no figure: add the figure with those letters.`);
    for (const m of q.text.matchAll(/\bFigure\s+(\d{1,2})\b/g)) if (Number(m[1]) > printed) problems.push(`Question ${q.n} refers to Figure ${m[1]}, but the paper prints only ${printed} figure${printed === 1 ? "" : "s"}: add the figure (or correct the number).`);
  }
  for (const s of sections) {
    const qs = questions.filter((q) => q.section === s.letter);
    const choice = /choice|essay|longer|either|optional/i.test(s.title) || /\bany\b|\bchoose\b/i.test(s.intro);
    if (choice && qs.length > 1 && !saysHowMany(`${s.title} ${s.intro}`) && !isAdditionalMaths(subject))
      problems.push(`Section ${s.letter} gives a choice of questions but does not say how many to answer: add "Answer any … questions." under its heading.`);
  }
  if (/\bEITHER\b/.test(paper) && !/\bOR\b/.test(paper.replace(/\bEITHER\b/g, ""))) problems.push('A question says "EITHER" but has no "OR" question: add the OR question of equal marks.');

  if (isHistory(subject)) {
    const year = now.getFullYear();
    for (const q of questions) {
      const stimulus = /stimulus|source/i.test(q.sectionTitle) || ((q.section === "A" || q.section === "B") && !/essay/i.test(q.sectionTitle));
      if (stimulus) {
        const hasSource = figures(q.text).length > 0 || /^\s*>/m.test(q.text) || /\|.*\|/.test(q.text);
        if (!hasSource) problems.push(`Question ${q.n} is a stimulus question but has no source: open it with a sketch map or timeline (figure), a short passage (lines starting "> "), a table or a described picture, then the short parts.`);
        const passage = q.text.split("\n").filter((l) => /^\s*>/.test(l)).join(" ");
        if (passage && words(passage) < 40) problems.push(`Question ${q.n}'s passage is only ${words(passage)} words: make it 60–120 words, long enough to answer every part from.`);
      }
      if (/essay/i.test(q.sectionTitle) || q.section === "C") essayPoints(q);
    }
    futureYear(year);
  }

  if (isCivicEducation(subject)) {
    for (const q of questions) {
      if (/essay/i.test(q.sectionTitle)) essayPoints(q);
      if (gradeClass || /multiple|essay/i.test(q.sectionTitle)) continue;
      // The ECSEOL paper: every item is built on a scenario.
      if (!hasScenario(q)) problems.push(`Question ${q.n} has no scenario: ECZ builds every Civic Education item on a real-life scenario. Open it with a story of 80–150 words (Zambian names, places and figures) or a figure or table, then the tasks that refer to it.`);
      if (q.section === "A" && /\(b\)/.test(q.text)) {
        const intro = sections.find((sec) => sec.letter === "A")?.intro ?? "";
        if (!/\beither\b|\bOR\b/.test(`${intro}\n${q.text}`)) problems.push(`Question ${q.n} is a Section A item but does not say that candidates answer task (a) OR task (b): add "OR" between the tasks, or "Answer either task (a) or task (b) of each item." under the Section A heading.`);
      }
    }
    futureYear(now.getFullYear());
  }

  if (isReligiousEducation(subject) || isGeography(subject)) {
    if (!gradeClass) {
      for (const q of questions)
        if (!hasScenario(q)) problems.push(isGeography(subject)
          ? `Question ${q.n} has no scenario: every ECSEOL Geography item opens with a real-life scenario (a story with real Zambian places) and the figure its tasks need (a sketch map, contour map, graph, pyramid or table), then tasks that refer to it.`
          : `Question ${q.n} has no scenario: every ECSEOL Religious Education item opens with a real-life scenario (a story of 60–150 words with Zambian names and a problem or dilemma) or a scripture passage quoted with its reference, then tasks that refer to it.`);
      for (const sec of sections) {
        const qs = questions.filter((q) => q.section === sec.letter);
        if (qs.length > 1 && !saysHowMany(`${sec.title} ${sec.intro}`)) problems.push(`Section ${sec.letter} has ${qs.length} items but does not say how many to answer: add "Answer ONE item from this section." under its heading.`);
      }
    }
    if (isGeography(subject))
      for (const q of questions) {
        const k = keyFor(key, q.n);
        if (/\bcalculate\b/i.test(q.text) && k && !showsWorking(k)) problems.push(`Question ${q.n} asks for a calculation, but its key gives no working: show each step (the formula, the numbers, the answer with its unit).`);
      }
    futureYear(now.getFullYear());
  }

  if (isFashionFabrics(subject)) {
    const drafting = (title: string) => /sketch|pattern|draft/i.test(title);
    for (const q of questions) {
      if (drafting(q.sectionTitle)) {
        if (!/\b\d{1,3}(?:\.\d)?\s*cm\b|\bsize\s*\d{1,2}\b|\baged?\s*\d{1,2}\b/i.test(q.text)) problems.push(`Question ${q.n} asks for pattern pieces but gives no measurements or size: add the measurements in cm (or a standard size) to draft to.`);
      } else if (!gradeClass && !hasScenario(q, 15)) problems.push(`Question ${q.n} has no scenario: every ECSEOL Fashion and Fabrics item opens with a real-life scenario (a client, an occasion, a fault in a garment, a small business), then its tasks.`);
    }
    for (const sec of sections) {
      const qs = questions.filter((q) => q.section === sec.letter);
      if (qs.length < 2 || saysHowMany(`${sec.title} ${sec.intro}`)) continue;
      if (!gradeClass && drafting(sec.title)) problems.push(`Section ${sec.letter} has ${qs.length} sketching items but does not say how many to answer: add "Answer ONE item from this section."`);
      if (gradeClass && /structured/i.test(sec.title)) problems.push(`Section ${sec.letter} has ${qs.length} structured questions but does not say how many to answer: ECZ Paper 1 says "Answer any three questions."`);
    }
  }

  if (isAgriculture(subject)) {
    for (const q of questions) {
      const sectionA = q.section === "A" && !/longer|essay/i.test(q.sectionTitle);
      if (sectionA && !figures(q.text).length && !/\|.*\|/.test(q.text) && !figures(sections.find((s) => s.letter === "A")?.intro ?? "").length)
        problems.push(`Question ${q.n} is in Section A but has no figure or data: ECZ builds Section A questions on a figure (an implement, a root system, a soil experiment, an engine, a digestive system, a structure) or a table: add one and ask about it.`);
      if (/\bcalculate\b/i.test(q.text)) {
        const k = keyFor(key, q.n);
        if (k && !showsWorking(k)) problems.push(`Question ${q.n} asks for a calculation, but its key gives no working: show each step (the formula, the numbers, the answer with its unit or in kwacha).`);
      }
    }
  }

  if (isArtDesign(subject)) {
    for (const s of sections) {
      if (/picture\s*study/i.test(s.title)) {
        const inSection = [s.intro, ...questions.filter((q) => q.section === s.letter).map((q) => q.text)].join("\n");
        if (!figures(inSection).length && !/^\s*>/m.test(inSection)) problems.push(`Section ${s.letter} is a picture study but shows no picture: add a figure (perspective-scene, shading-techniques, colour-wheel …) with the parts the questions ask about lettered, or describe the picture exactly in words.`);
      }
    }
    const practical = /practical|studio/i.test(`${inputs.kind ?? ""} ${sections.map((s) => s.title).join(" ")}`) || /choose\s+one\s+subject/i.test(paper);
    if (practical) {
      const subjects = (paper.match(/^\s*(?:\*\*)?\d{1,2}[.)](?:\*\*)?\s+\S/gm) ?? []).length;
      if (subjects < 2) problems.push("The practical test offers no choice: set three to five subjects (still life, observation, a living person, imaginative composition, design on paper) and say \"Choose ONE subject.\"");
      if (!/\b\d+\s*(?:hours?|minutes?|hrs?|mins?)\b/i.test(paper)) problems.push("The practical test does not say how long candidates have: add the time in the instructions.");
      if (!/\b(?:A[1-4]|cartridge|paper size|sheet)\b/i.test(paper)) problems.push("The practical test does not say what paper to use: add the paper size (A3 or A2) and \"one side only\".");
      const total = Number(/Total marks\s*\|?\s*(\d{1,3})/i.exec(paper)?.[1] ?? inputs.marks ?? 0);
      const rows = key.split("\n").filter((l) => /^\s*\|/.test(l) && !/^\s*\|\s*-/.test(l) && !/criterion|criteria/i.test(l));
      const marks = rows.map((l) => Number(/^\s*\|[^|]*\|\s*(\d{1,3})\s*\|/.exec(l)?.[1] ?? NaN)).filter((v) => Number.isFinite(v));
      if (!marks.length) problems.push("A practical test is marked by criteria: give the marking key a MARKING GRID table (Criterion | Marks | What earns full marks) with mark bands under it.");
      else if (total && marks.reduce((a, b) => a + b, 0) !== total) problems.push(`The marking grid's marks add up to ${marks.reduce((a, b) => a + b, 0)}, but the paper is out of ${total}: make the criteria add up to ${total}.`);
    }
  }

  if (isAdditionalMaths(subject)) {
    for (const q of questions) {
      const k = keyFor(key, q.n);
      if (k && !/\*\*Answer:?\*\*/i.test(k)) problems.push(`Question ${q.n}'s worked solution has no "**Answer:**" line: end each part with its answer.`);
    }
  }
  return problems;
}

// ── Fixing ─────────────────────────────────────────────────────────────────

const FIX_SYSTEM = `You are the chief examiner of the Examinations Council of Zambia. You correct a teacher's draft test and marking key.

RULES:
- Fix ONLY the problems listed. Keep everything else exactly as it is: the question numbers, the other questions, the marks, every figure block that is not part of a problem, the headings and the layout.
- A missing letter on a figure: add it to that figure's "labels" (or "label" on a map feature), on the part the question means; keep the figure's JSON valid.
- A missing source, passage, figure or working: write it, correct and in the ECZ form, and keep the marks the same.
- Keep the marking key in step with every change to the paper.
- Do all your thinking silently. Output the WHOLE corrected document (question paper, marking key and anything after it), starting with its first ## heading. No notes, no commentary.`;

const questionCount = (s: string) => readQuestions(splitKey(s)?.paper ?? s).questions.length;

async function repair(writer: Writer, content: string, problems: string[], inputs: Inputs, signal?: AbortSignal): Promise<string | null> {
  try {
    const answer = await writer.generate({
      system: FIX_SYSTEM,
      user: `DOCUMENT (${inputs.subject}, ${inputs.className || inputs.level}):
"""
${content}
"""

PROBLEMS TO FIX:
${problems.map((p) => `- ${p}`).join("\n")}

Write the whole corrected document.`,
      signal,
      job: "keyCheck",
    });
    const cleaned = cleanDocument(answer).content.trim();
    const first = cleaned.search(/^##\s/m);
    const fixed = first < 0 ? "" : cleaned.slice(first);
    const count = (s: string) => (s.match(/```figure/g) ?? []).length;
    if (!fixed || !splitKey(fixed) || fixed.length < content.length * 0.7 || count(fixed) < count(content) || questionCount(fixed) < questionCount(content)) return null;
    return fixed;
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("study-fix", err);
    return null;
  }
}

export interface StudyCheckResult {
  content: string;
  /** Problems found and fixed. */
  fixed: number;
  /** Problems still there, for the teacher. */
  left: string[];
}

/** The full check: measure, fix, and measure again. */
export async function checkStudyPaper(writer: Writer, content: string, inputs: Inputs, signal?: AbortSignal, onStatus?: (message: string) => void): Promise<StudyCheckResult> {
  let problems = auditStudyPaper(content, inputs);
  const first = problems.length;
  for (let round = 1; round <= MAX_ROUNDS && problems.length; round++) {
    onStatus?.(`Correcting ${problems.length} problem${problems.length === 1 ? "" : "s"} in the paper (round ${round})…`);
    const fixed = await repair(writer, content, problems, inputs, signal);
    if (!fixed) continue;
    const after = auditStudyPaper(fixed, inputs);
    if (after.length < problems.length) {
      content = fixed;
      problems = after;
    }
  }
  return { content, fixed: first - problems.length, left: problems };
}

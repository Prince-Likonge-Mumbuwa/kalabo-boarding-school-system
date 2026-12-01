/**
 * Turns the approved curriculum map into the "OFFICIAL SYLLABUS" block of a
 * prompt, and the assessment's section plan into exact instructions.
 *
 * Why: the excerpts found by search are good for content, but the topic,
 * sub-topic, specific competences, learning activities and expected standards
 * must be the syllabus's own words, every time. The map holds exactly those,
 * so they are copied into the prompt instead of hoping the search finds them.
 */
import type { MapSubTopic, MapTopic } from "../curriculum/CurriculumMapService.js";
import { AppError } from "../../utils/errors.js";
import type { GeneratorKey, Inputs } from "./prompts.js";
import { englishTermTopics, isEnglish } from "./englishGuide.js";

export interface SyllabusContext {
  /** The block placed in the prompt. */
  block: string;
  /** Extra words for the curriculum search, so it finds passages about these competences. */
  searchHint: string;
  /** The syllabus topics involved ("2.1"): passages tagged with them are searched first. */
  topicCodes: string[];
  /** The topics the document is about (for matching teaching-module guides). */
  topics: MapTopic[];
  /** The scheme of work's topics were picked for this term (by the teaching module, or the English term split). */
  termPicked?: number;
}

/** What the prompt is built from: an approved syllabus map, or a teaching module standing in for one. */
export interface CurriculumSource {
  documentName: string;
  topics: MapTopic[];
  source?: "syllabus" | "module";
  /** Printed page = PDF page - pageOffset (see CurriculumMap.pageOffset). */
  pageOffset?: number;
  /** Topic code -> term (1-3), when a teaching module says. */
  terms?: Record<string, number>;
  /**
   * Topics of earlier Forms / Grades (carry-over): work the class did not finish
   * last year, which the teacher may plan, teach and test this year.
   */
  earlier?: MapTopic[];
}

/** "Form 2" / "Grade 10": the year a topic belongs to (2013 syllabi number topics by Grade). */
export const yearName = (form: number) => (form >= 8 ? `Grade ${form}` : `Form ${form}`);

/** Every topic the form can choose: earlier years' first (carry-over), then this year's. */
const allTopics = (map: CurriculumSource) => [...(map.earlier ?? []), ...map.topics];
const isCarried = (map: CurriculumSource, t: MapTopic) => (map.earlier ?? []).some((e) => e.code === t.code);

/** Said once in a block that holds carried-over topics. */
const carryNote = (feature: GeneratorKey) =>
  feature === "schemeOfWork"
    ? "\nTopics marked CARRIED OVER are earlier-year work this class did not cover last year. Plan them FIRST in the term (in the order given), with enough weeks to finish them, then this year's topics. Keep their syllabus codes and say in the topic cell that they are carried over (e.g. \"2.3 Meal Planning (carried over from Form 2)\")."
    : feature === "assessment"
      ? "\nTopics marked CARRIED OVER are earlier-year work the class has now been taught: set questions on them like the other topics, at the level of the year they belong to."
      : "\nThis topic is CARRIED OVER from an earlier year: the class did not cover it then. Teach it at that year's level, linking it to what the learners know now.";

/** "Term 2 2026", "Term 2, 2026" -> 2. */
export function termNumber(term: string | undefined): number | null {
  const m = /term\s*(\d)/i.exec(term ?? "");
  return m ? Number(m[1]) : null;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Codes the form sent ("1.1, 1.3") or, failing that, topics matched by name. */
function pickTopics(topics: MapTopic[], inputs: Inputs): MapTopic[] {
  const codes = (inputs.topicCodes ?? "").split(/[,;\s]+/).filter(Boolean);
  if (codes.length) return topics.filter((t) => codes.includes(t.code));
  const named = (inputs.topics ?? "").split(/[;,\n]+/).map(norm).filter(Boolean);
  if (named.length) return topics.filter((t) => named.some((n) => norm(t.name) === n || n.endsWith(norm(t.name))));
  return [];
}

function findSubTopic(topics: MapTopic[], inputs: Inputs): { topic: MapTopic; sub: MapSubTopic } | null {
  for (const topic of topics)
    for (const sub of topic.subTopics) {
      if (inputs.subTopicCode && sub.code === inputs.subTopicCode) return { topic, sub };
      if (!inputs.subTopicCode && norm(sub.name) === norm(inputs.subTopic ?? "") && (!inputs.topic || norm(topic.name) === norm(inputs.topic)))
        return { topic, sub };
    }
  return null;
}

const bullets = (items: string[], indent = "    ") => items.map((a) => `${indent}- ${a}`).join("\n");

/**
 * How much of each competence goes in the prompt:
 *   full      activities and standards (one lesson's or one test's topics);
 *   scheme    activities, standards and the syllabus page (a scheme of work
 *             needs all three: its Learning Activities and References columns);
 *   standards standards only; outline: names and competences only.
 */
type Detail = "full" | "scheme" | "standards" | "outline";

/**
 * The map was read before the reader could read this part of the syllabus (or the PDF
 * page was unreadable): a sub-topic with no competences, or a competence with no
 * activities. The AI is told so plainly, so it writes those cells from the curriculum
 * excerpts instead of leaving them blank (December 2026: a Form 3 Mathematics scheme
 * had empty Learning Activities for weeks 9-12 because of this).
 */
const MISSING_SUB =
  "   (The approved map has NO specific competence, learning activities or expected standard for this sub-topic. Write them yourself from the CURRICULUM EXCERPTS and the sub-topic name, in the syllabus's style. Never leave those cells blank.)";
const MISSING_ACTIVITIES =
  "   Learning activities: (none in the approved map: write 2-4 from this competence and the CURRICULUM EXCERPTS, in the syllabus's style, e.g. \"Exploring ...\", \"Determining ...\". Never leave them blank.)";

/** Sub-topics and competences the map holds nothing for (see MISSING_SUB). */
export function mapGaps(topics: MapTopic[]): { subTopics: string[]; activities: string[] } {
  const subTopics: string[] = [];
  const activities: string[] = [];
  for (const t of topics)
    for (const s of t.subTopics) {
      if (s.competences.length === 0) subTopics.push(s.code);
      for (const c of s.competences)
        if (!c.activities.length && !c.knowledge?.length && !c.skills?.length) activities.push(c.code);
    }
  return { subTopics, activities };
}

function describeSubTopic(sub: MapSubTopic, detail: Detail, pageOffset = 0): string {
  const lines = [`  ${sub.code} ${sub.name}`];
  if (sub.competences.length === 0 && detail !== "outline") lines.push(MISSING_SUB);
  for (const c of sub.competences) {
    // The printed page number, which is what teachers cite ("Form 2 – Pg. 58").
    const page = detail === "scheme" && c.page > pageOffset ? ` (syllabus page ${c.page - pageOffset})` : "";
    // The 2013 Grade 10–12 syllabi state specific OUTCOMES with knowledge, skills and values
    // (OutcomeSyllabusParser.ts); they print no learning activities or expected standards.
    const outcomes = !!(c.knowledge?.length || c.skills?.length || c.values?.length);
    lines.push(`   ${outcomes ? "Specific outcome" : "Specific competence"} ${c.code}: ${c.text}${page}`);
    if ((detail === "full" || detail === "scheme") && c.activities.length) lines.push("   Learning activities:", bullets(c.activities));
    else if ((detail === "full" || detail === "scheme") && !c.knowledge?.length && !c.skills?.length) lines.push(MISSING_ACTIVITIES);
    if (detail !== "outline" && c.standards.length) lines.push("   Expected standard(s):", bullets(c.standards));
    if (outcomes && detail !== "outline") {
      if (c.knowledge?.length) lines.push("   Knowledge (content to teach):", bullets(c.knowledge));
      if ((detail === "full" || detail === "scheme") && c.skills?.length) lines.push("   Skills:", bullets(c.skills));
      if ((detail === "full" || detail === "scheme") && c.values?.length) lines.push("   Values:", bullets(c.values));
    }
  }
  return lines.join("\n");
}

function describeTopics(topics: MapTopic[], detail: Detail, pageOffset = 0, carried: (t: MapTopic) => boolean = () => false): string {
  return topics.map((t) => [topicLine(t, carried(t)), ...t.subTopics.map((s) => describeSubTopic(s, detail, pageOffset))].join("\n")).join("\n\n");
}

const topicLine = (t: MapTopic, carried: boolean) => `TOPIC ${t.code} ${t.name}${carried ? ` (CARRIED OVER from ${yearName(t.form)})` : ""}`;

/** A map read from a 2013 outcomes-based syllabus (knowledge / skills / values instead of activities / standards). */
const isOutcomeMap = (topics: MapTopic[]) =>
  topics.some((t) => t.subTopics.some((s) => s.competences.some((c) => c.knowledge?.length || c.skills?.length)));

const OUTCOME_NOTE =
  "\n(This is an outcomes-based syllabus: it gives specific outcomes with the knowledge, skills and values for each, and prints no learning activities or expected standards. Where the document needs them, write learner activities from the outcome, its knowledge and its skills, and expected standards from the outcome itself. Refer to the outcomes as \"specific outcomes\".)";

const header = (map: CurriculumSource) =>
  (map.source === "module"
    ? `OFFICIAL SYLLABUS (topics, sub-topics, specific competences and expected standards as numbered in the Ministry's teaching module "${map.documentName}"; copy names, codes and competences exactly):`
    : `OFFICIAL SYLLABUS (approved curriculum map, from "${map.documentName}"; copy names, codes and competences exactly):`) +
  (isOutcomeMap(map.topics) ? OUTCOME_NOTE : "");

export function buildSyllabusContext(
  feature: GeneratorKey,
  inputs: Inputs,
  map: CurriculumSource | null,
): SyllabusContext | null {
  if (!map || map.topics.length === 0) return null;

  if (feature === "lessonPlan") {
    const found = findSubTopic(allTopics(map), inputs);
    if (!found) return null;
    const carried = isCarried(map, found.topic);
    return {
      block: `${header(map)}${carried ? carryNote(feature) : ""}\n${topicLine(found.topic, carried)}\n${describeSubTopic(found.sub, "full")}`,
      searchHint: found.sub.competences.map((c) => c.text).join(". "),
      topicCodes: [found.topic.code],
      topics: [{ ...found.topic, subTopics: [found.sub] }],
    };
  }

  // Learner notes: one sub-topic (a section), or with no sub-topic chosen the whole topic (a chapter).
  if (feature === "learnerNotes") {
    if (inputs.subTopic || inputs.subTopicCode) {
      const found = findSubTopic(allTopics(map), inputs);
      if (!found) return null;
      const carried = isCarried(map, found.topic);
      return {
        block: `${header(map)}${carried ? carryNote(feature) : ""}\n${topicLine(found.topic, carried)}\n${describeSubTopic(found.sub, "full")}`,
        searchHint: found.sub.competences.map((c) => c.text).join(". "),
        topicCodes: [found.topic.code],
        topics: [{ ...found.topic, subTopics: [found.sub] }],
      };
    }
    const topic = allTopics(map).find((t) => t.code === inputs.topic || (inputs.topic && norm(t.name) === norm(inputs.topic)));
    if (!topic) return null;
    const carried = isCarried(map, topic);
    return {
      block: `${header(map)}${carried ? carryNote(feature) : ""}\n${describeTopics([topic], "full", 0, () => carried)}`,
      searchHint: topic.subTopics.map((s) => s.name).join(", "),
      topicCodes: [topic.code],
      topics: [topic],
    };
  }

  if (feature === "assessment") {
    const chosen = pickTopics(allTopics(map), inputs);
    if (chosen.length === 0) return null;
    const carried = (t: MapTopic) => isCarried(map, t);
    return {
      block: `${header(map)}${chosen.some(carried) ? carryNote(feature) : ""}\n${describeTopics(chosen, "full", 0, carried)}`,
      searchHint: chosen.map((t) => t.subTopics.map((s) => s.name).join(", ")).join("; "),
      topicCodes: chosen.map((t) => t.code),
      topics: chosen,
    };
  }

  if (feature === "schemeOfWork") {
    // Carried-over topics (earlier years) come first: they are planned at the start of the term.
    const picked = pickTopics(allTopics(map), inputs);
    const carried = (t: MapTopic) => isCarried(map, t);
    const leftOver = picked.filter(carried);
    // This year's topics ticked; when only left-over work is ticked, this year's default topics follow it.
    const chosen = picked.filter((t) => !carried(t));
    // Nothing ticked: the term's own topics, when the teaching module says which term each is taught in.
    const term = termNumber(inputs.term);
    let ofTerm = !chosen.length && term && map.terms ? map.topics.filter((t) => map.terms![t.code] === term) : [];
    // English has no teaching module to say which term each topic is in, but its five
    // components run side by side all year: give this term its share of each (englishGuide.ts).
    if (!chosen.length && !ofTerm.length && term && isEnglish(inputs.subject)) ofTerm = englishTermTopics(map.topics, term);
    const topics = [...leftOver, ...(chosen.length ? chosen : ofTerm.length ? ofTerm : map.topics)];
    return {
      block: `${header(map)}${leftOver.length ? carryNote(feature) : ""}\n${describeTopics(topics, "scheme", map.pageOffset, carried)}`,
      searchHint: topics.map((t) => t.name).join(", "),
      topicCodes: [...leftOver, ...(chosen.length ? chosen : ofTerm)].map((t) => t.code),
      topics,
      termPicked: ofTerm.length ? term! : undefined,
    };
  }

  // Record of work: an outline is enough to match what was taught to the syllabus.
  return { block: `${header(map)}\n${describeTopics(map.topics, "outline")}`, searchHint: "", topicCodes: [], topics: [] };
}

// ── Assessment sections ─────────────────────────────────────────────────────

export const QUESTION_TYPES = {
  mcq: "Multiple choice (four options A–D, one correct answer)",
  short: "Short answer (one word to a few sentences)",
  structured: "Structured questions (a stem followed by parts (a), (b), (c) of increasing difficulty)",
  essay: "Essay / extended answer (a developed written answer)",
  working: "Show your working (calculations or step-by-step problem solving; marks for method and for the answer)",
  practical: "Practical task (done at the computer or with apparatus; marked against a checklist)",
} as const;
export type QuestionType = keyof typeof QUESTION_TYPES;

export interface SectionPlan {
  type: QuestionType;
  questions: number;
  marks: number; // the section's total
}

/** Reads and checks the section plan the form sends as JSON text. */
export function parseSections(inputs: Inputs): SectionPlan[] | null {
  if (!inputs.sections) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(inputs.sections);
  } catch {
    throw new AppError(400, "The assessment sections could not be read. Set them up again.", "bad_sections");
  }
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 6)
    throw new AppError(400, "An assessment needs between one and six sections.", "bad_sections");
  const sections = raw.map((s): SectionPlan => {
    const type = (s as SectionPlan)?.type;
    const questions = Number((s as SectionPlan)?.questions);
    const marks = Number((s as SectionPlan)?.marks);
    if (!(type in QUESTION_TYPES) || !Number.isInteger(questions) || questions < 1 || questions > 60 || !Number.isInteger(marks) || marks < 1 || marks > 200)
      throw new AppError(400, "Every section needs a question type, 1–60 questions and 1–200 marks.", "bad_sections");
    if (type === "mcq" && marks < questions)
      throw new AppError(400, "A multiple-choice section needs at least one mark per question.", "bad_sections");
    return { type, questions, marks };
  });
  const total = sections.reduce((n, s) => n + s.marks, 0);
  if (inputs.marks && Number(inputs.marks) !== total)
    throw new AppError(400, `The sections add up to ${total} marks, not ${inputs.marks}.`, "bad_sections");
  return sections;
}

/** The "Section A … Section B …" part of the assessment layout. */
export function describeSections(sections: SectionPlan[]): string {
  return sections
    .map((s, i) => {
      const letter = String.fromCharCode(65 + i);
      const each = s.type === "mcq" && s.marks % s.questions === 0 ? `, ${s.marks / s.questions} mark(s) each` : "";
      return `## Section ${letter}: ${QUESTION_TYPES[s.type].split(" (")[0]}
Exactly ${s.questions} question(s), ${s.marks} marks in total${each}. Type: ${QUESTION_TYPES[s.type]}.`;
    })
    .join("\n\n");
}

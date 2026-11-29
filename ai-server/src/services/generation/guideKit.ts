/**
 * The shared machinery behind a subject teaching guide (accountsGuide.ts,
 * commerceGuide.ts): finding the sub-topic entries a document is about, and
 * turning them into the "<SUBJECT> GUIDE" block that buildUserMessage
 * (prompts.ts) adds to the prompt.
 *
 * physicsGuide.ts and chemistryGuide.ts work the same way with their own copy
 * of this code; they were written first and are left as they are.
 *
 * How an entry is found for a document (same order as Physics):
 *   1. by its code: `subTopicCode` for a lesson, `topicCodes` for a test
 *      ("2.2" gives every sub-topic of topic 2.2; "2.2.1.1", a competence, gives 2.2.1);
 *   2. if there is no code, by its name appearing in the topic or sub-topic;
 *   3. for a scheme of work, every sub-topic of that Form.
 */

type Inputs = Record<string, string | undefined>;

export interface GuideEntry {
  /** Syllabus sub-topic code, e.g. "2.4.1" (Form = first digit; "3-4.1.1.1" = Forms 3 and 4). */
  code: string;
  name: string;
  /** Other names the topic goes by in a school's map ("story writing" for Narrative Composition). */
  aliases?: string[];
}

export interface SubjectGuide<E extends GuideEntry> {
  is: (subject?: string) => boolean;
  entriesFor: (inputs: Inputs, feature: string) => E[];
  /** The guide block for a prompt, or "" when the subject does not match. */
  block: (feature: string, inputs: Inputs) => string;
  /** The common mistakes and a different way to teach each sub-topic, for remedial work. */
  mistakesFor: (inputs: Inputs) => string;
}

export interface GuideSpec<E extends GuideEntry> {
  /** "PRINCIPLES OF ACCOUNTS": the block's heading. */
  label: string;
  /** "O Level Principles of Accounts": what the guide is for, in the heading line. */
  forWhat: string;
  entries: E[];
  is: (subject?: string) => boolean;
  /** How ECZ sets the papers: given to tests and learner notes. */
  papers: string;
  /** Rules for each kind of document (lessonPlan, homework, schemeOfWork, assessment, learnerNotes …). */
  rules: Record<string, string>;
  /** One entry in full, and in one line for a scheme of work or a long list. */
  full: (e: E) => string;
  brief: (e: E) => string;
  /** One entry for a remedial plan. */
  remedial: (e: E) => string;
  /** Anything else to add for these entries (Accounts: the layouts they use). */
  extra?: (entries: E[], feature: string) => string;
  /** How many parts a sub-topic code has (3 for "2.4.1", the default; 4 for Literature's "1.2.1.3"). */
  codeParts?: number;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** A "Form 3" level → 3. */
const formOf = (level?: string) => Number(/(\d)/.exec(level ?? "")?.[1] ?? 0);
/** The Forms a code belongs to: "2.4.1" → [2]; "3-4.1.1.1" → [3, 4]; a code without a Form digit → []. */
const formsOfCode = (code: string): number[] => {
  const m = /^(\d)(?:-(\d))?\./.exec(code);
  if (!m) return [];
  const a = Number(m[1]), b = Number(m[2] ?? m[1]);
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
};

export function makeGuide<E extends GuideEntry>(spec: GuideSpec<E>): SubjectGuide<E> {
  const byCode = new Map(spec.entries.map((e) => [e.code, e]));

  /** The entries for a code (exact sub-topic, or every sub-topic of a topic or a Form). */
  const forCode = (code: string): E[] => {
    const c = code.trim().replace(/\.$/, "");
    if (!c) return [];
    if (byCode.has(c)) return [byCode.get(c)!];
    const parts = c.split(".");
    const depth = spec.codeParts ?? 3;
    if (parts.length > depth) return forCode(parts.slice(0, depth).join("."));
    return spec.entries.filter((e) => e.code.startsWith(`${c}.`));
  };

  /** The entries whose name appears in a piece of text. */
  const forText = (text: string): E[] => {
    const t = ` ${norm(text)} `;
    return spec.entries.filter((e) => [e.name, ...(e.aliases ?? [])].some((n) => t.includes(` ${norm(n)} `)));
  };

  const entriesFor = (inputs: Inputs, feature: string): E[] => {
    const codes = [inputs.subTopicCode, ...(inputs.topicCodes ?? "").split(/[,;\s]+/)].filter((c): c is string => Boolean(c?.trim()));
    let found = codes.flatMap(forCode);
    // A school map made from an older syllabus can use a code that belongs to
    // another sub-topic here ("3.4.1" Binomial Theorem in an old Additional
    // Mathematics map is Coordinate Geometry in Mathematics II). When the
    // sub-topic's own name finds entries and the code found none of them, the
    // name wins.
    const byName = inputs.subTopic ? forText(inputs.subTopic) : [];
    if (byName.length && !found.some((e) => byName.includes(e))) found = byName;
    if (!found.length) found = forText([inputs.subTopic, inputs.topic, inputs.topics, inputs.taught].filter(Boolean).join(" "));
    if (!found.length && feature === "schemeOfWork") {
      const form = formOf(inputs.level);
      found = spec.entries.filter((e) => formsOfCode(e.code).includes(form));
    }
    // keep the order of the syllabus, without repeats
    return [...new Set(found)].sort((a, b) => spec.entries.indexOf(a) - spec.entries.indexOf(b));
  };

  const block = (feature: string, inputs: Inputs): string => {
    if (!spec.is(inputs.subject)) return "";
    const entries = entriesFor(inputs, feature);
    const brief = feature === "schemeOfWork" || entries.length > 6;
    const rules = feature === "lessonPlan" ? [spec.rules.lessonPlan, spec.rules.homework].filter(Boolean).join("\n\n") : spec.rules[feature] ?? "";
    const papers = feature === "assessment" || feature === "learnerNotes" ? spec.papers : "";
    const extra = spec.extra?.(entries, feature) ?? "";
    if (!entries.length && !rules && !papers && !extra) return "";
    const list = entries.length ? `SUB-TOPIC ENTRIES:\n${entries.map((e) => (brief ? spec.brief(e) : spec.full(e))).join(brief ? "\n" : "\n\n")}` : "";
    return `${spec.label} GUIDE (for teaching and assessing ${spec.forWhat} in Zambia, to use with the OFFICIAL SYLLABUS: follow its rules inside the required layout; use the sub-topic entries as reference material and write in your own words, never copying them out):

${[papers, rules, extra, list].filter(Boolean).join("\n\n")}`.trim();
  };

  const mistakesFor = (inputs: Inputs): string => {
    if (!spec.is(inputs.subject)) return "";
    return entriesFor(inputs, "remedial").map(spec.remedial).join("\n\n");
  };

  return { is: spec.is, entriesFor, block, mistakesFor };
}

/**
 * The entry shape for practical subjects (Design and Technology, Food and
 * Nutrition, Hospitality Management): what to know, what learners make or do,
 * the usual mistakes, and how it is examined.
 */
export interface PracticalEntry extends GuideEntry {
  /** What learners must know: terms, rules, steps, safety. */
  facts: string;
  /** What learners make, cook, draw or carry out in the lesson, with the materials. */
  practical: string;
  /** Mistakes learners commonly make (for remedial work and "watch out" notes). */
  mistakes: string;
  /** How ECZ examines it (from past papers), or how to assess it where there are none. */
  exam: string;
}

/**
 * The entry shape for subjects learnt by method and by writing (Additional
 * Mathematics, History, Agricultural Science): what to know, a lesson
 * activity, the usual mistakes, and how ECZ examines it.
 */
export interface StudyEntry extends GuideEntry {
  /** What learners must know: methods, rules, dates, people, processes. */
  facts: string;
  /** A lesson activity that makes learners do the thinking (a worked example, a source, a farm task). */
  activity: string;
  /** Mistakes learners commonly make (for remedial work and "watch out" notes). */
  mistakes: string;
  /** How ECZ examines it, from the past papers (or "not yet examined"). */
  exam: string;
}

/** The three ways a study entry is written into a prompt. */
export const studyFormat = {
  full: (e: StudyEntry) =>
    [`### ${e.code} ${e.name}`, `KNOW: ${e.facts}`, `ACTIVITY: ${e.activity}`, `MISTAKES: ${e.mistakes}`, `EXAM: ${e.exam}`].join("\n"),
  brief: (e: StudyEntry) => `- ${e.code} ${e.name}: ACTIVITY: ${e.activity} EXAM: ${e.exam}`,
  remedial: (e: StudyEntry) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA different way to teach it: ${e.activity}\nKey facts: ${e.facts}`,
};

/** The three ways a practical entry is written into a prompt. */
export const practicalFormat = {
  full: (e: PracticalEntry) =>
    [`### ${e.code} ${e.name}`, `FACTS: ${e.facts}`, `PRACTICAL: ${e.practical}`, `MISTAKES: ${e.mistakes}`, `EXAM: ${e.exam}`].join("\n"),
  brief: (e: PracticalEntry) => `- ${e.code} ${e.name}: PRACTICAL: ${e.practical} EXAM: ${e.exam}`,
  remedial: (e: PracticalEntry) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA different way to teach it: ${e.practical}\nKey facts: ${e.facts}`,
};

// Schemes of work: the English layout (one row per lesson, like the Languages
// Department's Form 2 scheme), the term share of English topics, the test
// weeks box, the printed syllabus pages, and the outline other documents use.
import { describe, expect, it } from "vitest";
import { GENERATORS, testWeeksOf } from "./prompts.js";
import { buildSyllabusContext } from "./syllabusContext.js";
import { englishTermTopics } from "./englishGuide.js";
import { schemeOutline } from "./schemeOutline.js";
import type { MapTopic } from "../curriculum/CurriculumMapService.js";

const sub = (code: string, name: string, page = 70) => ({
  code, name,
  competences: [{ code: `${code}.1`, text: `Competence of ${name}`, activities: [`Discussing ${name}`, `Practising ${name}`], standards: [`${name} used correctly`], page }],
});
const topic = (code: string, name: string, subs: [string, string][]): MapTopic =>
  ({ code, name, subTopics: subs.map(([c, n]) => sub(c, n)) }) as unknown as MapTopic;

// A small Form 2 English syllabus: 10 Listening and Speaking, 3 Comprehension, 10 Structure sub-topics.
const english: MapTopic[] = [
  ...Array.from({ length: 10 }, (_, n) => topic(`2.1.${n + 1}`, `Speaking ${n + 1}`, [[`2.1.${n + 1}.1`, `Speaking skill ${n + 1}`]])),
  topic("2.2.1", "Comprehension", [["2.2.1.1", "Listening"], ["2.2.1.2", "Reading"], ["2.2.1.3", "Unabridged"]]),
  ...Array.from({ length: 10 }, (_, n) => topic(`2.4.${n + 1}`, `Structure ${n + 1}`, [[`2.4.${n + 1}.1`, `Grammar ${n + 1}`]])),
];
const codes = (ts: MapTopic[]) => ts.flatMap((t) => t.subTopics.map((s) => s.code));

describe("English term share", () => {
  it("gives each term its own slice of every component, Term 1 the most", () => {
    const [t1, t2, t3] = [1, 2, 3].map((t) => codes(englishTermTopics(english, t)));
    const speaking = (c: string[]) => c.filter((x) => x.startsWith("2.1."));
    expect(speaking(t1)).toHaveLength(5); // ceil(10 × 0.5)
    expect(speaking(t2)).toHaveLength(3);
    expect(speaking(t3)).toHaveLength(2);
    // No sub-topic is in two terms, and none is lost.
    const all = [...speaking(t1), ...speaking(t2), ...speaking(t3)];
    expect(new Set(all).size).toBe(10);
  });
  it("repeats Comprehension every term", () => {
    for (const t of [1, 2, 3]) expect(codes(englishTermTopics(english, t)).filter((c) => c.startsWith("2.2."))).toEqual(["2.2.1.1", "2.2.1.2", "2.2.1.3"]);
  });
});

describe("scheme of work syllabus block", () => {
  const map = { documentName: "English syllabus", topics: english, pageOffset: 13 };
  const ctx = buildSyllabusContext("schemeOfWork", { subject: "English", level: "Form 2", term: "Term 2 2027" }, map)!;
  it("holds only this term's English sub-topics and says so", () => {
    expect(ctx.termPicked).toBe(2);
    expect(ctx.block).toContain("TOPIC 2.1.6 ");
    expect(ctx.block).not.toContain("TOPIC 2.1.1 ");
  });
  it("gives the learning activities and the printed page", () => {
    expect(ctx.block).toContain("Discussing Speaking skill 6");
    expect(ctx.block).toContain("(syllabus page 57)"); // PDF page 70 - 13
  });
  it("leaves other subjects' topics whole", () => {
    const ict = buildSyllabusContext("schemeOfWork", { subject: "ICT", level: "Form 2", term: "Term 2" }, map)!;
    expect(ict.termPicked).toBeUndefined();
    expect(ict.block).toContain("TOPIC 2.1.1 ");
  });
});

describe("scheme of work layout", () => {
  const ctx = { syllabus: true, module: false, sections: null, termPicked: 1 };
  it("English: one row per lesson, the department's columns, assessment weeks and the HOD's comment", () => {
    const text = GENERATORS.schemeOfWork.instructions({ subject: "English", level: "Form 2", className: "Form 2A", term: "Term 1 2027", weeks: "13", testWeeks: "6" }, ctx);
    expect(text).toContain("ONE ROW PER LESSON");
    expect(text).toContain("Wk | Topic | Sub-topic | Specific Competences | Learning Activities | Expected Standards | T/L Materials | Assessment / Strategies | References");
    expect(text).toContain("Week 6 — ONE row each with \"FORMATIVE ASSESSMENT\"");
    expect(text).toContain("END OF TERM ONE ASSESSMENT");
    expect(text).toContain("HOD's comment");
    expect(text).toContain("English Syllabus Forms 1–4 (O Level), Form 2 – Pg. n");
  });
  it("other subjects: one row per week, with the test weeks from the form", () => {
    const text = GENERATORS.schemeOfWork.instructions({ subject: "ICT", level: "Form 2", term: "Term 1", weeks: "13", testWeeks: "5, 9" }, ctx);
    expect(text).toContain("One row per week");
    expect(text).toContain("Weeks 5 and 9");
    expect(text).toContain("Week 13 (\"Revision and end-of-term examinations\")");
  });
  it("reads the test weeks box", () => {
    expect(testWeeksOf({ weeks: "13" })).toEqual({ mid: [4, 8], last: 13 }); // an older form without the box
    expect(testWeeksOf({ weeks: "13", testWeeks: "6" })).toEqual({ mid: [6], last: 13 });
    expect(testWeeksOf({ weeks: "13", testWeeks: "" })).toEqual({ mid: [], last: 13 });
    expect(testWeeksOf({ weeks: "12", testWeeks: "4, 8, 12, 20" })).toEqual({ mid: [4, 8], last: 12 });
  });
});

describe("scheme outline", () => {
  it("keeps the week, topic and sub-topic of each lesson, once", () => {
    const md = [
      "## Scheme of Work",
      "| Wk | Topic | Sub-topic | Specific Competences | Learning Activities |",
      "| --- | --- | --- | --- | --- |",
      "| 1 | STRUCTURE | 2.4.1 TENSES<br>2.4.1.1 The Future Tense | 2.4.1.1.1 Use … | Discussing … |",
      "| 2 | STRUCTURE | 2.4.1 TENSES<br>2.4.1.1 The Future Tense | 2.4.1.1.1 Use … | Constructing … |",
      "| 2 | STRUCTURE | 2.4.1 TENSES<br>2.4.1.1 The Future Tense | 2.4.1.1.1 Use … | More … |",
      "",
      "**HOD's comment:** ____",
    ].join("\n");
    const out = schemeOutline(md);
    expect(out).toContain("| Wk | Topic | Sub-topic |");
    expect(out).not.toContain("Discussing");
    expect(out.match(/\| 2 \| STRUCTURE/g)).toHaveLength(1);
    expect(out).toContain("HOD's comment");
  });
  it("leaves text without a table alone", () => {
    expect(schemeOutline("No table here")).toBe("No table here");
  });
});

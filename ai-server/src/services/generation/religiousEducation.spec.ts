// Religious Education: the guide, its ECZ style and layouts (ECSEOL for Form
// classes, 2044 and 2046 for Grade classes), its wiring, the paper check, and the
// syllabus reader's fix for Wealth 3.5.1's misprinted competence.
import { describe, expect, it } from "vitest";
import { RELIGIOUS_EDUCATION_ENTRIES, RELIGIOUS_EDUCATION_GUIDE, isReligiousEducation } from "./religiousEducationGuide.js";
import { defaultSectionsFor, eczStyleFor } from "./eczStyle.js";
import { auditStudyPaper, needsStudyCheck } from "./studyCheck.js";

const form = { subject: "Religious Education", level: "Form 4", className: "Form 4B" };
const grade = { subject: "Religious Education", level: "Grade 12", className: "Grade 12F" };
const NOW = new Date("2026-11-28");

/** The 60 sub-topics of the 2024 syllabus. */
const SYLLABUS = `1.1.1 1.1.2 1.2.1 1.2.2 1.2.3 1.3.1 1.3.2 1.4.1 1.4.2 1.4.3 1.5.1 1.5.2 1.5.3 1.6.1 1.6.2 1.6.3
2.1.1 2.1.2 2.1.3 2.1.4 2.2.1 2.2.2 2.3.1 2.3.2 2.3.3 2.4.1 2.4.2 2.4.3 2.5.1 2.5.2 2.6.1 2.6.2 2.6.3
3.1.1 3.1.2 3.2.1 3.2.2 3.3.1 3.3.2 3.3.3 3.4.1 3.4.2 3.4.3 3.5.1 3.5.2 3.5.3 3.6.1 3.6.2
4.1.1 4.1.2 4.2.1 4.2.2 4.3.1 4.3.2 4.3.3 4.4.1 4.4.2 4.5.1 4.6.1 4.6.2`.split(/\s+/);

describe("which subject", () => {
  it("knows Religious Education by its names, and not other subjects", () => {
    for (const s of ["Religious Education", "RE", "R.E.", "Bible Knowledge"]) expect(isReligiousEducation(s)).toBe(true);
    for (const s of ["Civic Education", "Literature in English", "Physical Education", "Geography"]) expect(isReligiousEducation(s)).toBe(false);
  });
});

describe("the entries", () => {
  it("cover every sub-topic of the 2024 syllabus, each filled in, plus the two Grade 12 papers", () => {
    const codes = RELIGIOUS_EDUCATION_ENTRIES.map((e) => e.code);
    expect(SYLLABUS).toHaveLength(60);
    for (const c of SYLLABUS) expect(codes, c).toContain(c);
    expect(codes.filter((c) => c.startsWith("R."))).toEqual(["R.1", "R.2"]);
    for (const e of RELIGIOUS_EDUCATION_ENTRIES) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
  });
  it("teaches each 'religious teachings' sub-topic through all four religions", () => {
    for (const e of RELIGIOUS_EDUCATION_ENTRIES.filter((x) => /^\d/.test(x.code) && /teaching/i.test(x.name)))
      for (const r of [/Christianity/, /Islam/, /Hindu/, /ZTR/]) expect(e.facts, `${e.code} ${r}`).toMatch(r);
  });
  it("finds entries by code and by name", () => {
    expect(RELIGIOUS_EDUCATION_GUIDE.entriesFor({ ...form, subTopicCode: "4.1.2" }, "lessonPlan").map((e) => e.name)).toEqual(["Religious teachings about death and Life after death"]);
    expect(RELIGIOUS_EDUCATION_GUIDE.entriesFor({ ...grade, topic: "Life of Jesus" }, "assessment").map((e) => e.code)).toEqual(["R.1"]);
  });
  it("puts both papers into tests", () => {
    const block = RELIGIOUS_EDUCATION_GUIDE.block("assessment", { ...form, topicCodes: "4.3" });
    expect(block).toContain("HOW ECZ SETS RELIGIOUS EDUCATION");
    expect(block).toMatch(/ONE item from each section/);
    expect(block).toMatch(/2046/);
  });
});

describe("ECZ style and layouts", () => {
  it("has its own style, not the humanities'", () => {
    expect(eczStyleFor("Religious Education")).toContain("sets Religious Education");
    expect(eczStyleFor("Geography")).not.toContain("sets Religious Education");
  });
  it("lays out a Form paper by Element, and offers the Grade layouts", () => {
    const layout = defaultSectionsFor("Religious Education")!;
    expect(layout).toContain("## Section E: Order, Leadership and Freedom");
    expect(layout).toMatch(/2044 layout/);
  });
  it("runs the paper check on RE tests", () => {
    expect(needsStudyCheck("assessment", form)).toBe(true);
  });
});

describe("the paper check", () => {
  const scenario = "Mandingo, who lives in Chilindi village, lost his aunt and his uncle within one week. He keeps asking why this has happened to his family, and he is planning to consult a diviner to find out who caused the deaths. His cousin, a Form 4 learner, wants to help him understand what different people believe about death.";
  const paper = (item: string, intro = "Answer ONE item from this section.") => `## Section B: Spirituality, Faith and Prayer
${intro}

**1.** ${item}
(a) Explain to Mandingo the various beliefs on death. [6]

**2.** ${scenario}
(a) Examine Islamic teachings on death and life after death. [6]

## Marking Key
### Question 1
- Death is the will of God (1)
### Question 2
- There is life after death (1)
`;
  it("passes a Form section of scenario items that says how many to answer", () => {
    expect(auditStudyPaper(paper(scenario), form, NOW)).toEqual([]);
  });
  it("accepts a scripture passage with its reference as the stimulus", () => {
    const passage = '"Do not cheat a poor and needy hired servant. Pay him his wages each day before sunset; he needs the money." (Deuteronomy 24:14-15)';
    expect(auditStudyPaper(paper(passage), form, NOW)).toEqual([]);
  });
  it("finds an item with no scenario and a section that does not say how many to answer", () => {
    const problems = auditStudyPaper(paper("Write about death.", ""), form, NOW).join("\n");
    expect(problems).toMatch(/Question 1 has no scenario/);
    expect(problems).toMatch(/does not say how many to answer/);
  });
  it("lets a Grade paper ask directly, as the 2046 paper does", () => {
    const g = `## Section A
Answer one question from this section.

**1.** (a) Tell the story of Jesus in the Temple at the age of twelve. [5]

**2.** (a) Narrate the story of Jesus feeding the five thousand people. [5]

## Marking Key
### Question 1
- Jesus went with his parents to Jerusalem for the Passover (1)
### Question 2
- Five loaves and two fish (1)
`;
    expect(auditStudyPaper(g, grade, NOW)).toEqual([]);
  });
});

describe("reading the Religious Education syllabus (SyllabusParser.ts)", async () => {
  const { parseSyllabus } = await import("../curriculum/SyllabusParser.js");
  type Item = { str: string; x: number; y: number; width: number; height: number };
  const item = (str: string, x: number, y: number, height = 9): Item => ({ str, x, y, width: str.length * 4.5, height });
  const header = [item("TOPIC", 40, 60), item("SUB-TOPIC", 150, 60), item("SPECIFIC COMPETENCES", 260, 60), item("LEARNING ACTIVITIES", 420, 60), item("EXPECTED STANDARD", 600, 60)];
  const row = (y: number, topic: string, sub: string, comp: string) => [
    ...(topic ? [item(topic, 40, y)] : []), ...(sub ? [item(sub, 150, y)] : []),
    item(comp, 260, y), item("• Discussing it", 420, y), item("• Discussed accordingly", 600, y),
  ];
  const page = (pageNumber: number, items: Item[]) => ({ pageNumber, width: 792, height: 612, items: [...header, ...items] });

  it("gives Wealth its first competence, printed with the last topic's code, and leaves an earlier sub-topic's only competence alone", () => {
    const pages = [
      page(1, [...row(90, "3.4 FAITH AND PRAYER", "3.4.3 Religious teachings on faith and prayer", "3.4.3.1 Analyse religious teachings on faith and prayer")]),
      page(2, [
        ...row(90, "3.5 WEALTH AND HAPPINESS", "3.5.1 Wealth", "3.4.3.2 Apply financial management skills"),
        ...row(200, "", "", "3.5.1.2 Use entrepreneurship skills"),
      ]),
      page(3, [
        ...row(90, "3.6 COSMETOLOGY", "3.6.1 Cosmetology", "3.6.1.1 Apply make-up"),
      ]),
      page(4, [...row(90, "3.7 KNITTING", "3.7.1 Knitting Machine", "3.6.1.1 Operate a knitting machine")]),
    ];
    const r = parseSyllabus(pages as never, "Religious Education");
    const subs = Object.fromEntries(r.topics.flatMap((t) => t.subTopics.map((s) => [s.code, s])));
    expect(subs["3.5.1"].competences.map((c) => [c.code, c.text])).toEqual([["3.5.1.1", "Apply financial management skills"], ["3.5.1.2", "Use entrepreneurship skills"]]);
    expect(subs["3.4.3"].competences.map((c) => c.code)).toEqual(["3.4.3.1"]);
    expect(r.warnings.join(" ")).not.toMatch(/Numbers skipped[^.]*3\.5\.1\.1/);
  });
});

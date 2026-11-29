// Civic Education: the guide, its ECZ style and the two layouts (ECSEOL for
// Form classes, 2030/1 for Grade classes), its wiring, the paper check, and
// the syllabus reader's fixes for the misprints in the 2024 syllabus.
import { describe, expect, it } from "vitest";
import { CIVIC_EDUCATION_ENTRIES, CIVIC_EDUCATION_GUIDE, isCivicEducation } from "./civicEducationGuide.js";
import { defaultSectionsFor, eczStyleFor, keyFormatFor, GENERAL_KEY_FORMAT } from "./eczStyle.js";
import { figureGuide } from "./figures.js";
import { auditStudyPaper, needsStudyCheck } from "./studyCheck.js";

const form = { subject: "Civic Education", level: "Form 4", className: "Form 4A" };
const grade = { subject: "Civic Education", level: "Grade 12", className: "Grade 12B" };
const NOW = new Date("2026-11-28");

/** The 83 sub-topics the reader finds in the 2024 syllabus. */
const SYLLABUS = `1.1.1 1.2.1 1.2.2 1.3.1 1.3.2 1.4.1 1.4.2 1.4.3 1.4.4 1.4.5 1.5.1 1.5.2 1.6.1 1.6.2 1.6.3 1.7.1 1.7.2 1.7.3 1.8.1 1.9.1 1.10.1
2.1.1 2.1.2 2.1.3 2.2.1 2.2.2 2.2.3 2.3.1 2.3.2 2.4.1 2.5.1 2.5.2 2.5.3 2.6.1 2.6.2 2.6.3 2.7.1 2.8.1 2.8.2 2.9.1 2.9.2 2.10.1 2.11.1 2.12.1 2.12.2 2.12.3 2.12.4 2.12.5
3.1.1 3.1.2 3.1.3 3.2.1 3.2.2 3.3.1 3.4.1 3.4.3 3.4.5 3.5.1 3.5.2 3.5.4 3.5.6 3.5.7 3.6.1 3.6.2 3.7.1 3.8.1
4.1.1 4.1.2 4.1.3 4.1.4 4.2.1 4.3.1 4.3.2 4.4.1 4.4.2 4.5.1 4.5.2 4.5.3 4.5.4 4.6.1 4.7.1 4.8.1 4.9.1`.split(/\s+/);

describe("which subject", () => {
  it("knows Civic Education by its names", () => {
    for (const s of ["Civic Education", "Civics", "civic education"]) expect(isCivicEducation(s)).toBe(true);
    for (const s of ["History", "Religious Education", "Geography"]) expect(isCivicEducation(s)).toBe(false);
  });
});

describe("the entries", () => {
  it("cover every sub-topic of the 2024 syllabus, each filled in, plus the Grade 12 extras", () => {
    const codes = CIVIC_EDUCATION_ENTRIES.map((e) => e.code);
    expect(SYLLABUS).toHaveLength(83);
    for (const c of SYLLABUS) expect(codes, c).toContain(c);
    expect(codes.filter((c) => c.startsWith("C."))).toEqual(["C.1", "C.2", "C.3", "C.4", "C.5"]);
    expect(new Set(codes).size).toBe(codes.length);
    for (const e of CIVIC_EDUCATION_ENTRIES) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
  });
  it("states the current law", () => {
    const text = JSON.stringify(CIVIC_EDUCATION_ENTRIES);
    expect(text).toMatch(/abolished it and replaced it with life imprisonment/);
    expect(text).toMatch(/minimum age of marriage is 18/);
    expect(text).toMatch(/Act No\. 2 of 2016/);
  });
  it("finds entries by code and by name", () => {
    expect(CIVIC_EDUCATION_GUIDE.entriesFor({ ...form, subTopicCode: "2.2.3" }, "lessonPlan").map((e) => e.name)).toEqual(["Electoral Systems"]);
    expect(CIVIC_EDUCATION_GUIDE.entriesFor({ ...grade, topic: "Globalisation" }, "assessment").map((e) => e.code)).toEqual(["C.1"]);
  });
  it("puts how ECZ sets the papers into tests, with both layouts", () => {
    const block = CIVIC_EDUCATION_GUIDE.block("assessment", { ...form, topicCodes: "3.1" });
    expect(block).toContain("HOW ECZ SETS CIVIC EDUCATION");
    expect(block).toMatch(/ELEMENTS OF CONSTRUCT/);
    expect(block).toMatch(/2030\/1/);
  });
});

describe("ECZ style and layouts", () => {
  it("has its own style, not the humanities' or Computer Studies'", () => {
    const style = eczStyleFor("Civic Education");
    expect(style).toContain("sets Civic Education");
    expect(style).toMatch(/SCENARIO/);
    expect(style).toMatch(/task \(a\) OR task \(b\)/);
    expect(eczStyleFor("Geography")).not.toContain("sets Civic Education");
    expect(keyFormatFor("Civic Education")).toBe(GENERAL_KEY_FORMAT);
  });
  it("offers a layout for Form classes and one for Grade classes", () => {
    const layout = defaultSectionsFor("Civic Education")!;
    expect(layout).toContain("## Section A: Scenario Items");
    expect(layout).toContain("## Section A: Multiple Choice");
  });
  it("tells Civic Education papers about their own figures", () => {
    expect(figureGuide("Civic Education", "some")).toMatch(/Civic Education papers also use/);
  });
  it("runs the paper check on Civic Education tests", () => {
    expect(needsStudyCheck("assessment", form)).toBe(true);
    expect(needsStudyCheck("lessonPlan", form)).toBe(false);
  });
});

describe("the paper check", () => {
  const scenario = "Mwila, a Form 4 learner in Mongu, sees that the Mongu Municipal Council cannot collect refuse in the market because few traders pay their levies. Some traders say the councillors never explain how the money is used, while others have started burning waste near the stalls. The ward councillor calls a meeting with the traders and the chief's representative to find a solution that everyone can accept.";
  const formPaper = (item1: string, intro = "Answer either task (a) or task (b) of each item.") => `## Section A: Scenario Items
${intro}

**1.** ${item1}

## Marking Key
### Question 1
- Collect levies from all traders (2)
`;
  it("passes a Form item built on a scenario with an (a) OR (b) choice", () => {
    const item = `${scenario}\n\nNow do the following tasks:\n(a) (i) Explain two functions of the council shown in the scenario. [4]\nOR\n(b) Analyse how the traders can take part in local governance. [15]`;
    expect(auditStudyPaper(formPaper(item), form, NOW)).toEqual([]);
  });
  it("finds a Form item with no scenario, and one that does not offer the choice", () => {
    const bare = "(a) State two functions of a council. [2]\n(b) Explain the role of a ward councillor. [4]";
    const problems = auditStudyPaper(formPaper(bare, ""), form, NOW).join("\n");
    expect(problems).toMatch(/has no scenario/);
    expect(problems).toMatch(/task \(a\) OR task \(b\)/);
  });
  it("finds multiple choice in a Form paper, but allows it in a Grade 12 paper", () => {
    const mcq = `## Section A: Multiple Choice
**1.** A decision on a political question by a vote of all qualified citizens is a …
A. constitution
B. derogation
C. plebiscite
D. tribunal

## Marking Key
### Question 1
C
`;
    expect(auditStudyPaper(mcq, form, NOW).join(" ")).toMatch(/multiple-choice/);
    expect(auditStudyPaper(mcq, grade, NOW)).toEqual([]);
  });
  it("finds an essay whose key is too short for its marks", () => {
    const essay = `## Section C: Essay Questions
Answer any two questions.

**1.** (a) What is globalisation? [2]
(b) Assess the positive and negative impact of globalisation. [18]

**2.** (a) Describe the concept 'marriage'. [4]
(b) Describe the four conditions a marriage contract is based on. [16]

## Marking Key
### Question 1
- Growing links between countries (2)
- Trade (2)
### Question 2
${Array.from({ length: 10 }, (_, i) => `- Point ${i + 1} (2)`).join("\n")}
`;
    const problems = auditStudyPaper(essay, grade, NOW);
    expect(problems.join(" ")).toMatch(/Question 1 is an essay worth 20 marks, but its key lists only 2/);
    expect(problems.join(" ")).not.toMatch(/Question 2 is an essay/);
  });
  it("finds a date in the future", () => {
    const item = `${scenario} In 2031 the council plans a new market.\n\n(a) Explain two sources of council revenue. [4]\nOR\n(b) Discuss the council's problems. [15]`;
    expect(auditStudyPaper(formPaper(item), form, NOW).join(" ")).toMatch(/year 2031/);
  });
});

describe("reading the Civic Education syllabus (SyllabusParser.ts)", async () => {
  const { parseSyllabus } = await import("../curriculum/SyllabusParser.js");
  type Item = { str: string; x: number; y: number; width: number; height: number };
  const item = (str: string, x: number, y: number, height = 9): Item => ({ str, x, y, width: str.length * 4.5, height });
  const header = [item("TOPIC", 40, 60), item("SUB-TOPIC", 150, 60), item("SPECIFIC COMPETENCES", 260, 60), item("LEARNING ACTIVITIES", 420, 60), item("EXPECTED STANDARD", 600, 60)];
  const row = (y: number, topic: string, sub: string, comp: string) => [
    ...(topic ? [item(topic, 40, y)] : []), ...(sub ? [item(sub, 150, y)] : []),
    item(comp, 260, y), item("• Discussing it", 420, y), item("• Discussed accordingly", 600, y),
  ];
  const page = (pageNumber: number, items: Item[]) => ({ pageNumber, width: 792, height: 612, items: [...header, ...items] });

  it("reads competences printed with a sub-topic's code, or the next topic's code, and tidies stray letters", () => {
    const pages = [
      page(1, [
        ...row(90, "1.2 POLITICAL DEVELOPMENT", "1.2.1 Zambia's Political Development  i", "1.2.1.1 Analyse political development"),
        ...row(150, "2.2 ELECTIONS", "2.2.2 Electoral Commission", "2.2.2.1 Analyse the role of the ECZ"),
        ...row(210, "", "2.2.3 Electoral Systems", "2.3.1.1 Examine electoral systems"),
      ]),
      page(2, [
        ...row(90, "2.3 ECONOMIC AND SOCIAL DEVELOPMENT", "2.3.1 The Concept", "2.3.1.1 Devise solutions"),
        ...row(150, "3.4 CHILD ABUSE", "3.4.1 Child Abuse", "3.4.2 Apply ways of protecting oneself"),
        ...row(210, "", "3.4.3 Teenage Pregnancies", "3.4.4 Promote good morals"),
        ...row(270, "3.6 MEDIA", "3.6.2 Media in Governance", "3.6.3 Use different media"),
        ...row(330, "", "", "3.6.4 Communicate responsibly online"),
        ...row(390, "3.8 ENTREPRENEURSHIP", "3.8.1 Entrepreneuria l Activities", "3.8.1.1 Establish businesses"),
      ]),
    ];
    const r = parseSyllabus(pages as never, "Civic Education");
    const subs = Object.fromEntries(r.topics.flatMap((t) => t.subTopics.map((s) => [s.code, s])));
    expect(subs["2.2.3"].competences.map((c) => c.code)).toEqual(["2.2.3.1"]);
    expect(subs["2.3.1"].competences.map((c) => c.text)).toEqual(["Devise solutions"]);
    expect(subs["3.4.1"].competences.map((c) => [c.code, c.text])).toEqual([["3.4.1.1", "Apply ways of protecting oneself"]]);
    expect(subs["3.4.3"].competences.map((c) => c.code)).toEqual(["3.4.3.1"]);
    expect(subs["3.6.2"].competences.map((c) => c.text)).toEqual(["Use different media", "Communicate responsibly online"]);
    expect(subs["3.4.2"]).toBeUndefined();
    expect(subs["1.2.1"].name).toBe("Zambia's Political Development");
    expect(subs["3.8.1"].name).toBe("Entrepreneurial Activities");
    // the misprinted codes are not reported as missing numbers or unread competences
    const warnings = r.warnings.join(" ");
    expect(warnings).not.toMatch(/Printed in the PDF but not read/);
    expect(warnings.match(/Numbers skipped:[^.]*/)?.[0] ?? "").not.toMatch(/3\.4\.2|3\.4\.4|3\.6\.3|3\.6\.4/);
  });
});

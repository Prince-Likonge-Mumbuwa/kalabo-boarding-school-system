// Geography: the guide, its ECZ style and layouts (ECSEOL for Form classes,
// Papers 1 and 2 for Grade classes), its wiring and the paper check.
import { describe, expect, it } from "vitest";
import { GEOGRAPHY_ENTRIES, GEOGRAPHY_GUIDE, isGeography } from "./geographyGuide.js";
import { defaultSectionsFor, eczStyleFor } from "./eczStyle.js";
import { figureGuide } from "./figures.js";
import { auditStudyPaper, needsStudyCheck } from "./studyCheck.js";

const form = { subject: "Geography", level: "Form 4", className: "Form 4C" };
const grade = { subject: "Geography", level: "Grade 12", className: "Grade 12B" };
const NOW = new Date("2026-11-28");

/** The 96 sub-topics of the 2024 syllabus. */
const SYLLABUS = `1.1.1 1.2.1 1.2.2 1.2.3 1.2.4 1.2.5 1.3.1 1.3.2 1.3.3 1.4.1 1.4.2 1.4.3 1.5.1 1.5.2 1.5.3 1.5.4 1.6.1 1.6.2 1.6.3 1.7.1
2.1.1 2.1.2 2.1.3 2.1.4 2.1.5 2.1.6 2.1.7 2.1.8 2.2.1 2.2.2 2.2.3 2.2.4 2.2.5 2.3.1 2.3.2 2.3.3 2.4.1 2.4.2 2.4.3
3.1.1 3.1.2 3.2.1 3.2.2 3.3.1 3.3.2 3.4.1 3.4.2 3.5.1 3.5.2 3.6.1 3.7.1
4.1.1 4.1.2 4.1.3 4.2.1 4.2.2 4.2.3 4.3.1 4.3.2 4.3.3 4.3.4 4.3.5 4.3.6 4.3.7 4.3.8 4.4.1 4.4.2 4.4.3 4.4.4 4.4.5 4.4.6 4.4.7
4.5.1 4.5.2 4.5.3 4.5.4 4.6.1 4.6.2 4.6.3 4.6.4 4.6.5 4.6.6 4.7.1 4.7.2 4.7.3 4.7.4 4.7.5 4.8.1 4.8.2 4.8.3 4.8.4 4.9.1 4.9.2 4.9.3 4.9.4 4.9.5`.split(/\s+/);

describe("the guide", () => {
  it("knows Geography", () => {
    expect(isGeography("Geography")).toBe(true);
    expect(isGeography("History")).toBe(false);
  });
  it("covers every sub-topic of the 2024 syllabus, each filled in", () => {
    const codes = GEOGRAPHY_ENTRIES.map((e) => e.code);
    expect(SYLLABUS).toHaveLength(96);
    for (const c of SYLLABUS) expect(codes, c).toContain(c);
    expect(new Set(codes).size).toBe(codes.length);
    for (const e of GEOGRAPHY_ENTRIES) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
  });
  it("finds entries by code and by name, and puts the papers into tests", () => {
    expect(GEOGRAPHY_GUIDE.entriesFor({ ...form, subTopicCode: "4.6.3" }, "lessonPlan").map((e) => e.code)).toEqual(["4.6.3"]);
    expect(GEOGRAPHY_GUIDE.entriesFor({ ...grade, topic: "Tea in Malawi" }, "assessment").map((e) => e.code)).toEqual(["G.1"]);
    const block = GEOGRAPHY_GUIDE.block("assessment", { ...form, topicCodes: "1.3" });
    expect(block).toContain("HOW ECZ SETS GEOGRAPHY");
    expect(block).toMatch(/FIELD PROJECT/);
  });
});

describe("ECZ style and layouts", () => {
  it("has its own style with both layouts", () => {
    expect(eczStyleFor("Geography")).toContain("sets Geography");
    const layout = defaultSectionsFor("Geography")!;
    expect(layout).toContain("## Section A: Map Reading");
    expect(layout).toContain("## Section A: Multiple Choice");
  });
  it("keeps the Geography figures", () => {
    expect(figureGuide("Geography", "some")).toMatch(/HOW GEOGRAPHY PAPERS USE FIGURES/);
    expect(needsStudyCheck("assessment", form)).toBe(true);
  });
});

describe("the paper check", () => {
  const scenario = "The residents of Siavonga have noticed that the weather has changed over the last ten years. The water levels in the streams and in the local dam have dropped, and the town has become hotter and uncomfortable to live in. People and their animals are suffering, and the government is exploring ways to reduce the problems.";
  const paper = (item: string, key = "- Burning of fossil fuels (1)", intro = "Answer ONE item from this section.") => `## Section B: Natural Processes and their Effects
${intro}

**1.** ${item}
(a) Identify and explain the factors that have changed the weather in Siavonga. [7]

**2.** ${scenario}
(a) Describe how the changes have affected the people of Siavonga. [8]

## Marking Key
### Question 1
${key}
### Question 2
- Water shortage (1)
`;
  it("passes a Form section of scenario items that says how many to answer", () => {
    expect(auditStudyPaper(paper(scenario), form, NOW)).toEqual([]);
  });
  it("finds an item with no scenario, a section without a choice, and a calculation without working", () => {
    const bare = "Calculate the temperature range for Siavonga.";
    const problems = auditStudyPaper(paper(bare, "- 12 °C (2)", ""), form, NOW).join("\n");
    expect(problems).toMatch(/Question 1 has no scenario/);
    expect(problems).toMatch(/does not say how many to answer/);
    expect(problems).toMatch(/Question 1 asks for a calculation, but its key gives no working/);
  });
  it("allows multiple choice for a Grade class (Paper 1) but not a Form class", () => {
    const mcq = `## Section A: Multiple Choice
**1.** Which feature is formed by faulting?
A. A rift valley
B. A meander
C. An ox-bow lake
D. A delta

## Marking Key
### Question 1
A
`;
    expect(auditStudyPaper(mcq, grade, NOW)).toEqual([]);
    expect(auditStudyPaper(mcq, form, NOW).join(" ")).toMatch(/multiple-choice/);
  });
});

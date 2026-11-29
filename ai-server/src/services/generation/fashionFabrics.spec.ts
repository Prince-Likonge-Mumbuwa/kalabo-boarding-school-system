// Fashion and Fabrics: the guide, its ECZ style and layouts (ECSEOL for Form
// classes, Papers 1 and 2 for Grade classes), its wiring and the paper check.
import { describe, expect, it } from "vitest";
import { FASHION_FABRICS_ENTRIES, FASHION_FABRICS_GUIDE, isFashionFabrics } from "./fashionFabricsGuide.js";
import { defaultSectionsFor, eczStyleFor } from "./eczStyle.js";
import { isArtDesign } from "./artDesignGuide.js";
import { auditStudyPaper, needsStudyCheck } from "./studyCheck.js";

const form = { subject: "Fashion and Fabrics", level: "Form 4", className: "Form 4D" };
const NOW = new Date("2026-11-28");

/** The 82 sub-topics as the syllabus reader numbers them (the PDF misprints some). */
const SYLLABUS = `1.1.1 1.1.2 1.1.3 1.2.1 1.2.2 1.3.1 1.3.2 1.4.1 1.4.2 1.4.3 1.4.4 1.4.5 1.5.1 1.5.2 1.5.3 1.6.1 1.6.2 1.6.3 1.6.4 1.6.5 1.7.1 1.7.2 1.7.3 1.8.1 1.8.2 1.9.1 1.9.2 1.9.3 1.9.4 1.9.5 1.9.6 1.9.7 1.10.1 1.11.1
2.1.1 2.2.1 2.3.1 2.4.1 2.5.1 2.6.1 2.7.1 2.7.2 2.7.3 2.8.1 2.8.2 2.8.3 2.8.4 2.8.5 2.9.1 2.10.1 2.11.1 2.12.1
3.1.1 3.1.2 3.2.1 3.3.1 3.4.1 3.4.2 3.4.3 3.5.1 3.6.1 3.6.2 3.6.3 3.6.4 3.7.5 3.8.1 3.9.1 3.10.1 3.10.2 3.11.1 3.12.1
4.1.1 4.2.1 4.3.1 4.4.1 4.5.1 4.6.1 4.7.1 4.7.2 4.8.1 4.9.1 4.9.2`.split(/\s+/);

describe("the guide", () => {
  it("knows Fashion and Fabrics, and not Art and Design", () => {
    for (const s of ["Fashion and Fabrics", "Fashion & Fabrics", "Needlework"]) expect(isFashionFabrics(s)).toBe(true);
    expect(isFashionFabrics("Art and Design")).toBe(false);
    expect(isArtDesign("Fashion and Fabrics")).toBe(false);
  });
  it("covers every sub-topic, each filled in", () => {
    const codes = FASHION_FABRICS_ENTRIES.map((e) => e.code);
    expect(SYLLABUS).toHaveLength(82);
    for (const c of SYLLABUS) expect(codes, c).toContain(c);
    for (const e of FASHION_FABRICS_ENTRIES) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
  });
  it("finds misprinted sub-topics by their real names", () => {
    expect(FASHION_FABRICS_GUIDE.entriesFor({ ...form, subTopic: "Hem finishes" }, "lessonPlan").map((e) => e.code)).toEqual(["3.7.5"]);
    expect(FASHION_FABRICS_GUIDE.block("assessment", { ...form, topicCodes: "3.6" })).toContain("HOW ECZ SETS FASHION AND FABRICS");
  });
});

describe("ECZ style and layouts", () => {
  it("has its own style, not Computer Studies'", () => {
    expect(eczStyleFor("Fashion and Fabrics")).toContain("sets Fashion and Fabrics");
    const layout = defaultSectionsFor("Fashion and Fabrics")!;
    expect(layout).toContain("## Section A: Pattern Sketching");
    expect(layout).toContain("Answer any three questions.");
    expect(needsStudyCheck("assessment", form)).toBe(true);
  });
});

describe("the paper check", () => {
  const paper = (sketch: string, item: string) => `## Section A: Pattern Sketching
Answer ONE item from this section.

**1.** ${sketch}

**2.** Your client, a woman, wants a straight skirt with a back zip. Her waist is 72 cm, hips 98 cm and skirt length 60 cm. Sketch the style and draft the pattern pieces with their markings. [15]

## Section B: Scenario Items
Answer ALL the items in this section.

**3.** ${item}
(a) Design a suitable style and give two reasons. [5]

## Marking Key
### Question 1
- Waistband, front and back skirt pieces (5)
### Question 2
- Front and back pieces with darts (5)
### Question 3
- A flowing maxi dress (2)
`;
  const scenario = "You are designing a summer collection of dresses for an exhibition in Lusaka. Most of your clients want fabrics that drape well and keep them cool.";
  it("passes a Form paper with measurements and scenarios", () => {
    expect(auditStudyPaper(paper("Your client, a girl aged eight, wants a gathered skirt with a waistband. Her waist is 58 cm and the skirt length 45 cm. Sketch the style and draft the pattern pieces. [15]", scenario), form, NOW)).toEqual([]);
  });
  it("finds a sketching item with no measurements and an item with no scenario", () => {
    const problems = auditStudyPaper(paper("Sketch a skirt pattern. [15]", "Describe a dress."), form, NOW).join("\n");
    expect(problems).toMatch(/Question 1 asks for pattern pieces but gives no measurements/);
    expect(problems).toMatch(/Question 3 has no scenario/);
  });
});

describe("the Grade 12 paper (2020 specimen layout)", () => {
  const grade = { subject: "Fashion and Fabrics", level: "Grade 12", className: "Grade 12A" };
  it("lays out short answers, pattern drafting and three of five", () => {
    const layout = defaultSectionsFor("Fashion and Fabrics")!;
    expect(layout).toContain("## Section B: Pattern Drafting");
    expect(layout).toContain("## Section C: Structured Questions");
    expect(FASHION_FABRICS_GUIDE.block("assessment", { ...grade, topicCodes: "1.9" })).toContain("2020 specimen");
  });
  const paper = (draft: string, intro: string) => `## Section A: Short Answer Questions
Answer ALL questions.

**1.** What is a crossway strip? [2]

## Section B: Pattern Drafting

**2.** ${draft}

## Section C: Structured Questions
${intro}

**3.** (a) Draw and name four types of sleeves. [4]

**4.** (a) Define accessory. [2]

## Marking Key
### Question 1
- A strip of fabric cut on the true bias (2)
### Question 2
- Correct outline (4); markings (6)
### Question 3
- Set-in, raglan, puff, kimono (4)
### Question 4
- An item worn to complete an outfit (2)
`;
  it("passes a Grade paper that gives measurements and says how many", () => {
    expect(auditStudyPaper(paper("With the given measurements (shoulder 2.5 cm, bust 12 cm, waist 11 cm, neck to waist 8 cm), draw a front bodice pattern piece and show the notches, dart and place on fold. [10]", "Answer any three questions."), grade, NOW)).toEqual([]);
  });
  it("finds a drafting question with no measurements and a structured section with no choice", () => {
    const problems = auditStudyPaper(paper("Draw a front bodice pattern piece. [10]", ""), grade, NOW).join("\n");
    expect(problems).toMatch(/Question 2 asks for pattern pieces but gives no measurements/);
    expect(problems).toMatch(/Section C has 2 structured questions but does not say how many/);
  });
});

// Art and Design: the guide, its ECZ style and layouts, its figures in prompts,
// and the paper check for theory and practical tests.
import { describe, expect, it } from "vitest";
import { ART_DESIGN_ENTRIES, ART_DESIGN_GUIDE, isArtDesign } from "./artDesignGuide.js";
import { defaultSectionsFor, eczStyleFor, keyFormatFor, GENERAL_KEY_FORMAT } from "./eczStyle.js";
import { figureGuide } from "./figures.js";
import { auditStudyPaper } from "./studyCheck.js";

const art = { subject: "Art and Design", level: "Form 4" };
const NOW = new Date("2026-11-28");

describe("which subject", () => {
  it("knows Art and Design by its names, and not Musical Arts or Design and Technology", () => {
    for (const s of ["Art and Design", "Art & Design", "Art", "Fine Art"]) expect(isArtDesign(s)).toBe(true);
    for (const s of ["Musical Arts", "Musical Arts Education", "Design and Technology", "Language Arts"]) expect(isArtDesign(s)).toBe(false);
  });
});

describe("the entries", () => {
  it("cover all 125 sub-topics of the 2024 syllabus, each filled in", () => {
    expect(ART_DESIGN_ENTRIES).toHaveLength(125);
    expect(new Set(ART_DESIGN_ENTRIES.map((e) => e.code)).size).toBe(125);
    for (const e of ART_DESIGN_ENTRIES) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
  });
  it("gives a studio topic its Form's step and the shared still-life facts", () => {
    const [e] = ART_DESIGN_GUIDE.entriesFor({ ...art, subTopicCode: "4.5.3", subTopic: "Traditional Objects" }, "lessonPlan");
    expect(e.facts).toMatch(/^Form 4: traditional objects/);
    expect(e.facts).toContain("lit from ONE side");
  });
  it("finds entries by name", () => {
    expect(ART_DESIGN_GUIDE.entriesFor({ ...art, subTopic: "Batik" }, "lessonPlan").map((e) => e.code)).toEqual(["3.6.4"]);
  });
  it("puts the ECZ pattern into tests", () => {
    expect(ART_DESIGN_GUIDE.block("assessment", { ...art, topicCodes: "4.2" })).toContain("HOW ECZ SETS ART AND DESIGN");
  });
});

describe("ECZ style and layouts", () => {
  it("has its own style with a theory and a practical form, not Computer Studies'", () => {
    const style = eczStyleFor("Art and Design");
    expect(style).toContain("sets Art and Design");
    expect(style).toContain("MARKING GRID");
    expect(keyFormatFor("Art and Design")).toBe(GENERAL_KEY_FORMAT);
    expect(defaultSectionsFor("Art and Design")).toContain("## Section B: Picture Study");
  });
  it("offers the art figures to Art and Design only", () => {
    const g = figureGuide("Art and Design", "some");
    expect(g).toContain("perspective-scene");
    expect(g).toContain("PICTURE STUDY");
    expect(figureGuide("Geography", "some")).not.toContain("perspective-scene");
  });
});

describe("the paper check", () => {
  const practical = (grid: string) => `## Paper Details
| Item | Detail |
|---|---|
| Total marks | 50 |

## Instructions to Candidates
1. Time: 2 hours 30 minutes.
2. Use A3 cartridge paper, one side only.

## Section A: Practical
Choose ONE subject.

1. Still life: a clay pot, two sweet potatoes and a reed basket on a stool.
2. Observation: a study of a dry maize cob.
3. Imaginative composition: "Market day".

## Marking Key
| Criterion | Marks | What earns full marks |
|---|---|---|
${grid}
`;
  it("passes a practical test whose grid adds up", () => {
    const grid = "| Composition | 10 | … |\n| Drawing | 15 | … |\n| Tone and colour | 10 | … |\n| Medium | 10 | … |\n| Finish | 5 | … |";
    expect(auditStudyPaper(practical(grid), { ...art, kind: "Practical test" }, NOW)).toEqual([]);
  });
  it("finds a grid that does not add up, and a practical with no time or paper", () => {
    const grid = "| Composition | 10 | … |\n| Drawing | 15 | … |";
    const bare = practical(grid).replace("1. Time: 2 hours 30 minutes.\n2. Use A3 cartridge paper, one side only.\n", "1. Work neatly.\n");
    const problems = auditStudyPaper(bare, { ...art, kind: "Practical test" }, NOW).join("\n");
    expect(problems).toMatch(/add up to 25, but the paper is out of 50/);
    expect(problems).toMatch(/how long/);
    expect(problems).toMatch(/what paper/);
  });
  it("finds a picture study with no picture", () => {
    const theory = `## Section B: Picture Study
**1.** Study the picture and name the type of perspective shown by A. [1]

## Marking Key
### Question 1
Overlapping (1)
`;
    expect(auditStudyPaper(theory, art, NOW).join(" ")).toMatch(/picture study but shows no picture/);
  });
});

describe("reading the Art and Design syllabus (SyllabusParser.ts)", async () => {
  const { parseSyllabus } = await import("../curriculum/SyllabusParser.js");
  type Item = { str: string; x: number; y: number; width: number; height: number };
  const item = (str: string, x: number, y: number, height = 9): Item => ({ str, x, y, width: str.length * 4.5, height });
  const header = [item("TOPIC", 40, 60), item("SUB-TOPIC", 150, 60), item("SPECIFIC COMPETENCES", 260, 60), item("LEARNING ACTIVITIES", 420, 60), item("EXPECTED STANDARD", 600, 60)];
  const row = (y: number, topic: string, sub: string, comp: string) => [
    ...(topic ? [item(topic, 40, y)] : []), ...(sub ? [item(sub, 150, y)] : []),
    item(comp, 260, y), item("• Drawing it", 420, y), item("• Drawn accordingly", 600, y),
  ];
  const page = (pageNumber: number, items: Item[]) => ({ pageNumber, width: 792, height: 612, items: [...header, ...items] });

  it("reads competences printed under the sub-topic before, a repeated sub-topic code, watermark text, page numbers and a broken word", () => {
    const pages = [
      page(1, [
        ...row(90, "1.2 HISTORY OF ZAMBIAN ART", "1.2.2 Traditional Crafts", "1.2.2.1 Identify traditional crafts"),
        ...row(150, "", "1.2.3 Post-independence Art", "1.2.2.2 Explain Post-independence Art"),
        item("/ȱ5", 300, 170, 0.9),
        item("4", 396, 540),
        ...row(220, "1.7 DRA WING FROM IMAGINATION", "1.7.1 Imaginative Compositions", "1.7.1.1 Compose pictures"),
        ...row(280, "1.9 DRA WING FROM STILL LIFE", "1.9.1 Still Life", "1.9.1.1 Compose Man ± made objects"),
      ]),
      page(2, [...row(90, "3.8 PHOTOGRAPHY AND FILMING", "3.8.1 Photography", "3.8.1.1 Produce pictures")]),
      page(3, [...row(90, "", "3.8.1 Filming", "3.8.2.1 Produce motion pictures")]),
    ];
    const r = parseSyllabus(pages as never, "Art and Design");
    const subs = Object.fromEntries(r.topics.flatMap((t) => t.subTopics.map((s) => [s.code, s])));
    expect(subs["1.2.3"].competences.map((c) => c.code)).toEqual(["1.2.3.1"]);
    expect(subs["1.2.2"].competences.map((c) => c.code)).toEqual(["1.2.2.1"]);
    expect(subs["3.8.1"].name).toBe("Photography");
    expect(subs["3.8.2"].name).toBe("Filming");
    expect(r.topics.find((t) => t.code === "1.7")!.name).toBe("Drawing From Imagination");
    expect(subs["1.9.1"].competences[0].text).toBe("Compose Man-made objects");
    expect(JSON.stringify(r.topics)).not.toMatch(/ȱ|\b4"/);
    expect(r.warnings.join(" ")).not.toMatch(/Printed in the PDF but not read/);
  });
});

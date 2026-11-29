// The Additional Mathematics, History and Agricultural Science guides: which
// entries a document gets, the ECZ styles and test sections, and the
// syllabus-reading fixes they needed (misprinted codes "3. 1.0", "2.4. 2",
// "2.3.I"; a sub-topic printed without its code; a topic with no heading;
// words in the scrambled CorelDRAW font, "=DPELD" for "Zambia").
import { describe, expect, it } from "vitest";
import { ADDITIONAL_MATHS_ENTRIES, ADDITIONAL_MATHS_GUIDE, isAdditionalMaths } from "./additionalMathsGuide.js";
import { HISTORY_ENTRIES, HISTORY_GUIDE, isHistory } from "./historyGuide.js";
import { AGRICULTURE_ENTRIES, AGRICULTURE_GUIDE, isAgriculture } from "./agricultureGuide.js";
import { HOSPITALITY_GUIDE } from "./hospitalityGuide.js";
import { defaultSectionsFor, eczStyleFor, isWorkedSubject, keyFormatFor, WORKED_KEY_FORMAT } from "./eczStyle.js";
import { mendCode, parseSyllabus } from "../curriculum/SyllabusParser.js";

const codes = (entries: { code: string }[]) => entries.map((e) => e.code);

describe("which subjects each guide is for", () => {
  it("knows Additional Mathematics by its names, and not ordinary Mathematics", () => {
    for (const s of ["Additional Mathematics", "Add Maths", "Mathematics II", "Maths 2", "Mathematics 2"]) expect(isAdditionalMaths(s)).toBe(true);
    for (const s of ["Mathematics", "Maths", "Mathematics I", "Physics"]) expect(isAdditionalMaths(s)).toBe(false);
  });
  it("knows History and Agricultural Science", () => {
    expect(isHistory("History")).toBe(true);
    expect(isHistory("Geography")).toBe(false);
    expect(isAgriculture("Agricultural Science")).toBe(true);
    expect(isAgriculture("Biology")).toBe(false);
  });
  it("gives each guide only to its own subject", () => {
    const inputs = { subTopicCode: "4.6.1", subTopic: "Differentiation" };
    expect(ADDITIONAL_MATHS_GUIDE.block("lessonPlan", { subject: "Additional Mathematics", ...inputs })).toContain("ADDITIONAL MATHEMATICS GUIDE");
    expect(ADDITIONAL_MATHS_GUIDE.block("lessonPlan", { subject: "Mathematics", ...inputs })).toBe("");
    expect(HISTORY_GUIDE.block("lessonPlan", { subject: "Agricultural Science", ...inputs })).toBe("");
    expect(AGRICULTURE_GUIDE.block("lessonPlan", { subject: "History", ...inputs })).toBe("");
  });
});

describe("the entries", () => {
  it("cover every sub-topic the syllabus reader finds", () => {
    // From the 2024 CDC syllabi as read by SyllabusParser.ts (November 2026).
    expect(codes(ADDITIONAL_MATHS_ENTRIES).filter((c) => /^\d/.test(c))).toHaveLength(41);
    expect(codes(HISTORY_ENTRIES).filter((c) => /^\d/.test(c))).toHaveLength(62);
    expect(codes(AGRICULTURE_ENTRIES).filter((c) => /^\d/.test(c))).toHaveLength(45);
  });
  it("has no code twice and every entry filled in", () => {
    for (const list of [ADDITIONAL_MATHS_ENTRIES, HISTORY_ENTRIES, AGRICULTURE_ENTRIES]) {
      expect(new Set(codes(list)).size).toBe(list.length);
      for (const e of list) for (const k of ["facts", "activity", "mistakes", "exam"] as const) expect(e[k].length, `${e.code} ${k}`).toBeGreaterThan(10);
    }
  });
});

describe("finding the entries for a document", () => {
  const am = (inputs: Record<string, string>, feature = "lessonPlan") => codes(ADDITIONAL_MATHS_GUIDE.entriesFor({ subject: "Additional Mathematics", ...inputs }, feature));
  it("by code, by topic code and by name", () => {
    expect(am({ subTopicCode: "4.6.2", subTopic: "Integration" })).toEqual(["4.6.2"]);
    expect(am({ topicCodes: "4.6" }, "assessment")).toEqual(["4.6.1", "4.6.2"]);
    expect(am({ subTopic: "Remainder and Factor Theorem" })).toEqual(["2.4.2"]);
  });
  it("finds the exam-only topics by name", () => {
    expect(am({ subTopic: "Binomial Theorem" })).toEqual(["AM.1"]);
    expect(am({ topics: "Permutations and Combinations, Circular Measure" }, "assessment")).toEqual(["AM.2", "AM.3"]);
    expect(codes(HISTORY_GUIDE.entriesFor({ subject: "History", subTopic: "The Great Trek" }, "lessonPlan"))).toEqual(["H.4"]);
  });
  it("lets the sub-topic name win over a code from an older syllabus", () => {
    // An old Additional Mathematics map numbered the binomial theorem 3.4.1, which is Coordinate Geometry here.
    expect(am({ subTopicCode: "3.4.1", subTopic: "Binomial Theorem" })).toEqual(["AM.1"]);
    // A code and a name that agree keep the code's entry.
    expect(am({ subTopicCode: "3.4.1", subTopic: "Coordinate Geometry" })).toEqual(["3.4.1"]);
  });
  it("leaves a matching code and name alone in the older guides", () => {
    expect(codes(HOSPITALITY_GUIDE.entriesFor({ subject: "Hospitality", subTopicCode: "2.2.1", subTopic: "Front Office Operations" }, "lessonPlan"))).toEqual(["2.2.1"]);
  });
  it("gives a scheme of work the whole Form, without the exam-only topics", () => {
    const form4 = am({ level: "Form 4" }, "schemeOfWork");
    expect(form4).toEqual(["4.1.1", "4.2.1", "4.3.1", "4.4.1", "4.5.1", "4.6.1", "4.6.2"]);
  });
  it("puts the ECZ pattern into tests and notes, not lesson plans", () => {
    const test = HISTORY_GUIDE.block("assessment", { subject: "History", topicCodes: "4.1" });
    expect(test).toContain("HOW ECZ SETS HISTORY");
    expect(test).toContain("4.1.1 Causes of the First World War");
    expect(HISTORY_GUIDE.block("lessonPlan", { subject: "History", subTopicCode: "4.1.1" })).not.toContain("HOW ECZ SETS HISTORY");
    expect(AGRICULTURE_GUIDE.block("lessonPlan", { subject: "Agricultural Science", subTopicCode: "2.6.1" })).toContain("DOUBLE period of 80 minutes");
  });
  it("gives remedial work the common mistakes", () => {
    expect(AGRICULTURE_GUIDE.mistakesFor({ subject: "Agricultural Science", subTopicCode: "4.5.2" })).toContain("Subtracting fixed costs to get the gross margin");
  });
});

describe("ECZ styles and test layouts", () => {
  it("gives each subject its own style", () => {
    expect(eczStyleFor("Additional Mathematics")).toContain("sets Additional Mathematics");
    expect(eczStyleFor("Mathematics")).not.toContain("sets Additional Mathematics");
    expect(eczStyleFor("History")).toContain("sets History");
    expect(eczStyleFor("Geography")).toContain("sets Geography");
    expect(eczStyleFor("Social Studies")).toContain("sets the humanities");
    expect(eczStyleFor("Agricultural Science")).toContain("sets Agricultural Science");
    expect(eczStyleFor("Biology")).toContain("sets Biology");
  });
  it("marks Additional Mathematics with worked keys", () => {
    expect(isWorkedSubject("Additional Mathematics")).toBe(true);
    expect(keyFormatFor("Mathematics II")).toBe(WORKED_KEY_FORMAT);
  });
  it("lays out tests without multiple choice", () => {
    expect(defaultSectionsFor("Additional Mathematics")).toContain("Answer ALL questions");
    expect(defaultSectionsFor("History")).toContain("## Section C: Essays");
    expect(defaultSectionsFor("Agricultural Science")).toContain("## Section A: Structured Questions");
    for (const s of ["Additional Mathematics", "History", "Agricultural Science"]) expect(defaultSectionsFor(s)).not.toMatch(/Multiple Choice/);
    expect(defaultSectionsFor("Mathematics")).toBeNull();
  });
});

describe("guide facts that are easy to get wrong", () => {
  it("states a feed mix that really gives 18% protein", () => {
    // 26 parts maize bran (10%) and 8 parts soya cake (44%)
    expect((26 * 10 + 8 * 44) / 34).toBeCloseTo(18, 5);
    expect(AGRICULTURE_ENTRIES.find((e) => e.code === "1.6.2")!.facts).toContain("26 parts bran to 8 parts soya");
  });
  it("keeps the past-paper answers it quotes", () => {
    // Paper 1 2026: the coefficient of x² in (1 + kx)(2 − 3x)⁶ is 432 → k = 3
    const c = (k: number) => 2160 - 576 * k;
    expect(c(3)).toBe(432);
    // Paper 1 2026: middle term of (2 + ½x)¹⁰ is ¹⁰C₅ · 2⁵ · (½)⁵ x⁵ = 252x⁵
    expect(252 * 32 * (1 / 32)).toBe(252);
    expect(ADDITIONAL_MATHS_ENTRIES.find((e) => e.code === "AM.1")!.exam).toContain("252x⁵");
  });
});

describe("reading the syllabus PDFs (SyllabusParser.ts)", () => {
  it("mends codes misprinted with a space or the letter I", () => {
    expect(mendCode("3. 1.0 SOIL SCIENCE")).toBe("3.1.0 SOIL SCIENCE");
    expect(mendCode("2.4. 2 Animal and Tractor Drawn Implements")).toBe("2.4.2 Animal and Tractor Drawn Implements");
    expect(mendCode("2.3.I Climate Change")).toBe("2.3.1 Climate Change");
    expect(mendCode("5.3.1. 2. Calculate the time")).toBe("5.3.1.2. Calculate the time");
  });
  it("leaves ordinary lines alone", () => {
    for (const line of ["2.4.1 Farm Buildings", "1. Introduction", "Iron Age farmers", "3.1 In the field", "2.2.1 Industry"]) expect(mendCode(line)).toBe(line);
  });

  type Item = { str: string; x: number; y: number; width: number; height: number };
  const item = (str: string, x: number, y: number): Item => ({ str, x, y, width: str.length * 4.5, height: 9 });
  const header = [item("TOPIC", 40, 60), item("SUB-TOPIC", 150, 60), item("SPECIFIC COMPETENCES", 260, 60), item("LEARNING ACTIVITIES", 420, 60), item("EXPECTED STANDARD", 600, 60)];
  const page = (pageNumber: number, items: Item[]) => ({ pageNumber, width: 792, height: 612, items: [...header, ...items] });
  const row = (y: number, topic: string, sub: string, comp: string) => [
    ...(topic ? [item(topic, 40, y)] : []),
    ...(sub ? [item(sub, 150, y)] : []),
    item(comp, 260, y),
    item("• Describing it in Zambia", 420, y),
    item("• Described accordingly", 600, y),
  ];

  it("reads a misprinted code, a sub-topic printed without its code and a scrambled word", () => {
    const pages = [
      page(1, [...row(90, "2.6 STRUGGLE FOR INDEPENDENCE", "2.6.1 Nationalists", "2.6.1.1 Appreciate the role of nationalists")]),
      page(2, [
        // History 2024: sub-topic 3.1.1 has no code; "Zambia" is in the CorelDRAW font
        ...row(90, "3. 1.0 COPPER MINING", "The History of Copper mining in =DPELD", "3.1.1.1 Explore copper mining"),
        ...row(200, "3.2 LABOUR", "3.2. 1 Labour Migration", "3.2.1.1 Assess labour migration"),
      ]),
    ];
    const r = parseSyllabus(pages as never, "History");
    const subs = Object.fromEntries(r.topics.flatMap((t) => t.subTopics.map((s) => [s.code, s.name])));
    expect(subs).toEqual({ "2.6.1": "Nationalists", "3.1.1": "The History of Copper mining in Zambia", "3.2.1": "Labour Migration" });
    expect(r.topics.find((t) => t.code === "3.1")!.name).toBe("Copper Mining");
    expect(r.warnings.join(" ")).toContain("Sub-topic 3.1.1 is printed without its code");
  });

  it("names a topic with no heading after the topic it carries on", () => {
    const pages = [
      page(1, [...row(90, "3.5 POLITICAL DEVELOPMENTS", "3.5.1 UNIP Domestic Policy", "3.5.1.1 Examine domestic policies")]),
      // History 2024: UNIP's later sub-topics are numbered 3.6.x with no 3.6 heading
      page(2, [...row(90, "", "3.6.1 UNIP and the Lumpa Church", "3.6.1.1 Utilise strategies")]),
    ];
    const r = parseSyllabus(pages as never, "History");
    expect(r.topics.find((t) => t.code === "3.6")!.name).toBe("Political Developments");
    expect(r.warnings.join(" ")).toContain("Topic 3.6 has no heading");
  });
});

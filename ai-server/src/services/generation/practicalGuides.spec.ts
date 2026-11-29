// The Design and Technology, Food and Nutrition and Hospitality Management guides:
// which entries a document gets, and that each subject gets its own ECZ style.
import { describe, expect, it } from "vitest";
import { DESIGN_TECH_GUIDE, DESIGN_TECH_ENTRIES } from "./designTechGuide.js";
import { FOOD_NUTRITION_GUIDE, FOOD_NUTRITION_ENTRIES } from "./foodNutritionGuide.js";
import { HOSPITALITY_GUIDE, HOSPITALITY_ENTRIES } from "./hospitalityGuide.js";
import { eczStyleFor } from "./eczStyle.js";
import { decodeGlyphs } from "../rag/textRepair.js";

const codes = (entries: { code: string }[]) => entries.map((e) => e.code);

describe("finding a document's entries", () => {
  it("finds a lesson's sub-topic by its code", () => {
    const found = DESIGN_TECH_GUIDE.entriesFor({ subject: "Design and Technology", subTopicCode: "1.8.1" }, "lessonPlan");
    expect(codes(found)).toEqual(["1.8.1"]);
  });
  it("finds every sub-topic of a test's topics, and a competence's sub-topic", () => {
    const found = FOOD_NUTRITION_GUIDE.entriesFor({ subject: "Food and Nutrition", topicCodes: "3.5, 1.2.3.1" }, "assessment");
    expect(codes(found)).toEqual(["1.2.3", "3.5.1", "3.5.2", "3.5.3", "3.5.4", "3.5.5", "3.5.6", "3.5.7", "3.5.8"]);
  });
  it("finds an entry by name when the map's code is misprinted", () => {
    // the Hospitality PDF prints Sous-Vide under 4.4.2; the guide has it as 4.3.2
    const found = HOSPITALITY_GUIDE.entriesFor({ subject: "Hospitality Management", subTopicCode: "4.4.2", subTopic: "Sous-Vide Cooking Technique vacuum packaging" }, "lessonPlan");
    expect(codes(found)).toEqual(["4.3.2"]);
  });
  it("gives a scheme of work the whole Form", () => {
    const found = HOSPITALITY_GUIDE.entriesFor({ subject: "Hospitality Management", level: "Form 2" }, "schemeOfWork");
    expect(found.length).toBe(HOSPITALITY_ENTRIES.filter((e) => e.code.startsWith("2.")).length);
  });
  it("adds nothing for another subject", () => {
    expect(DESIGN_TECH_GUIDE.block("lessonPlan", { subject: "Physics", subTopicCode: "1.8.1" })).toBe("");
    expect(FOOD_NUTRITION_GUIDE.block("lessonPlan", { subject: "Hospitality Management", subTopicCode: "1.1.1" })).toBe("");
  });
});

describe("the guide block", () => {
  it("holds the ECZ pattern for tests and the entry in full for a lesson", () => {
    const test = FOOD_NUTRITION_GUIDE.block("assessment", { subject: "Food and Nutrition", topicCodes: "3.5" });
    expect(test).toMatch(/HOW ECZ SETS FOOD AND NUTRITION/);
    expect(test).toMatch(/Answer any four/);
    const lesson = DESIGN_TECH_GUIDE.block("lessonPlan", { subject: "Design and Technology", subTopicCode: "1.1.4" });
    expect(lesson).toMatch(/### 1\.1\.4 Fire Fighting/);
    expect(lesson).toMatch(/PRACTICAL: /);
    expect(lesson).toMatch(/DESIGN AND TECHNOLOGY HOMEWORK/);
    expect(lesson).not.toMatch(/HOW ECZ SETS/);
  });
});

describe("entries", () => {
  it("have unique codes in syllabus order", () => {
    for (const entries of [DESIGN_TECH_ENTRIES, FOOD_NUTRITION_ENTRIES, HOSPITALITY_ENTRIES]) {
      const list = codes(entries);
      expect(new Set(list).size).toBe(list.length);
      const key = (c: string) => c.split(".").map((n) => n.padStart(3, "0")).join(".");
      expect([...list].sort((a, b) => key(a).localeCompare(key(b)))).toEqual(list);
    }
  });
});

describe("ECZ styles", () => {
  it("gives each subject its own style, not the Computer Studies one", () => {
    const cs = eczStyleFor("Computer Studies");
    expect(eczStyleFor("Design and Technology Studies")).toMatch(/sets Design and Technology/);
    expect(eczStyleFor("Food and Nutrition")).toMatch(/sets Food and Nutrition/);
    expect(eczStyleFor("Hospitality Management")).toMatch(/Hospitality Management/);
    for (const s of ["Design and Technology", "Food and Nutrition", "Hospitality Management"]) expect(eczStyleFor(s)).not.toBe(cs);
  });
});

describe("glyph-number text in the syllabi", () => {
  it("decodes runs made only of known glyphs and leaves other letters alone", () => {
    expect(decodeGlyphs("ĐĂƌďŽŚǇĚƌĂƚĞƐ͕ ĨĂƚƐ͙Ϳ")).toBe("carbohydrates, fats…)");
    expect(decodeGlyphs("ϭ͘ϭϬ͘ϭ͘ϭ")).toBe("1.10.1.1");
    expect(decodeGlyphs("béchamel, ŋoma")).toBe("béchamel, ŋoma");
  });
});

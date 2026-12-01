// Carry-over (work left from an earlier Form / Grade) and the 2013 outcomes-based
// syllabi: earlier topics can be planned, taught and tested, are marked
// CARRIED OVER in the prompt, and come first in a scheme of work. Grades map to
// their own topic numbers (Grade 11 -> 11.x).
import { describe, expect, it } from "vitest";
import { buildSyllabusContext } from "./syllabusContext.js";
import { formOf } from "../curriculum/CurriculumMapService.js";
import type { MapTopic } from "../curriculum/CurriculumMapService.js";

const topic = (code: string, name: string, form: number, extra: object = {}): MapTopic => ({
  code, name, form,
  subTopics: [{ code: `${code}.1`, name: `${name} basics`, competences: [{ code: `${code}.1.1`, text: `Explain ${name}`, activities: [], standards: [], page: 20, ...extra }] }],
});

const map = {
  documentName: "Food and Nutrition syllabus",
  topics: [topic("3.1", "Food Contamination", 3), topic("3.2", "Food Spoilage", 3)],
  earlier: [topic("2.3", "Meal Planning", 2), topic("2.4", "Table Setting", 2)],
};

describe("carry-over topics", () => {
  it("lets a scheme of work include an earlier Form's topic, first and marked", () => {
    const ctx = buildSyllabusContext("schemeOfWork", { subject: "Food & Nutrition", level: "Form 3", term: "Term 1 2027", topicCodes: "2.3,3.1,3.2" }, map)!;
    expect(ctx.topicCodes).toEqual(["2.3", "3.1", "3.2"]);
    expect(ctx.block).toContain("TOPIC 2.3 Meal Planning (CARRIED OVER from Form 2)");
    expect(ctx.block).toContain("Plan them FIRST");
    expect(ctx.block.indexOf("TOPIC 2.3")).toBeLessThan(ctx.block.indexOf("TOPIC 3.1"));
  });
  it("tests an earlier Form's topic alongside this year's", () => {
    const ctx = buildSyllabusContext("assessment", { subject: "Food & Nutrition", level: "Form 3", topics: "x", topicCodes: "2.4,3.1" }, map)!;
    expect(ctx.topicCodes).toEqual(["2.4", "3.1"]);
    expect(ctx.block).toContain("(CARRIED OVER from Form 2)");
    expect(ctx.block).toContain("set questions on them");
  });
  it("plans a lesson on an earlier Form's sub-topic", () => {
    const ctx = buildSyllabusContext("lessonPlan", { subject: "Food & Nutrition", level: "Form 3", topic: "Meal Planning", subTopic: "Meal Planning basics", subTopicCode: "2.3.1" }, map)!;
    expect(ctx.block).toContain("TOPIC 2.3 Meal Planning (CARRIED OVER from Form 2)");
    expect(ctx.block).toContain("CARRIED OVER from an earlier year");
  });
  it("says nothing about carry-over when only this year's topics are chosen", () => {
    const ctx = buildSyllabusContext("schemeOfWork", { subject: "Food & Nutrition", level: "Form 3", term: "Term 1 2027", topicCodes: "3.1" }, map)!;
    expect(ctx.block).not.toContain("CARRIED OVER");
  });
  it("adds this year's topics after the left-over work when only left-over work is ticked", () => {
    const ctx = buildSyllabusContext("schemeOfWork", { subject: "Food & Nutrition", level: "Form 3", term: "Term 1 2027", topicCodes: "2.3" }, map)!;
    expect(ctx.topics.map((t) => t.code)).toEqual(["2.3", "3.1", "3.2"]);
  });
  it("still uses all of this year's topics when nothing is ticked (never the earlier ones)", () => {
    const ctx = buildSyllabusContext("schemeOfWork", { subject: "Food & Nutrition", level: "Form 3", term: "Term 1 2027" }, map)!;
    expect(ctx.topics.map((t) => t.code)).toEqual(["3.1", "3.2"]);
  });
});

describe("outcomes-based (2013) syllabi", () => {
  const grade = {
    documentName: "Home Economics syllabus",
    topics: [topic("11.1", "Practical Food Preparation", 11, { knowledge: ["Methods of cooking: boiling, frying"], skills: ["Cooking"], values: ["Cooperation"] })],
    earlier: [topic("10.4", "Individual Dietary Needs", 10, { knowledge: ["Diets for special groups"] })],
  };
  it("gives the knowledge, skills and values, and explains the missing activities", () => {
    const ctx = buildSyllabusContext("assessment", { subject: "Food & Nutrition", level: "Grade 11", topics: "x", topicCodes: "11.1" }, grade)!;
    expect(ctx.block).toContain("Specific outcome 11.1.1.1");
    expect(ctx.block).toContain("Knowledge (content to teach):");
    expect(ctx.block).toContain("Methods of cooking: boiling, frying");
    expect(ctx.block).toContain("outcomes-based syllabus");
  });
  it("names an earlier Grade as a Grade", () => {
    const ctx = buildSyllabusContext("assessment", { subject: "Food & Nutrition", level: "Grade 11", topics: "x", topicCodes: "10.4,11.1" }, grade)!;
    expect(ctx.block).toContain("(CARRIED OVER from Grade 10)");
  });
  it("reads class levels as Forms and Grades", () => {
    expect(formOf("Form 3A")).toBe(3);
    expect(formOf("Grade 11")).toBe(11);
    expect(formOf("Grade 12 B")).toBe(12);
    expect(formOf("Grade 1")).toBeNull();
    expect(formOf("Form One")).toBeNull();
  });
});

describe("maps with gaps (read before the reader could read them)", () => {
  const holey = {
    documentName: "Mathematics syllabus",
    topics: [
      { code: "3.3", name: "Symmetry", form: 3, subTopics: [{ code: "3.3.1", name: "Symmetry of 2 Dimensional Shapes", competences: [] }] },
      { code: "3.4", name: "Construction", form: 3, subTopics: [{ code: "3.4.1", name: "Geometrical Constructions", competences: [{ code: "3.4.1.1", text: "Apply geometric construction", activities: [], standards: ["Applied correctly"], page: 32 }] }] },
    ] as MapTopic[],
  };
  it("tells the AI to write the missing cells instead of leaving them blank", () => {
    const ctx = buildSyllabusContext("schemeOfWork", { subject: "Mathematics", level: "Form 3", term: "Term 1 2027", topicCodes: "3.3,3.4" }, holey)!;
    expect(ctx.block).toContain("NO specific competence, learning activities or expected standard for this sub-topic");
    expect(ctx.block).toContain("none in the approved map: write 2-4");
  });
  it("finds the gaps for the teacher's notice", async () => {
    const { mapGaps } = await import("./syllabusContext.js");
    expect(mapGaps(holey.topics)).toEqual({ subTopics: ["3.3.1"], activities: ["3.4.1.1"] });
  });
});

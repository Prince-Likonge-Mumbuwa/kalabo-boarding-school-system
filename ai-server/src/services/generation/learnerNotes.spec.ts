// Learner notes: what the AI is given and asked for, for one sub-topic or a whole topic.
import { describe, expect, it } from "vitest";
import type { MapTopic } from "../curriculum/CurriculumMapService.js";
import { GENERATORS, buildUserMessage, notesClosingMessage, trimNotesPart } from "./prompts.js";
import { buildSyllabusContext, type CurriculumSource } from "./syllabusContext.js";

const competence = (code: string, text: string) => ({ code, text, activities: [`Explore ${text}`], standards: [`Learners ${text} correctly`], page: 3 });
const topic: MapTopic = {
  code: "2.1", name: "Spreadsheets", form: 2,
  subTopics: [
    { code: "2.1.1", name: "Formulas", competences: [competence("2.1.1.1", "write formulas")] },
    { code: "2.1.2", name: "Charts", competences: [competence("2.1.2.1", "draw charts from data")] },
  ],
};
const map: CurriculumSource = { documentName: "Computer Studies Syllabus", topics: [topic, { code: "2.2", name: "Databases", form: 2, subTopics: [] }] };
const base = { subject: "Computer Studies", level: "Form 2", className: "Form 2A", topic: "Spreadsheets" };

describe("learner notes", () => {
  it("one sub-topic: only that sub-topic's competences", () => {
    const ctx = buildSyllabusContext("learnerNotes", { ...base, subTopic: "Formulas", subTopicCode: "2.1.1" }, map)!;
    expect(ctx.topics[0].subTopics.map((s) => s.code)).toEqual(["2.1.1"]);
    expect(ctx.block).toContain("Specific competence 2.1.1.1: write formulas");
    expect(ctx.block).not.toContain("2.1.2");
  });

  it("no sub-topic: the whole topic, every sub-topic", () => {
    const ctx = buildSyllabusContext("learnerNotes", base, map)!;
    expect(ctx.topicCodes).toEqual(["2.1"]);
    expect(ctx.topics[0].subTopics.map((s) => s.code)).toEqual(["2.1.1", "2.1.2"]);
    expect(ctx.block).toContain("Specific competence 2.1.2.1: draw charts from data");
    expect(ctx.block).not.toContain("Databases");
  });

  it("asks for notes written for learners, with the answers on a teacher page", () => {
    const user = buildUserMessage("learnerNotes", { ...base, subTopic: "Formulas" }, [], "OFFICIAL SYLLABUS …");
    for (const heading of ["## Learning Outcomes", "## Key Terms", "## Summary", "## Practice Exercise", "## Answers (Teacher's Copy)"])
      expect(user).toContain(heading);
    expect(user).toContain("LEARNERS");
    expect(user).toContain("FIGURES IN LEARNER NOTES");
    expect(GENERATORS.learnerNotes.title({ ...base, subTopic: "Formulas" })).toBe("Learner notes: Formulas (Spreadsheets)");
    expect(GENERATORS.learnerNotes.title(base)).toBe("Learner notes: Spreadsheets");
  });

  it("asks for full teaching: worked examples, common mistakes, checks, and a long text", () => {
    const user = buildUserMessage("learnerNotes", { ...base, subject: "Mathematics", subTopic: "Formulas" }, [], "OFFICIAL SYLLABUS …");
    expect(user).toContain("at least TWO worked examples");
    expect(user).toContain("### Common mistakes");
    expect(user).toContain("**Check your understanding**");
    expect(user).toContain("3,000 to 4,000 words");
    expect(user).toContain('"type":"photo"');
  });

  it("a whole-topic part writes only its sub-topic; the first part also opens the chapter", () => {
    const part1 = buildUserMessage("learnerNotes", { ...base, subTopic: "Formulas", subTopicCode: "2.1.1", notesPart: "body", partNo: "1", partsTotal: "3", topicOutcomes: "- 2.1.1.1 write formulas" }, [], "OFFICIAL SYLLABUS …");
    expect(part1).toContain("part 1 of 3");
    expect(part1).toContain("## Learning Outcomes");
    expect(part1).toContain("## 2.1.1 Formulas");
    expect(part1).toContain("Do NOT write Key Terms");
    const part2 = buildUserMessage("learnerNotes", { ...base, subTopic: "Charts", subTopicCode: "2.1.2", notesPart: "body", partNo: "2", partsTotal: "3" }, [], "OFFICIAL SYLLABUS …");
    expect(part2).not.toContain("## Learning Outcomes");
    expect(part2).toContain("## 2.1.2 Charts");
  });

  it("the closing part writes key terms, summary, exercise and answers from the chapter", () => {
    const closing = notesClosingMessage(base, "## 2.1.1 Formulas\nA **formula** starts with =.\n```figure\n{\"type\":\"chart\"}\n```");
    expect(closing).toContain("A **formula** starts with =.");
    expect(closing).toContain("[figure]");
    for (const h of ["## Key Terms", "## Summary", "## Practice Exercise", "## Answers (Teacher's Copy)"]) expect(closing).toContain(h);
  });

  it("a whole topic gets one section per sub-topic", () => {
    const user = buildUserMessage("learnerNotes", base, [], "OFFICIAL SYLLABUS …");
    expect(user).toContain("one ## section per sub-topic");
    expect(user).toContain("Scope: the whole topic");
  });
});

describe("chapter parts", () => {
  it("a part keeps only its own sub-topic", () => {
    const part = "## 1.1.1 History\nText.\n\n**Check your understanding**\n1. Q?\n\n## Answers (Teacher's Copy)\n1. A.\n\n## Key Terms\n| a | b |";
    expect(trimNotesPart(part)).toBe("## 1.1.1 History\nText.\n\n**Check your understanding**\n1. Q?");
    expect(trimNotesPart("## 1.1.2 Concepts\nAll good.")).toBe("## 1.1.2 Concepts\nAll good.");
  });
});

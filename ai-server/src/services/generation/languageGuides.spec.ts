// The English Language and Literature in English guides: which entries a
// document gets, the ECZ styles and test sections, and the syllabus-reading
// fixes they needed (Form-range codes "3-4.1.1.1", the "Particle" misprint).
import { describe, expect, it } from "vitest";
import { ENGLISH_GUIDE } from "./englishGuide.js";
import { LITERATURE_GUIDE, LITERATURE_ENTRIES } from "./literatureGuide.js";
import { defaultSectionsFor, eczStyleFor } from "./eczStyle.js";
import { repairPiece } from "../rag/textRepair.js";

const codes = (entries: { code: string }[]) => entries.map((e) => e.code);
const en = (inputs: Record<string, string>, feature = "lessonPlan") => codes(ENGLISH_GUIDE.entriesFor({ subject: "English", ...inputs }, feature));

describe("English Language: finding the kind of lesson", () => {
  it("finds an entry by the syllabus sub-topic name", () => {
    expect(en({ subTopicCode: "3.4.4.2", subTopic: "Indirect (Reported) Speech", topic: "Direct and Indirect Speech" })).toEqual(["speechreport"]);
    expect(en({ subTopicCode: "3.3.4.1", subTopic: "Detailed or Major Reports", topic: "Report Writing" })).toEqual(["report"]);
    expect(en({ subTopicCode: "4.5.2.1", subTopic: "Writing a Prose Summary", topic: "Prose Summary" })).toEqual(["summary"]);
  });
  it("prefers the sub-topic's own name to the topic's", () => {
    // Tabulation is taught under "Summary Writing", but it is note-making, not prose summary
    expect(en({ subTopicCode: "2.5.1.4", subTopic: "Tabulation Skills", topic: "Summary Writing" })).toEqual(["notes"]);
    expect(en({ subTopicCode: "2.2.1.1", subTopic: "Listening Comprehension", topic: "Comprehension" })).toEqual(["listening"]);
  });
  it("falls back on the component in the code when no name matches", () => {
    // x.4 = Structure
    expect(en({ subTopicCode: "3.4.9.9", subTopic: "Something new" }).length).toBeGreaterThan(0);
    expect(en({ subTopicCode: "3.5.9.9", subTopic: "Something new" })).toEqual(["summary", "notes"]);
  });
  it("adds nothing for Literature, and Literature adds nothing for English", () => {
    expect(ENGLISH_GUIDE.block("lessonPlan", { subject: "Literature in English", subTopic: "Debate" })).toBe("");
    expect(LITERATURE_GUIDE.block("lessonPlan", { subject: "English", subTopicCode: "2.2.3.2" })).toBe("");
  });
  it("puts the ECZ pattern in a test and the rules for a lesson", () => {
    const test = ENGLISH_GUIDE.block("assessment", { subject: "English Language", topics: "Transformations, Summary" });
    expect(test).toMatch(/HOW ECZ SETS ENGLISH LANGUAGE/);
    expect(test).toMatch(/Not until/);
    const lesson = ENGLISH_GUIDE.block("lessonPlan", { subject: "English", subTopic: "Formal Letter" });
    expect(lesson).toMatch(/Yours faithfully/);
    expect(lesson).toMatch(/ENGLISH LANGUAGE HOMEWORK/);
    expect(lesson).not.toMatch(/HOW ECZ SETS/);
  });
});

describe("Literature in English: finding the sub-topic", () => {
  const lit = (inputs: Record<string, string>, feature = "lessonPlan") => codes(LITERATURE_GUIDE.entriesFor({ subject: "Literature in English", ...inputs }, feature));
  it("finds a sub-topic from its four-part code or a competence code", () => {
    expect(lit({ subTopicCode: "2.2.3.2" })).toEqual(["2.2.3.2"]);
    expect(lit({ topicCodes: "1.2.1.2.3" }, "assessment")).toEqual(["1.2.1.2"]);
  });
  it("finds the Forms 3–4 text study from its range code, for both Forms", () => {
    expect(lit({ subTopicCode: "3-4.1.1.1.2" })).toEqual(["3-4.1.1.1"]);
    expect(lit({ level: "Form 3" }, "schemeOfWork")).toEqual(["3-4.1.1.1"]);
    expect(lit({ level: "Form 4" }, "schemeOfWork")).toEqual(["3-4.1.1.1"]);
    expect(lit({ level: "Form 2" }, "schemeOfWork").length).toBe(LITERATURE_ENTRIES.filter((e) => e.code.startsWith("2.")).length);
  });
  it("forbids invented set-text quotations", () => {
    expect(LITERATURE_GUIDE.block("assessment", { subject: "Literature in English", topicCodes: "3-4.1.1.1" })).toMatch(/never invent a quotation/i);
  });
});

describe("ECZ styles and sections", () => {
  it("gives each subject its own style", () => {
    expect(eczStyleFor("English Language")).toMatch(/English Language \(1121\)/);
    expect(eczStyleFor("English")).toMatch(/Transformations/);
    expect(eczStyleFor("Literature in English")).toMatch(/Literature in English \(2011\)/);
  });
  it("replaces the multiple-choice sections for English and Literature only", () => {
    expect(defaultSectionsFor("English")).toMatch(/Section C: Structure/);
    expect(defaultSectionsFor("Literature in English")).toMatch(/Literary Terminology and Devices/);
    expect(defaultSectionsFor("Biology")).toBeNull();
  });
});

describe("syllabus reading", () => {
  it("keeps a Form-range code as printed (Literature in English 2024)", () => {
    expect(repairPiece("3-4.1.1.")).toBe("3-4.1.1.");
    expect(repairPiece("3-4.1.1.1.1.")).toBe("3-4.1.1.1.1.");
    expect(repairPiece("1.1.2.1")).toBe("1.1.2.1");
  });
});

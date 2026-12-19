// The topic check: questions outside the topics the teacher picked are found
// and replaced (same number, marks and kind); nothing else in the paper moves.
import { describe, expect, it } from "vitest";
import type { Writer } from "../ai/NemotronProvider.js";
import { allowedTopics, checkTopics, marksOf, readQuestions } from "./topicCheck.js";

const PAPER = `## Section A: Multiple Choice (2 marks)
1. Which cell reference is absolute? [1]
A. A1
B. $A$1
C. A$
D. 1A
2. What does a router do? [1]
A. Joins networks
B. Prints
C. Stores
D. Cools

## Section B: Structured (4 marks)
3. (a) Write a formula that adds B2 to B5. [2]
(b) Explain relative referencing. [1]
4. Describe a star topology. [1]

**Section total: 4 marks**

## Marking Key
1. B
2. A
3. =SUM(B2:B5)
4. All computers join a central switch.

## Specification Grid
| Question | Marks | Specific Competence (code) | Learning Objective Tested | Level |
|---|---|---|---|---|
| 2 | 1 | 1.4.1 | Networks | Knowledge |
| 4 | 1 | 1.4.2 | Topologies | Comprehension |
`;
const INPUTS = { subject: "Computer Studies", level: "Form 2", topics: "Spreadsheets", topicCodes: "2.3" };

/** A stand-in for the AI: answers the check with `off`, and the repair with `replies`. */
function fakeWriter(off: string, replies: string): Writer & { jobs: string[] } {
  const jobs: string[] = [];
  return { model: "fake", available: true, jobs, async *stream() { /* not used */ },
    async generate(r) { jobs.push(r.job ?? ""); return r.job === "topicCheck" ? off : replies; } };
}

describe("reading a question paper", () => {
  it("finds each numbered question and stops at its last marks line", () => {
    const qs = readQuestions(PAPER.split("## Marking Key")[0]);
    expect(qs.map((q) => q.n)).toEqual([1, 2, 3, 4]);
    expect(qs[1].text).toContain("D. Cools");
    expect(qs[3].text).not.toContain("Section total");
    expect(qs.map((q) => marksOf(q.text))).toEqual([1, 1, 3, 1]);
  });
  it("lists the chosen topics with their sub-topics", () => {
    const curriculum = { topics: [{ code: "2.3", name: "Spreadsheets", form: 2, subTopics: [{ code: "2.3.1", name: "Formulas", competences: [] }] }] };
    expect(allowedTopics(INPUTS, curriculum as never)).toBe("- 2.3 Spreadsheets: 2.3.1 Formulas");
    expect(allowedTopics(INPUTS, null)).toBe("- Spreadsheets");
  });
});

describe("replacing off-topic questions", () => {
  it("replaces only the questions found, keeps the rest and updates the grid", async () => {
    const writer = fakeWriter('{"off":[{"q":2,"why":"networks"},{"q":4,"why":"topologies"}]}',
      "=== QUESTION 2 ===\n2. Which symbol starts a formula? [1]\nA. =\nB. #\nC. @\nD. &\n=== OBJECTIVE 2 ===\n2.3.1 Entering formulas\n"
      + "=== QUESTION 4 ===\n4. Give one example of a range. [1]\n=== OBJECTIVE 4 ===\n2.3.2 Ranges");
    const r = await checkTopics(writer, PAPER, INPUTS, "- 2.3 Spreadsheets");
    expect(writer.jobs).toEqual(["topicCheck", "topicRepair"]);
    expect(r.replaced.map((o) => o.n)).toEqual([2, 4]);
    expect(r.content).toContain("2. Which symbol starts a formula? [1]");
    expect(r.content).not.toContain("router");
    expect(r.content).toContain("**Section total: 4 marks**");
    expect(r.content).toContain("1. Which cell reference is absolute?");
    expect(r.content).toContain("| 2 | 1 | 2.3.1 | 2.3.1 Entering formulas |");
  });
  it("does not use a new question with different marks", async () => {
    const writer = fakeWriter('{"off":[{"q":4,"why":"topologies"}]}', "=== QUESTION 4 ===\n4. Explain a range. [3]\n=== OBJECTIVE 4 ===\nx");
    const r = await checkTopics(writer, PAPER, INPUTS, "- Spreadsheets");
    expect(r.content).toBe(PAPER);
    expect(r.left.map((o) => o.n)).toEqual([4]);
  });
  it("changes nothing when the checker rejects most of the paper", async () => {
    const r = await checkTopics(fakeWriter('{"off":[{"q":1},{"q":2},{"q":3},{"q":4}]}', ""), PAPER, INPUTS, "- Spreadsheets");
    expect(r.content).toBe(PAPER);
    expect(r.left).toHaveLength(4);
  });
  it("leaves the paper as it is when every question is on the topics", async () => {
    const writer = fakeWriter('{"off":[]}', "");
    const r = await checkTopics(writer, PAPER, INPUTS, "- Spreadsheets");
    expect(r).toMatchObject({ content: PAPER, replaced: [], left: [], checked: true });
    expect(writer.jobs).toEqual(["topicCheck"]);
  });
});

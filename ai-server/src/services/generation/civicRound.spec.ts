// Civic Education round (from a real Form 2 test that came back with 57 marks for 50, the council's total
// written above "Calculate the total", and "brief explanation ✓" in the key): the checks that now catch these.
import { describe, expect, it } from "vitest";
import { auditMarks } from "./marksCheck.js";
import { keyGaps, PLACEHOLDER } from "./keyTasks.js";
import { hideTextLeaks } from "../figures/giveaways.js";
import { CIVIC } from "./figureBank/humanities.js";
import { makeChecked } from "./figureBank/index.js";
import { seededRng } from "./variety.js";
import { CIVIC_EDUCATION_GUIDE } from "./civicEducationGuide.js";

const fig = (f: unknown) => "```figure\n" + JSON.stringify(f) + "\n```";
const chartFig = { type: "chart", kind: "bar", title: "Planned spending of a district council", categories: ["Health", "Water", "Roads"], series: [{ values: [14, 24, 30] }], _check: { answers: { Total: "68", Highest: "Roads: 30" } } };
const paper = `## Section A: Multiple choice (2 marks)

1. Which body conducts elections in Zambia?
   A. ACC  B. ECZ  C. DEC  D. ZRA
   [1]

2. Which electoral system elects the President?
   A. FPTP  B. PR  C. 50% plus one  D. MMP
   [1]

[Total: 2 marks]

## Section B: Structured (8 marks)

3. Study Figure 1 below.

${fig(chartFig)}

The Kalabo District Council plans to spend K68 million. It expects an income of K60 million.

(a) Calculate the total planned spending. [2]
(b) State whether the council has a surplus or a deficit. [2]
(c) Explain two ways the council can raise income. [4]

[Total: 9 marks]

## Marking Key

### Question 3
(a) K68 million ✓✓
(b) Deficit of K8 million ✓✓
(c) Collect rates ✓ (1); brief explanation of how this raises income ✓ (1)
`;

describe("Civic Education round: marks, leaks and key points", () => {
  it("reads a section's closing [Total: n marks] as the section's total, and finds the real problems", () => {
    const r = auditMarks(paper.split("## Marking Key")[0], { total: 10, plan: [{ type: "mcq", questions: 2, marks: 2 }, { type: "structured", questions: 1, marks: 8 }] as never });
    expect(r.problems.join(" ")).not.toMatch(/Question 2: its parts/);
    expect(r.problems.join(" ")).toMatch(/Question 3: its parts add up to 8 marks but it says \[Total: 9 marks\]/);
  });
  it("takes a value the learner must calculate out of the question's words, and leaves the key alone", () => {
    const r = hideTextLeaks(paper);
    expect(r.fixes).toHaveLength(1);
    expect(r.content).toContain("plans to spend the amount shown in Figure 1.");
    expect(r.content).toContain("It expects an income of K60 million.");
    expect(r.content.split("## Marking Key")[1]).toContain("K68 million");
  });
  it("finds a placeholder marking point and asks for the explanation itself", () => {
    expect(PLACEHOLDER.test("brief explanation of how this raises income ✓ (1)")).toBe(true);
    expect(PLACEHOLDER.test("Collect rates ✓ (1): every owner pays them each year, a steady income ✓ (1)")).toBe(false);
    expect(keyGaps(paper, "Civic Education").map((g) => g.kind)).toContain("development");
  });
});

describe("Civic Education kits", () => {
  it("every new kit makes a checked figure with lettered blanks as answers", () => {
    const ids = ["tl-commissions", "tl-instruments", "civic-ibr", "civic-rights", "civic-environment", "civic-biodiversity", "civic-elections", "civic-electoral-systems", "civic-law", "civic-citizenship", "civic-corruption", "civic-poverty-causes", "civic-institutions"];
    for (const id of ids) {
      const k = CIVIC.find((x) => x.id === id);
      expect(k, id).toBeTruthy();
      for (let s = 1; s <= 10; s++) {
        const m = makeChecked(k!, seededRng(s));
        expect(m, id).not.toBeNull();
        expect(Object.keys(m!.answers).length, id).toBeGreaterThan(0);
      }
    }
  });
  it("the guide's test rules ask for real distractors, ECZ-style short answers and written-out key points", () => {
    const g = CIVIC_EDUCATION_GUIDE.block("assessment", { subject: "Civic Education", level: "Form 2", topics: "Constitution" } as never);
    expect(g).toMatch(/four options are all REAL and of the SAME kind/);
    expect(g).toMatch(/at most a third of them start/);
    expect(g).toMatch(/never "brief explanation ✓"/);
  });
});

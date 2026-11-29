// The English and Literature paper check (languageCheck.ts): a correct paper
// passes clean; each kind of mistake a model makes is caught; and the full
// loop (measure, verify, repair, check again) fixes what it finds.
import { describe, expect, it } from "vitest";
import { auditLanguagePaper, checkLanguagePaper, keyLetter, readPassages, readTransformation, readItems } from "./languageCheck.js";
import type { Writer } from "../ai/NemotronProvider.js";

const english = { subject: "English Language", level: "Form 4", className: "4A" };
const filler = "Farmers in the valley plant early so that the crop uses the first rains, and they store seed carefully in dry granaries away from pests.";
const para = (n: number, lead: string) => `> **${n}** ${lead} ${Array.from({ length: 5 }, () => filler).join(" ")}`;
const passage = [
  para(1, "The camel is well suited to desert areas."),
  para(2, "Its hump stores fat that it uses when food is scarce."),
  para(3, "Thick pads on its knees protect it when it kneels on hot sand."),
  para(4, "It closes its slit-like nostrils during sandstorms."),
  para(5, "It can drink a great deal of water at one time."),
  para(6, "Herders value the camel for milk, transport and trade."),
].join("\n>\n");

const paper = (o: { tB?: string; key4?: string; opts?: string; ref?: number; model?: string; points?: number; passage?: string; letters?: string[] } = {}) => `## Paper Details
| Item | Detail |
|---|---|
| Total marks | 40 |

## Section A: Structure
1. Complete sentence B so that it means the same as sentence A.
A: As soon as Andy won the race, he fainted.
B: ${o.tB ?? "No sooner"} ……………… [1]

2. Complete sentence B so that it means the same as sentence A.
A: If you do not train harder, you will not win.
B: Unless ……………… [1]

## Section B: Comprehension
Read the passage and answer the questions.

${o.passage ?? passage}

3. According to paragraph ${o.ref ?? 2}, the hump stores …
A. water
B. fat
C. sand
D. milk
[2]

4. In paragraph 3, the pads protect the camel when it …
A. runs
B. drinks
C. kneels on hot sand
D. sleeps
${o.opts ?? ""}[2]

5. Which word in paragraph 4 describes the nostrils?
A. thick
B. slit-like
C. hot
D. dry
[2]

## Section C: Summary
6. In not more than 60 words, explain how the camel is well suited to desert areas. Continue: "The camel is well suited to desert areas because …" [10]

## Marking Key
### Question 1
No sooner had Andy won the race than he fainted. (1)
### Question 2
Unless you train harder, you will not win. (1)
### Question 3
**Answer:** ${(o.letters ?? ["B", "C", "B"])[0]}
### Question 4
**Answer:** ${o.key4 ?? (o.letters ?? ["B", "C", "B"])[1]}
### Question 5
**Answer:** ${(o.letters ?? ["B", "C", "B"])[2]}
### Question 6
**Model summary:**
${o.model ?? "The camel is well suited to desert areas because its hump stores fat, knee pads protect it on hot sand, it closes its nostrils in sandstorms and it drinks much water at once."}

**Content points:**
${Array.from({ length: o.points ?? 5 }, (_, k) => `${k + 1}. point ${k + 1} (1)`).join("\n")}
`;

describe("reading the paper", () => {
  it("reads numbered paragraphs, questions, transformations and key letters", () => {
    expect(readPassages(paper())[0].paragraphs.length).toBe(6);
    const items = readItems(paper().split("## Marking Key")[0]);
    expect(items.map((i) => i.n)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(readTransformation(items[0])).toEqual({ a: "As soon as Andy won the race, he fainted.", opening: "No sooner" });
    expect(keyLetter("**Answer:** C\nParagraph 3 says …")).toBe("C");
    expect(keyLetter("| C | paragraph 3 |")).toBe("C");
  });
});

describe("measured checks: English", () => {
  it("passes a correct paper", () => {
    expect(auditLanguagePaper(paper(), english)).toEqual([]);
  });
  it("catches a key answer that does not start with B's opening words", () => {
    expect(auditLanguagePaper(paper({ tB: "Hardly" }), english).join(" ")).toMatch(/transformation 1 .* does not begin with the opening words/);
  });
  it("catches a missing or extra option and a missing key letter", () => {
    expect(auditLanguagePaper(paper({ opts: "E. walks\n" }), english).join(" ")).toMatch(/Question 4 has options A, B, C, D, E/);
    expect(auditLanguagePaper(paper({ key4: "see paragraph 3" }), english).join(" ")).toMatch(/no answer letter for multiple-choice question 4/);
  });
  it("catches a reference to a paragraph that does not exist", () => {
    expect(auditLanguagePaper(paper({ ref: 9 }), english).join(" ")).toMatch(/refers to paragraph 9, but the passage has only 6/);
  });
  it("catches a model summary over the word limit and too few content points", () => {
    const long = `The camel is well suited to desert areas because ${"it is a strong and patient animal that can walk far ".repeat(6)}`;
    const found = auditLanguagePaper(paper({ model: long, points: 2 }), english).join(" ");
    expect(found).toMatch(/model summary for question 6 has \d+ words; it must keep to the limit of 60/);
    expect(found).toMatch(/lists 2 content points; list at least 5/);
  });
  it("catches a passage that is too short", () => {
    const short = [1, 2, 3, 4, 5].map((n) => `> **${n}** The camel lives in the desert and carries goods for its owners.`).join("\n>\n");
    expect(auditLanguagePaper(paper({ passage: short }), english).join(" ")).toMatch(/needs at least 450/);
  });
  it("catches bunched answer letters", () => {
    const six = paper().replace("## Section C: Summary", `7. Q?\nA. a\nB. b\nC. c\nD. d\n[2]\n\n8. Q?\nA. a\nB. b\nC. c\nD. d\n[2]\n\n9. Q?\nA. a\nB. b\nC. c\nD. d\n[2]\n\n## Section C: Summary`)
      .replace("### Question 6", "### Question 7\n**Answer:** B\n### Question 8\n**Answer:** B\n### Question 9\n**Answer:** B\n### Question 6");
    expect(auditLanguagePaper(six, english).join(" ")).toMatch(/bunched/);
  });
  it("catches a paper with no marking key", () => {
    expect(auditLanguagePaper(paper().split("## Marking Key")[0], english)[0]).toMatch(/marking key is missing/);
  });
});

describe("measured checks: Literature", () => {
  const lit = { subject: "Literature in English", level: "Form 3", topics: "Elements of poetry; Song of Lawino" };
  const poem = ["> 1 The rain came down on Kalabo plain,", "> 2 It filled the rivers once again,", "> 3 The herons rose on silver wings,", "> 4 And all the valley woke and sings."].join("\n");
  const litPaper = (q: string, essayKey = "- Lawino's pride in Acoli culture (check against the text) (2)") => `## Section A: Literary Terminology and Devices
${poem}

1. ${q} [2]

## Section B: Essay Questions
2. EITHER (i) Discuss Lawino's attitude to Ocol's education. [20]

## Marking Key
### Question 1
- answer (2)
### Question 2
${essayKey}
`;
  it("passes when the quoted line is really there", () => {
    expect(auditLanguagePaper(litPaper(`Line 3: "The herons rose on silver wings" — name the device.`), lit)).toEqual([]);
  });
  it("catches a quoted line that is not in the poem", () => {
    expect(auditLanguagePaper(litPaper(`Line 3: "The eagles flew on golden wings" — name the device.`), lit).join(" ")).toMatch(/quotes line 3/);
  });
  it("catches a set-text quotation from memory and an essay key not marked to check", () => {
    const quotedEssay = litPaper("Name a device.").replace("Discuss Lawino's attitude", "'Ocol has lost his head in the forest of books.' Discuss Lawino's attitude");
    const found = auditLanguagePaper(quotedEssay.replace("(check against the text) ", ""), lit).join(" ");
    expect(found).toMatch(/quotes a set text .* from memory/);
    expect(found).toMatch(/must mark its points "\(check against the text\)"/);
  });
  it("catches context questions on an extract the teacher did not give", () => {
    const ctx = litPaper("Name a device.").replace("## Section B: Essay Questions", "## Section B: Context Questions\n> **1** Woyengi looked down from her stool and spoke to the woman who had come to her in great anger and fear.\n\n3. Who is speaking? [1]\n\n## Section C: Essay Questions");
    expect(auditLanguagePaper(ctx, lit).join(" ")).toMatch(/extract the teacher did not give/);
  });
});

describe("the full check: verify, repair, check again", () => {
  /** A stand-in model: the verifier finds transformation 2 wrong; the repair fixes its key. */
  const fakeWriter = (repaired: string, verdicts: string[]): Writer => {
    let calls = 0;
    return {
      model: "fake",
      available: true,
      async generate(req) {
        calls++;
        if (/ECZ English Language examiner checking/.test(req.system)) return verdicts.shift() ?? '{"transformations":[],"mcq":[]}';
        return repaired;
      },
      async *stream() { yield ""; },
    } as Writer & { calls?: number };
  };
  it("finds a meaning error, repairs it, and leaves nothing for the teacher", async () => {
    const bad = paper().replace("Unless you train harder, you will not win.", "Unless you train harder, you will always win.");
    const good = paper();
    const writer = fakeWriter(good, [
      '{"transformations":[{"n":1,"ok":true},{"n":2,"ok":false,"why":"B says you will always win"}],"mcq":[{"n":3,"answer":"B","oneCorrect":true}]}',
      '{"transformations":[{"n":1,"ok":true},{"n":2,"ok":true}],"mcq":[]}',
    ]);
    const result = await checkLanguagePaper(writer, bad, english);
    expect(result.left).toEqual([]);
    expect(result.fixed).toBe(1);
    expect(result.content).toContain("Unless you train harder, you will not win.");
  });
  it("tells the teacher what it could not fix, and keeps the paper when a repair breaks it", async () => {
    const bad = paper({ ref: 9 });
    const writer = fakeWriter("## Marking Key\nbroken", []);
    const result = await checkLanguagePaper(writer, bad, english);
    expect(result.content).toBe(bad);
    expect(result.left.join(" ")).toMatch(/paragraph 9/);
  });
  it("flags a key letter the verifier disagrees with", async () => {
    const writer = fakeWriter(paper(), ['{"transformations":[],"mcq":[{"n":4,"answer":"C","oneCorrect":true}]}', '{"transformations":[],"mcq":[]}']);
    const result = await checkLanguagePaper(writer, paper({ key4: "A" }), english);
    expect(result.fixed).toBe(1);
    expect(result.left).toEqual([]);
  });
});

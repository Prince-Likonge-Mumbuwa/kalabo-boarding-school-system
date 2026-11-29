// The History, Agricultural Science and Additional Mathematics paper check
// (studyCheck.ts): what it reads from a paper, and what it reports.
import { describe, expect, it } from "vitest";
import { askedLetters, auditStudyPaper, figureLetters, keyFor, readQuestions } from "./studyCheck.js";

const NOW = new Date("2026-11-28");
const history = { subject: "History", level: "Form 4" };
const agric = { subject: "Agricultural Science", level: "Form 3" };
const maths = { subject: "Additional Mathematics", level: "Form 4" };

const MAP = '```figure\n{"type":"map","region":"Zambia","features":[{"kind":"kingdom","name":"Lozi Kingdom","label":"X"},{"kind":"kingdom","name":"Bemba Kingdom","label":"Y"}]}\n```';
const PASSAGE = "> The British South Africa Company signed the Lochner Concession with Lewanika in 1890. Lewanika hoped for the protection of the British Queen against the Ndebele and for schools and trade. The Company gained mineral rights over Barotseland, and later treaties by Lawley in 1898 and Coryndon in 1900 brought the whole country under Company rule.";

const goodHistory = `## Paper Details
| Item | Detail |
|---|---|
| Total marks | 40 |

## Section A: Stimulus Questions
**Total: 20 marks**

**1.** Study the map below and answer the questions that follow.

${MAP}

(a) Name the kingdom marked X. [1]
(b) Name the kingdom marked Y. [1]
(c) Give two reasons why the Lozi kingdom grew strong. [4]

**2.** Read the passage below and answer the questions that follow.

${PASSAGE}

(a) Who was the ruler of Barotseland in 1890? [1]
(b) What did he hope to gain? [2]

## Section C: Essays
Answer any one question.

**3.** (a) What caused the Luba-Lunda migrations? [6] (b) What skills did they bring? [4]

**4.** Describe the work of the Paris Evangelical Mission among the Lozi. [10]

## Marking Key
### Question 1
**(a)** Lozi Kingdom (1)
**(b)** Bemba Kingdom (1)
### Question 2
**(a)** Lewanika (1)
### Question 3
- Succession disputes (2)
- Population pressure (2)
- Search for land (2)
- Iron working (2)
- Centralised government (2)
### Question 4
- Coillard founded Sefula in 1886 (2)
- Schools (2)
- Lealui mission (2)
- Translation (2)
- Health work (2)
`;

describe("reading the paper", () => {
  it("finds the questions, their sections and their key entries", () => {
    const { questions, sections } = readQuestions(goodHistory.split("## Marking Key")[0]);
    expect(questions.map((q) => `${q.n}${q.section}`)).toEqual(["1A", "2A", "3C", "4C"]);
    expect(sections.map((s) => s.letter)).toEqual(["A", "C"]);
    expect(keyFor(goodHistory.split("## Marking Key")[1], 3)).toContain("Population pressure");
  });
  it("reads the letters a question asks about and the letters on a figure", () => {
    expect(askedLetters("Name the parts labelled A to E.")).toEqual(["A", "B", "C", "D", "E"]);
    expect(askedLetters("Name the kingdom marked X and the route marked Y.")).toEqual(["X", "Y"]);
    expect(askedLetters("A farmer grows maize. Is it a good idea?")).toEqual([]);
    expect([...figureLetters({ type: "scene", scene: "mouldboard-plough", labels: { share: "A", beam: "B" } })]).toEqual(["A", "B"]);
    expect([...figureLetters({ type: "map", features: [{ kind: "place", name: "Kasama", label: "P" }] })]).toEqual(["P"]);
  });
});

describe("History", () => {
  it("passes a paper in the ECZ form", () => {
    expect(auditStudyPaper(goodHistory, history, NOW)).toEqual([]);
  });
  it("finds a stimulus question without a source, a short passage, a thin essay key and a future date", () => {
    const bad = goodHistory
      .replace(MAP, "")
      .replace(PASSAGE, "> Lewanika signed the Lochner Concession in 1890.")
      .replace("- Translation (2)\n- Health work (2)\n", "")
      .replace("Sefula in 1886", "Sefula in 2031");
    const problems = auditStudyPaper(bad, history, NOW).join("\n");
    expect(problems).toMatch(/Question 1 is a stimulus question but has no source/);
    expect(problems).toMatch(/Question 2's passage is only \d+ words/);
    expect(problems).toMatch(/Question 4 is an essay worth 10 marks, but its key lists only 3/);
    expect(problems).toMatch(/year 2031/);
  });
  it("does not take a target year for a date", () => {
    expect(auditStudyPaper(goodHistory.replace("Health work (2)", "Health work, part of Agenda 2063 (2)"), history, NOW)).toEqual([]);
  });
  it("wants the number of essays to answer", () => {
    expect(auditStudyPaper(goodHistory.replace("Answer any one question.\n", "Choose from these questions.\n"), history, NOW).join(" ")).toMatch(/Section C gives a choice.*does not say how many/);
  });
  it("finds a letter the map does not show", () => {
    expect(auditStudyPaper(goodHistory.replace('"label":"Y"', '"label":"Z"'), history, NOW).join(" ")).toMatch(/Question 1 asks about "Y"/);
  });
});

describe("Agricultural Science", () => {
  const plough = '```figure\n{"type":"scene","scene":"mouldboard-plough","labels":{"hitch":"A","beam":"B","share":"C","mouldboard":"D"}}\n```';
  const paper = (fig: string, key = "**(b)** Gross margin = 4 000 − 1 550 = K2 450 (2)") => `## Section A: Structured Questions
**1.** Figure 1 shows an animal-drawn plough.

${fig}

(a) Name the parts labelled A to E. [5]
(b) Calculate the gross margin of the enterprise below. [2]

**2.** State two uses of a hoe. [2]

## Section B: Longer Questions
Answer any one question.

**3.** (a) State the advantages of crop rotation. [4] (b) Describe how to make compost. [6]

**4.** (a) Describe the management of broiler chicks. [10]

## Marking Key
### Question 1
**(a)** A hitch (1) …
${key}
### Question 2
- Weeding (1)
### Question 3
- Controls pests (1)
### Question 4
- Brooding (1)
`;
  it("finds a missing letter, a Section A question without a figure, and a calculation without working", () => {
    const problems = auditStudyPaper(paper(plough, "**(b)** K2 450 (2)"), agric, NOW).join("\n");
    expect(problems).toMatch(/Question 1 asks about "E"/);
    expect(problems).toMatch(/Question 2 is in Section A but has no figure or data/);
    expect(problems).toMatch(/Question 1 asks for a calculation, but its key gives no working/);
  });
  it("passes when every letter is on the figure and the working is shown", () => {
    const full = plough.replace('"mouldboard":"D"', '"mouldboard":"D","landside":"E"');
    const problems = auditStudyPaper(paper(full), agric, NOW);
    expect(problems.filter((p) => /Question 1/.test(p))).toEqual([]);
  });
  it("finds a figure number that is not printed", () => {
    expect(auditStudyPaper(paper(plough).replace("Figure 1 shows", "Figure 3 shows"), agric, NOW).join(" ")).toMatch(/refers to Figure 3, but the paper prints only 1 figure/);
  });
});

describe("Additional Mathematics", () => {
  const paper = `## Instructions to Candidates
1. Answer ALL questions.

## Section A: Paper 1 style
**1.** Find the equation of the line perpendicular to 3x + 12y = 4 through (−5, 3). [3]

**2.** Which of these is a factor of x³ − 1?
A. x + 1
B. x − 1
C. x² + 1
D. x

## Marking Key
### Question 1
$m = 4$ M1
**Answer:** $y = 4x + 23$ [3]
### Question 2
B
`;
  it("finds multiple choice, which ECZ does not set, and a solution with no answer line", () => {
    const problems = auditStudyPaper(paper, maths, NOW).join("\n");
    expect(problems).toMatch(/multiple-choice questions, but ECZ sets none in Additional Mathematics/);
    expect(problems).toMatch(/Question 2's worked solution has no "\*\*Answer:\*\*" line/);
  });
  it("allows multiple choice when the teacher's sections ask for it", () => {
    expect(auditStudyPaper(paper, { ...maths, sections: '[{"type":"multiple choice","questions":1}]' }, NOW).join(" ")).not.toMatch(/multiple-choice/);
  });
  it("reads a paper numbered straight through with no sections", () => {
    const plain = paper.replace("## Section A: Paper 1 style", "## Questions");
    expect(auditStudyPaper(plain, maths, NOW).join("\n")).toMatch(/Question 2's worked solution/);
  });
  it("finds an EITHER without its OR", () => {
    expect(auditStudyPaper(paper.replace("**1.** Find", "**1.** EITHER Find"), maths, NOW).join(" ")).toMatch(/EITHER.*no "OR"/);
  });
});

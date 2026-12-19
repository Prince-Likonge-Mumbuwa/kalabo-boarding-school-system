// Only the parts a question asks about keep a letter on the diagram.
import { describe, expect, it } from "vitest";
import { lettersUsed, pruneUnusedLetters } from "./letters.js";

const fig = (o: object) => "```figure\n" + JSON.stringify(o) + "\n```";
const labelsOf = (s: string, n = 0) => JSON.parse([...s.matchAll(/```figure\n(.*)\n```/g)][n][1]).labels;

describe("letters on diagrams", () => {
  it("keeps only the letters the question uses", () => {
    const doc = `1. Figure 1 shows a potometer.\n${fig({ type: "scene", scene: "potometer", labels: { "leafy-shoot": "P", "rubber-bung": "Q", reservoir: "R", tap: "S", "air-bubble": "T" } })}\n(a) Identify the parts labelled P, Q and R. [3]\n(b) Calculate the rate. [2]\n2. Next question.`;
    const r = pruneUnusedLetters(doc);
    expect(labelsOf(r.content)).toEqual({ "leafy-shoot": "P", "rubber-bung": "Q", reservoir: "R" });
    expect(r.removed[0].letters).toEqual(["S", "T"]);
  });
  it("reads ranges and ignores the word 'A'", () => {
    expect([...lettersUsed("A learner labels the parts P to S.", ["A", "P", "Q", "R", "S", "T"])].sort()).toEqual(["P", "Q", "R", "S"]);
  });
  it("leaves a figure whose letters the question never mentions, and the marking key", () => {
    const doc = `1. Study Figure 1.\n${fig({ type: "scene", scene: "heart", labels: { aorta: "A", septum: "B" } })}\n(a) Describe double circulation. [4]\n## Marking Key\n${fig({ type: "scene", scene: "heart", labels: { aorta: "A", septum: "B", "left-atrium": "C" } })}\nA is the aorta.`;
    expect(pruneUnusedLetters(doc).content).toBe(doc);
  });
  it("takes unused letters off map features but keeps the features", () => {
    const doc = `3. Study the map.\n${fig({ type: "map", region: "Zambia", features: [{ kind: "place", name: "Mongu", label: "A" }, { kind: "place", name: "Kasama", label: "B" }] })}\n(a) Name the town marked B. [1]`;
    const out = JSON.parse([...pruneUnusedLetters(doc).content.matchAll(/```figure\n(.*)\n```/g)][0][1]);
    expect(out.features).toEqual([{ kind: "place", name: "Mongu" }, { kind: "place", name: "Kasama", label: "B" }]);
  });
});

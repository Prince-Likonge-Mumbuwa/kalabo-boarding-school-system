// The question paper must not show the answer it asks for; the marking key keeps the complete figure.
import { describe, expect, it } from "vitest";
import { hideGiveaways } from "./giveaways.js";

const fig = (f: unknown) => "```figure\n" + JSON.stringify(f) + "\n```";
const paper = (q: string, f: unknown, key: string, keyFig?: unknown) => `## Section B\n\n**1.** ${q}\n\n${fig(f)}\n\n(a) ...\n\n## Marking Key\n\n**1.** ${key}${keyFig ? "\n\n" + fig(keyFig) : ""}\n`;
const figs = (s: string) => [...s.matchAll(/```figure\n([\s\S]*?)\n```/g)].map((m) => JSON.parse(m[1]));

describe("answers given away in the question paper", () => {
  it("hides the image and rays the learner must draw, but keeps them in the key", () => {
    const lens = { type: "rays", setup: "lens", lens: "converging", focal: 10, object: { distance: 25, height: 4 } };
    const r = hideGiveaways(paper("Figure 1.1 shows an object in front of a converging lens. Locate the image by drawing on Figure 1.1.", lens, "v = 16.7 cm", lens));
    const [q, k] = figs(r.content);
    expect(q.showImage).toBe(false); expect(q.showRays).toBe(false);
    expect(k.showImage).toBeUndefined();
    expect(r.fixes[0]).toMatchObject({ question: 1 });
  });
  it("blanks the truth table the learner must complete", () => {
    const logic = { type: "logic", inputs: ["A", "B"], gates: [{ id: "P", gate: "NOT", in: ["A"] }, { id: "X", gate: "AND", in: ["P", "B"] }], table: true };
    const [q] = figs(hideGiveaways(paper("Complete the truth table for the circuit in Figure 1.1.", logic, "X = 0,1,0,0")).content);
    expect(q.hide).toEqual(["P", "X"]);
  });
  it("turns a printed ΔH that is asked for into a letter", () => {
    const e = { type: "energy-profile", reactants: "A", products: "B", dH: -92, ea: 120, labels: { dH: "-92 kJ/mol", ea: "Y" } };
    const [q] = figs(hideGiveaways(paper("State the value of the enthalpy change for the reaction.", e, "ΔH = -92 kJ/mol")).content);
    expect(q.labels.dH).toMatch(/^[A-Z]$/); expect(q.labels.dH).not.toBe("Y");
  });
  it("removes the value written in an angle the question asks for, and keeps the given ones", () => {
    const g = { type: "circle", points: [], angles: [{ at: "B", arms: ["A", "C"], label: "64°" }, { at: "D", arms: ["A", "C"], label: "32°" }] };
    const [q] = figs(hideGiveaways(paper("Given that angle ADC = 32°, find angle ABC.", g, "angle ABC = 64°")).content);
    expect(q.angles[0].label).toBe("x"); expect(q.angles[1].label).toBe("32°");
  });
  it("turns a word label that is the key's answer into a letter, and leaves other words alone", () => {
    const s = { type: "scene", scene: "heart", labels: { aorta: "aorta", "right-atrium": "right atrium", "left-ventricle": "P" } };
    const [q] = figs(hideGiveaways(paper("Which blood vessel carries blood from P to the body? Name the part.", s, "The aorta [1]")).content);
    expect(q.labels.aorta).toMatch(/^[A-Z]$/); expect(q.labels.aorta).not.toBe("P");
    expect(q.labels["right-atrium"]).toBe("right atrium");
  });
  it("changes nothing when nothing is given away", () => {
    const lens = { type: "rays", setup: "lens", lens: "converging", focal: 10, object: { distance: 25, height: 4 } };
    const text = paper("Figure 1.1 shows the image formed. State two properties of the image.", lens, "real, inverted");
    expect(hideGiveaways(text)).toEqual({ content: text, fixes: [] });
  });
});

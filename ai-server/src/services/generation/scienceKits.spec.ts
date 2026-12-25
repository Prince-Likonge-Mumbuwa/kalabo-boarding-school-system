// Physics and Chemistry kits: every kit passes the server's own checker, papers get
// different figures, and the guidance's fixed examples are swapped out.
import { describe, expect, it } from "vitest";
import { chemistryKits, checked, physicsKits } from "./scienceKits.js";
import { freshFigures, seededRng } from "./variety.js";
import { figureGuide } from "./figures.js";

const figuresOf = (parts: string[]) => parts.map((p) => JSON.parse(p.split("```figure\n")[1].split("\n```")[0]) as Record<string, unknown>);

describe("Physics and Chemistry kits", () => {
  it("every kit figure passes its checker, on many papers", () => {
    for (let s = 1; s <= 30; s++) {
      const r = seededRng(900 + s);
      const p = physicsKits(r), c = chemistryKits(r);
      expect(p.parts.length).toBe(13);
      expect(c.parts.length).toBe(13);
      for (const f of figuresOf([...p.parts, ...c.parts])) if (!["curve", "scene"].includes(String(f.type))) expect(checked(f), JSON.stringify(f)).not.toBeNull();
    }
  });
  it("circuit readings and lever forces are numbers a learner can work out (at most 2 decimal places, W a whole or half newton)", () => {
    for (let s = 1; s <= 30; s++) {
      const p = physicsKits(seededRng(50 + s));
      const circuit = p.parts.find((x) => x.startsWith("CIRCUIT KIT"))!, lever = p.parts.find((x) => x.startsWith("LEVER KIT"))!;
      expect(circuit.split("The key gets")[1]).not.toMatch(/ammeter \w+ = \d+\.\d{3}/);
      expect(lever).toMatch(/W = \d+(\.5)? N/);
    }
  });
  it("two papers get different figures", () => {
    const a = physicsKits(seededRng(1)), b = physicsKits(seededRng(2));
    expect(a.examples["phys-circuit"]).not.toBe(b.examples["phys-circuit"]);
    expect(chemistryKits(seededRng(1)).examples["chem-periodic"]).not.toBe(chemistryKits(seededRng(2)).examples["chem-periodic"]);
  });
  it("a fixed example is only swapped for a figure of the same kind", () => {
    for (let s = 1; s <= 20; s++) {
      const p = physicsKits(seededRng(s)), c = chemistryKits(seededRng(s));
      if (p.examples["phys-block"]) expect(p.examples["phys-block"]).toContain('"setup":"block"');
      if (p.examples["phys-vernier"]) expect(p.examples["phys-vernier"]).toContain('"kind":"vernier"');
      if (c.examples["chem-lattice"]) expect(c.examples["chem-lattice"]).toContain('"kind":"ionic"');
      expect(c.examples["chem-ester"]).toContain('"then":"+"');
    }
  });
  it("Physics, Chemistry and Science prompts no longer carry the old fixed examples", () => {
    const old = ['"focal":10,"object":{"distance":25,"height":4}', '"primaryTurns":100,"secondaryTurns":500', '"compound":"CO2"', '"dH":-484', '"spots":[2.5,6.3]'];
    for (const subject of ["Physics", "Chemistry", "Science"]) {
      const g = figureGuide(subject, "auto", { fresh: true }, seededRng(3));
      for (const o of old) expect(g).not.toContain(o);
    }
    expect(Object.keys(freshFigures("science", seededRng(3), { subject: "Physics" }).examples)).toContain("phys-circuit");
    expect(Object.keys(freshFigures("science", seededRng(3), { subject: "Biology" }).examples)).not.toContain("phys-circuit");
  });
});

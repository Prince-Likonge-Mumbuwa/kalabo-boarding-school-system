// Fresh figures: every paper gets figure kits of its own, built from random but
// valid numbers, and every kit passes the same checker as the AI's figures.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkFigure } from "../figures/check.js";
import { figureSchema } from "../figures/spec.js";
import { figureGuide } from "./figures.js";
import { bearingKit, circleKit, constructionKit, cubicKit, freshFigures, globeKit, inequalityKit, mapKit, seededRng, solidKit, speedTimeKit, statsKit, transformKit, trigKit, vectorKit, vennKit } from "./variety.js";

const check = async (fig: unknown, text = "") => {
  const parsed = figureSchema.safeParse(fig);
  expect(parsed.success).toBe(true);
  return (await checkFigure(parsed.data!, { text } as never)).check;
};

describe("circle-theorem kits", () => {
  it("are all different, pass the checker, and their answers are what the checker measures", async () => {
    const layouts = new Set<string>();
    for (let s = 1; s <= 120; s++) {
      const kit = circleKit(seededRng(s));
      layouts.add(JSON.stringify(kit.figure.points));
      const c = await check(kit.figure, kit.given.map((g) => `Angle ${g.name} = ${g.value}°.`).join(" "));
      expect(c.problems ?? []).toEqual([]);
      for (const f of kit.find) expect(Number.parseFloat(c.answers![`Angle ${f.name}`])).toBeCloseTo(f.value, 1);
    }
    expect(layouts.size).toBe(120);
  });
});

describe("the other kits", () => {
  it("pass the checker", async () => {
    for (let s = 1; s <= 30; s++) {
      const r = seededRng(500 + s);
      for (const fig of [constructionKit(r).figure, vennKit(r).figure, globeKit(r), cubicKit(r), inequalityKit(r).figure])
        expect((await check(fig, "[Take π = 3.142 and R = 6370 km]")).problems ?? []).toEqual([]);
      expect(mapKit(r).features).not.toHaveLength(0);
    }
  });
});

describe("Mathematics kits from the past papers", () => {
  it("trigonometry, bearings, solids, transformations and speed-time graphs pass the checker, and agree with it", async () => {
    for (let s = 1; s <= 40; s++) {
      const r = seededRng(700 + s);
      const tri = trigKit(r);
      const t = await check(tri.figure, tri.story);
      expect(t.problems ?? []).toEqual([]);
      const b = bearingKit(r);
      const bc = await check(b.figure, b.story);
      expect(bc.problems ?? []).toEqual([]);
      for (const [k, v] of Object.entries(bc.answers ?? {})) {
        const m = /Bearing of (\S+) from (\S+)/.exec(k);
        if (m && b.answers[`bearing of ${m[1]} from ${m[2]}`]) expect(Math.abs(Number.parseInt(v) - Number.parseInt(b.answers[`bearing of ${m[1]} from ${m[2]}`]))).toBeLessThanOrEqual(1);
      }
      expect((await check(solidKit(r))).problems ?? []).toEqual([]);
      expect((await check(transformKit(r).figure)).problems ?? []).toEqual([]);
      expect((await check(speedTimeKit(r).figure)).problems ?? []).toEqual([]);
    }
  });
  it("vectors: every kit is drawn at its stated ratios and the checker gives the kit's own answers", async () => {
    for (let s = 1; s <= 60; s++) {
      const k = vectorKit(seededRng(300 + s));
      const c = await check(k.figure, k.story);
      expect(c.problems ?? []).toEqual([]);
      for (const [key, v] of Object.entries(c.answers ?? {})) {
        const m = /^Vector (\w\w)$/.exec(key);
        if (m) expect(v).toBe(k.answers[m[1]]);
      }
    }
  });
  it("vectors: a wrong ratio in the question or a wrong arrow label is caught", async () => {
    const fig = { type: "geometry", points: [{ id: "O", x: 0, y: 0 }, { id: "A", x: 12, y: 0 }, { id: "B", x: 0, y: 12 }, { id: "C", x: 4, y: 8 }], sides: [{ from: "O", to: "A", label: "a", arrow: true }, { from: "O", to: "B", label: "b", arrow: true }, { from: "A", to: "B", label: "2b", arrow: true }], find: ["vector OC"] };
    const c = await check(fig, "C lies on AB with AC : CB = 2 : 1.");
    expect(c.answers?.["Vector OC"]).toBe("(1/3)(a + 2b)");
    expect((c.problems ?? []).join(" ")).toMatch(/AB is labelled 2b/);
    const wrong = await check(fig, "C lies on AB with AC : CB = 3 : 1.");
    expect((wrong.problems ?? []).join(" ")).toMatch(/AC : CB = 3 : 1/);
  });
  it("works out a grouped frequency table exactly", () => {
    const k = statsKit(seededRng(9));
    const rows = [...k.table.matchAll(/\| ([\d.]+) < x ≤ ([\d.]+) \| (\d+) \|/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
    const n = rows.reduce((t, [, , f]) => t + f, 0);
    const mean = rows.reduce((t, [a, b, f]) => t + f * (a + b) / 2, 0) / n;
    expect(k.answers["mean (from mid-points)"]).toContain(String(Math.round(mean * 10) / 10));
    expect(k.answers["cumulative frequencies"].split(", ").map(Number).at(-1)).toBe(n);
  });
});

describe("test prompts", () => {
  it("never show the fixed examples, and two papers get different figures", () => {
    const a = figureGuide("Mathematics", "many", { fresh: true }, seededRng(1));
    const b = figureGuide("Mathematics", "many", { fresh: true }, seededRng(2));
    expect(a).not.toContain('"at":210');
    expect(a).not.toContain('"PQ":10,"QR":7');
    expect(a).toContain("CIRCLE KIT 1");
    expect(a).not.toBe(b);
    expect(figureGuide("Geography", "many", { fresh: true }, seededRng(3))).toContain("MAP KIT 1");
  });
  it("leave the checking prompts (key check, repairs) unchanged", () => {
    expect(figureGuide("Mathematics", "some")).toBe(figureGuide("Mathematics", "some"));
    expect(freshFigures("biology").kits).toBe("");
  });

  it("a paper on chosen topics gets only the kits on them, and more when the teacher asks for many figures", () => {
    const venn = freshFigures("maths", seededRng(3), { subject: "Mathematics I", mode: "some", topics: "SETS" }).kits;
    expect(venn).toContain("VENN KIT");
    expect(venn).not.toMatch(/CIRCLE KIT|BEARINGS KIT|STATISTICS KIT/);
    expect(freshFigures("science", seededRng(3), { subject: "Physics", mode: "many" }).kits.match(/```figure/g)!.length).toBe(8);
    expect(freshFigures("science", seededRng(3), { subject: "Physics", mode: "none" }).kits).toBe("");
  });

  it("the towns of the Zambia map kit are all on the map data", () => {
    const geo = (f: string) => JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../../../public/geo", f), "utf8"));
    const known = new Set([...geo("places.json"), ...geo("history-places.json").places].map((p: { name: string }) => p.name));
    const r = seededRng(11);
    for (let i = 0; i < 200; i++) for (const f of mapKit(r).features as { kind: string; name: string }[]) if (f.kind === "place") expect(known.has(f.name), f.name).toBe(true);
  });
});

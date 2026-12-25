// The topographical map extract: one seed always gives the same map and the same
// answers; different seeds give different maps; the answers are self-consistent.
import { describe, expect, it } from "vitest";
import { CELL, buildTopo, direction, gridRef, gridSquare, heightAt, intervisible, landArea, sectionOf, sectionProfile, topoFacts } from "./topoMath.js";
import { checkFigure } from "./check.js";
import { figureSchema } from "./spec.js";
import { freshFigures, seededRng } from "../generation/variety.js";

describe("topographical map extract", () => {
  it("is the same map for the same seed, and a different one for another seed", () => {
    expect(topoFacts(buildTopo(4242)).lines).toEqual(topoFacts(buildTopo(4242)).lines);
    const sheets = new Set([1, 2, 3, 4, 5, 6].map((s) => JSON.stringify(topoFacts(buildTopo(s * 977)).lines)));
    expect(sheets.size).toBe(6);
  });
  it("gives grid references inside the extract, heights that match the contours, bearings that match the compass", () => {
    for (const seed of [11, 2024, 777, 31337, 9001]) {
      const m = buildTopo(seed);
      expect(m.rivers.some((r) => r.main)).toBe(true);
      expect(m.huts.length).toBeGreaterThan(10);
      for (const f of m.features) {
        expect(f.x).toBeGreaterThanOrEqual(0); expect(f.x).toBeLessThanOrEqual(m.w);
        expect(f.y).toBeGreaterThanOrEqual(0); expect(f.y).toBeLessThanOrEqual(m.h);
        expect(Math.abs(heightAt(m, f.x, f.y) - f.height)).toBeLessThan(3);
        const gr = gridRef(m, f), sq = gridSquare(m, f);
        expect(gr).toMatch(/^\d{6}$/);
        expect(gr.slice(0, 2) + gr.slice(3, 5)).toBe(sq);
      }
      const d = direction({ x: 0, y: 0 }, { x: 1, y: 1 });
      expect(d).toEqual({ bearing: 45, compass: "north-east" });
    }
  });
  it("passes the figure check, which writes the map's facts into the key", async () => {
    const parsed = figureSchema.parse({ type: "topo", seed: 2024 });
    const { check } = await checkFigure(parsed, {} as never);
    expect(check.problems ?? []).toEqual([]);
    expect(check.answers?.["Contour interval"]).toBe("20 m");
    expect(Object.keys(check.answers ?? {}).length).toBeGreaterThan(15);
  });
  it("comes with every Geography paper as a kit with its fact sheet", () => {
    const kits = freshFigures("geography", seededRng(5)).kits;
    expect(kits).toContain("TOPOGRAPHICAL MAP KIT");
    expect(kits).toMatch(/"type":"topo","seed":\d+/);
    expect(kits).toContain("grid reference");
  });

  it("land use: every map has woodland and an estate, regions never overlap, and areas add up the two ways", () => {
    for (const seed of [11, 2024, 777, 31337, 9001, 16434]) {
      const m = buildTopo(seed);
      const kinds = m.landUse.map((l) => l.kind);
      expect(kinds).toContain("woodland");
      expect(kinds).toContain("plantation");
      const all = m.landUse.flatMap((l) => l.cells);
      expect(new Set(all).size).toBe(all.length);
      for (const lu of m.landUse) {
        const A = landArea(m, lu);
        expect(A.exact).toBeCloseTo(Math.round(lu.cells.length * CELL * CELL * 10) / 10, 5);
        expect(A.est).toBe(A.full + A.part / 2);
        expect(A.lo).toBeLessThanOrEqual(Math.min(A.exact, A.est));
        expect(A.hi).toBeGreaterThanOrEqual(Math.max(A.exact, A.est));
        expect(A.squares).toContain(A.top);
      }
    }
  });
  it("cross-section: joins two features, its heights follow the map, and 'visible' means nothing rises above the line of sight", () => {
    for (const seed of [11, 2024, 777, 31337, 9001, 16434]) {
      const m = buildTopo(seed), s = sectionOf(m)!;
      expect(s).toBeTruthy();
      expect(s.len).toBeGreaterThan(3); expect(s.len).toBeLessThan(7);
      const n = s.xs.length - 1, mid = Math.floor(n / 2), t = s.xs[mid] / s.len;
      expect(s.hs[mid]).toBeCloseTo(heightAt(m, s.a.x + t * (s.b.x - s.a.x), s.a.y + t * (s.b.y - s.a.y)), 5);
      const iv = intervisible(m, s);
      const above = s.hs.some((h, k) => k > 0 && k < n && h > s.hs[0] + ((s.hs[n] - s.hs[0]) * k) / n + 2);
      expect(iv.visible).toBe(!above);
      const p = sectionProfile(s);
      expect(p.ve).toBe(500 / p.vScale);
      expect((p.top.h - p.low.h) / p.vScale).toBeLessThanOrEqual(5);
    }
  });
  it("cross-section answers reach the key only when the map shows the line", async () => {
    const seed = 16434;
    const plain = await checkFigure(figureSchema.parse({ type: "topo", seed }), {} as never);
    const withLine = await checkFigure(figureSchema.parse({ type: "topo", seed, section: true }), {} as never);
    expect(Object.keys(plain.check.answers ?? {}).some((k) => /Cross-section/.test(k))).toBe(false);
    expect(withLine.check.answers?.["Cross-section A–B"]).toMatch(/^From A/);
    expect(withLine.check.answers?.["Is B visible from A?"]).toMatch(/^(Yes|No)/);
  });
  it("old maps keep their rivers, roads and features (land use has its own random numbers)", () => {
    const m = buildTopo(39585);
    expect(m.features.map((f) => f.name).join(",")).toBe(buildTopo(39585).features.map((f) => f.name).join(","));
    expect(gridRef(m, m.features[0])).toBe("594746"); // the same as before round 6
  });
});

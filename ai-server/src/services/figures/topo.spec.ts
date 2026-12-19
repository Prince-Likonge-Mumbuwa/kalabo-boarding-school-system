// The topographical map extract: one seed always gives the same map and the same
// answers; different seeds give different maps; the answers are self-consistent.
import { describe, expect, it } from "vitest";
import { buildTopo, direction, gridRef, gridSquare, heightAt, topoFacts } from "./topoMath.js";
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
});

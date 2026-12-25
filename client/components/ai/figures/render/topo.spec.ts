// Every generated map extract draws without errors, with its grid numbers and key.
import { describe, expect, it } from "vitest";
import { renderTopo } from "./topo";
import { buildTopo } from "../topoMath";

describe("map extract drawing", () => {
  it("draws twenty different maps", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { svg, problems } = renderTopo({ type: "topo", seed: seed * 7919 });
      const m = buildTopo(seed * 7919);
      expect(problems).toEqual([]);
      expect(svg).toContain(`Extract from the 1:50 000 map sheet ${m.names.sheet}`);
      expect(svg).toContain(String(m.e0 % 100).padStart(2, "0"));
      expect(svg).toContain("Trig station");
    }
  });
  it("draws land use with its key, the line A–B when asked, and the cross-section view", () => {
    const map = renderTopo({ type: "topo", seed: 16434, section: true } as never);
    expect(map.problems).toEqual([]);
    for (const w of ["Woodland", "Plantation", "Swamp", ">A<", ">B<"]) expect(map.svg).toContain(w);
    expect(renderTopo({ type: "topo", seed: 16434 } as never).svg).not.toContain(">A<");
    const sec = renderTopo({ type: "topo", seed: 16434, view: "section" } as never);
    expect(sec.problems).toEqual([]);
    expect(sec.svg).toContain("vertical exaggeration 10");
    expect(sec.svg).toContain("Luchi River");
  });
});

// Scene variety: the view the AI server picks mirrors a diagram (only where
// left and right mean nothing) and moves its letters; "values" writes the
// question's own numbers beside a part. No view = the classic drawing.
import { describe, expect, it } from "vitest";
import { DRAWN_SCENES, MIRRORABLE_SCENES, renderScene } from "./scene";
import type { SceneSpec } from "../spec";

const draw = (spec: Partial<SceneSpec>) => renderScene({ type: "scene", scene: "waterfall", ...spec } as SceneSpec);
const plain = (svg: string) => svg.replace(/\bsc[a-z0-9]+/g, "ID");

describe("scene variety", () => {
  it("draws the classic diagram when there is no view", () => {
    expect(plain(draw({}).svg)).toBe(plain(draw({ view: { flip: false, seed: 0 } }).svg));
  });
  it("mirrors a diagram and keeps every word readable", () => {
    const { svg, problems } = draw({ scene: "distillation", view: { flip: true, seed: 3 } });
    expect(problems).toEqual([]);
    expect(svg).toContain('transform="matrix(-1,0,0,1,');
    expect(plain(svg)).not.toBe(plain(draw({ scene: "distillation" }).svg));
  });
  it("never mirrors a diagram where left and right matter", () => {
    expect(MIRRORABLE_SCENES).not.toContain("heart");
    expect(plain(draw({ scene: "heart", view: { flip: true } }).svg)).toBe(plain(draw({ scene: "heart" }).svg));
  });
  it("lists only diagrams that exist as mirrorable", () => {
    for (const s of MIRRORABLE_SCENES) expect(DRAWN_SCENES).toContain(s);
  });
  it("writes the question's values in a box beside their part", () => {
    const { svg, problems } = draw({ values: { "plunge-pool": "12 m deep" } });
    expect(problems).toEqual([]);
    expect(svg).toContain("12 m deep");
    expect(draw({ values: { chimney: "5 m" } }).problems[0]).toContain('no part "chimney"');
  });
});

// Each new test draws its textbook diagrams its own way (mirror image, label
// positions); a diagram in a question and again in its marking key look the same.
import { describe, expect, it } from "vitest";
import { assignSceneViews } from "./process.js";

const fig = (json: object) => "```figure\n" + JSON.stringify(json) + "\n```";
const DOC = [fig({ type: "scene", scene: "waterfall", labels: { gorge: "X" } }), fig({ type: "chart", kind: "bar", categories: [], series: [] }),
  "## Marking Key", fig({ type: "scene", scene: "waterfall" })].join("\n");
const views = (s: string) => [...s.matchAll(/"view":(\{[^}]*\})/g)].map((m) => JSON.parse(m[1]));

describe("scene views", () => {
  it("gives a scene a view, and the same one to its copy in the key", () => {
    const out = assignSceneViews(DOC, () => 0.25);
    expect(views(out)).toEqual([{ flip: true, seed: 2494 }, { flip: true, seed: 2494 }]);
  });
  it("gives different tests different views", () => {
    expect(views(assignSceneViews(DOC, () => 0.25))[0]).not.toEqual(views(assignSceneViews(DOC, () => 0.75))[0]);
  });
  it("never changes a view already written, nor other figures", () => {
    const once = assignSceneViews(DOC, () => 0.25);
    expect(assignSceneViews(once, () => 0.9)).toBe(once);
    expect(once).toContain(fig({ type: "chart", kind: "bar", categories: [], series: [] }));
  });
});

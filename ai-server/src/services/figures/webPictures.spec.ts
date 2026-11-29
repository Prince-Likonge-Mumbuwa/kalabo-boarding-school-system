// Pictures found online for learner notes: only free licences, always credited,
// and a picture that cannot be found is left out without breaking the figure numbers.
import { describe, expect, it } from "vitest";
import { type CommonsPage, pickPicture, usableLicense } from "./commons.js";
import { normaliseFigureFences } from "./process.js";
import { resolvePhotos } from "./webPictures.js";

const page = (title: string, license: string, short: string, extra: Partial<{ artist: string; mime: string; width: number; restrictions: string; index: number }> = {}): CommonsPage => ({
  pageid: 1000 + (extra.index ?? 1), title, index: extra.index ?? 1,
  imageinfo: [{
    url: `https://upload.wikimedia.org/${title}`, thumburl: `https://upload.wikimedia.org/thumb/${title}.png`,
    descriptionurl: `https://commons.wikimedia.org/wiki/${title}`, mime: extra.mime ?? "image/svg+xml", width: extra.width ?? 1200, height: 900,
    extmetadata: {
      License: { value: license }, LicenseShortName: { value: short },
      Artist: { value: extra.artist ?? '<a href="//commons.wikimedia.org/wiki/User:Ruiz">LadyofHats</a>' },
      Restrictions: { value: extra.restrictions ?? "" },
    },
  }],
});

describe("licences", () => {
  it("takes public domain, CC0, CC BY and CC BY-SA only", () => {
    expect(usableLicense("pd", "Public domain")).toBe(true);
    expect(usableLicense("cc0", "CC0")).toBe(true);
    expect(usableLicense("cc-by-4.0", "CC BY 4.0")).toBe(true);
    expect(usableLicense("cc-by-sa-3.0", "CC BY-SA 3.0")).toBe(true);
    expect(usableLicense("cc-by-nc-4.0", "CC BY-NC 4.0")).toBe(false);
    expect(usableLicense("cc-by-nd-4.0", "CC BY-ND 4.0")).toBe(false);
    expect(usableLicense("gfdl", "GFDL")).toBe(false);
    expect(usableLicense("", "Fair use")).toBe(false);
  });
});

describe("choosing a picture", () => {
  it("picks a relevant, freely licensed file and writes the credit", () => {
    const pick = pickPicture([
      page("File:Heart diagram-en.svg", "cc-by-sa-3.0", "CC BY-SA 3.0", { index: 2 }),
      page("File:Heart stamp.jpg", "cc-by-sa-3.0", "CC BY-SA 3.0", { index: 1, mime: "image/jpeg" }),
      page("File:Heart diagram nc.svg", "cc-by-nc-4.0", "CC BY-NC 4.0", { index: 0 }),
    ], "human heart diagram")!;
    expect(pick.fileTitle).toBe("Heart diagram-en");
    expect(pick.author).toBe("LadyofHats");
    expect(pick.credit).toBe("Image: LadyofHats, CC BY-SA 3.0, via Wikimedia Commons (commons.wikimedia.org/?curid=1002)");
  });

  it("skips files with restrictions, without an author to credit, or about something else", () => {
    expect(pickPicture([page("File:Heart diagram.svg", "cc-by-4.0", "CC BY 4.0", { restrictions: "trademarked" })], "heart diagram")).toBeNull();
    expect(pickPicture([page("File:Heart diagram.svg", "cc-by-4.0", "CC BY 4.0", { artist: "" })], "heart diagram")).toBeNull();
    expect(pickPicture([page("File:Bicycle.svg", "pd", "Public domain")], "heart diagram")).toBeNull();
    // Public domain needs no author.
    expect(pickPicture([page("File:Heart diagram.svg", "pd", "Public domain", { artist: "" })], "heart diagram")?.author).toBe("Unknown author");
  });
});

describe("photo figures in the notes", () => {
  const notes = [
    "Figure 1 shows a cell.",
    "```figure\n{\"type\":\"scene\",\"scene\":\"plant-cell\"}\n```",
    "```figure\n{\"type\":\"photo\",\"search\":\"onion cells microscope\",\"title\":\"Onion cells\",\"intro\":\"Figure 2 shows onion cells under a microscope.\"}\n```",
    "Figure 3 shows the heart, and Figure 1 the cell again.",
    "```figure\n{\"type\":\"photo\",\"search\":\"human heart diagram\",\"title\":\"The heart\",\"intro\":\"Figure 3 shows the heart.\"}\n```",
  ].join("\n\n");

  it("a picture found becomes a library picture, with its intro", async () => {
    const r = await resolvePhotos(notes, async ({ search }) => (search.includes("heart") ? "fig-heart" : "fig-onion"));
    expect(r.found).toBe(2);
    expect(r.content).toContain("Figure 2 shows onion cells under a microscope.\n\n```figure\n{\"type\":\"image\",\"id\":\"fig-onion\",\"title\":\"Onion cells\",\"size\":\"medium\"}");
    expect(r.content).toContain("Figure 3 shows the heart.");
    expect(r.content).not.toContain("\"photo\"");
  });

  it("a picture not found is left out with its intro, and later figures are renumbered", async () => {
    const r = await resolvePhotos(notes, async ({ search }) => (search.includes("heart") ? "fig-heart" : null));
    expect(r.missing).toEqual(["Onion cells"]);
    expect(r.content).not.toContain("onion cells under a microscope");
    expect(r.content).toContain("Figure 2 shows the heart, and Figure 1 the cell again.");
    expect(r.content).toContain("Figure 2 shows the heart.\n\n```figure");
    expect((r.content.match(/```figure/g) ?? []).length).toBe(2);
  });
});

describe("languages", () => {
  it("prefers the English-labelled version of a diagram and skips other languages", () => {
    const az = page("File:Diagram of the human heart az.svg", "cc-by-sa-3.0", "CC BY-SA 3.0", { index: 0 });
    const en = page("File:Diagram of the human heart en.svg", "cc-by-sa-3.0", "CC BY-SA 3.0", { index: 3 });
    expect(pickPicture([az, en], "human heart diagram")?.fileTitle).toBe("Diagram of the human heart en");
    expect(pickPicture([az], "human heart diagram")).toBeNull();
  });
});

describe("figures fenced as json", () => {
  it("a photo or figure written as ```json is recognised as a figure", () => {
    const out = normaliseFigureFences("Text\n```json\n{\"type\":\"photo\",\"search\":\"heart\"}\n```\n```json\n{\"a\":1}\n```");
    expect(out).toContain("```figure\n{\"type\":\"photo\"");
    expect(out).toContain("```json\n{\"a\":1}"); // ordinary JSON stays code
  });
});

/**
 * Learner notes may ask for a "photo" figure: a picture to be found online
 * ({"type":"photo","search":…,"title":…,"intro":…}). Before the figures are
 * checked, each one is resolved:
 *   - found (see commons.ts): it becomes an ordinary library picture,
 *     {"type":"image","id":…}, with its intro sentence written before it;
 *   - not found: the block and its intro are left out, and later "Figure n"
 *     references in the text are renumbered, since the app numbers figures in order.
 */
const BLOCK = /```figure[ \t]*\r?\n([\s\S]*?)\r?\n```/g;

export interface PhotoRequest { search: string; title: string }
/** Finds and stores a picture; returns its library id, or null. */
export type PhotoResolver = (req: PhotoRequest) => Promise<string | null>;

export const hasPhotos = (content: string) => /"type"\s*:\s*"photo"/.test(content);

export async function resolvePhotos(content: string, resolve: PhotoResolver, max = 8): Promise<{ content: string; found: number; missing: string[] }> {
  const blocks = [...content.matchAll(BLOCK)];
  const replacements: { start: number; intro: string; block: string }[] = [];
  const removedNumbers: number[] = []; // 1-based figure numbers that disappear
  const missing: string[] = [];
  let found = 0;
  let tried = 0;

  for (const [n, m] of blocks.entries()) {
    let spec: { type?: string; search?: string; title?: string; intro?: string; size?: string } | null = null;
    try { spec = JSON.parse(m[1]); } catch { continue; }
    if (spec?.type !== "photo") continue;
    const title = (spec.title ?? spec.search ?? "Picture").toString().slice(0, 160);
    const search = (spec.search ?? spec.title ?? "").toString().slice(0, 120);
    const id = search && tried++ < max ? await resolve({ search, title }) : null;
    const start = m.index!;
    if (id) {
      found++;
      const block = "```figure\n" + JSON.stringify({ type: "image", id, title, size: spec.size === "small" || spec.size === "large" ? spec.size : "medium" }) + "\n```";
      replacements.push({ start, intro: spec.intro ? `${spec.intro.trim()}\n\n` : "", block });
    } else {
      missing.push(title);
      removedNumbers.push(n + 1);
      replacements.push({ start, intro: "", block: "" });
    }
  }
  if (!replacements.length) return { content, found, missing };

  // Rebuild, renumbering "Figure n" outside figure blocks.
  const renumber = (text: string) => text.replace(/\bFigure (\d+)\b/g, (all, num) => {
    const k = Number(num);
    const shift = removedNumbers.filter((r) => r < k).length;
    return shift ? `Figure ${k - shift}` : all;
  });
  let out = "";
  let at = 0;
  for (const m of blocks) {
    const start = m.index!;
    out += renumber(content.slice(at, start));
    const r = replacements.find((x) => x.start === start);
    out += r ? renumber(r.intro) + r.block : m[0]; // figure JSON itself is never renumbered
    at = start + m[0].length;
  }
  out += renumber(content.slice(at));
  return { content: out.replace(/\n{3,}/g, "\n\n"), found, missing };
}

/**
 * A question paper must not show learners the answer it asks for.
 *
 * The AI sometimes draws the finished answer into the question's own figure:
 * "Locate the image by drawing" over a lens diagram that already shows the image;
 * "Complete the truth table" with every column filled in; "State the value of ΔH"
 * with "−484 kJ/mol" printed on the energy profile; "Find angle ABC" with 64°
 * written in that angle; or a part labelled "aorta" in words when the question asks
 * which vessel carries blood away from the heart and the key says "the aorta".
 *
 * hideGiveaways reads each figure in the question paper (never the marking key, where
 * the complete figure belongs) with its question, and the marking key's text for
 * that question, and takes the answer off the drawing:
 *   rays      showImage / showRays off when the learner must locate the image or draw the rays;
 *   logic     the asked columns hidden when the learner must complete the truth table;
 *   energy    a value printed for ΔH or the activation energy that is asked for becomes a letter;
 *   angles    a value written in an angle the question asks for becomes x (y, z…);
 *   words     a word label that is the key's answer for that question becomes a letter.
 * Everything else is left exactly as written.
 */

const BLOCK = /```figure[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/g;
const QUESTION_START = /^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+)?(\d{1,3})(?:\*\*)?\s*[.):]?(?:\*\*)?\s+\S/i;
const KEY_START = /^##\s+Marking Key\b/im;
const isLetter = (s: string) => /^[A-Z]{1,2}\d?$/.test(s.trim());
const hasNumber = (s?: string) => !!s && /\d/.test(s);

export interface Giveaway { question: number | null; what: string }
type Fig = Record<string, unknown> & { type?: string };

/** The question around a figure: its number, and its words (figure JSON left out). */
function questionOf(paper: string, at: number, end: number): { n: number | null; words: string } {
  const lines = paper.split("\n");
  let pos = 0, start = 0, stop = paper.length, n: number | null = null;
  for (const line of lines) {
    const m = QUESTION_START.exec(line);
    if ((m || /^##\s/.test(line)) && pos <= at) { start = pos; n = m ? Number(m[1]) : n; }
    if ((m || /^##\s/.test(line)) && pos >= end) { stop = pos; break; }
    pos += line.length + 1;
  }
  return { n, words: paper.slice(start, stop).replace(BLOCK, " ") };
}

/** The marking key's text for question n. */
function keyFor(key: string, n: number | null): string {
  if (n === null) return "";
  const lines = key.split("\n"), out: string[] = [];
  let on = false;
  for (const line of lines) {
    const m = QUESTION_START.exec(line);
    if (m) on = Number(m[1]) === n;
    if (on) out.push(line);
  }
  return out.join("\n");
}

/** A letter the figure does not use yet. */
function freeLetter(f: Fig, prefer = "XYZPQRSTUVW"): string {
  const used = JSON.stringify(f);
  return prefer.split("").find((L) => !new RegExp(`"${L}"`).test(used)) ?? "X";
}

function fixFigure(f: Fig, words: string, keyText: string, said: (what: string) => void): Fig {
  const w = words.toLowerCase();
  // Ray diagrams: the learner must find the image or draw the rays.
  if (f.type === "rays") {
    const locate = /\b(locate|find|determine|obtain)\b[^.?]{0,40}\bimage\b|\bby (a )?(scale )?drawing\b|\bconstruct\b[^.?]{0,30}\bray diagram|\bdraw\b[^.?]{0,40}\brays?\b|\bcomplete\b[^.?]{0,30}\b(ray|path)/i.test(words);
    if (locate && f.showImage !== false && f.setup === "lens") { f = { ...f, showImage: false, showRays: false }; said("the lens diagram no longer shows the image and rays the learner must draw"); }
    else if (locate && /\bcomplete\b[^.?]{0,30}\b(ray|path)|\bdraw\b[^.?]{0,40}\brays?\b/i.test(words) && f.showRays !== false && f.setup !== "lens") { f = { ...f, showRays: false }; said("the ray the learner must complete is no longer drawn"); }
  }
  // Truth tables: the columns to be completed are blank.
  if (f.type === "logic" && /\bcomplete\b[^.?]{0,30}\btruth table\b|\bfill in\b[^.?]{0,30}\btable\b/i.test(words)) {
    const gates = ((f.gates as { id: string }[]) ?? []).map((g) => g.id);
    const hide = (f.hide as string[] | undefined) ?? [];
    if (!hide.length || f.table !== true) { f = { ...f, table: true, hide: gates }; said("the truth table's columns to be completed are left blank"); }
  }
  // Energy profiles: a value printed for what is asked.
  if (f.type === "energy-profile" && f.labels) {
    const labels = { ...(f.labels as Record<string, string>) };
    let changed = false;
    if (hasNumber(labels.dH) && /(value|calculate|state|find|what is)[^.?]{0,40}(ΔH|delta h|enthalpy change|heat of reaction|energy change)/i.test(words)) { labels.dH = freeLetter(f); changed = true; }
    if (hasNumber(labels.ea) && /(value|calculate|state|find|what is)[^.?]{0,40}activation energy/i.test(words)) { labels.ea = freeLetter({ ...f, labels }); changed = true; }
    if (changed) { f = { ...f, labels }; said("the energy value the question asks for is now a letter on the diagram"); }
  }
  // Angles: a number written in the angle the question asks for.
  if ((f.type === "geometry" || f.type === "circle") && Array.isArray(f.angles)) {
    const asked = new Set<string>();
    for (const m of words.matchAll(/\b(?:find|calculate|work out|determine|state|what is|deduce|giving)\b[^.?]{0,60}?\bangles?\s+([A-Z]{3})(?:\s*(?:,|and)\s*(?:angle\s+)?([A-Z]{3}))?/gi)) { asked.add(m[1].toUpperCase()); if (m[2]) asked.add(m[2].toUpperCase()); }
    if (asked.size) {
      let changed = false;
      const used = new Set(((f.angles as { label?: string }[]) ?? []).map((a) => a.label));
      const angles = (f.angles as { at: string; arms: [string, string]; label?: string }[]).map((a) => {
        const names = [`${a.arms[0]}${a.at}${a.arms[1]}`, `${a.arms[1]}${a.at}${a.arms[0]}`];
        if (!hasNumber(a.label) || !names.some((nm) => asked.has(nm))) return a;
        const L = ["x", "y", "z", "p", "q"].find((c) => !used.has(c)) ?? "x";
        used.add(L); changed = true;
        return { ...a, label: L };
      });
      if (changed) { f = { ...f, angles }; said("an angle the question asks for no longer shows its value"); }
    }
  }
  // Word labels that are the key's answer for this question.
  if ((f.type === "scene" || f.type === "food-web") && f.labels && keyText) {
    const labels = { ...(f.labels as Record<string, string>) };
    const k = keyText.toLowerCase();
    let changed = false;
    for (const [part, v] of Object.entries(labels)) {
      if (!v || isLetter(v) || v.trim().length < 4 || /\d/.test(v)) continue;
      const word = v.trim().toLowerCase();
      // The key gives it as an answer, and the question asks the learner to name or identify something.
      if (new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(k) && /\b(name|identify|state|which|what)\b/i.test(w) && !new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(w)) {
        labels[part] = freeLetter({ ...f, labels });
        changed = true;
      }
    }
    if (changed) { f = { ...f, labels }; said("a part named in words that is the answer is now a letter"); }
  }
  return f;
}

export function hideGiveaways(content: string): { content: string; fixes: Giveaway[] } {
  const keyAt = content.search(KEY_START);
  if (keyAt < 0) return { content, fixes: [] };
  const paper = content.slice(0, keyAt), key = content.slice(keyAt);
  const fixes: Giveaway[] = [];
  const out = paper.replace(BLOCK, (whole, raw: string, offset: number) => {
    let f: Fig;
    try { f = JSON.parse(raw) as Fig; } catch { return whole; }
    const q = questionOf(paper, offset, offset + whole.length);
    const before = JSON.stringify(f);
    const g = fixFigure(f, q.words, keyFor(key, q.n), (what) => fixes.push({ question: q.n, what }));
    return JSON.stringify(g) === before ? whole : "```figure\n" + JSON.stringify(g) + "\n```";
  });
  return { content: out + key, fixes };
}

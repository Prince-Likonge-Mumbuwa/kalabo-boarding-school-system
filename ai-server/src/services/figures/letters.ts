/**
 * Only the parts a question asks about carry a letter.
 *
 * The AI often letters six to ten parts of a diagram and then asks about three
 * (a potometer came back with P to W on it and questions on P, Q and R only).
 * ECZ never does that: a letter on a diagram is there because a question uses it.
 *
 * pruneUnusedLetters reads each figure in the question paper (not the marking
 * key), finds the question it belongs to, and keeps only the letters that
 * question mentions: "the parts labelled P, Q and R", "the structure marked X",
 * "P to S" (every letter in the range), multiple-choice options that are letters.
 * The other letters come off the drawing, so no pointer is left for a part
 * nobody asks about. Word labels and number labels are left alone. If a question
 * mentions none of its figure's letters, the figure is left as it is (the
 * question may refer to it in a way this cannot read).
 *
 * Works on: scene labels, food-web labels, map features' letters.
 */

const BLOCK = /```figure[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/g;
const QUESTION_START = /^\s*(?:#{3,4}\s*)?(?:\*\*)?(?:Question\s+)?\d{1,3}(?:\*\*)?\s*[.):]?(?:\*\*)?\s+\S/i;
const KEY_START = /^##\s+Marking Key\b/im;
const isLetter = (s: string) => /^[A-Z]{1,2}\d?$/.test(s.trim());

/** Letters the text refers to, out of `letters`. */
export function lettersUsed(text: string, letters: string[]): Set<string> {
  const used = new Set<string>();
  // Ranges: "P to S", "A–D", "parts A-E".
  for (const m of text.matchAll(/\b([A-Z])\s*(?:to|–|-|—)\s*([A-Z])\b/g)) {
    const [a, b] = [m[1].charCodeAt(0), m[2].charCodeAt(0)];
    if (b > a && b - a < 12) for (let c = a; c <= b; c++) used.add(String.fromCharCode(c));
  }
  for (const L of letters) {
    const re = new RegExp(`(?<![A-Za-z0-9'’])${L}(?![A-Za-z0-9'’])`, "g");
    for (const m of text.matchAll(re)) {
      const after = text.slice((m.index ?? 0) + L.length, (m.index ?? 0) + L.length + 3);
      // "A learner …", "I think": the word, not a label.
      if ((L === "A" || L === "I") && /^\s[a-z]/.test(after)) continue;
      used.add(L);
      break;
    }
  }
  return new Set([...used].filter((l) => letters.includes(l)));
}

interface Figure { type?: string; labels?: Record<string, string>; features?: { label?: string }[]; [k: string]: unknown }

/** The letters a figure carries. */
function lettersOf(f: Figure): string[] {
  const out: string[] = [];
  if ((f.type === "scene" || f.type === "food-web") && f.labels) for (const v of Object.values(f.labels)) if (isLetter(v)) out.push(v.trim());
  if (f.type === "map") for (const ft of f.features ?? []) if (ft.label && isLetter(ft.label)) out.push(ft.label.trim());
  return out;
}

/** The figure with only the `keep` letters. */
function keepOnly(f: Figure, keep: Set<string>): Figure {
  if ((f.type === "scene" || f.type === "food-web") && f.labels)
    return { ...f, labels: Object.fromEntries(Object.entries(f.labels).filter(([, v]) => !isLetter(v) || keep.has(v.trim()))) };
  if (f.type === "map")
    return { ...f, features: (f.features ?? []).map((ft) => (ft.label && isLetter(ft.label) && !keep.has(ft.label.trim()) ? (({ label: _l, ...rest }) => rest)(ft) : ft)) };
  return f;
}

/** Where the question around position `at` starts and ends in `paper`. */
function questionAround(paper: string, at: number, end: number): [number, number] {
  const lines = paper.split("\n");
  let pos = 0, start = 0, stop = paper.length;
  for (const line of lines) {
    const lineEnd = pos + line.length + 1;
    const isStart = QUESTION_START.test(line) || /^##\s/.test(line);
    if (isStart && pos <= at) start = pos;
    if (isStart && pos >= end) { stop = pos; break; }
    pos = lineEnd;
  }
  return [start, stop];
}

export interface PruneReport { content: string; removed: { figure: number; letters: string[] }[] }

export function pruneUnusedLetters(content: string): PruneReport {
  const keyAt = content.search(KEY_START);
  const paperEnd = keyAt < 0 ? content.length : keyAt;
  const paper = content.slice(0, paperEnd);
  const removed: PruneReport["removed"] = [];
  let figureNo = 0;
  const out = paper.replace(BLOCK, (whole, raw: string, offset: number) => {
    figureNo++;
    let f: Figure;
    try { f = JSON.parse(raw) as Figure; } catch { return whole; }
    const letters = lettersOf(f);
    if (letters.length < 2) return whole;
    const [s, e] = questionAround(paper, offset, offset + whole.length);
    // The question's words, without any figure JSON in it.
    const words = paper.slice(s, e).replace(BLOCK, " ");
    const used = lettersUsed(words, letters);
    if (!used.size || used.size === new Set(letters).size) return whole;
    removed.push({ figure: figureNo, letters: letters.filter((l) => !used.has(l)) });
    return "```figure\n" + JSON.stringify(keepOnly(f, used)) + "\n```";
  });
  return { content: out + content.slice(paperEnd), removed };
}

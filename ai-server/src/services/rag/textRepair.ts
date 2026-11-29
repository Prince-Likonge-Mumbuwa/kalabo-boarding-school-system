/**
 * Repairs scrambled text from PDFs made in CorelDRAW (how the Curriculum
 * Development Centre produces syllabi).
 *
 * Those PDFs embed fonts whose letters are stored 29 places lower than
 * normal: "Republic" is stored as "5HSXEOLF". A PDF reader copies the stored
 * codes, so the text comes out as nonsense. Some text in the same file is
 * stored normally, so each piece of text is checked on its own: whichever
 * version (as stored, or shifted back by 29) looks more like English wins.
 *
 * It also replaces the special glyphs these fonts use for "fi", "ff" and "fl".
 *
 * Only documents that really are scrambled get this treatment. A PDF made in
 * Word (the CDC teaching modules) is stored normally, and "repairing" it did
 * harm: a lone "-" became "J", a lone ":" became "W" and a lone capital "H"
 * became "e" ("real-life" -> "realJlife", "How" -> "eow"). Scrambled PDFs
 * always store some text as control characters (a space is stored as
 * character 3), so PDFProcessor checks the whole document for them first
 * (`isScrambledDocument`) and passes the answer to repairText.
 */

const SHIFT = 29;

// English letter frequencies (%), for judging which version is real text.
const ENGLISH: Record<string, number> = {
  a: 8.2, b: 1.5, c: 2.8, d: 4.3, e: 12.7, f: 2.2, g: 2.0, h: 6.1, i: 7.0, j: 0.15, k: 0.77, l: 4.0, m: 2.4,
  n: 6.7, o: 7.5, p: 1.9, q: 0.095, r: 6.0, s: 6.3, t: 9.1, u: 2.8, v: 0.98, w: 2.4, x: 0.15, y: 2.0, z: 0.074,
};

const LIGATURES: [RegExp, string][] = [
  [/¿/g, "fi"], // ¿
  [/൵/g, "ff"], // ൵
  [/[൶৽]/g, "ffi"], // ൶ and ৽ (Hospitality Management 2024: "Front O൶ce", "e৽cient")
  [/ৼ/g, "ff"], // ৼ ("suৼocation", "diৼerences": 78 times across the 2024 syllabi)
  [/൷/g, "ffl"], // ൷ (Chemistry: "e൷orescent")
  [/À/g, "fl"], // À
  [/¶/g, "’"], // ¶ is where an apostrophe lands
  [/«/g, "…"], // « is where an ellipsis lands
  [/|||•/g, ""], // bullet glyphs
];

/**
 * A few CDC PDFs hold short runs in a font stored by glyph number (Calibri):
 * "ĐĂƌďŽŚǇĚƌĂƚĞƐ" = "carbohydrates", "ϭ͘ϭϬ" = "1.10" (Hospitality Management,
 * History and Civic Education, 2024). Only characters confirmed from real words
 * are listed, and a run is decoded only when EVERY character of it is listed,
 * so French or Zambian-language letters (é, ŋ) are never touched.
 */
const GLYPHS: Record<string, string> = {
  Ă: "a", ď: "b", Đ: "c", Ě: "d", Ğ: "e", Ĩ: "f", Ś: "h", ŝ: "i", ů: "l", ŵ: "m", Ŷ: "n", Ž: "o",
  Ő: "g", Ɖ: "p", ƌ: "r", Ɛ: "s", ƚ: "t", Ƶ: "u", ǆ: "x", Ǉ: "y", ī: "ff",
  Ϭ: "0", ϭ: "1", Ϯ: "2", ϯ: "3", ϰ: "4", ϱ: "5", ϲ: "6", ϳ: "7", ϴ: "8", ϵ: "9",
  "\u0358": ".", "\u0355": ",", "\u0357": ":", "\u0359": "…", Ϳ: ")",
};
const GLYPH_RUN = new RegExp(`[${Object.keys(GLYPHS).join("")}]{2,}`, "g");
/** Decodes glyph-number runs; everything else is kept as it is. */
export function decodeGlyphs(text: string): string {
  return text.replace(GLYPH_RUN, (run) => [...run].map((c) => GLYPHS[c]).join(""));
}

/** Shifts every stored code in the scrambled range back up by 29. */
export function unshift(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    out += code >= 0x03 && code <= 0x5d && ch !== " " ? String.fromCodePoint(code + SHIFT) : ch;
  }
  return out;
}

/** Lower is more English-like. */
function badness(text: string): number {
  const letters = [...text].filter((c) => /[A-Za-z]/.test(c)).map((c) => c.toLowerCase());
  if (letters.length === 0) return Number.POSITIVE_INFINITY;
  const n = letters.length;
  const counts: Record<string, number> = {};
  for (const c of letters) counts[c] = (counts[c] ?? 0) + 1;
  let chi = 0;
  for (const [letter, pct] of Object.entries(ENGLISH)) {
    const expected = (n * pct) / 100;
    chi += ((counts[letter] ?? 0) - expected) ** 2 / expected;
  }
  const lower = [...text].filter((c) => c >= "a" && c <= "z").length;
  const junk = [...text].filter((c) => {
    const code = c.codePointAt(0)!;
    return (code < 32 && c !== "\t" && c !== "\n") || "[]\\^_`{|}~".includes(c);
  }).length;
  return chi / n + (3 * junk) / text.length - (0.5 * lower) / n;
}

/** Picks the readable version of one piece of text. */
export function repairPiece(text: string): string {
  if (!text.trim()) return text;
  const shifted = unshift(text);
  // No letters (e.g. a code like "1.1.2.1"): stored control characters can only
  // be scrambled digits and dots, since real text never contains them.
  // A run of one capital letter that shifts to dots or dashes is a contents-page leader ("KKKK" = "....").
  if (/^([A-Z])\1{4,}$/.test(text.trim()) && !/[A-Za-z]/.test(shifted)) return shifted;
  if (!/[A-Za-z]/.test(text) && !/[A-Za-z]/.test(shifted))
    return /[\u0003-\u001f]/.test(text.replace(/[\t\n\r]/g, "")) ? shifted : text;
  // Some syllabi mix both kinds of page (Physics Form 1–4, CDC 2024: only the
  // "FORM 1" divider pages are scrambled), so the whole document counts as
  // scrambled and normal pages come through here too. On a scrambled page a
  // code, a dot and a bracket are all stored as control characters, so a code
  // stored as plain digits and dots ("1.1.1"), brackets and dots ("…)"), or a
  // bracketed abbreviation ("(PPE)") is real text: shifting them made "NKNKN",
  // "E", "KKKF" and "EmmbF", and the syllabus parser found no topics at all.
  // A code may start with a range of Forms ("3-4.1.1.", Literature in English 2024).
  if (/^\s*(\d{1,2}(-\d{1,2})?(\.\d{1,2})+\.?|[().…]+|\([A-Z0-9]{1,8}\)[.,;:]?)\s*$/.test(text)) return text;
  // Shifting a normally stored capital A, B or C gives ^, _ or ` (and > gives [),
  // which real text never holds. Commerce and Principles of Accounts (CDC 2024):
  // the topic "CUSTOMS AND EXCISE AUTHORITY" came out as "CUSTOMS AND bu`fpb".
  if (!CONTROL.test(text) && /[\^_`[\]]/.test(unshift(text)) && !/[\^_`[\]]/.test(text)) return text;
  // Shifting moves every lowercase letter out of a–z (e → H), so a piece with any
  // lowercase letter in it was stored normally ("Printed by" must stay as it is)…
  // unless it also holds control characters: then it mixes normal and scrambled
  // runs ("drawing\u0003ERDUG") or is French with accents (see repairMixed).
  if (/[a-z]/.test(text)) return CONTROL_IN_TEXT.test(text) ? repairMixed(text) : text;
  // Control characters never appear in real text; a piece holding them is shifted.
  const controls = (text.replace(/[\t\n\r]/g, "").match(/[\u0003-\u001f]/g) ?? []).length;
  if (controls >= 1) return shifted;
  return badness(shifted) < badness(text) ? shifted : text;
}

/** Control characters that real text never contains (tab, newline and carriage return excluded). */
const CONTROL = /[\u0003-\u0008\u000b\u000c\u000e-\u001f]/;
const CONTROL_IN_TEXT = CONTROL;

/**
 * Accented letters in the scrambled CDC fonts: they are stored as these
 * lowercase letters (French syllabus: "EpFKDPHO" = "béchamel", "rWUH" = "être",
 * "kJH" = "âge", "UHoX" = "reçu", "F{Wp" = "côté").
 */
const ACCENTS: Record<string, string> = { p: "é", q: "è", r: "ê", j: "à", k: "â", o: "ç", "{": "ô" };

/**
 * A piece holding control characters but also lowercase letters: normal text
 * and scrambled runs side by side, split at the scrambled spaces (\u0003).
 * A run is shifted back when it is made only of stored codes (capitals, digits,
 * punctuation, control characters) and accent letters; other runs stay as they are.
 */
function repairMixed(text: string): string {
  return text
    .split("\u0003")
    .map((run) => {
      if (!run) return run;
      const lower = run.match(/[a-z{]/g) ?? [];
      const scrambled = lower.every((c) => c in ACCENTS) && /[\u0004-\u005d]/.test(run.replace(/[a-z{]/g, ""));
      // a normal run keeps its letters; a stray control character in it is still a stored code ("terms\u001d" = "terms:")
      if (!scrambled || (lower.length === 0 && !/[A-Z]/.test(run) && !CONTROL.test(run)))
        return [...run].map((c) => (CONTROL.test(c) ? unshift(c) : c)).join("");
      return [...run].map((c) => ACCENTS[c] ?? unshift(c)).join("");
    })
    .join(" ");
}

/** True when any piece of the document holds control characters: a scrambled (CorelDRAW) PDF. */
export function isScrambledDocument(pieces: Iterable<string>): boolean {
  for (const piece of pieces) if (CONTROL.test(piece)) return true;
  return false;
}

/**
 * Repairs a piece of text, then replaces ligature glyphs. With
 * `scrambled = false` (a normally stored PDF) the text is kept as it is and
 * only bullet glyphs are removed.
 */
export function repairText(text: string, scrambled = true): string {
  if (!scrambled) return decodeGlyphs(text.replace(LIGATURES[LIGATURES.length - 1][0], ""));
  let out = decodeGlyphs(repairPiece(text));
  for (const [pattern, replacement] of LIGATURES) out = out.replace(pattern, replacement);
  return out;
}

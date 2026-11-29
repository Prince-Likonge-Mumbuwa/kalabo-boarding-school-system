/**
 * The English Language and Literature in English paper check: catches the
 * mistakes a model makes when it sets language questions, has them fixed,
 * and checks again, before the teacher sees the paper.
 *
 * It runs after the chief-examiner key check (keyCheck.ts), on the finished
 * paper and key, in three layers:
 *
 *   1. MEASURED by the server, no AI (auditLanguagePaper):
 *      English
 *        - every passage is long enough and its paragraphs are numbered;
 *        - every multiple-choice question has exactly four options A–D and
 *          one answer letter in the key; the letters are spread out;
 *        - a question that names a paragraph names one that exists; words it
 *          quotes from the passage really are in the passage;
 *        - every transformation gives sentence A and the opening words of B,
 *          and the key's answer starts with those opening words, is one
 *          sentence, and is not just sentence A again;
 *        - a summary question gives the word limit and the opening words; the
 *          key's model summary starts with them and keeps to the limit, and
 *          the key lists enough content points;
 *        - directed writing gives notes (with points to leave out) and the
 *          key names the irrelevant ones; composition states the word range.
 *      Literature
 *        - the unseen piece is printed; every line it quotes ("Line 6: …") is
 *          really in the piece, on that line;
 *        - no quotation from a set text unless the teacher gave it, and no
 *          context section without the teacher's extract.
 *   2. VERIFIED by an independent AI reading (verifyMeaning), for what code
 *      cannot measure: does sentence B mean the same as sentence A and is it
 *      correct English; does each multiple-choice question have exactly one
 *      right answer by the passage, and is it the key's letter.
 *   3. FIXED: everything found goes to one repair call that rewrites only the
 *      faulty items; the result is checked again (layers 1 and 2), up to
 *      MAX_ROUNDS times. A repair is used only if it leaves fewer problems
 *      and keeps the paper whole. Anything still wrong is told to the
 *      teacher, item by item, so nothing wrong passes silently.
 *
 * The layout the checks read is set in eczStyle.ts (LANGUAGE_LAYOUT), so the
 * paper is written that way in the first place.
 */
import type { Writer } from "../ai/NemotronProvider.js";
import { isAbortError, logError } from "../../utils/errors.js";
import { cleanDocument } from "./cleanup.js";
import { splitKey } from "./keyCheck.js";
import type { Inputs } from "./prompts.js";

export const MAX_ROUNDS = 2;

export const isEnglishLanguage = (subject?: string) => /\benglish\b/i.test(subject ?? "") && !/literature/i.test(subject ?? "");
export const isLiteratureSubject = (subject?: string) => /literature/i.test(subject ?? "");
export const needsLanguageCheck = (feature: string, inputs: Inputs) =>
  feature === "assessment" && (isEnglishLanguage(inputs.subject) || isLiteratureSubject(inputs.subject)) && process.env.LANGUAGE_CHECK !== "off";

// ── Reading the paper ──────────────────────────────────────────────────────

const norm = (s: string) =>
  s.toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[*_]/g, "").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
const words = (s: string) => (s.replace(/[*_>#]/g, " ").match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) ?? []).length;
const formOf = (level?: string) => Number(/(\d)/.exec(level ?? "")?.[1] ?? 4);

export interface Passage {
  /** Its paragraphs, in order; paragraph n is paragraphs[n - 1]. */
  paragraphs: string[];
  /** Every line of the blockquote, for a poem (line n is lines[n - 1], without its printed number). */
  lines: string[];
  text: string;
  start: number;
}

/** Every passage of the paper: a Markdown blockquote ("> …"), numbered paragraphs "> **1** …". */
export function readPassages(paper: string): Passage[] {
  const out: Passage[] = [];
  const lines = paper.split("\n");
  let i = 0;
  while (i < lines.length) {
    if (!/^\s*>/.test(lines[i])) { i++; continue; }
    const start = i;
    const block: string[] = [];
    while (i < lines.length && (/^\s*>/.test(lines[i]) || (lines[i].trim() === "" && /^\s*>/.test(lines[i + 1] ?? "")))) block.push(lines[i++]);
    const body = block.map((l) => l.replace(/^\s*>\s?/, ""));
    const paragraphs: string[] = [];
    for (const l of body) {
      const m = /^\s*(?:\*\*)?\[?(\d{1,2})[\].)]?(?:\*\*)?\s+(\S.*)$/.exec(l);
      if (m && Number(m[1]) === paragraphs.length + 1) paragraphs.push(m[2]);
      else if (paragraphs.length && l.trim()) paragraphs[paragraphs.length - 1] += ` ${l.trim()}`;
    }
    const poemLines = body.filter((l) => l.trim()).map((l) => l.replace(/^\s*(?:\*\*)?\[?\d{1,3}[\].)]?(?:\*\*)?\s+/, "").trim());
    const text = body.join(" ");
    if (words(text) >= 20) out.push({ paragraphs, lines: poemLines, text, start });
  }
  return out;
}

export interface Item {
  n: number;
  /** The question's own text (its stem and options), up to the next question. */
  text: string;
  line: number;
  section: string;
}

/** Every numbered question (1., 2., …) with the section it is in. */
export function readItems(paper: string): Item[] {
  const lines = paper.split("\n");
  const items: Item[] = [];
  let section = "";
  let current: Item | null = null;
  lines.forEach((l, k) => {
    const h = /^##\s+(.*)$/.exec(l);
    if (h) { section = h[1]; current = null; return; }
    if (/^\s*>/.test(l)) { current = null; return; }
    const m = /^\s*(?:\*\*)?(\d{1,2})[.)](?:\*\*)?\s+(.*)$/.exec(l);
    if (m) {
      current = { n: Number(m[1]), text: m[2], line: k, section };
      items.push(current);
    } else if (current) current.text += `\n${l}`;
  });
  return items;
}

const OPTION = /^\s*(?:\*\*)?\(?([A-F])[.)](?:\*\*)?\s+\S/gm;
const optionsOf = (item: Item) => [...item.text.matchAll(OPTION)].map((m) => m[1]);
const isMcq = (item: Item) => optionsOf(item).length >= 2;

/** The key's entry for question n: its "### Question n" block, or its row of a | Question | Answer | table. */
export function keyEntry(key: string, n: number): string {
  const block = new RegExp(`^#{2,4}\\s*Question\\s+${n}\\b[^\\n]*\\n([\\s\\S]*?)(?=^#{2,4}\\s|$(?![\\s\\S]))`, "m").exec(key);
  if (block) return block[1];
  const row = new RegExp(`^\\|\\s*(?:Q(?:uestion)?\\s*)?${n}\\s*\\|([^\\n]*)$`, "mi").exec(key);
  if (row) return row[1];
  const line = new RegExp(`^\\s*(?:\\*\\*)?${n}[.)](?:\\*\\*)?\\s+(.*)$`, "m").exec(key);
  return line ? line[1] : "";
}

/** The answer letter of a multiple-choice entry in the key. */
export function keyLetter(entry: string): string | null {
  const m = /(?:^|\||answer\s*[:=]?\s*|\*\*)\s*\(?([A-D])\)?(?=\s*(?:\||[—–:.,)]|\s|\*\*|$))/i.exec(entry.trim());
  return m ? m[1].toUpperCase() : null;
}

/** A transformation: "A: …" and "B: <opening words> …". */
export function readTransformation(item: Item): { a: string; opening: string } | null {
  const a = /(?:^|\n)\s*(?:\*\*)?A(?:\*\*)?\s*[:.]\s*(?:\*\*)?\s*(.+)/.exec(item.text);
  const b = /(?:^|\n)\s*(?:\*\*)?B(?:\*\*)?\s*[:.]\s*(?:\*\*)?\s*(.+)/.exec(item.text);
  if (!a || !b) return null;
  const opening = b[1].replace(/\s*\[\d+\]\s*$/, "").replace(/[._…\s]{3,}.*$/, "").replace(/\s*\.{3}\s*$/, "").trim();
  return { a: a[1].replace(/\s*\[\d+\]\s*$/, "").trim(), opening };
}

/** The first answer sentence of a key entry (a "- …" point, a bold line or plain text). */
export function keySentence(entry: string): string {
  for (const raw of entry.split("\n")) {
    const l = raw.replace(/^\s*[-*•]\s*/, "").replace(/^\*\*\(?[a-z0-9]+\)?\*\*\s*/i, "").replace(/\s*[✓✔]?\s*\(\d+\)\s*$/, "").replace(/\s*\[\d+\]\s*$/, "").trim();
    if (!l || /^(accept|reject|answer\s*:?\s*$)/i.test(l)) continue;
    return l.replace(/^answer\s*:\s*/i, "").replace(/^\*\*|\*\*$/g, "").trim();
  }
  return "";
}

const quoted = (s: string) => [...s.matchAll(/['‘"“]([^'’"”\n]{8,}?)['’"”](?=[\s,.;:?!)\]]|$)/g)].map((m) => m[1]);

// ── 1. Measured checks ─────────────────────────────────────────────────────

/** Every problem the server can measure in an English or Literature paper. */
export function auditLanguagePaper(content: string, inputs: Inputs): string[] {
  const parts = splitKey(content);
  if (!parts) return ['The marking key is missing: add "## Marking Key" with an answer for every question.'];
  return isLiteratureSubject(inputs.subject) ? auditLiterature(parts.paper, parts.key, inputs) : auditEnglish(parts.paper, parts.key, inputs);
}

function auditEnglish(paper: string, key: string, inputs: Inputs): string[] {
  const problems: string[] = [];
  const form = formOf(inputs.level);
  const passages = readPassages(paper);
  const items = readItems(paper);
  const inSection = (it: Item, re: RegExp) => re.test(it.section);
  const comprehension = items.filter((it) => inSection(it, /comprehension/i));
  const summaryItems = items.filter((it) => inSection(it, /summary/i) || /in not more than \d+ words/i.test(it.text));
  const needsPassage = comprehension.length > 0 || summaryItems.length > 0;

  // Passages
  if (needsPassage && !passages.length)
    problems.push('The comprehension or summary passage is missing or not set out as a quotation: print it as a Markdown blockquote ("> "), every paragraph starting with its number in bold ("> **1** …").');
  const minWords = form >= 3 ? 450 : form === 2 ? 300 : 250;
  passages.forEach((p, k) => {
    const label = passages.length > 1 ? `Passage ${k + 1}` : "The passage";
    if (needsPassage && words(p.text) < minWords) problems.push(`${label} has ${words(p.text)} words; a Form ${form} passage needs at least ${minWords} (ECZ uses 600–900 for comprehension).`);
    if (needsPassage && p.paragraphs.length < 4) problems.push(`${label} has ${p.paragraphs.length} numbered paragraphs; number every paragraph ("> **1** …") and use at least five.`);
  });
  const paragraphCount = Math.max(0, ...passages.map((p) => p.paragraphs.length));
  const allPassageText = norm(passages.map((p) => p.text).join(" "));

  // Multiple choice
  const mcqs = items.filter(isMcq);
  const letters: string[] = [];
  for (const it of mcqs) {
    const opts = optionsOf(it);
    if (opts.join("") !== "ABCD") problems.push(`Question ${it.n} has options ${opts.join(", ") || "none"}; a multiple-choice question has exactly four options, A, B, C and D, each on its own line.`);
    const letter = keyLetter(keyEntry(key, it.n));
    if (!letter) problems.push(`The key gives no answer letter for multiple-choice question ${it.n}.`);
    else letters.push(letter);
  }
  if (letters.length >= 6) {
    const counts = ["A", "B", "C", "D"].map((l) => letters.filter((x) => x === l).length);
    if (Math.max(...counts) > letters.length / 2 || counts.filter(Boolean).length < 3)
      problems.push(`The answers to the ${letters.length} multiple-choice questions are bunched (${["A", "B", "C", "D"].map((l, k) => `${l}: ${counts[k]}`).join(", ")}): reorder options so the correct letters are spread over A–D.`);
  }

  // Paragraph references and quotations from the passage
  for (const it of [...comprehension, ...summaryItems]) {
    for (const m of it.text.matchAll(/paragraphs?\s+(\d{1,2})(?:\s*(?:and|to|–|-)\s*(\d{1,2}))?/gi)) {
      for (const n of [m[1], m[2]].filter(Boolean).map(Number))
        if (paragraphCount && n > paragraphCount) problems.push(`Question ${it.n} refers to paragraph ${n}, but the passage has only ${paragraphCount} paragraphs.`);
    }
    // Words a comprehension question quotes from the passage must be in it (a summary's opening words are the learner's to continue).
    if (!comprehension.includes(it)) continue;
    for (const q of quoted(it.text)) {
      if (/…|\.\.\.$/.test(q)) continue;
      if (words(q) >= 2 && allPassageText && !allPassageText.includes(norm(q)))
        problems.push(`Question ${it.n} quotes "${q}", which is not in the passage: quote the passage exactly or change the question.`);
    }
  }

  // Transformations
  const transformations = items.filter((it) => inSection(it, /structure|transformation/i) || /(?:^|\n)\s*(?:\*\*)?B(?:\*\*)?\s*[:.]/.test(it.text));
  for (const it of transformations) {
    if (isMcq(it)) continue;
    const t = readTransformation(it);
    if (!t) {
      if (/complete sentence b|sentence b/i.test(`${it.section} ${it.text}`) || /^\s*(?:\*\*)?A(?:\*\*)?\s*[:.]/m.test(it.text))
        problems.push(`Question ${it.n} is a transformation without "A:" and "B:" lines: give sentence A in full and the opening words of sentence B.`);
      continue;
    }
    if (!t.opening) { problems.push(`Question ${it.n} (transformation) gives no opening words for sentence B.`); continue; }
    const answer = keySentence(keyEntry(key, it.n));
    if (!answer) { problems.push(`The key gives no completed sentence for transformation ${it.n}.`); continue; }
    if (!norm(answer).startsWith(norm(t.opening))) problems.push(`The key's answer to transformation ${it.n} ("${answer}") does not begin with the opening words given in the paper ("${t.opening}").`);
    if (norm(answer) === norm(t.a)) problems.push(`The key's answer to transformation ${it.n} is the same as sentence A.`);
    if ((answer.match(/[.!?](?=\s+[A-Z])/g) ?? []).length > 0) problems.push(`The key's answer to transformation ${it.n} is more than one sentence; ECZ asks for one sentence.`);
  }

  // Summary
  for (const it of summaryItems) {
    const limit = Number(/in not more than (\d+) words/i.exec(it.text)?.[1] ?? 0);
    if (!limit) { problems.push(`Question ${it.n} (summary) does not give the word limit ("In not more than N words").`); continue; }
    const opening = /(?:opening (?:words|sentence)|begin(?:ning)? (?:with|your summary with)|continue[^:'"‘“]*)[:\s]*['‘"“]([^'’"”]{3,})['’"”]/i.exec(it.text)?.[1]?.replace(/[.…\s]+$/, "");
    if (!opening) problems.push(`Question ${it.n} (summary) does not give the opening words in quotation marks.`);
    const entry = keyEntry(key, it.n);
    const model = /model summary[^\n]*\n+([\s\S]*?)(?=\n\s*\n(?:\*\*|#|-|\d)|$)/i.exec(entry)?.[1]?.replace(/^>\s?/gm, "").trim() ?? "";
    if (!model) problems.push(`The key for summary question ${it.n} has no "Model summary" paragraph.`);
    else {
      const count = words(model);
      if (count > limit) problems.push(`The model summary for question ${it.n} has ${count} words; it must keep to the limit of ${limit}.`);
      if (opening && !norm(model).startsWith(norm(opening))) problems.push(`The model summary for question ${it.n} does not begin with the given opening words ("${opening}").`);
    }
    const points = (entry.match(/^\s*(?:\d{1,2}[.)]|[-*•])\s+\S/gm) ?? []).length;
    const marks = Number(/\[(\d+)\]\s*$/m.exec(it.text)?.[1] ?? 0) || 20;
    const wanted = Math.min(10, Math.ceil(marks / 2));
    if (points < wanted) problems.push(`The key for summary question ${it.n} lists ${points} content points; list at least ${wanted} (more than the content marks), one per line.`);
  }

  // Composition and directed writing
  const composition = items.filter((it) => inSection(it, /composition/i));
  if (composition.length && !composition.some((it) => /\d{2,3}\s*(?:[–-]|to)\s*\d{2,3}\s*words/i.test(it.text)) && !/\d{2,3}\s*(?:[–-]|to)\s*\d{2,3}\s*words/i.test(paper.split(/^##\s+Section[^\n]*Composition[^\n]*$/im)[1]?.slice(0, 600) ?? ""))
    problems.push("The composition section does not state the word range (e.g. 250–350 words).");
  const directed = items.filter((it) => inSection(it, /directed|functional/i));
  for (const it of directed.slice(0, 1)) {
    const notes = (it.text.match(/^\s*[-*•]\s+\S/gm) ?? []).length;
    if (notes < 6) problems.push(`Question ${it.n} (directed writing) gives ${notes} notes; give at least 8 as a bulleted list, including two or three irrelevant points.`);
    if (!/irrelevant|leave out|not relevant|should not be used|exclude/i.test(keyEntry(key, it.n))) problems.push(`The key for directed writing question ${it.n} does not name the irrelevant notes to leave out.`);
  }
  return [...new Set(problems)];
}

function auditLiterature(paper: string, key: string, inputs: Inputs): string[] {
  const problems: string[] = [];
  const items = readItems(paper);
  const passages = readPassages(paper);
  const given = norm([inputs.topics, inputs.notes, inputs.extract, inputs.taught].filter(Boolean).join(" "));

  // Section A: the unseen piece is printed, and what the questions quote is in it.
  const unseen = items.filter((it) => /terminolog|device|unseen|poem|poetry/i.test(it.section));
  if (unseen.length && !passages.length) problems.push('The unseen poem, fable or scene is not printed: print it as a Markdown blockquote ("> "), every line of a poem starting with its number.');
  const piece = passages[0];
  if (unseen.length && piece) {
    const pieceText = norm(piece.text);
    for (const it of unseen) {
      for (const m of it.text.matchAll(/lines?\s+(\d{1,3})\b[^'‘"“\n]{0,25}['‘"“]([^'’"”\n]{4,})['’"”]/gi)) {
        const n = Number(m[1]);
        const near = piece.lines.slice(Math.max(0, n - 2), n + 1).map(norm).join(" ");
        if (!near.includes(norm(m[2]))) problems.push(`Question ${it.n} quotes line ${n} as "${m[2]}", but that is not what line ${n} of the piece says.`);
      }
      for (const q of quoted(it.text)) if (words(q) >= 2 && !pieceText.includes(norm(q))) problems.push(`Question ${it.n} quotes "${q}", which is not in the piece: quote it exactly.`);
    }
  }

  // Set texts: no context questions without the teacher's extract, and no invented quotations.
  const contextItems = items.filter((it) => /context/i.test(it.section));
  if (contextItems.length) {
    const extract = passages.find((p) => p !== piece) ?? (unseen.length ? undefined : piece);
    if (!extract || !given || !given.includes(norm(extract.text).slice(0, 80)))
      problems.push("The context questions are on an extract the teacher did not give. Remove that section (and its key), or use only an extract given in the topics, word for word.");
  }
  for (const it of items.filter((it) => /essay|context/i.test(it.section))) {
    for (const q of quoted(it.text)) {
      if (words(q) >= 4 && !(given && given.includes(norm(q))) && !passages.some((p) => norm(p.text).includes(norm(q))))
        problems.push(`Question ${it.n} quotes a set text ("${q}") from memory. Rewrite the question without the quotation (or use only words the teacher gave).`);
    }
  }
  // Essay keys point back to the text.
  const essays = items.filter((it) => /essay/i.test(it.section));
  for (const it of essays) {
    const entry = keyEntry(key, it.n);
    if (entry && !/check against the text|check in the text/i.test(entry)) problems.push(`The key for essay question ${it.n} must mark its points "(check against the text)".`);
  }
  return [...new Set(problems)];
}

// ── 2. Independent AI verification ─────────────────────────────────────────

const VERIFY_SYSTEM = `You are an ECZ English Language examiner checking another examiner's test. Work silently and carefully. Output ONLY one JSON object, no other text.`;

interface Verdict { n: number; ok: boolean; why?: string; answer?: string }

/** Asks a fresh model reading whether each transformation is right and each multiple-choice question has one right answer. */
export async function verifyMeaning(writer: Writer, content: string, signal?: AbortSignal): Promise<string[]> {
  const parts = splitKey(content);
  if (!parts) return [];
  const items = readItems(parts.paper);
  const transformations = items.filter((it) => readTransformation(it)).map((it) => ({ n: it.n, ...readTransformation(it)!, key: keySentence(keyEntry(parts.key, it.n)) })).filter((t) => t.key);
  const mcqs = items.filter(isMcq).map((it) => ({ n: it.n, text: it.text.trim(), key: keyLetter(keyEntry(parts.key, it.n)) }));
  if (!transformations.length && !mcqs.length) return [];
  const passages = readPassages(parts.paper).map((p, k) => `PASSAGE ${k + 1}:\n${p.paragraphs.length ? p.paragraphs.map((t, i) => `[${i + 1}] ${t}`).join("\n") : p.text}`).join("\n\n");
  const user = `${passages ? `${passages}\n\n` : ""}${transformations.length ? `TRANSFORMATIONS (sentence A; the opening words of B; the key's sentence B):\n${transformations.map((t) => `${t.n}. A: ${t.a}\n   B opens: ${t.opening}\n   Key: ${t.key}`).join("\n")}\n\n` : ""}${mcqs.length ? `MULTIPLE-CHOICE QUESTIONS (answer each from the passage alone):\n${mcqs.map((q) => `${q.n}. ${q.text}`).join("\n\n")}\n\n` : ""}For each transformation decide: is the key's sentence B correct, natural standard English, ONE sentence, beginning with the given opening words, and the SAME in meaning as sentence A (no meaning lost or added)? For each multiple-choice question, choose the answer the passage supports, and decide whether EXACTLY ONE option is right (no option also arguably correct, none unsupported).
Reply with JSON only:
{"transformations":[{"n":1,"ok":true}, {"n":2,"ok":false,"why":"B adds 'always', which A does not say"}],
 "mcq":[{"n":11,"answer":"C","oneCorrect":true}, {"n":12,"answer":"B","oneCorrect":false,"why":"A and B are both supported by paragraph 3"}]}`;
  try {
    const reply = await writer.generate({ system: VERIFY_SYSTEM, user, signal, job: "keyCheck" });
    const json = /\{[\s\S]*\}/.exec(reply.replace(/<think>[\s\S]*?<\/think>/g, ""))?.[0];
    if (!json) return [];
    const data = JSON.parse(json) as { transformations?: Verdict[]; mcq?: Array<Verdict & { oneCorrect?: boolean }> };
    const problems: string[] = [];
    for (const v of data.transformations ?? []) if (v && v.ok === false) problems.push(`Transformation ${v.n}: ${v.why ?? "sentence B is not correct or does not mean the same as sentence A"}. Rewrite the item (A, B's opening words and the key) so it has one correct answer.`);
    for (const v of data.mcq ?? []) {
      const q = mcqs.find((m) => m.n === Number(v.n));
      if (!q) continue;
      if (v.oneCorrect === false) problems.push(`Multiple-choice question ${v.n}: ${v.why ?? "more than one option, or none, is supported by the passage"}. Rewrite the options so exactly one is right.`);
      else if (v.answer && q.key && v.answer.toUpperCase() !== q.key) problems.push(`Multiple-choice question ${v.n}: the key says ${q.key}, but the passage supports ${v.answer.toUpperCase()}. Correct the key, or the question if it is unclear.`);
    }
    return problems;
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("language-verify", err);
    return [];
  }
}

// ── 3. Fixing ──────────────────────────────────────────────────────────────

const FIX_SYSTEM = `You are an ECZ chief examiner correcting a test paper and its marking key before it goes to a teacher.

RULES:
- Fix EVERY problem listed, and nothing else: change only the faulty questions, options, passages and key entries. Keep every other word, number, heading and mark as it is, and keep the question numbers.
- A passage stays a Markdown blockquote ("> "), every paragraph starting with its number in bold ("> **1** …"); a poem's lines keep their numbers.
- A transformation keeps the layout "A: …" then "B: <opening words> ……"; its key entry is the one complete sentence B.
- Multiple choice: four options A–D, each on its own line, exactly one correct by the passage; the key gives the letter.
- Never quote a set text unless the words were given by the teacher.
- Do all your thinking silently. Output the WHOLE corrected document (question paper, marking key and anything after it), starting with its first ## heading. No notes, no commentary.`;

const questionCount = (s: string) => readItems(splitKey(s)?.paper ?? s).length;

/** One repair call; the result is used only if it keeps the paper whole and leaves fewer problems. */
async function repair(writer: Writer, content: string, problems: string[], inputs: Inputs, signal?: AbortSignal): Promise<string | null> {
  try {
    const answer = await writer.generate({
      system: FIX_SYSTEM,
      user: `DOCUMENT (${inputs.subject}, ${inputs.className || inputs.level}):
"""
${content}
"""

PROBLEMS TO FIX:
${problems.map((p) => `- ${p}`).join("\n")}

Write the whole corrected document.`,
      signal,
      job: "keyCheck",
    });
    const cleaned = cleanDocument(answer).content.trim();
    const first = cleaned.search(/^##\s/m);
    const fixed = first < 0 ? "" : cleaned.slice(first);
    const figures = (s: string) => (s.match(/```figure/g) ?? []).length;
    if (!fixed || !splitKey(fixed) || fixed.length < content.length * 0.7 || figures(fixed) < figures(content) || questionCount(fixed) < questionCount(content)) return null;
    return fixed;
  } catch (err) {
    if (isAbortError(err)) throw err;
    logError("language-fix", err);
    return null;
  }
}

export interface LanguageCheckResult {
  content: string;
  /** Problems found and fixed. */
  fixed: number;
  /** Problems still there, for the teacher. */
  left: string[];
}

/** The full check: measure, verify, fix, and check again. */
export async function checkLanguagePaper(writer: Writer, content: string, inputs: Inputs, signal?: AbortSignal, onStatus?: (message: string) => void): Promise<LanguageCheckResult> {
  const english = isEnglishLanguage(inputs.subject);
  const find = async (doc: string) => [...auditLanguagePaper(doc, inputs), ...(english ? await verifyMeaning(writer, doc, signal) : [])];
  let problems = await find(content);
  const first = problems.length;
  for (let round = 1; round <= MAX_ROUNDS && problems.length; round++) {
    onStatus?.(`Correcting ${problems.length} problem${problems.length === 1 ? "" : "s"} in the paper (round ${round})…`);
    const fixed = await repair(writer, content, problems, inputs, signal);
    if (!fixed) continue;
    const after = await find(fixed);
    if (after.length < problems.length) {
      content = fixed;
      problems = after;
    }
  }
  return { content, fixed: first - problems.length, left: problems };
}

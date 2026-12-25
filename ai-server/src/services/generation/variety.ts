/**
 * Fresh figures for every paper.
 *
 * The AI copies the examples in its instructions. Out of 30 circle-theorem
 * figures teachers generated, 15 were the instruction's own example (points at
 * 210°, −70°, 30°, 146°; angles 40° and 32°); graphs, constructions, climate
 * graphs and population pyramids were copied the same way, and the maps kept
 * using the example's towns. Learners would meet the same diagrams again and again.
 *
 * So the examples are now made new for every paper, by the server, from random
 * but valid numbers:
 *   - circle theorems: points at random positions (multiples of 2°, so every
 *     angle is a whole number), sometimes a diameter, a tangent or two chords
 *     crossing; the given angles and the angles to find are chosen so the finds
 *     can really be worked out from the givens (checked with the arcs as
 *     unknowns, below); every value is measured from the figure itself;
 *   - constructions (a constructible triangle and loci whose region is not empty),
 *     Venn word problems, Earth geometry, cubic graphs, inequalities, climate
 *     graphs, population pyramids and sketch maps.
 * figures.ts puts them in place of its fixed examples and lists them as this
 * paper's figure kits. The figure checker (services/figures) still measures
 * whatever the AI finally writes.
 */
import { bankFigures } from "./figureBank/index.js";
import { chemistryKits, physicsKits } from "./scienceKits.js";
import { applyTransform, constructionLayout, describeTransformation, feasibleRegion, parseInequality, type Pt, type Transform } from "../figures/figureMath.js";
import { buildTopo, topoFacts } from "../figures/topoMath.js";
import { toFrac, vectorText } from "../figures/checkMaths.js";

export type Rng = () => number;

/** A small seeded random generator (tests pass a seed; papers use Math.random). */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
function shuffle<T>(r: Rng, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const json = (o: unknown) => JSON.stringify(o);

// ───────────────────────────── Circle theorems ─────────────────────────────

/** An angle as a linear form in the arcs between neighbouring points (plus a constant). */
interface Form { arcs: number[]; c: number }
interface Candidate { name: string; value: number; form: Form; kind: string; arms: [string, string]; at: string }
export interface CircleKit { figure: Record<string, unknown>; given: { name: string; value: number }[]; find: { name: string; value: number; kind: string }[] }

const LETTER_SETS = [["A", "B", "C", "D", "E"], ["P", "Q", "R", "S", "U"], ["K", "L", "M", "N", "J"], ["W", "X", "Y", "Z", "V"], ["E", "F", "G", "H", "I"]];
const TANGENT_PAIRS = [["T", "R"], ["S", "U"], ["T", "V"], ["X", "Y"], ["F", "G"], ["M", "N"]];
const MEET_NAMES = ["X", "E", "M", "Y", "Z", "N"];

const rad = (d: number) => (d * Math.PI) / 180;
const angleAt = (v: Pt, a: Pt, b: Pt) => {
  const u = { x: a.x - v.x, y: a.y - v.y }, w = { x: b.x - v.x, y: b.y - v.y };
  const c = (u.x * w.x + u.y * w.y) / (Math.hypot(u.x, u.y) * Math.hypot(w.x, w.y));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
};

/** Rank of a set of row vectors (Gaussian elimination with a tolerance). */
function rank(rows: number[][]): number {
  const m = rows.map((r) => [...r]);
  let rk = 0;
  const cols = m[0]?.length ?? 0;
  for (let c = 0; c < cols && rk < m.length; c++) {
    let p = rk;
    for (let i = rk + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-9) continue;
    [m[rk], m[p]] = [m[p], m[rk]];
    for (let i = 0; i < m.length; i++) if (i !== rk) { const f = m[i][c] / m[rk][c]; for (let j = c; j < cols; j++) m[i][j] -= f * m[rk][j]; }
    rk++;
  }
  return rk;
}

/**
 * A circle-theorem problem with a figure never seen before. Points sit at
 * random positions; an angle is kept as a "find" only if it follows from the
 * given angles by the circle theorems (its arc form lies in the span of the
 * givens' forms, the 360° round the circle and the 180° of a diameter).
 */
export function circleKit(r: Rng): CircleKit {
  for (let attempt = 0; attempt < 400; attempt++) {
    const letters = pick(r, LETTER_SETS);
    const k = r() < 0.3 ? 5 : 4;
    const ids = letters.slice(0, k);
    // Positions in multiples of 2°, at least 36° apart.
    const at: number[] = [];
    let tries = 0;
    while (at.length < k && tries++ < 500) {
      const a = int(r, 0, 179) * 2;
      if (at.every((b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) >= 36; })) at.push(a);
    }
    if (at.length < k) continue;
    // Sometimes a diameter: move one point opposite another.
    let diameter: [string, string] | null = null;
    if (r() < 0.5) {
      const i = int(r, 0, k - 1), j = (i + 1 + int(r, 0, k - 2)) % k;
      const target = (at[i] + 180) % 360;
      if (at.every((b, x) => x === j || x === i || Math.min(Math.abs(target - b) % 360, 360 - (Math.abs(target - b) % 360)) >= 30)) { at[j] = target; diameter = [ids[i], ids[j]]; }
    }
    const pos: Record<string, Pt> = { O: { x: 0, y: 0 } };
    ids.forEach((id, i) => { pos[id] = { x: Math.cos(rad(at[i])), y: Math.sin(rad(at[i])) }; });
    // Order round the circle and the arcs between neighbours (the unknowns).
    const order = ids.map((id, i) => ({ id, a: at[i] })).sort((p, q) => p.a - q.a);
    const idx = Object.fromEntries(order.map((p, i) => [p.id, i]));
    const arcVal = order.map((p, i) => ((order[(i + 1) % k].a - p.a + 360) % 360));
    /** The arc from P anticlockwise to Q, as a form. */
    const ccw = (P: string, Q: string): Form => {
      const arcs = Array(k).fill(0);
      for (let i = idx[P]; i !== idx[Q]; i = (i + 1) % k) arcs[i] = 1;
      return { arcs, c: 0 };
    };
    const val = (f: Form) => f.arcs.reduce((t, a, i) => t + a * arcVal[i], 0) + f.c;
    const scale = (f: Form, s: number, c = 0): Form => ({ arcs: f.arcs.map((a) => a * s), c: f.c * s + c });
    const add = (f: Form, g: Form): Form => ({ arcs: f.arcs.map((a, i) => a + g.arcs[i]), c: f.c + g.c });
    /** Of several forms, the one whose value matches the measured angle. */
    const matching = (measured: number, forms: Form[]) => forms.find((f) => Math.abs(val(f) - measured) < 0.01) ?? null;

    // Optional tangent at one point, and two chords crossing.
    const tan = r() < 0.55 ? ids[int(r, 0, k - 1)] : null;
    const free = TANGENT_PAIRS.filter((t) => !t.some((x) => ids.includes(x)));
    const tNames = tan && free.length ? pick(r, free) : null;
    if (tan && tNames) {
      const p = pos[tan], d = { x: -p.y, y: p.x };
      const s1 = -(1.0 + int(r, 0, 35) / 100), s2 = 0.9 + int(r, 0, 35) / 100;
      pos[tNames[0]] = { x: p.x + s1 * d.x, y: p.y + s1 * d.y };
      pos[tNames[1]] = { x: p.x + s2 * d.x, y: p.y + s2 * d.y };
    }
    let meet: { id: string; chords: [[string, string], [string, string]] } | null = null;
    if (k >= 4 && r() < 0.4) {
      const s = order.map((p) => p.id);
      const start = int(r, 0, k - 1);
      const [a, b, c, d] = [0, 1, 2, 3].map((x) => s[(start + x) % k]);
      const name = MEET_NAMES.find((m) => !ids.includes(m) && !(tNames ?? []).includes(m));
      if (name) {
        // Diagonals AC and BD of the quadrilateral ABCD (consecutive points) cross inside.
        const P = pos[a], Q = pos[c], R = pos[b], S = pos[d];
        const den = (Q.x - P.x) * (S.y - R.y) - (Q.y - P.y) * (S.x - R.x);
        if (Math.abs(den) > 1e-6) {
          const t = ((R.x - P.x) * (S.y - R.y) - (R.y - P.y) * (S.x - R.x)) / den;
          pos[name] = { x: P.x + t * (Q.x - P.x), y: P.y + t * (Q.y - P.y) };
          meet = { id: name, chords: [[a, c], [b, d]] };
        }
      }
    }

    // Every angle a question could ask about, with its form.
    const cands: Candidate[] = [];
    const push = (at: string, a: string, b: string, kind: string, forms: Form[]) => {
      const measured = angleAt(pos[at], pos[a], pos[b]);
      const f = matching(measured, forms);
      if (!f || measured < 12 || measured > 168) return;
      cands.push({ name: `${a}${at}${b}`, value: Math.round(measured), form: f, kind, arms: [a, b], at });
    };
    for (const V of ids) for (const [i, P] of ids.entries()) for (const Q of ids.slice(i + 1)) {
      if (V === P || V === Q) continue;
      push(V, P, Q, "angle at the circumference", [scale(ccw(P, Q), 0.5), scale(ccw(Q, P), 0.5)]);
    }
    for (const [i, P] of ids.entries()) for (const Q of ids.slice(i + 1)) {
      if (diameter && ((diameter[0] === P && diameter[1] === Q) || (diameter[0] === Q && diameter[1] === P))) continue;
      push("O", P, Q, "angle at the centre", [ccw(P, Q), ccw(Q, P)]);
      push(P, "O", Q, "isosceles triangle of radii", [scale(ccw(P, Q), -0.5, 90), scale(ccw(Q, P), -0.5, 90)]);
    }
    if (tan && tNames) for (const t of tNames) for (const P of ids) {
      if (P === tan) continue;
      push(tan, t, P, "tangent and chord (alternate segment)", [scale(ccw(tan, P), 0.5), scale(ccw(P, tan), 0.5)]);
    }
    if (meet) {
      const [[a, c], [b, d]] = meet.chords;
      const arc = (x: string, y: string) => [ccw(x, y), ccw(y, x)];
      const sums: Form[] = [];
      for (const f of arc(a, b)) for (const g of arc(c, d)) sums.push(scale(add(f, g), 0.5));
      for (const f of arc(b, c)) for (const g of arc(d, a)) sums.push(scale(add(f, g), 0.5));
      push(meet.id, a, b, "angle between two chords", sums);
      push(meet.id, b, c, "angle between two chords", sums);
    }
    if (cands.length < 5) continue;

    // Facts every learner may use: the arcs make 360°; a diameter cuts off 180°.
    const facts: number[][] = [[...Array(k).fill(1), 360]];
    if (diameter) { const f = ccw(diameter[0], diameter[1]); facts.push([...f.arcs, 180]); }
    const row = (f: Form) => f.arcs;
    const deducible = (f: Form, givens: Candidate[]) => {
      const base = [...facts.map((x) => x.slice(0, k)), ...givens.map((g) => row(g.form))];
      return rank([...base, row(f)]) === rank(base);
    };
    // Givens: one or two angles of the "headline" kinds.
    const pool = shuffle(r, cands.filter((c) => c.kind !== "isosceles triangle of radii" || r() < 0.3));
    const nGiven = r() < 0.55 ? 2 : 1;
    const given: Candidate[] = [];
    for (const c of pool) {
      if (given.length >= nGiven) break;
      if (given.some((g) => Math.abs(g.value - c.value) < 1 || g.name === c.name)) continue;
      // A second given must add information.
      if (given.length && deducible(c.form, given)) continue;
      given.push(c);
    }
    if (given.length < nGiven) continue;
    // Finds: three angles that follow from the givens, of different kinds where possible, not trivially equal to a given.
    const finds: Candidate[] = [];
    const seenKinds = new Set<string>();
    for (const c of shuffle(r, cands)) {
      if (finds.length >= 3) break;
      if (given.some((g) => g.name === c.name || (g.at === c.at && new Set([...g.arms, ...c.arms]).size === 2))) continue;
      if (finds.some((f) => f.at === c.at && new Set([...f.arms, ...c.arms]).size === 2)) continue;
      if (!deducible(c.form, given)) continue;
      if (seenKinds.has(c.kind) && finds.length < 2 && cands.some((x) => !seenKinds.has(x.kind) && deducible(x.form, given) && !finds.includes(x))) continue;
      finds.push(c); seenKinds.add(c.kind);
    }
    if (finds.length < 3) continue;
    if (finds.every((f) => given.some((g) => g.value === f.value))) continue;

    // The crossing point of two chords is drawn only when an angle there is used.
    if (meet && ![...given, ...finds].some((c) => c.at === meet!.id)) meet = null;
    // Likewise the tangent: drawn only when an angle uses it.
    const tangentUsed = tNames && [...given, ...finds].some((c) => tNames.includes(c.arms[0]) || tNames.includes(c.arms[1]));
    // The figure: points, the lines the angles need, givens marked, finds listed.
    const lines = new Set<string>();
    const seg = (a: string, b: string) => { if (a !== b) lines.add([a, b].sort().join("|")); };
    for (const c of [...given, ...finds]) {
      if (meet && c.at === meet.id) continue;
      if (tNames && tNames.includes(c.arms[0])) { seg(c.at, c.arms[1]); continue; }
      seg(c.at, c.arms[0]); seg(c.at, c.arms[1]);
    }
    if (meet) { seg(...meet.chords[0]); seg(...meet.chords[1]); }
    if (k >= 4 && r() < 0.4) { const s = order.map((p) => p.id); s.forEach((p, i) => seg(p, s[(i + 1) % k])); }
    if (tan && tNames && tangentUsed) seg(tNames[0], tNames[1]);
    // The diameter is drawn whole, so no separate line along it (a radius on it, or the chord itself).
    if (diameter) for (const l of [...lines]) { const [a, b] = l.split("|"); if ((diameter.includes(a) || a === "O") && (diameter.includes(b) || b === "O")) lines.delete(l); }
    // Only points that a line, an angle or the diameter uses.
    const used = new Set<string>([...(diameter ?? []), ...[...lines].flatMap((l) => l.split("|")), ...given.flatMap((g) => [g.at, ...g.arms]), ...finds.flatMap((f) => [f.at, ...f.arms])]);
    const points: Record<string, unknown>[] = ids.filter((id) => used.has(id)).map((id) => { const a = at[ids.indexOf(id)]; return { id, at: a > 180 ? a - 360 : a }; });
    if (tan && tNames && tangentUsed) {
      const d0 = Math.hypot(pos[tNames[0]].x - pos[tan].x, pos[tNames[0]].y - pos[tan].y), d1 = Math.hypot(pos[tNames[1]].x - pos[tan].x, pos[tNames[1]].y - pos[tan].y);
      points.push({ id: tNames[0], along: `tangent:${tan}`, distance: -Math.round(d0 * 100) / 100 }, { id: tNames[1], along: `tangent:${tan}`, distance: Math.round(d1 * 100) / 100 });
    }
    if (meet) points.push({ id: meet.id, meet: meet.chords });
    const figure: Record<string, unknown> = {
      type: "circle", title: "Circle centre O", points,
      lines: [...lines].map((l) => l.split("|")),
      ...(diameter ? { diameters: [diameter] } : {}),
      angles: given.map((g) => ({ at: g.at, arms: g.arms, label: `${g.value}°` })),
      find: finds.map((f) => f.name),
    };
    return { figure, given: given.map((g) => ({ name: g.name, value: g.value })), find: finds.map((f) => ({ name: f.name, value: f.value, kind: f.kind })) };
  }
  throw new Error("circleKit: no figure found");
}

// ───────────────────────────── Constructions ─────────────────────────────

const TRIANGLE_NAMES = ["PQR", "ABC", "XYZ", "KLM", "DEF", "LMN", "RST"];
const CONSTRUCTIBLE = [30, 45, 60, 75, 90, 105, 120];

export function constructionKit(r: Rng): { figure: Record<string, unknown>; answers: Record<string, string>; givens: string } {
  for (let attempt = 0; attempt < 300; attempt++) {
    const name = pick(r, TRIANGLE_NAMES);
    const [P, Q, R] = name.split("");
    const base = int(r, 14, 22) / 2; // 7 to 11 cm, halves allowed
    const sss = r() < 0.3;
    const sides: Record<string, number> = { [P + Q]: base };
    const angles: Record<string, number> = {};
    if (sss) { sides[Q + R] = int(r, 10, 20) / 2; sides[P + R] = int(r, 10, 20) / 2; }
    else { sides[Q + R] = int(r, 10, 20) / 2; angles[P + Q + R] = pick(r, CONSTRUCTIBLE); }
    const kinds = shuffle(r, ["circle", "parallel", "angle-bisector", "perpendicular-bisector"]).slice(0, 3);
    const loci: Record<string, unknown>[] = [];
    const region: Record<string, unknown>[] = [];
    for (const kind of kinds) {
      if (kind === "circle") { const c = pick(r, [P, Q, R]); loci.push({ kind, centre: c, radius: int(r, 6, 14) / 2 }); region.push({ locus: loci.length - 1, keep: pick(r, ["inside", "outside"]) }); }
      if (kind === "parallel") { const s = pick(r, [P + Q, Q + R]); loci.push({ kind, to: s, distance: int(r, 2, 6) / 2 }); region.push({ locus: loci.length - 1, keep: pick(r, ["near", "far"]) }); }
      if (kind === "angle-bisector") { const v = pick(r, [P, Q, R]); const arms = [P, Q, R].filter((x) => x !== v); loci.push({ kind, at: v }); region.push({ locus: loci.length - 1, keep: v + pick(r, arms) }); }
      if (kind === "perpendicular-bisector") { const s = pick(r, [P + Q, Q + R, P + R]); loci.push({ kind, of: s }); region.push({ locus: loci.length - 1, keep: pick(r, s.split("")) }); }
    }
    loci.forEach((l, i) => { l.label = `(${["i", "ii", "iii", "iv"][i]})`; });
    const spec = { triangle: { name, sides, angles }, loci, region, regionLabel: pick(r, ["T", "S", "X", "K", "W"].filter((x) => !name.includes(x))) };
    let layout;
    try { layout = constructionLayout(spec as never); } catch { continue; }
    if (layout.problems.length || !layout.inRegion) continue;
    // The region must be a fair size inside the triangle (not empty, not the whole triangle).
    const pts = Object.values(layout.pos);
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    let inside = 0, inTri = 0;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
      const p = { x: Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * (i + 0.5)) / 40, y: Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * (j + 0.5)) / 40 };
      const [a, b, c] = [layout.pos[P], layout.pos[Q], layout.pos[R]];
      const s1 = Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)), s2 = Math.sign((c.x - b.x) * (p.y - b.y) - (c.y - b.y) * (p.x - b.x)), s3 = Math.sign((a.x - c.x) * (p.y - c.y) - (a.y - c.y) * (p.x - c.x));
      if (!((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0))) continue;
      inTri++;
      if (layout.inRegion(p)) inside++;
    }
    if (!inTri || inside / inTri < 0.06 || inside / inTri > 0.6) continue;
    const givens = sss
      ? `${P}${Q} = ${base} cm, ${Q}${R} = ${sides[Q + R]} cm and ${P}${R} = ${sides[P + R]} cm`
      : `${P}${Q} = ${base} cm, ${Q}${R} = ${sides[Q + R]} cm and angle ${P}${Q}${R} = ${angles[P + Q + R]}°`;
    return { figure: { type: "construction", title: `Triangle ${name} and the loci`, ...spec }, answers: layout.answers, givens };
  }
  throw new Error("constructionKit: no figure found");
}

// ───────────────────────────── Venn word problems ─────────────────────────────

const VENN_CONTEXTS = [
  { who: "learners in a class", sets: [["M", "Mathematics club"], ["S", "Science club"], ["D", "Drama club"]] },
  { who: "pupils at Kalabo market day", sets: [["B", "bought bananas"], ["O", "bought oranges"], ["G", "bought guavas"]] },
  { who: "teachers at a school", sets: [["F", "play football"], ["N", "play netball"], ["V", "play volleyball"]] },
  { who: "farmers in a camp", sets: [["M", "grow maize"], ["C", "grow cassava"], ["G", "grow groundnuts"]] },
  { who: "learners in Form 3", sets: [["E", "speak English at home"], ["L", "speak Lozi at home"], ["N", "speak Nyanja at home"]] },
  { who: "households in a village", sets: [["R", "own a radio"], ["T", "own a television"], ["P", "own a phone"]] },
];

export function vennKit(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, number> } {
  const ctx = pick(r, VENN_CONTEXTS);
  const [[a], [b], [c]] = ctx.sets;
  const reg: Record<string, number> = {};
  for (const k of [a, b, c, a + b, a + c, b + c, a + b + c]) reg[k] = int(r, 1, 14);
  const outside = int(r, 0, 9);
  const tot = (s: string) => Object.entries(reg).filter(([k]) => k.includes(s)).reduce((t, [, v]) => t + v, 0);
  const two = (x: string, y: string) => reg[x + y] ?? reg[y + x];
  const total = Object.values(reg).reduce((t, v) => t + v, 0) + outside;
  const totals: Record<string, number> = { "ξ": total, [a]: tot(a), [b]: tot(b), [c]: tot(c), [a + b]: two(a, b) + reg[a + b + c], [a + c]: two(a, c) + reg[a + b + c], [b + c]: two(b, c) + reg[a + b + c], [a + b + c]: reg[a + b + c] };
  const story = `${total} ${ctx.who}: ${tot(a)} ${ctx.sets[0][1]}, ${tot(b)} ${ctx.sets[1][1]}, ${tot(c)} ${ctx.sets[2][1]}; ${totals[a + b]} both ${a} and ${b}, ${totals[a + c]} both ${a} and ${c}, ${totals[b + c]} both ${b} and ${c}; ${reg[a + b + c]} all three.`;
  return {
    figure: { type: "venn", sets: ctx.sets.map(([id, label]) => ({ id, label })), totals },
    story,
    answers: { [`only ${a}`]: reg[a], [`only ${b}`]: reg[b], [`only ${c}`]: reg[c], "exactly two": reg[a + b] + reg[a + c] + reg[b + c], "none": outside },
  };
}

// ───────────────────────────── Earth geometry ─────────────────────────────

export function globeKit(r: Rng): Record<string, unknown> {
  const ns = pick(r, ["N", "S"]), ns2 = pick(r, ["N", "S"]);
  const lat1 = int(r, 6, 15) * 5;
  let lat2 = int(r, 0, 14) * 5;
  if (lat2 === lat1 && ns2 === ns) lat2 = lat1 - 15;
  const longs = shuffle(r, Array.from({ length: 34 }, (_, i) => (i - 17) * 10 + int(r, -3, 3))).slice(0, 2);
  const L = (v: number) => (v === 0 ? "0°" : `${Math.abs(v)}°${v > 0 ? "E" : "W"}`);
  const lat = (v: number, h: string) => (v === 0 ? "0°" : `${v}°${h}`);
  const [p, q, s] = pick(r, [["A", "B", "C"], ["P", "Q", "R"], ["K", "L", "M"], ["X", "Y", "Z"]]);
  return {
    type: "globe", parallels: [lat(lat1, ns), ...(lat2 ? [lat(lat2, ns2)] : [])], meridians: longs.map(L),
    points: [{ id: p, lat: lat(lat1, ns), long: L(longs[0]) }, { id: q, lat: lat(lat1, ns), long: L(longs[1]) }, { id: s, lat: lat(lat2, ns2), long: L(longs[1]) }],
    find: [[p, q], [q, s]],
  };
}

// ───────────────────────────── Graphs ─────────────────────────────

/** y = (x − a)(x − b)(x − c) with whole-number roots, its table (one blank) and a line to solve with. */
export function cubicKit(r: Rng): Record<string, unknown> {
  for (;;) {
    const roots = shuffle(r, [-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 3).sort((x, y) => x - y);
    if (roots[2] - roots[0] > 6) continue;
    const [a, b, c] = roots;
    const s = pick(r, [1, -1]);
    const c2 = -(a + b + c), c1 = a * b + a * c + b * c, c0 = -a * b * c;
    const term = (k: number, x: string, first: boolean) => {
      if (k === 0) return "";
      const one = Math.abs(k) === 1 && x !== "";
      return `${k < 0 ? " - " : first ? "" : " + "}${one ? x.replace(/^\*/, "") : `${Math.abs(k)}${x}`}`;
    };
    const expr = s === 1 ? `x^3${term(c2, "*x^2", false)}${term(c1, "*x", false)}${term(c0, "", false)}` : `-(x^3${term(c2, "*x^2", false)}${term(c1, "*x", false)}${term(c0, "", false)})`;
    const xs = Array.from({ length: Math.min(8, c - a + 3) }, (_, i) => a - 1 + i);
    const f = (x: number) => s * (x - a) * (x - b) * (x - c);
    const ys = xs.map(f);
    const lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo > 80) continue;
    const blank = xs[int(r, 1, xs.length - 2)];
    const k = int(r, Math.ceil(lo / 2), Math.floor(hi / 2));
    return {
      type: "graph", title: `The graph of y = ${expr.replace(/\*/g, "").replace(/\^3/g, "³").replace(/\^2/g, "²")}`,
      x: { min: xs[0], max: xs[xs.length - 1], label: "x" }, y: { min: Math.floor(lo / 5) * 5 - 5, max: Math.ceil(hi / 5) * 5 + 5, label: "y" },
      functions: [{ expr }, { expr: String(k), dashed: true }], table: { x: xs, blanks: { [String(blank)]: "q" } }, grid: true,
    };
  }
}

/** Three or four inequalities whose region R has whole-number corners well inside the grid. */
export function inequalityKit(r: Rng): { figure: Record<string, unknown>; corners: string } {
  for (;;) {
    const a = int(r, 0, 3), b = int(r, 0, 3), c = int(r, 7, 12);
    const m = pick(r, [1, 2, 0.5]);
    const ineqs = [`x >= ${a}`, `y >= ${b}`, `x + y <= ${c}`];
    if (r() < 0.6) ineqs.push(m === 1 ? "y <= x + 2" : m === 2 ? "y <= 2x" : "2y >= x");
    const parsed = ineqs.map(parseInequality).filter((q) => q !== null);
    const R = feasibleRegion(parsed as never, { x0: -1, x1: 13, y0: -1, y1: 13 });
    if (R.length < 3) continue;
    if (R.some((p) => p.x <= -0.99 || p.x >= 12.99 || p.y <= -0.99 || p.y >= 12.99)) continue;
    if (R.some((p) => Math.abs(p.x - Math.round(p.x)) > 1e-6 || Math.abs(p.y - Math.round(p.y)) > 1e-6)) continue;
    // Every condition must matter: its boundary line passes through a corner of R.
    if (!parsed.every((q) => R.some((p) => Math.abs(q!.a * p.x + q!.b * p.y - q!.c) < 1e-6))) continue;
    let area = 0;
    R.forEach((p, i) => { const q = R[(i + 1) % R.length]; area += p.x * q.y - q.x * p.y; });
    if (Math.abs(area) / 2 < 4) continue;
    return { figure: { type: "graph", x: { min: -1, max: 13, step: 1, label: "x" }, y: { min: -1, max: 13, step: 1, label: "y" }, functions: [], inequalities: ineqs, grid: true }, corners: R.map((p) => `(${p.x}, ${p.y})`).join(", ") };
  }
}

// ───────────────────────────── Trigonometry, bearings, mensuration, transformations, speed-time, statistics ─────────────────────────────
// From the Mathematics papers 2016–2026: Paper 2 Q10 is a triangle of three places (sine and cosine rule,
// area, shortest distance) almost every year; Paper 1 about Q14 is bearings; Q23 is a speed-time graph;
// Paper 2 Q8–9 is a grouped frequency table; transformations and mensuration come every year.

const PLACES = [["K", "Kasama"], ["M", "Mansa"], ["L", "Lukulu"], ["S", "Senanga"], ["N", "Ndola"], ["C", "Choma"], ["P", "Petauke"], ["T", "Kitwe"], ["B", "Mbala"], ["R", "Mongu"], ["Z", "Mazabuka"], ["D", "Kalabo"]];
const SITES = ["villages", "schools", "towns", "farms", "boreholes"];
const deg = (x: number) => (x * 180) / Math.PI;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** A triangle of three places: three sides, or two sides and the angle between them. */
export function trigKit(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, string> } {
  for (;;) {
    const [[a, an], [b, bn], [c, cn]] = shuffle(r, PLACES).slice(0, 3);
    const unit = pick(r, ["km", "km", "m"]), scale = unit === "m" ? 10 : 1;
    const sas = r() < 0.55;
    const ab = int(r, 30, 160) / 10 * scale, ac = int(r, 30, 160) / 10 * scale;
    let A: number, bc: number;
    if (sas) { A = int(r, 35, 140); bc = Math.sqrt(ab * ab + ac * ac - 2 * ab * ac * Math.cos(rad(A))); }
    else { bc = int(r, 30, 160) / 10 * scale; const cosA = (ab * ab + ac * ac - bc * bc) / (2 * ab * ac); if (Math.abs(cosA) >= 0.97) continue; A = deg(Math.acos(cosA)); }
    if (A < 25 || A > 150) continue;
    const B = deg(Math.asin(Math.min(1, (ac * Math.sin(rad(A))) / bc)));
    const area = 0.5 * ab * ac * Math.sin(rad(A)), h = (2 * area) / bc;
    const bcLabel = sas ? undefined : `${bc} ${unit}`;
    const figure = { type: "geometry", title: `Triangle ${a}${b}${c}`, points: [{ id: a, x: 0, y: 0 }, { id: b, from: a, angle: 0, distance: ab }, { id: c, from: a, angle: Math.round(A * 100) / 100, distance: ac }],
      sides: [{ from: a, to: b, label: `${ab} ${unit}` }, { from: a, to: c, label: `${ac} ${unit}` }, { from: b, to: c, ...(bcLabel ? { label: bcLabel } : {}) }],
      ...(sas ? { angles: [{ at: a, arms: [b, c], label: `${Math.round(A)}°` }] } : {}), find: sas ? [`length ${b}${c}`, `area of ${a}${b}${c}`, `angle ${a}${b}${c}`] : [`angle ${b}${a}${c}`, `area of ${a}${b}${c}`] };
    if (sas) (figure.points[2] as Record<string, unknown>).angle = Math.round(A);
    const site = pick(r, SITES);
    const story = sas ? `${site[0].toUpperCase() + site.slice(1)} ${an} (${a}), ${bn} (${b}) and ${cn} (${c}): ${a}${b} = ${ab} ${unit}, ${a}${c} = ${ac} ${unit}, angle ${b}${a}${c} = ${Math.round(A)}°.`
      : `${site[0].toUpperCase() + site.slice(1)} ${an} (${a}), ${bn} (${b}) and ${cn} (${c}): ${a}${b} = ${ab} ${unit}, ${a}${c} = ${ac} ${unit}, ${b}${c} = ${bc} ${unit}.`;
    const Aexact = sas ? Math.round(A) : A, area2 = 0.5 * ab * ac * Math.sin(rad(Aexact)), bc2 = sas ? Math.sqrt(ab * ab + ac * ac - 2 * ab * ac * Math.cos(rad(Aexact))) : bc;
    const answers: Record<string, string> = sas
      ? { [`${b}${c} (cosine rule)`]: `${r1(bc2)} ${unit}`, [`area of triangle ${a}${b}${c} (½ab sin C)`]: `${r1(area2)} ${unit}²`, [`angle ${a}${b}${c} (sine rule)`]: `${r1(deg(Math.asin(Math.min(1, (ac * Math.sin(rad(Aexact))) / bc2))))}°`, [`shortest distance from ${a} to ${b}${c}`]: `${r1((2 * area2) / bc2)} ${unit}` }
      : { [`angle ${b}${a}${c} (cosine rule)`]: `${r1(A)}°`, [`area of triangle ${a}${b}${c}`]: `${r1(area)} ${unit}²`, [`shortest distance from ${a} to ${b}${c}`]: `${r1(h)} ${unit}` };
    void B;
    return { figure, story, answers };
  }
}

/** A journey on two bearings (or two places from a third), ECZ Paper 1 style. */
export function bearingKit(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, string> } {
  for (;;) {
    const [[a], [b], [c]] = shuffle(r, PLACES).slice(0, 3);
    const b1 = int(r, 10, 170), b2 = (b1 + int(r, 70, 150) * pick(r, [1, -1]) + 360) % 360;
    const d1 = int(r, 20, 90), d2 = int(r, 20, 90);
    const P: Record<string, Pt> = { [a]: { x: 0, y: 0 } };
    P[b] = { x: d1 * Math.sin(rad(b1)), y: d1 * Math.cos(rad(b1)) };
    P[c] = { x: P[b].x + d2 * Math.sin(rad(b2)), y: P[b].y + d2 * Math.cos(rad(b2)) };
    const brg = (f: Pt, t: Pt) => ((Math.round(deg(Math.atan2(t.x - f.x, t.y - f.y))) % 360) + 360) % 360;
    const fig = (v: number) => `${String(v).padStart(3, "0")}°`;
    const angB = Math.round(Math.abs(((brg(P[b], P[a]) - brg(P[b], P[c]) + 540) % 360) - 180));
    if (angB < 30 || angB > 150) continue;
    const ac = Math.hypot(P[c].x - P[a].x, P[c].y - P[a].y);
    return {
      figure: { type: "geometry", title: "Journey", points: [{ id: a, x: 0, y: 0 }, { id: b, from: a, bearing: b1, distance: d1 }, { id: c, from: b, bearing: b2, distance: d2 }],
        sides: [{ from: a, to: b, label: `${d1} km` }, { from: b, to: c, label: `${d2} km` }, { from: a, to: c, dashed: true }], north: [a, b],
        angles: [{ at: a, arms: ["north", b], label: `${b1}°` }], find: [`bearing of ${a} from ${b}`, `angle ${a}${b}${c}`, `bearing of ${c} from ${a}`, `length ${a}${c}`] },
      story: `A boat sails ${d1} km from ${a} to ${b} on a bearing of ${fig(b1)}, then ${d2} km from ${b} to ${c} on a bearing of ${fig(b2)}.`,
      answers: { [`bearing of ${a} from ${b}`]: fig((b1 + 180) % 360), [`angle ${a}${b}${c}`]: `${angB}°`, [`distance ${a}${c} (cosine rule)`]: `${r1(ac)} km`, [`bearing of ${c} from ${a}`]: fig(brg(P[a], P[c])), [`bearing of ${a} from ${c}`]: fig(brg(P[c], P[a])) },
    };
  }
}

/** A solid with whole-number measurements and the value of π to use. */
export function solidKit(r: Rng): Record<string, unknown> {
  const shape = pick(r, ["cone", "cylinder", "frustum", "pyramid", "hemisphere", "prism", "sphere"] as const);
  const seven = r() < 0.4, pi = seven ? "22/7" : 3.142;
  const rad7 = () => (seven ? 7 * int(r, 1, 3) : int(r, 3, 15));
  if (shape === "cone") { const rr = rad7(), h = int(r, 8, 30); return { type: "solid", shape, dims: { radius: rr, height: h }, labels: { radius: `${rr} cm`, height: `${h} cm` }, pi: seven ? 22 / 7 : 3.142 }; }
  if (shape === "cylinder") { const rr = rad7(), h = int(r, 5, 30); return { type: "solid", shape, dims: { radius: rr, height: h }, labels: { diameter: `${2 * rr} cm`, height: `${h} cm` }, pi: seven ? 22 / 7 : 3.142 }; }
  if (shape === "frustum") { const rr = rad7() + 6, tr = Math.max(2, Math.floor(rr / int(r, 2, 4))), h = int(r, 8, 24); return { type: "solid", shape, dims: { radius: rr, topRadius: tr, height: h }, labels: { diameter: `${2 * rr} cm`, topDiameter: `${2 * tr} cm`, height: `${h} cm` }, pi: seven ? 22 / 7 : 3.142 }; }
  if (shape === "pyramid") { const l = int(r, 4, 14), w = pick(r, [l, int(r, 4, 14)]), h = int(r, 6, 20); return { type: "solid", shape, dims: { length: l, width: w, height: h }, labels: { length: `${l} cm`, width: `${w} cm`, height: `${h} cm` } }; }
  if (shape === "prism") { const b = int(r, 4, 12), th = int(r, 3, 10), l = int(r, 8, 25); return { type: "solid", shape, dims: { base: b, triangleHeight: th, length: l }, labels: { base: `${b} cm`, triangleHeight: `${th} cm`, length: `${l} cm` } }; }
  const rr = rad7();
  void pi;
  return { type: "solid", shape, dims: { radius: rr }, labels: { radius: `${rr} cm` }, pi: seven ? 22 / 7 : 3.142 };
}

/** A shape and its image under one transformation, to describe fully (with the matrix where there is one). */
export function transformKit(r: Rng): { figure: Record<string, unknown>; answer: string } {
  for (;;) {
    const n = pick(r, [3, 3, 4]);
    const names = n === 3 ? pick(r, ["ABC", "PQR", "LMN", "XYZ"]) : pick(r, ["ABCD", "PQRS", "KLMN"]);
    const ox = int(r, 1, 4), oy = int(r, 1, 4);
    const verts: [number, number][] = n === 3 ? [[ox, oy], [ox + int(r, 2, 3), oy], [ox + int(r, 0, 2), oy + int(r, 2, 3)]] : [[ox, oy], [ox + int(r, 2, 3), oy], [ox + int(r, 2, 4), oy + int(r, 2, 3)], [ox, oy + int(r, 1, 3)]];
    const t: Transform = pick(r, [
      { type: "reflect", line: pick(r, ["y = x", "y = -x", "x = 0", "y = 0", `x = ${int(r, -2, 1)}`, `y = ${int(r, -2, 1)}`]) },
      { type: "rotate", angle: pick(r, [90, -90, 180]), centre: pick(r, [[0, 0], [int(r, -2, 2), int(r, -2, 2)]]) as [number, number] },
      { type: "enlarge", factor: pick(r, [2, -1, -2, 3]), centre: [int(r, -1, 2), int(r, -1, 2)] as [number, number] },
      { type: "translate", vector: [int(r, -7, -2), int(r, -7, 3)] as [number, number] },
      { type: "shear", factor: pick(r, [1, 2, -1]), invariant: pick(r, ["x-axis", "y-axis"] as const) },
      { type: "stretch", factor: pick(r, [2, 3, -2]), invariant: pick(r, ["x-axis", "y-axis"] as const) },
    ] as Transform[]);
    const img = verts.map(([x, y]) => applyTransform(t, { x, y }));
    if (img.some((p) => Math.abs(p.x) > 9 || Math.abs(p.y) > 9 || Math.abs(p.x - Math.round(p.x)) > 1e-9 || Math.abs(p.y - Math.round(p.y)) > 1e-9)) continue;
    // The shape and its image must stand apart on the grid (no overlap), as ECZ draws them.
    const box = (ps: { x: number; y: number }[]) => ({ x0: Math.min(...ps.map((p) => p.x)), x1: Math.max(...ps.map((p) => p.x)), y0: Math.min(...ps.map((p) => p.y)), y1: Math.max(...ps.map((p) => p.y)) });
    const A = box(verts.map(([x, y]) => ({ x, y }))), B = box(img);
    if (!(A.x1 < B.x0 || B.x1 < A.x0 || A.y1 < B.y0 || B.y1 < A.y0)) continue;
    const answer = describeTransformation(verts.map(([x, y]) => ({ x, y })), img);
    if (!answer) continue;
    const imgName = names.split("").map((ch) => `${ch}1`).join("");
    return {
      figure: { type: "plane", x: { min: -9, max: 9 }, y: { min: -9, max: 9 }, grid: "paper", shapes: [{ name: names, vertices: verts }, { name: imgName, vertices: img.map((p) => [Math.round(p.x), Math.round(p.y)]) }], describe: [[names, imgName]] },
      answer,
    };
  }
}

/** A speed-time graph in straight pieces: speed up, steady, (sometimes change again), slow to rest. */
export function speedTimeKit(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, string> } {
  const v = pick(r, [10, 12, 15, 16, 18, 20, 24, 25, 30]), t1 = pick(r, [2, 4, 5, 6, 8, 10]), t2 = t1 + pick(r, [10, 15, 20, 30, 40]), t3 = t2 + pick(r, [4, 5, 6, 8, 10, 12]);
  const a = v / t1, d = v / (t3 - t2), dist = 0.5 * t1 * v + (t2 - t1) * v + 0.5 * (t3 - t2) * v;
  const f = (x: number) => Number.isInteger(x) ? String(x) : String(Math.round(x * 1000) / 1000);
  return {
    figure: { type: "graph", title: "Speed-time graph", x: { min: 0, max: t3 + 2, label: "Time (s)" }, y: { min: 0, max: v + 5, label: "Speed (m/s)" },
      functions: [{ expr: `${f(a)}*x`, from: 0, to: t1 }, { expr: String(v), from: t1, to: t2 }, { expr: `${f(v)} - ${f(d)}*(x - ${t2})`, from: t2, to: t3 }], grid: true },
    story: `A car starts from rest and reaches ${v} m/s in ${t1} s, travels at ${v} m/s until t = ${t2} s, then slows uniformly to rest at t = ${t3} s.`,
    answers: { "acceleration in the first part": `${f(a)} m/s²`, "retardation in the last part": `${f(d)} m/s²`, "total distance (area under the graph)": `${f(dist)} m`, "average speed": `${f(Math.round((dist / t3) * 100) / 100)} m/s` },
  };
}

/** A grouped frequency table with its exact statistics (the ogive answers by interpolation, as ECZ marks them). */
export function statsKit(r: Rng): { table: string; answers: Record<string, string> } {
  const what = pick(r, [["Masses of potatoes", "g", 100, 50], ["Marks of learners", "marks", 0, 10], ["Heights of seedlings", "cm", 10, 5], ["Times taken to walk to school", "minutes", 0, 5], ["Lengths of fish", "cm", 10, 4]] as const);
  const [title, unit, start, w] = what;
  const k = int(r, 6, 8), peak = int(r, 2, k - 3);
  const f = Array.from({ length: k }, (_, i) => Math.max(1, Math.round((14 - Math.abs(i - peak) * 4.2) * (0.7 + r() * 0.6))));
  const n = f.reduce((s, x) => s + x, 0);
  const lo = (i: number) => start + i * w, mid = (i: number) => lo(i) + w / 2;
  const mean = f.reduce((s, x, i) => s + x * mid(i), 0) / n;
  const sd = Math.sqrt(f.reduce((s, x, i) => s + x * mid(i) ** 2, 0) / n - mean ** 2);
  const cum = f.map((_, i) => f.slice(0, i + 1).reduce((s, x) => s + x, 0));
  const at = (p: number) => { const target = p * n; const i = cum.findIndex((c) => c >= target); const before = i ? cum[i - 1] : 0; return lo(i) + ((target - before) / f[i]) * w; };
  const rows = f.map((x, i) => `| ${lo(i)} < x ≤ ${lo(i) + w} | ${x} |`).join("\n");
  return {
    table: `${title} (${unit}), ${n} in all:\n| ${unit} | Frequency |\n|---|---|\n${rows}`,
    answers: { "mean (from mid-points)": `${r1(mean)} ${unit}`, "standard deviation": `${Math.round(sd * 100) / 100} ${unit}`, "cumulative frequencies": cum.join(", "), "median (from the ogive)": `${r1(at(0.5))} ${unit}`, "lower quartile": `${r1(at(0.25))} ${unit}`, "upper quartile": `${r1(at(0.75))} ${unit}`, "interquartile range": `${r1(at(0.75) - at(0.25))} ${unit}` },
  };
}

// ───────────────────────────── Geography ─────────────────────────────

const MONTHS = 12;
const CLIMATES = [
  { type: "tropical continental (savanna), southern hemisphere", rain: [210, 180, 130, 40, 5, 0, 0, 0, 3, 25, 95, 200], temp: [23.5, 23.4, 23, 22, 19.5, 17, 17, 19.5, 23, 25.5, 25, 23.8] },
  { type: "equatorial", rain: [200, 210, 240, 250, 190, 150, 130, 140, 170, 210, 230, 220], temp: [26.5, 27, 27, 26.8, 26.5, 26, 25.6, 25.8, 26.2, 26.5, 26.4, 26.3] },
  { type: "hot desert", rain: [5, 3, 2, 1, 0, 0, 0, 1, 2, 4, 6, 7], temp: [16, 18, 22, 27, 31, 34, 35, 34, 31, 26, 21, 17] },
  { type: "Mediterranean, southern hemisphere", rain: [12, 15, 18, 48, 80, 95, 90, 75, 45, 30, 18, 12], temp: [22, 22.5, 21, 18.5, 16, 13.5, 13, 13.5, 15, 17, 19, 21] },
  { type: "tropical monsoon, northern hemisphere", rain: [10, 15, 20, 60, 180, 420, 520, 480, 300, 120, 30, 10], temp: [24, 25.5, 28, 30, 30.5, 28.5, 27.5, 27.5, 27.8, 27.6, 26, 24.5] },
  { type: "temperate maritime, northern hemisphere", rain: [80, 60, 60, 55, 55, 50, 60, 65, 70, 85, 90, 90], temp: [4, 4.5, 6.5, 9, 12, 15, 17, 16.8, 14.5, 11, 7, 5] },
];


// ─────────────────────────── Vectors ───────────────────────────
// Paper 2, Q6 most years: OA = a, OB = b, a point dividing a side in a ratio, a point
// on a side produced, a midpoint, or two lines meeting (OX = h·…, find h and k).
// Every point is built from exact fractions of a and b, then drawn with whole-number
// coordinates so the checker reads the same fractions back from the figure.

type V2 = [number, number];
const vAdd = (p: V2, q: V2): V2 => [p[0] + q[0], p[1] + q[1]];
const vSub = (p: V2, q: V2): V2 => [p[0] - q[0], p[1] - q[1]];
const vMul = (k: number, p: V2): V2 => [k * p[0], k * p[1]];
const vText = (p: V2, la: string, lb: string) => vectorText(toFrac(p[0])!, toFrac(p[1])!, la, lb);
const fracText = (v: number) => { const f = toFrac(v)!; return f[1] === 1 ? `${f[0]}` : `${f[0]}/${f[1]}`; };
const ratioPair = (r: Rng) => pick(r, [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4], [3, 4], [2, 5]] as const);

export function vectorKit(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, string> } {
  // Examiner-friendly only: every fraction in the answers has a denominator of 12 or less.
  for (let tries = 0; ; tries++) { const k = vectorKitOnce(r); if (k || tries > 50) return k ?? vectorKitOnce(() => 0)!; }
}
const friendly = (v: number) => { const f = toFrac(v); return !!f && f[1] <= 12; };

function vectorKitOnce(r: Rng): { figure: Record<string, unknown>; story: string; answers: Record<string, string> } | null {
  const [la, lb] = pick(r, [["a", "b"], ["a", "b"], ["a", "b"], ["p", "q"], ["x", "y"]] as const);
  const L = shuffle(r, "ABCDEFGHKLMNPQRSTUVWXY".split("").filter((c) => c !== la.toUpperCase() && c !== lb.toUpperCase())).slice(0, 6);
  const ka = pick(r, [1, 1, 1, 2, 3]), kb = pick(r, [1, 1, 1, 2, 3]);
  const lab = (k: number, l: string) => `${k === 1 ? "" : k}${l}`;
  const pts: Record<string, V2> = { O: [0, 0] }; // every point as (coefficient of a, coefficient of b) from O
  const sides: { from: string; to: string; label?: string; dashed?: boolean; arrow?: boolean }[] = [];
  const find: string[] = [], answers: Record<string, string> = {};
  let story = "";
  const ask = (x: string, y: string) => { find.push(`vector ${x}${y}`); answers[`${x}${y}`] = vText(vSub(pts[y], pts[x]), la, lb); };
  const kind = pick(r, ["triangle", "triangle", "parallelogram", "meet"] as const);
  if (kind === "triangle") {
    const [A, B, C, D] = L;
    pts[A] = [ka, 0]; pts[B] = [0, kb];
    const [m, n] = ratioPair(r);
    pts[C] = vAdd(pts[A], vMul(m / (m + n), vSub(pts[B], pts[A])));
    const k = pick(r, [2, 3, 4]), onB = r() < 0.6;
    pts[D] = onB ? vMul(k, pts[B]) : vMul(k, pts[A]);
    const end = onB ? B : A;
    sides.push({ from: "O", to: A, label: lab(ka, la), arrow: true }, { from: "O", to: B, label: lab(kb, lb), arrow: true }, { from: A, to: B }, { from: end, to: D }, { from: C, to: D, dashed: true });
    story = `In the diagram, O${A} = ${lab(ka, la)} and O${B} = ${lab(kb, lb)}. ${C} lies on ${A}${B} such that ${A}${C} : ${C}${B} = ${m} : ${n}, and ${end} lies on O${D} such that O${end} : O${D} = 1 : ${k}.`;
    ask(A, B); ask(A, C); ask("O", C); ask(C, D);
    if (r() < 0.5) { const M = L[4]; pts[M] = vMul(0.5, pts[C]); sides.push({ from: "O", to: C, dashed: true }, { from: A, to: M, dashed: true }); story += ` ${M} is the midpoint of O${C}.`; ask(A, M); }
  } else if (kind === "parallelogram") {
    const [A, B, C, D, E] = L;
    pts[A] = [ka, 0]; pts[C] = [0, kb]; pts[B] = vAdd(pts[A], pts[C]); pts[D] = vMul(0.5, pts[B]);
    const [m, n] = r() < 0.5 ? [1, 1] : ratioPair(r);
    pts[E] = vAdd(pts[C], vMul(m / (m + n), vSub(pts[D], pts[C])));
    const viaAB = r() < 0.4; // ECZ sometimes gives OA and AB instead of OA and OC
    sides.push({ from: "O", to: A, label: lab(ka, la), arrow: true }, viaAB ? { from: A, to: B, label: lab(kb, lb), arrow: true } : { from: A, to: B },
      viaAB ? { from: "O", to: C } : { from: "O", to: C, label: lab(kb, lb), arrow: true }, { from: C, to: B }, { from: "O", to: B, dashed: true }, { from: A, to: C, dashed: true }, { from: "O", to: E, dashed: true }, { from: B, to: E, dashed: true });
    story = `O${A}${B}${C} is a parallelogram with O${A} = ${lab(ka, la)} and ${viaAB ? `${A}${B}` : `O${C}`} = ${lab(kb, lb)}. The diagonals O${B} and ${A}${C} meet at ${D}. ${E} lies on ${C}${D}${m === n ? ` and is the midpoint of ${C}${D}` : ` such that ${C}${E} : ${E}${D} = ${m} : ${n}`}.`;
    ask("O", B); ask(A, C); ask("O", D); ask("O", E); ask(B, E);
  } else {
    const [A, B, P, Q, X] = L;
    pts[A] = [ka, 0]; pts[B] = [0, kb];
    const [m, n] = ratioPair(r), [u, w] = ratioPair(r);
    pts[P] = vMul(m / (m + n), pts[A]); pts[Q] = vMul(u / (u + w), pts[B]);
    // A + h(Q − A) = B + k(P − B): solve the a- and b-parts.
    const al = ka, be = kb, p = pts[P][0], q = pts[Q][1];
    const h = (al - p) / (al - (p * q) / be), k = 1 - (h * q) / be;
    if (!friendly(h) || !friendly(k) || !friendly(h * q) || !friendly((1 - h) * al)) return null;
    pts[X] = vAdd(pts[A], vMul(h, vSub(pts[Q], pts[A])));
    sides.push({ from: "O", to: A, label: lab(ka, la), arrow: true }, { from: "O", to: B, label: lab(kb, lb), arrow: true }, { from: A, to: B }, { from: A, to: Q }, { from: B, to: P });
    story = `O${A} = ${lab(ka, la)} and O${B} = ${lab(kb, lb)}. ${P} lies on O${A} with O${P} : ${P}${A} = ${m} : ${n}, and ${Q} lies on O${B} with O${Q} : ${Q}${B} = ${u} : ${w}. ${A}${Q} and ${B}${P} meet at ${X}, where ${A}${X} = h${A}${Q} and ${B}${X} = k${B}${P}.`;
    ask(A, Q); ask(B, P); ask("O", X);
    answers[`O${X} in terms of h`] = `O${A} + h${A}${Q} = ${vText(pts[A], la, lb)} + h(${answers[`${A}${Q}`]})`;
    answers[`O${X} in terms of k`] = `O${B} + k${B}${P} = ${vText(pts[B], la, lb)} + k(${answers[`${B}${P}`]})`;
    answers["h (equate the parts)"] = fracText(h); answers["k"] = fracText(k);
  }
  // Whole-number coordinates: a and b are integer vectors scaled by every denominator used.
  let den = 1;
  for (const v of Object.values(pts)) for (const c of v) { const f = toFrac(c)!; den = (den * f[1]) / gcdInt(den, f[1]); }
  const a0: V2 = [int(r, 4, 6), int(r, -1, 1)], b0: V2 = [int(r, -2, 3), int(r, 4, 6)];
  const unit = Math.max(1, Math.round(12 / den)) * den;
  const points = Object.entries(pts).map(([id, [x, y]]) => ({ id, x: Math.round(unit * (x * a0[0] + y * b0[0])), y: Math.round(unit * (x * a0[1] + y * b0[1])) }));
  return { figure: { type: "geometry", title: "Vectors", points, sides, find }, story, answers };
}
const gcdInt = (x: number, y: number): number => (y ? gcdInt(y, x % y) : Math.abs(x));

export function climateKit(r: Rng): { figure: Record<string, unknown>; type: string; answers: Record<string, string> } {
  const c = pick(r, CLIMATES);
  const rain = c.rain.map((v) => Math.max(0, Math.round(v * (0.8 + r() * 0.4))));
  const temp = c.temp.map((v) => Math.round((v + (r() - 0.5) * 1.6) * 10) / 10);
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const total = rain.reduce((t, v) => t + v, 0);
  const wet = rain.indexOf(Math.max(...rain));
  const range = Math.round((Math.max(...temp) - Math.min(...temp)) * 10) / 10;
  return {
    figure: { type: "climate", station: `Station ${pick(r, ["P", "Q", "R", "X", "Y", "Z", "K"])}`, rainfall: rain, temperature: temp },
    type: c.type,
    answers: { "total annual rainfall": `${total} mm`, "wettest month": names[wet], "annual temperature range": `${range} °C`, "months": String(MONTHS) },
  };
}

export function populationKit(r: Rng): { figure: Record<string, unknown>; shape: string } {
  const shape = pick(r, ["expanding (wide base: high birth rate, high death rate)", "slowly expanding", "stationary", "contracting (narrow base: low birth rate, ageing population)"]);
  const groups = ["0-14", "15-29", "30-44", "45-59", "60-74", "75+"];
  const base = shape.startsWith("expanding") ? [21, 15, 8, 4, 1.6, 0.4] : shape.startsWith("slowly") ? [15, 13, 10, 7, 3.5, 1.5] : shape.startsWith("stationary") ? [10, 10, 10, 9, 7, 4] : [7, 8.5, 10, 11, 8.5, 5];
  const jitter = (v: number) => Math.round(v * (0.9 + r() * 0.2) * 10) / 10;
  return { figure: { type: "population", place: `Country ${pick(r, ["A", "B", "P", "Q", "X", "Y"])}`, year: int(r, 2015, 2025), groups, male: base.map(jitter), female: base.map(jitter) }, shape };
}

/** Zambian towns by province, the lakes and rivers the map data knows. */
const TOWNS: Record<string, string[]> = {
  Western: ["Mongu", "Kalabo", "Senanga", "Kaoma", "Sesheke", "Lukulu"],
  Southern: ["Livingstone", "Choma", "Mazabuka", "Monze", "Kalomo", "Siavonga"],
  Lusaka: ["Lusaka", "Chongwe", "Kafue", "Luangwa"],
  Central: ["Kabwe", "Kapiri Mposhi", "Mkushi", "Serenje", "Mumbwa"],
  Copperbelt: ["Ndola", "Kitwe", "Chingola", "Mufulira", "Luanshya", "Chililabombwe"],
  "North-Western": ["Solwezi", "Mwinilunga", "Kasempa", "Zambezi", "Kabompo"],
  Northern: ["Kasama", "Mbala", "Mpulungu", "Luwingu", "Kaputa"],
  Muchinga: ["Chinsali", "Mpika", "Nakonde", "Isoka"],
  Luapula: ["Mansa", "Nchelenge", "Kawambwa", "Samfya"],
  Eastern: ["Chipata", "Petauke", "Katete", "Lundazi", "Nyimba"],
};
const LAKES = ["Lake Kariba", "Lake Tanganyika", "Lake Bangweulu", "Lake Mweru"];
const RIVERS = ["Zambezi", "Kafue", "Luangwa", "Chambeshi", "Luapula", "Kabompo"];

export function mapKit(r: Rng): Record<string, unknown> {
  const provinces = shuffle(r, Object.keys(TOWNS)).slice(0, int(r, 3, 5));
  const start = pick(r, ["A", "P", "K", "T", "W"]);
  const letter = (i: number) => String.fromCharCode(start.charCodeAt(0) + i);
  const features: Record<string, unknown>[] = provinces.map((p, i) => ({ kind: "place", name: pick(r, TOWNS[p]), label: letter(i) }));
  let n = features.length;
  if (r() < 0.7) features.push({ kind: "lake", name: pick(r, LAKES), label: letter(n++) });
  for (const river of shuffle(r, RIVERS).slice(0, int(r, 1, 2))) features.push({ kind: "river", name: river, ...(r() < 0.4 ? { label: letter(n++) } : { text: river }) });
  if (r() < 0.35) features.push({ kind: "province", name: pick(r, Object.keys(TOWNS)), shade: pick(r, ["hatch", "dots"]) });
  return { type: "map", title: "Sketch map of Zambia", region: "Zambia", layers: { provinces: r() < 0.7, rivers: "major", lakes: "major", ...(r() < 0.3 ? { agroRegions: true } : {}) }, features };
}

// ───────────────────────────── The block for the prompt ─────────────────────────────

/** The syllabus topics each of the kits below is on. */
const KIT_TOPICS: [string, RegExp][] = [
  ["CIRCLE", /circle|\bangles?\b/i], ["CONSTRUCTION", /construct|loc(us|i)/i], ["VENN", /\bsets?\b|venn/i], ["EARTH", /earth geometry|latitude|longitude/i], ["CUBIC", /functions?|graphs?|polynomial|calculus|cubic/i],
  ["INEQUALITIES", /inequalit|linear programming/i], ["TRIGONOMETRY", /trigonom/i], ["BEARINGS", /bearing|trigonom|scale drawing/i], ["MENSURATION", /mensuration|volume|area|solid/i], ["TRANSFORMATION", /transformation|reflection|rotation|symmetry/i],
  ["SPEED-TIME", /travel graph|speed|kinematic|velocity|calculus/i], ["VECTORS", /vector/i], ["STATISTICS", /statistic|data handling|frequency/i],
  ["TOPOGRAPHICAL", /map|topograph|survey|practical geography/i], ["MAP KIT", /zambia|\bmaps?\b|transport|tourism|drainage|lake|fishing|mining|settlement|agricultur/i], ["CLIMATE", /climate|weather|rainfall/i], ["POPULATION", /population/i],
];

const fence = (o: unknown) => `\`\`\`figure\n${json(o)}\n\`\`\``;

/**
 * Fresh figure kits for one paper, as prompt text, and replacement examples for
 * figures.ts. `family` is figures.ts's subject family.
 */
export function freshFigures(family: string, r: Rng = Math.random, paper: { subject?: string; mode?: string; topics?: string; syllabus?: string } = {}): { kits: string; examples: Record<string, string> } {
  const examples: Record<string, string> = {};
  const all: { topics: RegExp; text: string }[] = [];
  // Which topics each kit below belongs to, by the first words of its name.
  const parts = { push: (text: string) => { all.push({ topics: KIT_TOPICS.find(([name]) => text.startsWith(name))?.[1] ?? /./, text }); } };
  if (family === "maths") {
    const circles = [circleKit(r), circleKit(r), circleKit(r)];
    examples.circle = json(circles[0].figure);
    circles.forEach((c, i) => parts.push(`CIRCLE KIT ${i + 1}: ${fence(c.figure)}\nGiven (mark them and state them in the question): ${c.given.map((g) => `angle ${g.name} = ${g.value}°`).join(", ")}.\nCan be found from these: ${c.find.map((f) => `angle ${f.name} = ${f.value}° (${f.kind})`).join("; ")}.`));
    const con = constructionKit(r);
    examples.construction = json(con.figure);
    parts.push(`CONSTRUCTION KIT (the question has no figure; this goes in the Marking Key): construct triangle with ${con.givens}; loci as listed. ${fence(con.figure)}\nMeasured for the key: ${Object.entries(con.answers).map(([k, v]) => `${k} = ${v}`).join(", ")}.`);
    const v = vennKit(r);
    parts.push(`VENN KIT: ${v.story} ${fence(v.figure)}\nAnswers: ${Object.entries(v.answers).map(([k, x]) => `${k} = ${x}`).join(", ")}.`);
    const g = globeKit(r);
    examples.globe = json(g);
    parts.push(`EARTH GEOMETRY KIT: ${fence(g)}`);
    const cubic = cubicKit(r);
    parts.push(`CUBIC GRAPH KIT: ${fence(cubic)}`);
    const ineq = inequalityKit(r);
    examples.inequalities = json(ineq.figure);
    parts.push(`INEQUALITIES KIT (region R has corners ${ineq.corners}): ${fence(ineq.figure)}`);
    const tri = trigKit(r);
    examples.geometry2 = json(tri.figure);
    parts.push(`TRIGONOMETRY KIT: ${tri.story} ${fence(tri.figure)}\nAnswers: ${Object.entries(tri.answers).map(([k, x]) => `${k} = ${x}`).join("; ")}.`);
    const brg = bearingKit(r);
    examples.geometry1 = json(brg.figure);
    parts.push(`BEARINGS KIT: ${brg.story} ${fence(brg.figure)}\nAnswers: ${Object.entries(brg.answers).map(([k, x]) => `${k} = ${x}`).join("; ")}.`);
    const sol = solidKit(r);
    examples.solid = json(sol);
    parts.push(`MENSURATION KIT (state the value of π in the question): ${fence(sol)}`);
    const tr = transformKit(r);
    examples.plane1 = json(tr.figure);
    parts.push(`TRANSFORMATION KIT: ${fence(tr.figure)}\nAnswer: ${tr.answer}.`);
    const st = speedTimeKit(r);
    parts.push(`SPEED-TIME KIT: ${st.story} ${fence(st.figure)}\nAnswers: ${Object.entries(st.answers).map(([k, x]) => `${k} = ${x}`).join("; ")}.`);
    const stats = statsKit(r);
    const vec = vectorKit(r);
    parts.push(`VECTORS KIT (state the ratios in the question exactly as given; the key gives each vector in this form): ${vec.story} ${fence(vec.figure)}\nAnswers: ${Object.entries(vec.answers).map(([k, x]) => `${k} = ${x}`).join("; ")}.`);
    parts.push(`STATISTICS KIT (give the table in the question as a Markdown table):\n${stats.table}\nAnswers: ${Object.entries(stats.answers).map(([k, x]) => `${k} = ${x}`).join("; ")}.`);
  }
  if (family === "geography") {
    const seed = 1 + Math.floor(r() * 2147483646);
    const facts = topoFacts(buildTopo(seed));
    parts.push(`TOPOGRAPHICAL MAP KIT (a 1:50 000 map extract made for this paper; put it once, before the map-work questions, and base every map-work question on it): ${fence({ type: "topo", seed, section: true })}\nKeep "section": true only if a question uses the line A–B (cross-section, intervisibility, vertical exaggeration); otherwise drop it. In the marking key you may show the cross-section itself with ${fence({ type: "topo", seed, view: "section" })}.\nWhat the map shows (exact; the marking key gives these):\n- ${facts.lines.join("\n- ")}`);
    const maps = [mapKit(r), mapKit(r)];
    examples.map = json(maps[0]);
    maps.forEach((m, i) => parts.push(`MAP KIT ${i + 1}: ${fence(m)}`));
    const c = climateKit(r);
    examples.climate = json(c.figure);
    parts.push(`CLIMATE KIT (a ${c.type} climate): ${fence(c.figure)}\nAnswers: ${Object.entries(c.answers).filter(([k]) => k !== "months").map(([k, x]) => `${k} = ${x}`).join(", ")}.`);
    const p = populationKit(r);
    examples.population = json(p.figure);
    parts.push(`POPULATION KIT (shape: ${p.shape}): ${fence(p.figure)}`);
  }
  // The shared examples (maps, climate graphs, pyramids) are made fresh for every subject.
  examples.map ??= json(mapKit(r));
  examples.climate ??= json(climateKit(r).figure);
  examples.population ??= json(populationKit(r).figure);
  examples.globe ??= json(globeKit(r));
  // A paper on chosen topics gets only the kits on them; with no topics given, all of them.
  const onTopic = (re: RegExp) => !paper.topics?.trim() || re.test(paper.topics) || Boolean(paper.syllabus && re.test(paper.syllabus));
  const own = all.filter((k) => onTopic(k.topics)).map((k) => k.text);
  // The figure bank: kits for every subject that uses figures (figureBank/index.ts). None when the teacher asked for no figures.
  const mode = (paper.mode ?? "none").toLowerCase(), wanted = mode === "none" || mode === "" ? 0 : mode === "many" ? 8 : 5;
  const bank = paper.subject ? bankFigures(paper.subject, paper.topics, paper.syllabus, r, Math.max(wanted && 3, wanted - Math.floor(own.length / 2))) : [];
  const kitTexts = [...own, ...bank];
  // Physics and Chemistry: the guidance's one fixed example of each figure type is swapped for a
  // checked figure of the same kind (scienceKits.ts), so no two papers copy the same circuit or lens.
  // The kits themselves come from the figure bank above.
  const subj = paper.subject ?? "";
  if (/physic|integrated science|^\s*(combined\s+|general\s+)?science\b/i.test(subj)) Object.assign(examples, physicsKits(r).examples);
  if (/chemi|integrated science|^\s*(combined\s+|general\s+)?science\b/i.test(subj)) Object.assign(examples, chemistryKits(r).examples);
  if (!kitTexts.length) return { kits: "", examples };
  const kits = `FIGURE KITS FOR THIS PAPER ONLY (made new by the server for this paper; every other paper gets different ones):
Build the paper's figure questions on these kits. Copy a kit's figure JSON exactly, state its given values in the question, and ask for the values listed; the values are measured from the figure, so the marking key must give exactly these (with the reasons). THE TOPIC LOCK COMES FIRST: leave out any kit, or any idea or answer under a kit, that is not on this paper's topics. Never reuse the points, angles, numbers or places of the examples earlier in these instructions: those are only there to show the format, and every school sees them. You may leave a kit unused, or change one, but then the server will measure your figure instead.
${kitTexts.join("\n\n")}`;
  return { kits, examples };
}

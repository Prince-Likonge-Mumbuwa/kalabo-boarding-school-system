// organicMath.ts — the chemistry behind displayed (full structural) formulae
// and polymer chains, the way ECZ Chemistry and Science papers draw them:
// every atom and every bond shown, including each C–H.
//
//   parseSmiles      reads a structure written as SMILES ("CC(=O)OCC"); "*" is an
//                    open bond (the end of a polymer chain); "." separates ions
//   hydrogens        how many H atoms each atom carries
//   molecularFormula C2H6O, and Mr
//   seriesOf         alkane, alkene, alcohol, carboxylic acid, ester …
//   nameOf           the IUPAC name of a small chain molecule (propan-2-ol,
//                    2-methylpropane, but-1-ene, ethyl ethanoate, chloroethene …)
//   additionPolymer  the chain made from a monomer with one C=C
//   BLOCK_POLYMERS   nylon, terylene, protein, starch and soap drawn with boxes
//
// The SAME file is in the school app (client/components/ai/figures/organicMath.ts,
// which draws the structures) and in the AI server
// (ai-server/src/services/figures/organicMath.ts, which checks them and writes
// the names and formulae into the marking key). Keep the two copies identical;
// no imports.

export interface OAtom { el: string; charge: number; open: boolean; hExplicit: number | null }
export interface OBond { a: number; b: number; order: number }
export interface OMol { atoms: OAtom[]; bonds: OBond[] }

const ORGANIC = ['Cl', 'Br', 'B', 'C', 'N', 'O', 'P', 'S', 'F', 'I'];
const MASS: Record<string, number> = { H: 1, C: 12, N: 14, O: 16, F: 19, Na: 23, Mg: 24, P: 31, S: 32, Cl: 35.5, K: 39, Ca: 40, Br: 80, I: 127, B: 11, Li: 7 };
const VALENCES: Record<string, number[]> = { C: [4], N: [3, 5], O: [2], S: [2, 4, 6], P: [3, 5], B: [3], F: [1], Cl: [1], Br: [1], I: [1], H: [1] };

/** Reads SMILES. Rings and aromatic atoms are refused: ECZ draws open chains. */
export function parseSmiles(input: string): { mol?: OMol; error?: string } {
  const s = input.trim();
  if (!s) return { error: 'The structure is empty.' };
  const atoms: OAtom[] = [];
  const bonds: OBond[] = [];
  const stack: number[] = [];
  let prev = -1, order = 1;
  const add = (a: OAtom) => {
    atoms.push(a);
    const i = atoms.length - 1;
    if (prev >= 0) bonds.push({ a: prev, b: i, order });
    prev = i; order = 1;
  };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '(') { stack.push(prev); i++; continue; }
    if (c === ')') { if (!stack.length) return { error: 'A ")" has no matching "(".' }; prev = stack.pop()!; i++; continue; }
    if (c === '-') { order = 1; i++; continue; }
    if (c === '=') { order = 2; i++; continue; }
    if (c === '#') { order = 3; i++; continue; }
    if (c === '/' || c === '\\') { i++; continue; }
    if (c === '.') { prev = -1; order = 1; i++; continue; }
    if (/[0-9%]/.test(c)) return { error: 'Rings are not drawn as displayed formulae; give an open-chain structure.' };
    if (c === '*') { add({ el: '*', charge: 0, open: true, hExplicit: 0 }); i++; continue; }
    if (c === '[') {
      const end = s.indexOf(']', i);
      if (end < 0) return { error: 'A "[" has no matching "]".' };
      const m = /^\d*([A-Z][a-z]?|\*)(@*)(H\d*)?([+-]+\d*|[+-]\d+)?$/.exec(s.slice(i + 1, end).replace(/@+/g, ''));
      if (!m) return { error: `"${s.slice(i, end + 1)}" is not an atom this app can draw.` };
      let charge = 0;
      if (m[4]) { const sign = m[4][0] === '+' ? 1 : -1; const d = m[4].replace(/[+-]/g, ''); charge = sign * (d ? Number(d) : m[4].length); }
      add({ el: m[1], charge, open: m[1] === '*', hExplicit: m[3] ? (m[3].length > 1 ? Number(m[3].slice(1)) : 1) : 0 });
      i = end + 1; continue;
    }
    if (/[a-z]/.test(c)) return { error: 'Aromatic (benzene-ring) structures are not drawn as displayed formulae.' };
    const two = s.slice(i, i + 2);
    const el = ORGANIC.includes(two) ? two : ORGANIC.includes(c) ? c : c === 'H' ? 'H' : '';
    if (!el) return { error: `"${c}" in "${s}" is not understood.` };
    add({ el, charge: 0, open: false, hExplicit: el === 'H' ? 0 : null });
    i += el.length;
  }
  if (stack.length) return { error: 'A "(" is not closed.' };
  return { mol: foldHydrogens({ atoms, bonds }) };
}

/** Explicit H atoms ([H] or H) joined to another atom become that atom's hydrogens. */
function foldHydrogens(m: OMol): OMol {
  const drop = new Set<number>();
  const extra = new Map<number, number>();
  m.atoms.forEach((a, i) => {
    if (a.el !== 'H' || a.charge) return;
    const bs = m.bonds.filter((b) => b.a === i || b.b === i);
    if (bs.length !== 1) return;
    const other = bs[0].a === i ? bs[0].b : bs[0].a;
    if (m.atoms[other].el === 'H' || m.atoms[other].open) return;
    drop.add(i);
    extra.set(other, (extra.get(other) ?? 0) + 1);
  });
  if (!drop.size) return m;
  const map = new Map<number, number>();
  const atoms: OAtom[] = [];
  m.atoms.forEach((a, i) => {
    if (drop.has(i)) return;
    map.set(i, atoms.length);
    const add = extra.get(i) ?? 0;
    atoms.push(add ? { ...a, hExplicit: (a.hExplicit ?? implicitH(m, i)) + add } : a);
  });
  return { atoms, bonds: m.bonds.filter((b) => !drop.has(b.a) && !drop.has(b.b)).map((b) => ({ a: map.get(b.a)!, b: map.get(b.b)!, order: b.order })) };
}

const bondSum = (m: OMol, i: number) => m.bonds.reduce((s, b) => s + (b.a === i || b.b === i ? b.order : 0), 0);
function implicitH(m: OMol, i: number): number {
  const a = m.atoms[i];
  const used = bondSum(m, i);
  const base = VALENCES[a.el];
  if (!base) return 0;
  // A positive N or O has one bond more; a negative one, one bond fewer.
  const shift = a.el === 'C' ? -Math.abs(a.charge) : a.charge;
  for (const v of base) if (v + shift >= used) return v + shift - used;
  return 0;
}
/** Hydrogens on atom i. */
export const hydrogens = (m: OMol, i: number) => (m.atoms[i].open ? 0 : m.atoms[i].hExplicit ?? implicitH(m, i));

export const neighbours = (m: OMol, i: number) => m.bonds.filter((b) => b.a === i || b.b === i).map((b) => ({ j: b.a === i ? b.b : b.a, order: b.order }));
export const bondBetween = (m: OMol, i: number, j: number) => m.bonds.find((b) => (b.a === i && b.b === j) || (b.a === j && b.b === i));

/** Atoms that are too crowded: more bonds than the element allows. */
export function valenceProblems(m: OMol): string[] {
  const out: string[] = [];
  m.atoms.forEach((a, i) => {
    if (a.open || !VALENCES[a.el]) return;
    const max = Math.max(...VALENCES[a.el]) + (a.el === 'C' ? 0 : Math.max(0, a.charge));
    if (bondSum(m, i) + (a.hExplicit ?? 0) > max) out.push(`${a.el} atom ${i + 1} has too many bonds.`);
  });
  return out;
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => (n === 1 ? '' : String(n).replace(/\d/g, (d) => SUBS[Number(d)]));

/** Atom counts (H included; open ends left out). */
export function atomCounts(m: OMol): Record<string, number> {
  const c: Record<string, number> = {};
  m.atoms.forEach((a, i) => {
    if (a.open) return;
    if (a.el !== 'H') c[a.el] = (c[a.el] ?? 0) + 1;
    const h = hydrogens(m, i) + (a.el === 'H' ? 1 : 0);
    if (h) c.H = (c.H ?? 0) + h;
  });
  return c;
}
/** Molecular formula in the usual order: C, H, then the rest alphabetically (C₂H₆O). */
export function molecularFormula(m: OMol, plain = false): string {
  const c = atomCounts(m);
  const keys = Object.keys(c).sort((a, b) => (a === 'C' ? -1 : b === 'C' ? 1 : a === 'H' && !c.C ? 0 : a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b)));
  return keys.map((k) => k + (plain ? (c[k] === 1 ? '' : String(c[k])) : sub(c[k]))).join('');
}
export function relativeMass(m: OMol): number | null {
  let t = 0;
  for (const [k, v] of Object.entries(atomCounts(m))) { if (!(k in MASS)) return null; t += MASS[k] * v; }
  return Math.round(t * 10) / 10;
}

/** The pieces separated by "." (a soap is the organic ion and Na⁺). */
export function fragments(m: OMol): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  m.atoms.forEach((_, s) => {
    if (seen.has(s)) return;
    const part: number[] = [];
    const todo = [s];
    seen.add(s);
    while (todo.length) {
      const i = todo.pop()!;
      part.push(i);
      for (const { j } of neighbours(m, i)) if (!seen.has(j)) { seen.add(j); todo.push(j); }
    }
    out.push(part.sort((a, b) => a - b));
  });
  return out;
}

// ───────────────────────────── Functional groups ─────────────────────────────

export type Series = 'alkane' | 'alkene' | 'alkyne' | 'alcohol' | 'carboxylic acid' | 'ester' | 'aldehyde' | 'ketone' | 'halogenoalkane' | 'amine' | 'carboxylate salt' | 'other';

interface Groups { acid: number[]; ester: { c: number; o: number }[]; carboxylate: number[]; aldehyde: number[]; ketone: number[]; alcohol: number[]; amine: number[]; halogen: number[]; double: OBond[]; triple: OBond[] }

function groups(m: OMol): Groups {
  const g: Groups = { acid: [], ester: [], carboxylate: [], aldehyde: [], ketone: [], alcohol: [], amine: [], halogen: [], double: [], triple: [] };
  const el = (i: number) => m.atoms[i].el;
  m.bonds.forEach((b) => {
    if (el(b.a) === 'C' && el(b.b) === 'C') { if (b.order === 2) g.double.push(b); if (b.order === 3) g.triple.push(b); }
  });
  m.atoms.forEach((a, i) => {
    if (a.el !== 'C') return;
    const nb = neighbours(m, i);
    const dO = nb.find((x) => x.order === 2 && el(x.j) === 'O');
    const sO = nb.filter((x) => x.order === 1 && el(x.j) === 'O').map((x) => x.j);
    const cN = nb.filter((x) => el(x.j) === 'C' || m.atoms[x.j].open).length;
    if (dO) {
      const oh = sO.find((o) => hydrogens(m, o) === 1);
      const ominus = sO.find((o) => m.atoms[o].charge === -1);
      const oc = sO.find((o) => neighbours(m, o).some((x) => x.j !== i && el(x.j) === 'C'));
      if (oh !== undefined) g.acid.push(i);
      else if (ominus !== undefined) g.carboxylate.push(i);
      else if (oc !== undefined) g.ester.push({ c: i, o: oc });
      else if (!sO.length && hydrogens(m, i) >= 1) g.aldehyde.push(i);
      else if (!sO.length && cN === 2) g.ketone.push(i);
    } else {
      for (const o of sO) if (hydrogens(m, o) === 1 && neighbours(m, o).length === 1) g.alcohol.push(i);
    }
    for (const x of nb) if (['F', 'Cl', 'Br', 'I'].includes(el(x.j))) g.halogen.push(i);
    for (const x of nb) if (el(x.j) === 'N' && x.order === 1 && neighbours(m, x.j).length === 1) g.amine.push(i);
  });
  return g;
}

/** The homologous series (the principal functional group). */
export function seriesOf(m: OMol): Series {
  if (m.atoms.some((a) => a.open)) return 'other';
  const g = groups(m);
  if (g.acid.length) return 'carboxylic acid';
  if (g.carboxylate.length) return 'carboxylate salt';
  if (g.ester.length) return 'ester';
  if (g.aldehyde.length) return 'aldehyde';
  if (g.ketone.length) return 'ketone';
  if (g.alcohol.length) return 'alcohol';
  if (g.amine.length) return 'amine';
  if (g.double.length) return 'alkene';
  if (g.triple.length) return 'alkyne';
  if (g.halogen.length) return 'halogenoalkane';
  if (m.atoms.every((a) => a.el === 'C' || a.el === 'H')) return 'alkane';
  return 'other';
}
export const SERIES_FORMULA: Partial<Record<Series, string>> = { alkane: 'CₙH₂ₙ₊₂', alkene: 'CₙH₂ₙ', alkyne: 'CₙH₂ₙ₋₂', alcohol: 'CₙH₂ₙ₊₁OH', 'carboxylic acid': 'CₙH₂ₙ₊₁COOH' };
export const FUNCTIONAL_GROUP: Partial<Record<Series, string>> = {
  alkene: 'C=C double bond', alkyne: 'C≡C triple bond', alcohol: 'hydroxyl group, –OH', 'carboxylic acid': 'carboxyl group, –COOH', ester: 'ester linkage, –COO–',
  aldehyde: 'aldehyde group, –CHO', ketone: 'carbonyl group, C=O', halogenoalkane: 'halogen atom (–Cl, –Br …)', amine: 'amino group, –NH₂', 'carboxylate salt': 'carboxylate group, –COO⁻',
};
/** Unsaturated (has C=C or C≡C): decolourises bromine water. */
export const isUnsaturated = (m: OMol) => m.bonds.some((b) => b.order > 1 && m.atoms[b.a].el === 'C' && m.atoms[b.b].el === 'C');

// ───────────────────────────── Names ─────────────────────────────

const STEMS = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];
const MULT = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa'];
const HALO: Record<string, string> = { F: 'fluoro', Cl: 'chloro', Br: 'bromo', I: 'iodo' };
const lex = (a: number[], b: number[]) => { for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] - b[k]; return a.length - b.length; };

/** The carbon path from a to b (the molecule is a tree), or null. */
function carbonPath(m: OMol, a: number, b: number): number[] | null {
  const prevOf = new Map<number, number>([[a, -1]]);
  const todo = [a];
  while (todo.length) {
    const i = todo.shift()!;
    if (i === b) break;
    for (const { j } of neighbours(m, i)) if (m.atoms[j].el === 'C' && !prevOf.has(j)) { prevOf.set(j, i); todo.push(j); }
  }
  if (!prevOf.has(b)) return null;
  const p: number[] = [];
  for (let i = b; i !== -1; i = prevOf.get(i)!) p.unshift(i);
  return p;
}

/** A straight alkyl branch from `start` (joined to `from`): its length, or 0 when it is not a plain straight chain. */
function alkylLength(m: OMol, start: number, from: number): number {
  let len = 0, cur = start, back = from;
  for (;;) {
    if (m.atoms[cur].el !== 'C') return 0;
    len++;
    const nb = neighbours(m, cur).filter((x) => x.j !== back);
    if (nb.some((x) => x.order !== 1) || neighbours(m, cur).some((x) => x.order !== 1)) return 0;
    if (!nb.length) return len;
    if (nb.length > 1) return 0;
    back = cur; cur = nb[0].j;
  }
}

/** A plain carbon chain from `start` going away from `from` (for the two halves of an ester): its atoms, or null. */
function straightChain(m: OMol, start: number, from: number): number[] | null {
  const out: number[] = [];
  let cur = start, back = from;
  for (;;) {
    if (m.atoms[cur].el !== 'C') return null;
    out.push(cur);
    const nb = neighbours(m, cur).filter((x) => x.j !== back && m.atoms[x.j].el === 'C');
    if (nb.length > 1) return null;
    if (!nb.length) return out;
    back = cur; cur = nb[0].j;
  }
}

/** The IUPAC name of a small open-chain molecule, or undefined when the app cannot name it with certainty. */
export function nameOf(m: OMol): string | undefined {
  const frags = fragments(m);
  if (frags.length === 2) {
    // A salt: the organic anion with Na⁺ or K⁺ ("sodium ethanoate").
    const [org, ion] = frags[0].length > frags[1].length ? frags : [frags[1], frags[0]];
    const metal = ion.length === 1 ? { Na: 'sodium', K: 'potassium', Li: 'lithium' }[m.atoms[ion[0]].el] : undefined;
    if (!metal || m.atoms[ion[0]].charge !== 1) return undefined;
    const part = sub_(m, org);
    const nm = part && nameOf(part);
    return nm && /oate$/.test(nm) ? `${metal} ${nm}` : undefined;
  }
  if (frags.length !== 1) return undefined;
  if (m.atoms.some((a) => a.open || !['C', 'O', 'F', 'Cl', 'Br', 'I'].includes(a.el))) return undefined;
  if (m.atoms.some((a) => a.charge && !(a.el === 'O' && a.charge === -1))) return undefined;
  const g = groups(m);
  const carbons = m.atoms.map((a, i) => (a.el === 'C' ? i : -1)).filter((i) => i >= 0);
  if (!carbons.length) return undefined;

  if (g.ester.length) {
    if (g.ester.length > 1) return undefined;
    const { c, o } = g.ester[0];
    const alkylStart = neighbours(m, o).find((x) => x.j !== c)!.j;
    const acidSide = neighbours(m, c).filter((x) => m.atoms[x.j].el === 'C');
    const acid = acidSide.length ? straightChain(m, acidSide[0].j, c) : [];
    const alkyl = straightChain(m, alkylStart, o);
    if (!acid || !alkyl || alkyl.length > 10 || acid.length + 1 > 10) return undefined;
    const flat = [...acid, ...alkyl].every((i) => neighbours(m, i).every((x) => x.order === 1 && ['C', 'O'].includes(m.atoms[x.j].el)));
    if (!flat) return undefined;
    return `${STEMS[alkyl.length]}yl ${STEMS[acid.length + 1]}anoate`;
  }
  if (g.amine.length) return undefined;

  type Kind = 'acid' | 'carboxylate' | 'aldehyde' | 'ketone' | 'alcohol' | 'none';
  const kind: Kind = g.acid.length ? 'acid' : g.carboxylate.length ? 'carboxylate' : g.aldehyde.length ? 'aldehyde' : g.ketone.length ? 'ketone' : g.alcohol.length ? 'alcohol' : 'none';
  const principal = kind === 'acid' ? g.acid : kind === 'carboxylate' ? g.carboxylate : kind === 'aldehyde' ? g.aldehyde : kind === 'ketone' ? g.ketone : kind === 'alcohol' ? g.alcohol : [];
  if ((kind === 'acid' || kind === 'aldehyde' || kind === 'carboxylate') && principal.length > 1) return undefined;
  const multiple = [...g.double, ...g.triple];

  // The principal chain: holds every principal carbon (at the end for acids and aldehydes) and every C=C / C≡C, then the longest, then the most branches.
  let best: number[] | null = null;
  let bestScore: number[] = [];
  for (const a of carbons) for (const b of carbons) {
    if (b < a) continue;
    const p = carbonPath(m, a, b);
    if (!p) continue;
    const inP = new Set(p);
    if (!principal.every((c) => inP.has(c))) continue;
    if ((kind === 'acid' || kind === 'aldehyde' || kind === 'carboxylate') && p[0] !== principal[0] && p[p.length - 1] !== principal[0]) continue;
    const mult = multiple.filter((x) => inP.has(x.a) && inP.has(x.b)).length;
    const branches = p.reduce((s, i) => s + neighbours(m, i).filter((x) => !inP.has(x.j) && m.atoms[x.j].el !== 'O').length, 0);
    const score = [mult, p.length, branches];
    if (!best || lex(score, bestScore) > 0) { best = p; bestScore = score; }
  }
  if (!best || best.length > 10) return undefined;
  if (bestScore[0] !== multiple.length) return undefined;
  const chain = best;
  const inChain = new Set(chain);

  // Substituents (anything not in the chain) as prefixes.
  const subsAt: { name: string; at: number }[] = [];
  for (let k = 0; k < chain.length; k++) {
    for (const { j, order } of neighbours(m, chain[k])) {
      if (inChain.has(j)) continue;
      const e = m.atoms[j].el;
      if (HALO[e]) { subsAt.push({ name: HALO[e], at: k }); continue; }
      if (e === 'O') {
        const isPrincipalO = principal.includes(chain[k]);
        if (isPrincipalO || order === 2) continue;
        return undefined; // a second kind of oxygen group
      }
      if (e === 'C') {
        const len = alkylLength(m, j, chain[k]);
        if (!len || len > 4) return undefined;
        subsAt.push({ name: `${STEMS[len]}yl`, at: k });
        continue;
      }
      return undefined;
    }
  }
  // Numbering: lowest locants for the principal group, then the multiple bonds, then the substituents.
  const number = (rev: boolean) => {
    const loc = (k: number) => (rev ? chain.length - k : k + 1);
    const pl = principal.map((c) => loc(chain.indexOf(c))).sort((a, b) => a - b);
    const ml = multiple.map((x) => Math.min(loc(chain.indexOf(x.a)), loc(chain.indexOf(x.b)))).sort((a, b) => a - b);
    const sl = subsAt.map((s) => loc(s.at)).sort((a, b) => a - b);
    return { pl, ml, sl, loc };
  };
  const fw = number(false), bw = number(true);
  const cmp = lex(fw.pl, bw.pl) || lex(fw.ml, bw.ml) || lex(fw.sl, bw.sl)
    || lex(subsAt.slice().sort((a, b) => a.name.localeCompare(b.name)).map((s) => fw.loc(s.at)), subsAt.slice().sort((a, b) => a.name.localeCompare(b.name)).map((s) => bw.loc(s.at)));
  const N = cmp <= 0 ? fw : bw;
  const len = chain.length;

  const doubles = g.double.filter((x) => inChain.has(x.a)).map((x) => Math.min(N.loc(chain.indexOf(x.a)), N.loc(chain.indexOf(x.b)))).sort((a, b) => a - b);
  const triples = g.triple.filter((x) => inChain.has(x.a)).map((x) => Math.min(N.loc(chain.indexOf(x.a)), N.loc(chain.indexOf(x.b)))).sort((a, b) => a - b);

  // Prefixes, alphabetical, with di/tri and locants.
  const byName = new Map<string, number[]>();
  for (const s of subsAt) byName.set(s.name, [...(byName.get(s.name) ?? []), N.loc(s.at)]);
  // Locants are left out where there is no choice: one carbon, or ethane/ethene with each prefix once or every H replaced (tetrafluoroethene).
  const omitSubLocants = len === 1 || (len === 2 && kind === 'none' && ([...byName.values()].every((v) => v.length === 1) || subsAt.length >= 4));
  const prefix = [...byName.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([nm, locs]) => `${omitSubLocants ? '' : `${locs.sort((a, b) => a - b).join(',')}-`}${MULT[locs.length]}${nm}`).join('-');

  const stem = STEMS[len];
  const unsat = (rest: string) => {
    if (!doubles.length && !triples.length) return `${stem}an${rest}`;
    const omit = len === 2 || (len === 3 && kind !== 'alcohol' && kind !== 'ketone' && (doubles[0] ?? triples[0]) === 1 && doubles.length + triples.length === 1);
    let s = stem;
    if (doubles.length) s += `${doubles.length > 1 ? 'a' : ''}${omit ? '' : `-${doubles.join(',')}-`}${MULT[doubles.length]}en`;
    if (triples.length) s += `${omit ? '' : `-${triples.join(',')}-`}${MULT[triples.length]}yn`;
    return s + rest;
  };
  let base: string;
  if (kind === 'acid') base = unsat('oic acid');
  else if (kind === 'carboxylate') base = unsat('oate');
  else if (kind === 'aldehyde') base = unsat('al');
  else if (kind === 'ketone') base = unsat(`-${N.pl.join(',')}-one`);
  else if (kind === 'alcohol') {
    const ol = N.pl.length > 1 ? `e-${N.pl.join(',')}-${MULT[N.pl.length]}ol` : len <= 2 ? 'ol' : `-${N.pl[0]}-ol`;
    base = unsat(ol);
  } else base = unsat('e');
  return prefix + base;
}

/** A fragment of a molecule as its own molecule. */
function sub_(m: OMol, keep: number[]): OMol {
  const map = new Map(keep.map((i, k) => [i, k]));
  return { atoms: keep.map((i) => m.atoms[i]), bonds: m.bonds.filter((b) => map.has(b.a) && map.has(b.b)).map((b) => ({ a: map.get(b.a)!, b: map.get(b.b)!, order: b.order })) };
}

// ───────────────────────────── Polymers ─────────────────────────────

/**
 * The addition polymer of a monomer with one C=C: `units` repeat units joined
 * in a chain, with an open bond at each end. `backbone` lists the chain atoms
 * in order (open ends included), for drawing them in a straight line.
 */
export function additionPolymer(monomer: OMol, units = 1): { mol?: OMol; backbone?: number[]; error?: string } {
  const cc = monomer.bonds.filter((b) => b.order === 2 && monomer.atoms[b.a].el === 'C' && monomer.atoms[b.b].el === 'C');
  if (cc.length !== 1) return { error: `An addition polymer needs a monomer with exactly one C=C double bond (this one has ${cc.length}).` };
  const n = Math.max(1, Math.min(4, Math.round(units)));
  const atoms: OAtom[] = [{ el: '*', charge: 0, open: true, hExplicit: 0 }];
  const bonds: OBond[] = [];
  const backbone = [0];
  const size = monomer.atoms.length;
  for (let u = 0; u < n; u++) {
    const off = atoms.length;
    for (const a of monomer.atoms) atoms.push({ ...a, hExplicit: a.hExplicit === null ? null : a.hExplicit });
    for (const b of monomer.bonds) bonds.push({ a: b.a + off, b: b.b + off, order: b === cc[0] ? 1 : b.order });
    const A = cc[0].a + off, B = cc[0].b + off;
    bonds.push({ a: backbone[backbone.length - 1], b: A, order: 1 });
    backbone.push(A, B);
  }
  atoms.push({ el: '*', charge: 0, open: true, hExplicit: 0 });
  bonds.push({ a: backbone[backbone.length - 1], b: atoms.length - 1, order: 1 });
  backbone.push(atoms.length - 1);
  // Implicit hydrogens were worked out for the monomer's bonds; fix them now so the chain keeps them.
  const mol: OMol = { atoms, bonds };
  const fixed = monomerHydrogens(monomer);
  for (let u = 0; u < n; u++) for (let k = 0; k < size; k++) atoms[1 + u * size + k].hExplicit = fixed[k];
  return { mol, backbone };
}
const monomerHydrogens = (m: OMol) => m.atoms.map((_, i) => hydrogens(m, i));

/** Well-known names of addition polymers, by the monomer's IUPAC name. */
export const POLYMER_NAMES: Record<string, string> = {
  ethene: 'poly(ethene) (polythene)', propene: 'poly(propene) (polypropylene)', chloroethene: 'poly(chloroethene) (PVC)',
  tetrafluoroethene: 'poly(tetrafluoroethene) (PTFE, Teflon)', 'but-1-ene': 'poly(but-1-ene)',
};
export const polymerName = (monomerName: string) => POLYMER_NAMES[monomerName] ?? `poly(${monomerName})`;

/**
 * Condensation polymers and soaps drawn with boxes for the carbon chains, as
 * ECZ draws them ("HOOC–▢–COOH and HO–□–OH"). Each piece: a box (shade), an atom
 * with an optional =O above / H below, or a plain bond.
 */
export type Piece = { box: 'hatch' | 'plain' | 'dots' | 'grid' } | { atom: string; up?: string; down?: string } | { text: string } | { open: true };
export interface BlockPolymer {
  name: string;
  kind: 'condensation polymer' | 'natural polymer' | 'soap';
  linkage: string;
  monomers: string[];
  byProduct?: string;
  /** One repeat unit, and the monomers, as pieces. */
  unit: Piece[];
  monomerPieces: Piece[][];
  examples: string;
}
const C_O: Piece = { atom: 'C', up: 'O' };
const NH: Piece = { atom: 'N', down: 'H' };
const O: Piece = { atom: 'O' };
export const BLOCK_POLYMERS: Record<string, BlockPolymer> = {
  nylon: {
    name: 'nylon (a polyamide)', kind: 'condensation polymer', linkage: 'amide linkage, –CONH–', monomers: ['a dicarboxylic acid (HOOC–▢–COOH)', 'a diamine (H₂N–□–NH₂)'], byProduct: 'water',
    unit: [C_O, { box: 'hatch' }, C_O, NH, { box: 'plain' }, NH],
    monomerPieces: [[{ text: 'HO' }, C_O, { box: 'hatch' }, C_O, { text: 'OH' }], [{ text: 'H' }, NH, { box: 'plain' }, NH, { text: 'H' }]],
    examples: 'nylon is used for clothing, ropes, fishing nets and tents; protein has the same (peptide) linkage',
  },
  terylene: {
    name: 'terylene (a polyester)', kind: 'condensation polymer', linkage: 'ester linkage, –COO–', monomers: ['a dicarboxylic acid (HOOC–▢–COOH)', 'a diol (HO–□–OH)'], byProduct: 'water',
    unit: [C_O, { box: 'hatch' }, C_O, O, { box: 'plain' }, O],
    monomerPieces: [[{ text: 'HO' }, C_O, { box: 'hatch' }, C_O, { text: 'OH' }], [{ text: 'H' }, O, { box: 'plain' }, O, { text: 'H' }]],
    examples: 'terylene (polyester) is used for clothing and bottles; fats have the same (ester) linkage',
  },
  protein: {
    name: 'protein (a natural polyamide)', kind: 'natural polymer', linkage: 'peptide (amide) linkage, –CONH–', monomers: ['amino acids (H₂N–▢–COOH)'], byProduct: 'water',
    unit: [NH, { box: 'hatch' }, C_O, NH, { box: 'dots' }, C_O, NH, { box: 'plain' }, C_O],
    monomerPieces: [[{ text: 'H' }, NH, { box: 'hatch' }, C_O, { text: 'OH' }]],
    examples: 'proteins are broken down (hydrolysed) to amino acids during digestion',
  },
  starch: {
    name: 'starch (a natural polymer, a carbohydrate)', kind: 'natural polymer', linkage: 'glycosidic (ether) linkage, –O–', monomers: ['glucose (HO–▢–OH)'], byProduct: 'water',
    unit: [O, { box: 'plain' }, O, { box: 'plain' }, O, { box: 'plain' }],
    monomerPieces: [[{ text: 'HO' }, { box: 'plain' }, { text: 'OH' }]],
    examples: 'starch is hydrolysed to glucose by acid or the enzyme amylase',
  },
  soap: {
    name: 'a soap (sodium salt of a long-chain carboxylic acid)', kind: 'soap', linkage: 'carboxylate head, –COO⁻ Na⁺ (water-loving); the long hydrocarbon tail is water-hating', monomers: ['made by boiling a fat or oil with sodium hydroxide (saponification)'],
    unit: [{ box: 'hatch' }, C_O, { text: 'O⁻ Na⁺' }],
    monomerPieces: [],
    examples: 'a soap is a salt; it forms scum with hard water, unlike a soapless detergent',
  },
};

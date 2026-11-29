// chemMath.ts — the chemistry behind the Chemistry figures: element data,
// electron configurations, Periodic Table positions, formulae (parsing, Mr,
// the formula two elements form), dot-and-cross structures, chromatogram Rf
// values and energy profiles. The SAME file is in the school app
// (client/components/ai/figures/chemMath.ts, which draws the figures) and in
// the AI server (ai-server/src/services/figures/chemMath.ts, which checks them
// and writes the answers into the marking key). Keep the two copies identical;
// no imports.

export interface Element { z: number; symbol: string; name: string; ar: number }

const DATA: [number, string, string, number][] = [
  [1, 'H', 'hydrogen', 1], [2, 'He', 'helium', 4], [3, 'Li', 'lithium', 7], [4, 'Be', 'beryllium', 9], [5, 'B', 'boron', 11], [6, 'C', 'carbon', 12],
  [7, 'N', 'nitrogen', 14], [8, 'O', 'oxygen', 16], [9, 'F', 'fluorine', 19], [10, 'Ne', 'neon', 20], [11, 'Na', 'sodium', 23], [12, 'Mg', 'magnesium', 24],
  [13, 'Al', 'aluminium', 27], [14, 'Si', 'silicon', 28], [15, 'P', 'phosphorus', 31], [16, 'S', 'sulphur', 32], [17, 'Cl', 'chlorine', 35.5], [18, 'Ar', 'argon', 40],
  [19, 'K', 'potassium', 39], [20, 'Ca', 'calcium', 40], [21, 'Sc', 'scandium', 45], [22, 'Ti', 'titanium', 48], [23, 'V', 'vanadium', 51], [24, 'Cr', 'chromium', 52],
  [25, 'Mn', 'manganese', 55], [26, 'Fe', 'iron', 56], [27, 'Co', 'cobalt', 59], [28, 'Ni', 'nickel', 59], [29, 'Cu', 'copper', 64], [30, 'Zn', 'zinc', 65],
  [31, 'Ga', 'gallium', 70], [32, 'Ge', 'germanium', 73], [33, 'As', 'arsenic', 75], [34, 'Se', 'selenium', 79], [35, 'Br', 'bromine', 80], [36, 'Kr', 'krypton', 84],
  [37, 'Rb', 'rubidium', 85], [38, 'Sr', 'strontium', 88], [39, 'Y', 'yttrium', 89], [40, 'Zr', 'zirconium', 91], [41, 'Nb', 'niobium', 93], [42, 'Mo', 'molybdenum', 96],
  [43, 'Tc', 'technetium', 98], [44, 'Ru', 'ruthenium', 101], [45, 'Rh', 'rhodium', 103], [46, 'Pd', 'palladium', 106], [47, 'Ag', 'silver', 108], [48, 'Cd', 'cadmium', 112],
  [49, 'In', 'indium', 115], [50, 'Sn', 'tin', 119], [51, 'Sb', 'antimony', 122], [52, 'Te', 'tellurium', 128], [53, 'I', 'iodine', 127], [54, 'Xe', 'xenon', 131],
  [55, 'Cs', 'caesium', 133], [56, 'Ba', 'barium', 137], [78, 'Pt', 'platinum', 195], [79, 'Au', 'gold', 197], [80, 'Hg', 'mercury', 201], [82, 'Pb', 'lead', 207],
  [86, 'Rn', 'radon', 222], [88, 'Ra', 'radium', 226], [92, 'U', 'uranium', 238],
];
export const ELEMENTS: Element[] = DATA.map(([z, symbol, name, ar]) => ({ z, symbol, name, ar }));
const BY_SYMBOL = new Map(ELEMENTS.map((e) => [e.symbol, e]));
const BY_Z = new Map(ELEMENTS.map((e) => [e.z, e]));

/** An element from its symbol ("Na"), name ("sodium") or proton number. */
export function element(x: string | number): Element | undefined {
  if (typeof x === 'number') return BY_Z.get(x);
  const t = x.trim();
  return BY_SYMBOL.get(t) ?? ELEMENTS.find((e) => e.name === t.toLowerCase() || (t.toLowerCase() === 'sulfur' && e.z === 16) || (t.toLowerCase() === 'aluminum' && e.z === 13));
}

// ── Electron configuration ──

const ORDER: [number, number][] = [[1, 2], [2, 2], [2, 6], [3, 2], [3, 6], [4, 2], [3, 10], [4, 6], [5, 2], [4, 10], [5, 6], [6, 2], [4, 14], [5, 10], [6, 6], [7, 2], [5, 14], [6, 10], [7, 6]];
/** Electrons per shell, as O Level writes it: Na 2,8,1; Br 2,8,18,7; Fe 2,8,14,2. */
export function shells(z: number): number[] {
  const out: number[] = [];
  let left = z;
  for (const [n, cap] of ORDER) {
    if (left <= 0) break;
    const k = Math.min(cap, left);
    out[n - 1] = (out[n - 1] ?? 0) + k;
    left -= k;
  }
  // The exceptions: one outer s electron moves into the d sub-shell (Cr, Cu; Mo, Ag; Au).
  const d = { 24: 2, 29: 2, 42: 3, 47: 3, 79: 4 }[z as 24];
  if (d !== undefined) { out[d] += 1; out[d + 1] -= 1; }
  return out.map((v) => v ?? 0);
}
export const configuration = (z: number) => shells(z).join(',');

/** Column 1–18 and period of an element in the Periodic Table (null for the lanthanides/actinides). */
export function position(z: number): { column: number; period: number } | null {
  const period = shells(z).length;
  const starts = [0, 2, 10, 18, 36, 54, 86]; // last proton number of the period before
  const k = z - starts[period - 1]; // place in its period, from 1
  if (period === 1) return { column: z === 1 ? 1 : 18, period };
  if (period <= 3) return { column: k <= 2 ? k : k + 10, period };
  if (period <= 5) return { column: k, period };
  if (k <= 2) return { column: k, period };
  if (k >= 17) return { column: k - 14, period }; // after the 14 f-block elements
  return null;
}

/** "I"–"VII", "0" for the noble gases, "" for transition metals. */
export function groupName(z: number): string {
  const p = position(z);
  if (!p) return '';
  if (p.column === 18) return '0';
  if (p.column <= 2) return ['I', 'II'][p.column - 1];
  if (p.column >= 13) return ['III', 'IV', 'V', 'VI', 'VII'][p.column - 13];
  return '';
}
export const GROUP_NAMES: Record<string, string> = { I: 'alkali metals', II: 'alkaline earth metals', VII: 'halogens', '0': 'noble gases' };

/** Outer-shell electrons (main groups). */
export const outerElectrons = (z: number) => { const s = shells(z); return s[s.length - 1]; };

export function isMetal(z: number): boolean {
  const p = position(z);
  if (!p) return true;
  if (z === 1) return false;
  if (p.column <= 12) return true;
  // The staircase: B, Si, Ge, As, Sb, Te, Po are metalloids; Al, Ga, In, Sn, Tl, Pb, Bi are metals.
  return [13, 31, 49, 50, 81, 82, 83].includes(z);
}

/** Combining power (valency) of a main-group element; transition metals: null (several). */
export function valency(z: number): number | null {
  const g = groupName(z);
  if (z === 1) return 1;
  return ({ I: 1, II: 2, III: 3, IV: 4, V: 3, VI: 2, VII: 1, '0': 0 } as Record<string, number>)[g] ?? null;
}

/** The charge of the ion a main-group element forms (Na⁺ → 1, O²⁻ → −2), or null. */
export function ionCharge(z: number): number | null {
  const g = groupName(z);
  if (['I', 'II', 'III'].includes(g) && isMetal(z)) return { I: 1, II: 2, III: 3 }[g as 'I'];
  if (['V', 'VI', 'VII'].includes(g)) return -{ V: 3, VI: 2, VII: 1 }[g as 'V'];
  if (z === 1) return 1;
  return null;
}

export const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
export const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
export const subscripts = (s: string) => s.replace(/\d/g, (d) => SUB[d]);
export const ionText = (sym: string, charge: number) => `${sym}${Math.abs(charge) > 1 ? SUP[String(Math.abs(charge))] : ''}${charge > 0 ? '⁺' : '⁻'}`;

// ── Formulae ──

/** Counts of each element in a formula: "Ca(OH)2" → {Ca:1,O:2,H:2}; hydrates "CuSO4.5H2O" or "CuSO4·5H2O". */
export function parseFormula(f: string): Record<string, number> | null {
  const clean = f.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).replace(/\s+/g, '');
  const parts = clean.split(/[.·•*]/);
  const total: Record<string, number> = {};
  for (const part of parts) {
    const m = /^(\d*)(.*)$/.exec(part)!;
    const mult = m[1] ? Number(m[1]) : 1;
    const counts = parseGroup(m[2]);
    if (!counts) return null;
    for (const [k, v] of Object.entries(counts)) total[k] = (total[k] ?? 0) + v * mult;
  }
  return total;
}
function parseGroup(s: string): Record<string, number> | null {
  const stack: Record<string, number>[] = [{}];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '(' || c === '[') { stack.push({}); i++; continue; }
    if (c === ')' || c === ']') {
      i++;
      const num = /^\d+/.exec(s.slice(i))?.[0] ?? '';
      i += num.length;
      const g = stack.pop()!, top = stack[stack.length - 1];
      if (!top) return null;
      for (const [k, v] of Object.entries(g)) top[k] = (top[k] ?? 0) + v * (num ? Number(num) : 1);
      continue;
    }
    const m = /^([A-Z][a-z]?)(\d*)/.exec(s.slice(i));
    if (!m || !BY_SYMBOL.has(m[1])) return null;
    const top = stack[stack.length - 1];
    top[m[1]] = (top[m[1]] ?? 0) + (m[2] ? Number(m[2]) : 1);
    i += m[0].length;
  }
  return stack.length === 1 ? stack[0] : null;
}

/** Relative formula mass (Mr). */
export function formulaMass(f: string): number | null {
  const c = parseFormula(f);
  if (!c) return null;
  return Object.entries(c).reduce((a, [k, v]) => a + BY_SYMBOL.get(k)!.ar * v, 0);
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** The formula of the compound two main-group elements form, and its bonding, or null. */
export function compoundOf(za: number, zb: number): { formula: string; bonding: 'ionic' | 'covalent' } | null {
  const va = valency(za), vb = valency(zb);
  if (!va || !vb || za === zb) return null;
  const ma = isMetal(za), mb = isMetal(zb);
  if (ma && mb) return null;
  // Metal first; otherwise the conventional order (CH₄, NH₃, H₂O, HCl, CO₂, Cl₂O).
  let [x, y] = [za, zb];
  if (mb && !ma) [x, y] = [zb, za];
  else if (!ma && !mb) {
    const rank = (z: number) => (z === 1 ? (['IV', 'V'].includes(groupName(z === za ? zb : za)) ? 9 : 1.5) : z === 8 ? 8.5 : ({ III: 3, IV: 4, V: 5, VI: 6, VII: 7 } as Record<string, number>)[groupName(z)] ?? 5);
    if (rank(y) < rank(x)) [x, y] = [y, x];
    if (x === 9 && y === 8) [x, y] = [y, x]; // OF₂
  }
  const vx = valency(x)!, vy = valency(y)!, g = gcd(vx, vy);
  const nx = vy / g, ny = vx / g;
  const sx = BY_Z.get(x)!.symbol, sy = BY_Z.get(y)!.symbol;
  return { formula: `${sx}${nx > 1 ? nx : ''}${sy}${ny > 1 ? ny : ''}`, bonding: ma || mb ? 'ionic' : 'covalent' };
}

// ── Dot-and-cross structures ──

export interface Bond { a: number; b: number; order: number }
export interface Molecule { atoms: string[]; bonds: Bond[]; lone: number[] }
export interface IonicSolid { ions: { symbol: string; charge: number; count: number; z: number }[] }
export type Structure = { kind: 'covalent'; molecule: Molecule } | { kind: 'ionic'; solid: IonicSolid } | { kind: 'error'; reason: string };

const bondsNeeded = (z: number) => (z === 1 ? 1 : 8 - outerElectrons(z));

/**
 * The dot-and-cross structure of a simple compound: an ionic solid (a metal
 * and a non-metal) or a small covalent molecule (X₂, XY, a central atom with
 * atoms round it such as H₂O, NH₃, CH₄, CO₂, HCN, or two centres with
 * hydrogens such as C₂H₄, C₂H₆, C₂H₂, N₂H₄, H₂O₂).
 */
export function structureOf(formula: string): Structure {
  const c = parseFormula(formula);
  if (!c) return { kind: 'error', reason: `"${formula}" is not a formula the app can read.` };
  const els = Object.keys(c).map((s) => BY_SYMBOL.get(s)!);
  const metals = els.filter((e) => isMetal(e.z)), nons = els.filter((e) => !isMetal(e.z));
  if (metals.length) {
    if (metals.length !== 1 || nons.length !== 1) return { kind: 'error', reason: 'Only simple binary ionic compounds (one metal, one non-metal) can be drawn.' };
    const m = metals[0], x = nons[0], qm = ionCharge(m.z), qx = ionCharge(x.z);
    if (qm === null || qx === null || qm <= 0 || qx >= 0) return { kind: 'error', reason: `${m.name} and ${x.name} do not form simple ions the app can draw.` };
    if (c[m.symbol] * qm + c[x.symbol] * qx !== 0) return { kind: 'error', reason: `${formula} is not neutral with ${ionText(m.symbol, qm)} and ${ionText(x.symbol, qx)} ions.` };
    return { kind: 'ionic', solid: { ions: [{ symbol: m.symbol, charge: qm, count: c[m.symbol], z: m.z }, { symbol: x.symbol, charge: qx, count: c[x.symbol], z: x.z }] } };
  }
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  const atoms: string[] = [];
  const bonds: Bond[] = [];
  const add = (s: string) => atoms.push(s) - 1;
  if (total === 2) {
    const [s1, s2] = Object.keys(c).length === 1 ? [els[0].symbol, els[0].symbol] : [els[0].symbol, els[1].symbol];
    const n1 = bondsNeeded(BY_SYMBOL.get(s1)!.z), n2 = bondsNeeded(BY_SYMBOL.get(s2)!.z);
    if (n1 !== n2) return { kind: 'error', reason: `${formula}: the two atoms need different numbers of shared pairs.` };
    bonds.push({ a: add(s1), b: add(s2), order: n1 });
  } else {
    const centres = Object.entries(c).filter(([s]) => s !== 'H');
    const hs = c.H ?? 0;
    // Two identical centres with hydrogens (C₂H₄ …).
    if (centres.length === 1 && centres[0][1] === 2 && hs > 0) {
      const s = centres[0][0], need = bondsNeeded(BY_SYMBOL.get(s)!.z);
      if (hs % 2) return { kind: 'error', reason: `${formula}: the hydrogens cannot be shared equally between the two ${s} atoms.` };
      const each = hs / 2, order = need - each;
      if (order < 1 || order > 3) return { kind: 'error', reason: `${formula} cannot be drawn with full outer shells.` };
      const a = add(s), b = add(s);
      bonds.push({ a, b, order });
      for (let k = 0; k < each; k++) { bonds.push({ a, b: add('H'), order: 1 }); bonds.push({ a: b, b: add('H'), order: 1 }); }
    } else {
      // A central atom: the element present once with the most bonds to make.
      const singles = els.filter((e) => c[e.symbol] === 1 && e.symbol !== 'H');
      const central = (singles.length ? singles : els).slice().sort((p, q) => bondsNeeded(q.z) - bondsNeeded(p.z))[0];
      const ci = add(central.symbol);
      const terms: string[] = [];
      for (const e of els) for (let k = 0; k < c[e.symbol] - (e === central ? 1 : 0); k++) terms.push(e.symbol);
      if (terms.length > 4) return { kind: 'error', reason: `${formula}: more than four atoms round one centre cannot be drawn.` };
      let used = 0;
      for (const t of terms) { const o = bondsNeeded(BY_SYMBOL.get(t)!.z); used += o; bonds.push({ a: ci, b: add(t), order: o }); }
      if (used !== bondsNeeded(central.z)) return { kind: 'error', reason: `${formula} cannot be drawn with every outer shell full (the ${central.name} atom would share ${used} pairs, not ${bondsNeeded(central.z)}).` };
    }
  }
  if (bonds.some((b) => b.order < 1 || b.order > 3)) return { kind: 'error', reason: `${formula} cannot be drawn with full outer shells.` };
  const lone = atoms.map((s, i) => {
    const z = BY_SYMBOL.get(s)!.z, shared = bonds.filter((b) => b.a === i || b.b === i).reduce((a, b) => a + b.order, 0);
    return outerElectrons(z) - shared;
  });
  if (lone.some((l) => l < 0)) return { kind: 'error', reason: `${formula} cannot be drawn with full outer shells.` };
  return { kind: 'covalent', molecule: { atoms, bonds, lone } };
}

// ── Chromatography ──

/** Rf = distance moved by the spot ÷ distance moved by the solvent. */
export const rf = (spot: number, front: number) => (front > 0 ? spot / front : 0);

// ── Energy profiles ──

export interface Profile { reactants: number; products: number; peak: number; catalysedPeak?: number }
/** ΔH = products − reactants; activation energy = peak − reactants. */
export function profileNumbers(p: Profile) {
  const dH = p.products - p.reactants;
  return { dH, ea: p.peak - p.reactants, eaReverse: p.peak - p.products, eaCatalysed: p.catalysedPeak !== undefined ? p.catalysedPeak - p.reactants : undefined, exothermic: dH < 0 };
}

/** A number as ECZ prints it: rounded to 2 decimal places, no trailing zeros. */
export const fmtChem = (v: number, dp = 2) => String(Number(v.toFixed(dp)));

// ───────────────────────────── Reactivity series ─────────────────────────────

/** The reactivity series (most reactive first), as ECZ teaches it, with hydrogen's place. */
export const REACTIVITY = ['K', 'Na', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Pb', 'H', 'Cu', 'Ag', 'Au'];
/**
 * What a metal does in dilute hydrochloric (or sulphuric) acid: how fast it
 * gives off hydrogen (0 none … 5 explosive), in words. Null for an element not in the series.
 */
export function acidReaction(metal: string): { rate: number; words: string; rank: number } | null {
  const e = element(metal) ?? ELEMENTS.find((x) => x.name === metal.trim().toLowerCase());
  if (!e) return null;
  const rank = REACTIVITY.indexOf(e.symbol);
  if (rank < 0 || e.symbol === 'H') return null;
  const table: Record<string, [number, string]> = {
    K: [5, 'reacts explosively (never done in the laboratory)'], Na: [5, 'reacts violently (never done in the laboratory)'], Ca: [4, 'reacts vigorously: rapid effervescence of hydrogen'],
    Mg: [4, 'reacts vigorously: rapid effervescence of hydrogen, the tube gets warm'], Al: [2, 'reacts slowly at first (protective oxide layer), then steadily'], Zn: [3, 'reacts steadily: moderate effervescence of hydrogen'],
    Fe: [2, 'reacts slowly: a few bubbles of hydrogen'], Pb: [1, 'reacts very slowly (hardly any bubbles)'], Cu: [0, 'no reaction: copper is below hydrogen in the reactivity series'],
    Ag: [0, 'no reaction: silver is below hydrogen'], Au: [0, 'no reaction: gold is below hydrogen'],
  };
  const [rate, words] = table[e.symbol];
  return { rate, words: `${e.name[0].toUpperCase()}${e.name.slice(1)} ${words}`, rank };
}

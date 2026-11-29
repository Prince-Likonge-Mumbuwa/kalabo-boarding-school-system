// @/components/ai/figures/render/chem.ts — the Chemistry figures that are
// worked out from the chemistry (chemMath.ts), so the drawing and the marking
// key always agree:
//   periodic        a Periodic Table grid with letters standing for elements
//   atom            atoms drawn as a nucleus and shells of electrons
//   bonding         dot-and-cross diagrams of ionic and covalent compounds
//   energy-profile  energy profile / energy level diagrams (ΔH, activation energy, catalyst)
//   chromatogram    a paper chromatogram: baseline, spots, solvent front
//   particles       particle diagrams: solid / liquid / gas, element / compound / mixture, alloy
import type { AtomSpec, BondingSpec, ChromatogramSpec, EnergyProfileSpec, ParticlesSpec, PeriodicSpec } from '../spec';
import { ELEMENTS, element, position, shells, structureOf, subscripts, type Bond } from '../chemMath';
import { FONT, INK, n, svg, text, uid } from './svg';

const L = (x1: number, y1: number, x2: number, y2: number, o: { w?: number; dash?: string } = {}) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${o.w ?? 1.3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const ring = (cx: number, cy: number, r: number, o: { fill?: string; w?: number; dash?: string } = {}) =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${o.fill ?? 'none'}" stroke="${INK}" stroke-width="${o.w ?? 1.2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const dotE = (x: number, y: number) => `<circle cx="${n(x)}" cy="${n(y)}" r="2.8" fill="${INK}"/>`;
const crossE = (x: number, y: number) => L(x - 3, y - 3, x + 3, y + 3, { w: 1.4 }) + L(x - 3, y + 3, x + 3, y - 3, { w: 1.4 });
const mark = (x: number, y: number, own: 'dot' | 'cross') => (own === 'dot' ? dotE(x, y) : crossE(x, y));

// ───────────────────────────── Periodic Table ─────────────────────────────

export function renderPeriodic(spec: PeriodicSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const short = (spec.range ?? 'first-20') === 'first-20';
  const periods = short ? 4 : spec.range === 'to-krypton' ? 4 : 6;
  const cols = short ? 8 : 18;
  const cw = short ? 54 : 34, ch = short ? 44 : 34, x0 = 40, y0 = 46;
  const out: string[] = [];
  // Every box of the real table in the periods shown (the short table: groups I–0 only).
  const slots: [number, number][] = [];
  for (let p = 1; p <= periods; p++) for (let c = 1; c <= 18; c++) {
    const exists = p === 1 ? c === 1 || c === 18 : p <= 3 ? c <= 2 || c >= 13 : true;
    if (exists && (!short || c <= 2 || c >= 13)) slots.push([c, p]);
  }
  const col = (c: number) => (short ? (c <= 2 ? c : c - 10) : c);
  const inTable = (z: number) => { const p = position(z); return !!p && p.period <= periods && (!short || p.column <= 2 || p.column >= 13); };
  const letterAt = new Map<string, string>();
  for (const [letter, sym] of Object.entries(spec.letters ?? {})) {
    const e = element(sym);
    if (!e) { problems.push(`"${sym}" (for letter ${letter}) is not an element the app knows.`); continue; }
    if (!inTable(e.z)) { problems.push(`${e.name} (letter ${letter}) is not in the part of the Periodic Table drawn; use "range": "${e.z <= 36 ? 'to-krypton' : 'full'}".`); continue; }
    const p = position(e.z)!;
    letterAt.set(`${p.column},${p.period}`, letter);
  }
  const shown = new Map<string, string>();
  for (const e of ELEMENTS) {
    const p = position(e.z);
    if (p && (spec.allSymbols || (spec.showSymbols ?? []).some((x) => element(x)?.z === e.z))) shown.set(`${p.column},${p.period}`, e.symbol);
  }
  for (const [c, p] of slots) {
    const x = x0 + (col(c) - 1) * cw, y = y0 + (p - 1) * ch, key = `${c},${p}`;
    out.push(`<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="#fff" stroke="${INK}" stroke-width="1"/>`);
    const letter = letterAt.get(key);
    if (letter) out.push(text(x + cw / 2, y + ch / 2 + 6, letter, { size: short ? 18 : 15, anchor: 'middle', weight: 'bold' }));
    else if (shown.has(key)) out.push(text(x + cw / 2, y + ch / 2 + 5, shown.get(key)!, { size: short ? 14 : 11, anchor: 'middle' }));
  }
  if (spec.groupNumbers !== false) {
    const heads: [number, string][] = short ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', '0'].map((g, i) => [i + 1, g]) : [[1, 'I'], [2, 'II'], [13, 'III'], [14, 'IV'], [15, 'V'], [16, 'VI'], [17, 'VII'], [18, '0']];
    for (const [c, g] of heads) out.push(text(x0 + (c - 1) * cw + cw / 2, y0 - 10, g, { size: 13, anchor: 'middle', weight: 'bold' }));
  }
  if (spec.periodNumbers !== false) for (let p = 1; p <= periods; p++) out.push(text(x0 - 12, y0 + (p - 1) * ch + ch / 2 + 5, String(p), { size: 13, anchor: 'middle' }));
  return { svg: svg(x0 + cols * cw + 16, y0 + periods * ch + 14, out.join(''), spec.title), problems };
}

// ───────────────────────────── Atoms ─────────────────────────────

/**
 * Where electron j of `count` sits on a shell of radius r, as textbooks draw
 * them: up to 8 in pairs at the top, bottom, right and left (filling top and
 * bottom first); bigger shells (18) evenly round the circle.
 */
function shellAngle(j: number, count: number, r: number): number {
  if (count > 8) return -Math.PI / 2 + (2 * Math.PI * j) / count;
  const spots = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
  const spot = j % 4, k = Math.floor(j / 4);
  const pairOpen = 9 / r; // half the gap between the two electrons of a pair
  const filled = Math.floor(count / 4) + (spot < count % 4 ? 1 : 0); // electrons at this spot (1 or 2)
  return spots[spot] + (filled === 2 ? (k ? pairOpen : -pairOpen) : 0);
}

/** One atom (or ion) with all its shells, centred at (cx, cy). Returns its outer radius. */
function drawAtom(out: string[], cx: number, cy: number, z: number, o: { mass?: number; charge?: number; nucleus?: boolean; outerOnly?: boolean; symbol?: string; own?: 'dot' | 'cross' }) {
  const s = shells(z).slice();
  const q = o.charge ?? 0;
  // An ion: electrons lost from or gained into the outer shell.
  if (q > 0) { s[s.length - 1] -= q; if (s[s.length - 1] === 0) s.pop(); }
  if (q < 0) s[s.length - 1] -= q;
  const show = o.outerOnly ? [s.length - 1] : s.map((_, i) => i);
  const r0 = 16, step = 17;
  out.push(ring(cx, cy, r0 - 2, { fill: '#fff', w: 1.4 }));
  const e = element(z)!;
  if (o.nucleus && o.mass) out.push(text(cx, cy - 1, `${z}p`, { size: 9.5, anchor: 'middle' }), text(cx, cy + 9, `${o.mass - z}n`, { size: 9.5, anchor: 'middle' }));
  else out.push(text(cx, cy + 5, o.symbol ?? e.symbol, { size: 13, anchor: 'middle', weight: 'bold' }));
  let r = r0;
  show.forEach((i, k) => {
    r = r0 + step * (o.outerOnly ? 1 : k + 1);
    out.push(ring(cx, cy, r));
    const count = s[i];
    for (let j = 0; j < count; j++) {
      const a = shellAngle(j, count, r);
      out.push(mark(cx + r * Math.cos(a), cy + r * Math.sin(a), o.own ?? 'cross'));
    }
  });
  return r;
}

export function renderAtom(spec: AtomSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const atoms = spec.atoms ?? [];
  const out: string[] = [];
  let x = 20;
  const H = 260;
  atoms.forEach((a) => {
    const e = element(a.element);
    if (!e) { problems.push(`"${a.element}" is not an element the app knows.`); return; }
    const nShells = spec.shells === 'outer' ? 1 : shells(e.z).length - ((a.charge ?? 0) > 0 && shells(e.z).at(-1)! <= (a.charge ?? 0) ? 1 : 0);
    const R = 16 + 17 * nShells;
    const cx = x + R + 10, cy = 120;
    drawAtom(out, cx, cy, e.z, { mass: a.mass, charge: a.charge, nucleus: a.nucleus ?? Boolean(a.mass), outerOnly: spec.shells === 'outer', symbol: a.label ? '' : undefined });
    if (a.charge) out.push(text(cx + R + 4, cy - R + 8, `${Math.abs(a.charge) > 1 ? Math.abs(a.charge) : ''}${a.charge > 0 ? '+' : '−'}`, { size: 14, weight: 'bold' }));
    out.push(text(cx, cy + R + 26, a.label ?? `${e.name[0].toUpperCase()}${e.name.slice(1)}`, { size: 14, anchor: 'middle', weight: a.label ? 'bold' : undefined }));
    x = cx + R + 40;
  });
  out.push(text(20, H - 14, spec.key === false ? '' : '× = electron', { size: 11 }));
  return { svg: svg(Math.max(x, 200), H, out.join(''), spec.title), problems };
}

// ───────────────────────────── Dot-and-cross ─────────────────────────────

export function renderBonding(spec: BondingSpec): { svg: string; problems: string[] } {
  const st = structureOf(spec.compound);
  const out: string[] = [];
  const name = (sym: string) => spec.labels?.[sym] ?? sym;
  if (st.kind === 'error') return { svg: '', problems: [st.reason] };
  if (st.kind === 'ionic') {
    // Each ion in square brackets with its charge; the metal ion's new outer shell, the non-metal ion's own (●) and gained (×) electrons.
    const [m, x] = st.solid.ions;
    const order: { z: number; sym: string; charge: number }[] = [];
    // Put the metal ions in the middle when there are two of the other (CaCl₂: Cl⁻ Ca²⁺ Cl⁻).
    const list = [...Array(m.count)].map(() => ({ z: m.z, sym: m.symbol, charge: m.charge }));
    const others = [...Array(x.count)].map(() => ({ z: x.z, sym: x.symbol, charge: x.charge }));
    if (others.length === 2 && list.length === 1) order.push(others[0], list[0], others[1]);
    else if (list.length === 2 && others.length === 1) order.push(list[0], others[0], list[1]);
    else order.push(...list, ...others);
    let cx = 30;
    const outerOnly = spec.outerOnly !== false;
    for (const ion of order) {
      const all = shells(ion.z).slice();
      if (ion.charge > 0) { all[all.length - 1] -= ion.charge; if (!all[all.length - 1]) all.pop(); }
      const nShown = outerOnly ? 1 : all.length;
      const R = 16 + 17 * nShown;
      const c = cx + R + 18, cy = 120;
      // Metal ion: its (new) outer shell drawn as the metal's own electrons; non-metal: gained electrons as the other symbol.
      const s = ion.charge > 0 ? all : (() => { const t = shells(ion.z).slice(); t[t.length - 1] -= ion.charge; return t; })();
      const show = outerOnly ? [s.length - 1] : s.map((_, i) => i);
      out.push(ring(c, cy, 14, { fill: '#fff', w: 1.4 }), text(c, cy + 5, name(ion.sym), { size: 13, anchor: 'middle', weight: 'bold' }));
      show.forEach((i, k) => {
        const r = 16 + 17 * (outerOnly ? 1 : k + 1);
        out.push(ring(c, cy, r));
        const count = s[i], gained = ion.charge < 0 && i === s.length - 1 ? -ion.charge : 0;
        for (let j = 0; j < count; j++) {
          const a = shellAngle(j, count, r);
          const isGained = j >= count - gained;
          out.push(mark(c + r * Math.cos(a), cy + r * Math.sin(a), ion.charge > 0 ? 'cross' : isGained ? 'cross' : 'dot'));
        }
      });
      // Brackets and the charge.
      const B = R + 8;
      out.push(`<path d="M${n(c - B + 6)},${n(cy - B)} L${n(c - B)},${n(cy - B)} L${n(c - B)},${n(cy + B)} L${n(c - B + 6)},${n(cy + B)} M${n(c + B - 6)},${n(cy - B)} L${n(c + B)},${n(cy - B)} L${n(c + B)},${n(cy + B)} L${n(c + B - 6)},${n(cy + B)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`);
      out.push(text(c + B + 4, cy - B + 10, `${Math.abs(ion.charge) > 1 ? Math.abs(ion.charge) : ''}${ion.charge > 0 ? '+' : '−'}`, { size: 15, weight: 'bold' }));
      cx = c + B + 16;
    }
    out.push(text(30, 228, `× = electron from ${name(m.symbol)}   ● = electron of ${name(x.symbol)}`, { size: 11 }));
    return { svg: svg(cx + 20, 240, out.join(''), spec.title), problems: [] };
  }
  // Covalent: atoms placed on a grid; bonded atoms' outer shells overlap; shared pairs in the overlap.
  const { atoms, bonds, lone } = st.molecule;
  const R = 30, D = 48; // shell radius, distance between bonded centres
  const pos: [number, number][] = atoms.map(() => [0, 0]);
  const placed = new Set<number>([0]);
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, -1], [0, 1]];
  const used = new Map<number, Set<string>>();
  const take = (i: number, d: [number, number]) => { const k = d.join(','); if (!used.has(i)) used.set(i, new Set()); used.get(i)!.add(k); };
  // Two centres (C₂H₄): the second centre to the right of the first.
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    const mine = bonds.filter((b) => (b.a === i || b.b === i) && !placed.has(b.a === i ? b.b : b.a));
    // Heavier partners first, so a C–C bond lies along the row.
    mine.sort((p, q) => Number(atoms[p.a === i ? p.b : p.a] === 'H') - Number(atoms[q.a === i ? q.b : q.a] === 'H'));
    for (const b of mine) {
      const j = b.a === i ? b.b : b.a;
      const d = dirs.find((dd) => !used.get(i)?.has(dd.join(',')));
      if (!d) continue;
      take(i, d); take(j, [-d[0], -d[1]]);
      pos[j] = [pos[i][0] + d[0] * D, pos[i][1] + d[1] * D];
      placed.add(j);
      queue.push(j);
    }
  }
  const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1]);
  const ox = 40 + R - Math.min(...xs), oy = 40 + R - Math.min(...ys);
  const W = Math.max(...xs) - Math.min(...xs) + 2 * R + 80, H = Math.max(...ys) - Math.min(...ys) + 2 * R + 90;
  const P = (i: number): [number, number] => [pos[i][0] + ox, pos[i][1] + oy];
  // Who owns which mark: the first atom's electrons are dots, every other atom's crosses (H atoms crosses).
  const own = (i: number): 'dot' | 'cross' => (i === 0 ? 'dot' : 'cross');
  atoms.forEach((_, i) => out.push(ring(...P(i), R)));
  atoms.forEach((s, i) => out.push(text(P(i)[0], P(i)[1] + 5, name(s), { size: 14, anchor: 'middle', weight: 'bold' })));
  // Shared pairs: in the overlap, one mark from each atom per pair, pairs stacked across the bond.
  bonds.forEach((b: Bond) => {
    const [ax, ay] = P(b.a), [bx, by] = P(b.b);
    const mx = (ax + bx) / 2, my = (ay + by) / 2, ux = (bx - ax) / D, uy = (by - ay) / D, px = -uy, py = ux;
    for (let k = 0; k < b.order; k++) {
      const off = (k - (b.order - 1) / 2) * 9;
      out.push(mark(mx + px * off - ux * 4, my + py * off - uy * 4, own(b.a)), mark(mx + px * off + ux * 4, my + py * off + uy * 4, own(b.b)));
    }
  });
  // Lone electrons on the free sides of each atom, in pairs.
  atoms.forEach((_, i) => {
    let left = lone[i];
    const free = dirs.filter((d) => !used.get(i)?.has(d.join(',')));
    const [cx, cy] = P(i);
    for (const d of free) {
      if (left <= 0) break;
      const k = Math.min(2, left);
      const px = -d[1], py = d[0];
      for (let j = 0; j < k; j++) { const off = (j - (k - 1) / 2) * 10; out.push(mark(cx + d[0] * R + px * off, cy + d[1] * R + py * off, own(i))); }
      left -= k;
    }
  });
  const syms = [...new Set(atoms)];
  out.push(text(20, H - 14, `● = electron of ${name(atoms[0])}   × = electron of ${syms.filter((s) => s !== atoms[0]).map(name).join(', ') || `the other ${name(atoms[0])}`}`, { size: 11 }));
  return { svg: svg(Math.max(W, 260), H, out.join(''), spec.title ?? subscripts(spec.compound)), problems: [] };
}

// ───────────────────────────── Energy profiles ─────────────────────────────

export function renderEnergyProfile(spec: EnergyProfileSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const id = uid('ep');
  // Energies: given levels, or built from ΔH and the activation energy.
  let R: number, Pd: number, peak: number, cpk: number | undefined;
  if (spec.levels) ({ reactants: R, products: Pd, peak } = spec.levels), (cpk = spec.levels.catalysedPeak);
  else {
    const dH = spec.dH ?? -100, ea = spec.ea ?? Math.abs(dH) * 1.6;
    R = dH < 0 ? -dH : 0; Pd = R + dH; peak = R + ea;
    cpk = spec.catalysed ? R + (spec.eaCatalysed ?? ea * 0.55) : undefined;
  }
  if (peak <= Math.max(R, Pd)) problems.push('The peak (activation energy) must be above both the reactants and the products.');
  const lo = Math.min(R, Pd, 0), hi = Math.max(peak, R, Pd);
  const x0 = 70, x1 = 500, top = 40, bot = 300;
  const Y = (e: number) => bot - 20 - ((e - lo) / (hi - lo || 1)) * (bot - top - 50);
  const out: string[] = [`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${INK}"/></marker></defs>`];
  out.push(L(x0, top - 10, x0, bot, { w: 1.6 }), L(x0, bot, x1 + 20, bot, { w: 1.6 }));
  out.push(`<text x="20" y="${(top + bot) / 2}" font-family="${FONT}" font-size="13" text-anchor="middle" transform="rotate(-90 20 ${(top + bot) / 2})" fill="${INK}">Energy</text>`, text((x0 + x1) / 2, bot + 24, spec.style === 'level' ? '' : 'Progress of reaction', { size: 13, anchor: 'middle' }));
  if (spec.levels && spec.showValues !== false) for (const v of [...new Set([R, Pd, peak])]) out.push(L(x0 - 5, Y(v), x0, Y(v)), text(x0 - 8, Y(v) + 4, String(v), { size: 11, anchor: 'end' }));
  const rx0 = x0 + 20, rx1 = x0 + 120, px0 = x1 - 120, px1 = x1 - 10;
  out.push(L(rx0, Y(R), rx1, Y(R), { w: 2.2 }), L(px0, Y(Pd), px1, Y(Pd), { w: 2.2 }));
  out.push(text((rx0 + rx1) / 2, Y(R) - 8, spec.reactants ?? 'reactants', { size: 12, anchor: 'middle', halo: true }));
  out.push(text((px0 + px1) / 2, Y(Pd) + (Pd < R ? 18 : -8), spec.products ?? 'products', { size: 12, anchor: 'middle', halo: true }));
  const hump = (pk: number, dash?: string) => {
    const mx = (rx1 + px0) / 2;
    return `<path d="M${rx1},${n(Y(R))} C${n(rx1 + 50)},${n(Y(R))} ${n(mx - 60)},${n(Y(pk))} ${n(mx)},${n(Y(pk))} S${n(px0 - 50)},${n(Y(Pd))} ${px0},${n(Y(Pd))}" fill="none" stroke="${INK}" stroke-width="1.8"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  };
  if (spec.style !== 'level') out.push(hump(peak));
  if (cpk !== undefined && spec.style !== 'level') out.push(hump(cpk, '6 4'));
  const lbl = spec.labels ?? {};
  const arrowV = (x: number, ya: number, yb: number, word: string) => {
    out.push(`<line x1="${x}" y1="${n(Y(ya))}" x2="${x}" y2="${n(Y(yb))}" stroke="${INK}" stroke-width="1.2" marker-end="url(#${id})"/>`);
    if (word) out.push(text(x + 6, (Y(ya) + Y(yb)) / 2 + 4, word, { size: 13, weight: /^[A-Z]$/.test(word) ? 'bold' : undefined, halo: true }));
  };
  // ΔH from the reactants' level to the products' level, on the right.
  out.push(L(px0 - 20, Y(R), px0 + 10, Y(R), { w: 0.8, dash: '3 3' }));
  arrowV(px0 + 4, R, Pd, lbl.dH ?? (spec.levels || spec.dH === undefined ? 'ΔH' : `ΔH = ${spec.dH > 0 ? '+' : ''}${spec.dH} ${spec.unit ?? 'kJ/mol'}`));
  if (spec.style !== 'level') {
    const mx = (rx1 + px0) / 2;
    out.push(L(rx1, Y(R), mx + 2, Y(R), { w: 0.8, dash: '3 3' }));
    arrowV(mx - 18, R, peak, lbl.ea ?? 'Ea');
    if (cpk !== undefined) arrowV(mx + 18, R, cpk, lbl.eaCatalysed ?? 'Ea (catalysed)');
  }
  return { svg: svg(x1 + 40, bot + 36, out.join(''), spec.title), problems };
}

// ───────────────────────────── Chromatogram ─────────────────────────────

export function renderChromatogram(spec: ChromatogramSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const samples = spec.samples ?? [];
  const front = spec.front ?? 10;
  const lane = 56, x0 = 50, w = Math.max(samples.length, 1) * lane + 30, base = 300, scale = 220 / front;
  const Y = (cm: number) => base - cm * scale;
  const out: string[] = [];
  out.push(`<rect x="${x0}" y="${Y(front) - 22}" width="${w}" height="${base - Y(front) + 52}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
  out.push(L(x0, base, x0 + w, base, { w: 1, dash: '4 3' }), text(x0 + w + 6, base + 4, 'baseline', { size: 11 }));
  if (spec.showFront !== false) out.push(L(x0, Y(front), x0 + w, Y(front), { w: 1, dash: '6 3' }), text(x0 + w + 6, Y(front) + 4, 'solvent front', { size: 11 }));
  samples.forEach((s, i) => {
    const cx = x0 + 15 + lane * i + lane / 2;
    out.push(L(cx - 4, base - 4, cx + 4, base + 4, { w: 1.2 }), L(cx - 4, base + 4, cx + 4, base - 4, { w: 1.2 }));
    for (const d of s.spots) {
      if (d < 0 || d > front) problems.push(`Sample ${s.name}: a spot at ${d} cm is outside the paper (0 to ${front} cm).`);
      out.push(`<ellipse cx="${n(cx)}" cy="${n(Y(d))}" rx="9" ry="6" fill="#9a9a9a" stroke="${INK}" stroke-width="1"/>`);
    }
    out.push(text(cx, base + 22, s.name, { size: 13, anchor: 'middle', weight: 'bold' }));
  });
  if (spec.showScale) {
    for (let c = 0; c <= front; c++) out.push(L(x0 - 10, Y(c), x0 - (c % 5 ? 4 : 0), Y(c), { w: 0.9 }), c % 2 ? '' : text(x0 - 14, Y(c) + 4, String(c), { size: 10, anchor: 'end' }));
    out.push(text(x0 - 14, Y(front) - 12, 'cm', { size: 10, anchor: 'end' }));
  }
  return { svg: svg(x0 + w + 90, base + 40, out.join(''), spec.title), problems };
}

// ───────────────────────────── Particles ─────────────────────────────

const KINDS: Record<string, string> = {
  solid: 'solid', liquid: 'liquid', gas: 'gas', 'element-atoms': 'an element (single atoms)', 'element-molecules': 'an element (molecules)',
  compound: 'a compound', 'mixture-elements': 'a mixture of elements', mixture: 'a mixture of an element and a compound', alloy: 'an alloy', metal: 'a pure metal',
};
export const PARTICLE_KINDS = Object.keys(KINDS);

/** The particles of one box of kind `kind` (side S) with its top-left corner at (x, y). Returns false for an unknown kind. */
export function particleBox(out: string[], x: number, y: number, S: number, kind: string, rnd: () => number): boolean {
  const A = (cx: number, cy: number, r = 7, f = '#fff') => ring(cx, cy, r, { fill: f, w: 1.1 });
  const pairAt = (cx: number, cy: number, f1: string, f2: string, rot: number) => A(cx - 5 * Math.cos(rot), cy - 5 * Math.sin(rot), 6, f1) + A(cx + 5 * Math.cos(rot), cy + 5 * Math.sin(rot), 6, f2);
  const k = S / 120; // the boxes were designed 120 px wide
  const scatter = (count: number, draw: (cx: number, cy: number, i: number) => string) => {
    const pts: [number, number][] = [];
    for (let t = 0; pts.length < count && t < 400; t++) { const p: [number, number] = [x + 16 * k + rnd() * (S - 32 * k), y + 16 * k + rnd() * (S - 32 * k)]; if (pts.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 26 * k)) pts.push(p); }
    pts.forEach((p, i) => out.push(draw(p[0], p[1], i)));
  };
  const cells = Math.max(4, Math.round(6 * k)), step = (S - 12) / cells, r0 = Math.min(8, step * 0.44);
  switch (kind) {
    case 'solid': case 'metal': for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) out.push(A(x + 6 + step / 2 + c * step, y + 6 + step / 2 + r * step, r0)); break;
    case 'alloy': for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) out.push((r * cells + c) % 7 === 3 ? A(x + 6 + step / 2 + c * step, y + 6 + step / 2 + r * step, r0 * 0.62, INK) : A(x + 6 + step / 2 + c * step, y + 6 + step / 2 + r * step, r0)); break;
    case 'liquid': {
      for (let r = 0; r < Math.round(cells * 0.67); r++) for (let c = 0; c < cells; c++) if ((r * 7 + c) % 5 !== 2) out.push(A(x + 6 + step / 2 + c * step + (rnd() - 0.5) * 5 * k, y + S - 6 - step / 2 - r * step * 0.95 + (rnd() - 0.5) * 4 * k, r0));
      break;
    }
    case 'gas': scatter(Math.max(5, Math.round(7 * k)), (cx, cy) => A(cx, cy, r0)); break;
    case 'element-atoms': scatter(8, (cx, cy) => A(cx, cy, 7)); break;
    case 'element-molecules': scatter(6, (cx, cy) => pairAt(cx, cy, '#fff', '#fff', rnd() * 3)); break;
    case 'compound': scatter(6, (cx, cy) => pairAt(cx, cy, '#fff', '#777', rnd() * 3)); break;
    case 'mixture-elements': scatter(8, (cx, cy, i) => (i % 2 ? A(cx, cy, 7, '#777') : A(cx, cy, 7))); break;
    case 'mixture': scatter(7, (cx, cy, i) => (i % 2 ? pairAt(cx, cy, '#fff', '#777', rnd() * 3) : A(cx, cy, 7, '#777'))); break;
    default: return false;
  }
  return true;
}

export function renderParticles(spec: ParticlesSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const boxes = spec.boxes ?? [];
  const S = 120, gap = 26;
  const out: string[] = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  boxes.forEach((b, i) => {
    const x = 20 + i * (S + gap), y = 20;
    out.push(`<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
    if (!particleBox(out, x, y, S, b.kind, rnd)) problems.push(`Unknown particle diagram "${b.kind}".`);
    out.push(text(x + S / 2, y + S + 22, b.label ?? KINDS[b.kind] ?? '', { size: b.label && b.label.length <= 2 ? 15 : 12, anchor: 'middle', weight: b.label && b.label.length <= 2 ? 'bold' : undefined }));
  });
  return { svg: svg(20 + boxes.length * (S + gap) + 4, S + 60, out.join(''), spec.title), problems };
}

// @/components/ai/figures/render/structure.ts — displayed (full structural)
// formulae as ECZ prints them: every atom and every bond, each C–H drawn, the
// main chain straight across, branches and =O up or down, hydrogens around
// them. Also addition-polymer chains (with [ ]n brackets or open ends) and
// condensation polymers / soaps drawn with boxes for the carbon chains.
// The chemistry (reading SMILES, hydrogens, names) is in organicMath.ts.
import type { StructureSpec } from '../spec';
import { BLOCK_POLYMERS, additionPolymer, hydrogens, neighbours, parseSmiles, valenceProblems, type OMol, type Piece } from '../organicMath';
import { INK, n, svg, text } from './svg';

const S = 42; // one bond length, px
const R = 8.5; // space kept clear around an atom's letter

type V = [number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const perp = (d: V): [V, V] => [[d[1], -d[0]], [-d[1], d[0]]];
const UP: V = [0, -1], DOWN: V = [0, 1], LEFT: V = [-1, 0], RIGHT: V = [1, 0];
const same = (a: V, b: V) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

interface Laid {
  pos: Map<number, V>;
  /** Hydrogens drawn as atoms: [owner, position]. */
  hs: [number, V][];
  /** Atoms whose hydrogens did not fit and are written into the label (CH₂, OH). */
  condensed: Set<number>;
}

/** The longest chain of non-hydrogen atoms (the molecule is a tree), preferring carbons and not ending on =O. */
function backbone(m: OMol, part: number[]): number[] {
  const inPart = new Set(part);
  const far = (start: number) => {
    const prev = new Map<number, number>([[start, -1]]);
    const dist = new Map<number, number>([[start, 0]]);
    const todo = [start];
    while (todo.length) {
      const i = todo.shift()!;
      for (const { j } of neighbours(m, i)) if (inPart.has(j) && !dist.has(j)) { dist.set(j, dist.get(i)! + 1); prev.set(j, i); todo.push(j); }
    }
    return { prev, dist };
  };
  const ends = part.filter((i) => neighbours(m, i).length <= 1);
  let best: number[] = [part[0]];
  let bestScore = -Infinity;
  for (const a of ends.length ? ends : part) {
    const { prev, dist } = far(a);
    for (const b of ends.length ? ends : part) {
      if (!dist.has(b)) continue;
      const p: number[] = [];
      for (let i = b; i !== -1; i = prev.get(i)!) p.unshift(i);
      const endOnDouble = [p[0], p[p.length - 1]].filter((e) => p.length > 1 && neighbours(m, e).some((x) => x.order === 2) && m.atoms[e].el !== 'C').length;
      const score = p.length * 100 + p.filter((i) => m.atoms[i].el === 'C' || m.atoms[i].open).length * 2 - endOnDouble * 150;
      if (score > bestScore) { bestScore = score; best = p; }
    }
  }
  return best;
}

function layout(m: OMol, part: number[], fixedChain?: number[]): Laid {
  const chain = fixedChain ?? backbone(m, part);
  const pos = new Map<number, V>();
  chain.forEach((a, k) => pos.set(a, [k, 0]));
  const taken: V[] = chain.map((_, k) => [k, 0]);
  const free = (p: V) => taken.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.7);
  const dirOf = new Map<number, V>(); // the direction each branch atom was placed in
  const shortBranch = new Set<number>();
  const placeSub = (atom: number, from: number, dir: V) => {
    const kids = neighbours(m, atom).filter((x) => x.j !== from && !pos.has(x.j));
    const [p1, p2] = perp(dir);
    const tries: V[] = [dir, p1, p2];
    for (const { j } of kids) {
      const at = pos.get(atom)!;
      let placed = false;
      for (const d of tries) {
        const q = add(at, d);
        if (free(q)) { pos.set(j, q); taken.push(q); dirOf.set(j, d); placed = true; placeSub(j, atom, d); break; }
      }
      if (!placed) { const q = add(at, dir); pos.set(j, q); taken.push(q); dirOf.set(j, dir); placeSub(j, atom, dir); }
    }
  };
  // Branches off the main chain: up first, then down; an end atom may also continue outwards.
  let lastUp = -2;
  chain.forEach((a, k) => {
    const kids = neighbours(m, a).filter((x) => !pos.has(x.j));
    const outward: V | null = k === 0 ? LEFT : k === chain.length - 1 ? RIGHT : null;
    const order: V[] = lastUp === k - 1 ? [DOWN, UP] : [UP, DOWN];
    if (outward) order.push(outward);
    kids.forEach(({ j }, idx) => {
      const d = order[idx] ?? UP;
      const heavyKids = neighbours(m, j).length > 1;
      // In a polymer chain a methyl (or other one-carbon) branch is written CH₃, one bond away.
      const short = !!fixedChain && m.atoms[j].el === 'C' && !heavyKids;
      if (short) shortBranch.add(j);
      // A carbon branch (or one carrying atoms of its own) stands two bonds away, clear of the chain's own H atoms; –OH, =O and –Cl sit next to the chain.
      const len = !short && (heavyKids || (m.atoms[j].el === 'C' && hydrogens(m, j) > 0)) && !same(d, outward ?? [9, 9]) ? 2 : 1;
      const q = add([k, 0], d, len);
      pos.set(j, q); taken.push(q); dirOf.set(j, d);
      if (same(d, UP) && len === 2) lastUp = k;
      placeSub(j, a, d);
    });
  });
  for (const i of part) if (!pos.has(i)) { const q: V = [chain.length + 1, 0]; pos.set(i, q); taken.push(q); }

  // Hydrogens: the main chain's go outward at the ends, then up and down; a branch's continue its direction, then to the sides.
  const hs: [number, V][] = [];
  const condensed = new Set<number>();
  for (const i of [...chain, ...part.filter((x) => !chain.includes(x))]) {
    const count = hydrogens(m, i);
    if (!count) continue;
    if (shortBranch.has(i)) { condensed.add(i); continue; }
    const at = pos.get(i)!;
    const used = neighbours(m, i).map(({ j }) => { const q = pos.get(j)!; const l = Math.hypot(q[0] - at[0], q[1] - at[1]); return [(q[0] - at[0]) / l, (q[1] - at[1]) / l] as V; });
    const k = chain.indexOf(i);
    let cands: V[];
    if (k >= 0) cands = [k === 0 ? LEFT : RIGHT, UP, DOWN, k === 0 ? RIGHT : LEFT];
    else { const d = dirOf.get(i) ?? UP; const [p1, p2] = perp(d); cands = [d, p1, p2]; }
    if (chain.length === 1 && k === 0) cands = [LEFT, RIGHT, UP, DOWN];
    const spots: V[] = [];
    for (const d of cands) {
      if (spots.length === count) break;
      if (used.some((u) => same(u, d))) continue;
      const q = add(at, d);
      if (!free(q)) continue;
      spots.push(q);
    }
    if (spots.length < count) { condensed.add(i); continue; }
    for (const q of spots) { hs.push([i, q]); taken.push(q); }
  }
  return { pos, hs, condensed };
}

const SUPS: Record<string, string> = { '+': '⁺', '-': '⁻' };
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
function atomLabel(m: OMol, i: number, condensed: boolean): string {
  const a = m.atoms[i];
  let s = a.el;
  if (condensed) { const h = hydrogens(m, i); if (h) s += 'H' + (h > 1 ? SUBS[h] : ''); }
  if (a.charge) s += (Math.abs(a.charge) > 1 ? String(Math.abs(a.charge)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]) : '') + SUPS[a.charge > 0 ? '+' : '-'];
  return s;
}

/** A bond between two points, its ends kept clear of the letters; double and triple bonds as parallel lines. */
function bondLines(p: V, q: V, order: number, trimP: number, trimQ: number): string {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const a: V = [p[0] + ux * trimP, p[1] + uy * trimP], b: V = [q[0] - ux * trimQ, q[1] - uy * trimQ];
  const offs = order === 2 ? [-2.6, 2.6] : order === 3 ? [-4, 0, 4] : [0];
  return offs.map((o) => `<line x1="${n(a[0] - uy * o)}" y1="${n(a[1] + ux * o)}" x2="${n(b[0] - uy * o)}" y2="${n(b[1] + ux * o)}" stroke="${INK}" stroke-width="1.4"/>`).join('');
}

interface Piece2D { w: number; h: number; body: string }

/** One molecule (or ion pair) as a drawing. */
function drawMolecule(m: OMol, fixedChain?: number[], brackets?: boolean): Piece2D {
  // Pieces separated by "." (a soap's Na⁺) sit side by side.
  const parts: number[][] = [];
  {
    const seen = new Set<number>();
    m.atoms.forEach((_, s) => {
      if (seen.has(s)) return;
      const part: number[] = []; const todo = [s]; seen.add(s);
      while (todo.length) { const i = todo.pop()!; part.push(i); for (const { j } of neighbours(m, i)) if (!seen.has(j)) { seen.add(j); todo.push(j); } }
      parts.push(part.sort((a, b) => a - b));
    });
    parts.sort((a, b) => b.length - a.length);
  }
  const all: { x: number; y: number; s: string; owner?: number }[] = [];
  const lines: string[] = [];
  let shift = 0;
  let minY = 0, maxY = 0;
  for (const part of parts) {
    const laid = layout(m, part, parts.length === 1 ? fixedChain : undefined);
    const xs = [...laid.pos.values(), ...laid.hs.map(([, q]) => q)].map((q) => q[0]);
    const minX = Math.min(...xs);
    const dx = shift - minX;
    const P = (q: V): V => [(q[0] + dx) * S, q[1] * S];
    for (const i of part) {
      const q = laid.pos.get(i)!;
      minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
      if (!m.atoms[i].open) all.push({ x: P(q)[0], y: P(q)[1], s: atomLabel(m, i, laid.condensed.has(i)), owner: i });
    }
    for (const [, q] of laid.hs) { all.push({ x: P(q)[0], y: P(q)[1], s: 'H' }); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); }
    const trim = (i: number) => (m.atoms[i].open ? 0 : R + (atomLabel(m, i, laid.condensed.has(i)).length > 2 ? 4 : 0));
    for (const b of m.bonds) {
      if (!laid.pos.has(b.a) || !laid.pos.has(b.b)) continue;
      const pa = P(laid.pos.get(b.a)!), pb = P(laid.pos.get(b.b)!);
      // An open end: a half-length bond sticking out of the chain.
      const ea = m.atoms[b.a].open ? add(pb, [(pa[0] - pb[0]) * 0.75 / S, (pa[1] - pb[1]) * 0.75 / S], S) : pa;
      const eb = m.atoms[b.b].open ? add(pa, [(pb[0] - pa[0]) * 0.75 / S, (pb[1] - pa[1]) * 0.75 / S], S) : pb;
      lines.push(bondLines(ea, eb, b.order, trim(b.a), trim(b.b)));
    }
    for (const [owner, q] of laid.hs) lines.push(bondLines(P(laid.pos.get(owner)!), P(q), 1, R, R));
    if (brackets && fixedChain && parts.length === 1) {
      // [ ]n across the two open bonds.
      const first = P(laid.pos.get(fixedChain[0])!), last = P(laid.pos.get(fixedChain[fixedChain.length - 1])!);
      const second = P(laid.pos.get(fixedChain[1])!), before = P(laid.pos.get(fixedChain[fixedChain.length - 2])!);
      const bx1 = (first[0] + second[0]) / 2 + 2, bx2 = (last[0] + before[0]) / 2 - 2;
      const top = minY * S - 14, bot = maxY * S + 14;
      lines.push(`<path d="M${n(bx1 + 6)},${n(top)} L${n(bx1)},${n(top)} L${n(bx1)},${n(bot)} L${n(bx1 + 6)},${n(bot)} M${n(bx2 - 6)},${n(top)} L${n(bx2)},${n(top)} L${n(bx2)},${n(bot)} L${n(bx2 - 6)},${n(bot)}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
      all.push({ x: bx2 + 8, y: bot + 6, s: 'n' });
    }
    shift += Math.max(...xs) - minX + 1.3;
  }
  const xs = all.map((a) => a.x), ys = all.map((a) => a.y);
  const x0 = Math.min(...xs, 0) - 26, y0 = Math.min(...ys, minY * S) - 24;
  const w = Math.max(...xs) - x0 + 26, h = Math.max(...ys, maxY * S) - y0 + 24;
  const body = `<g transform="translate(${n(-x0)},${n(-y0)})">${lines.join('')}${all.map((a) => text(a.x, a.y + 5, a.s, { size: a.s === 'n' ? 14 : 15, anchor: a.s === 'n' ? 'start' : 'middle', italic: a.s === 'n' })).join('')}</g>`;
  return { w, h, body };
}

const SHADE: Record<string, string> = { hatch: 'url(#st-hatch)', plain: '#fff', dots: 'url(#st-dots)', grid: 'url(#st-grid)' };

/** A condensation polymer, its monomers or a soap from boxes and atoms, all on one line. */
function drawPieces(pieces: Piece[], o: { open?: boolean; units?: number; brackets?: boolean }): Piece2D {
  const seq: Piece[] = [];
  const units = Math.max(1, Math.min(3, o.units ?? 1));
  for (let u = 0; u < units; u++) seq.push(...pieces);
  const out: string[] = [];
  let x = 0;
  const y = 0;
  const bond = (x1: number, x2: number) => `<line x1="${n(x1)}" y1="${y}" x2="${n(x2)}" y2="${y}" stroke="${INK}" stroke-width="1.4"/>`;
  if (o.open) { out.push(bond(x, x + 22)); x += 22; }
  const bracketAt: number[] = [];
  if (o.brackets) bracketAt.push(x - 8);
  seq.forEach((p, k) => {
    if (k > 0 || o.open) { if (k > 0) { out.push(bond(x, x + 18)); x += 18; } }
    if ('box' in p) {
      out.push(`<rect x="${n(x)}" y="${y - 11}" width="34" height="22" fill="${SHADE[p.box]}" stroke="${INK}" stroke-width="1.3"/>`);
      x += 34;
    } else if ('atom' in p) {
      const cx = x + 7;
      out.push(text(cx, y + 5, p.atom, { size: 15, anchor: 'middle' }));
      if (p.up) out.push(`<line x1="${cx - 2.5}" y1="${y - 10}" x2="${cx - 2.5}" y2="${y - 28}" stroke="${INK}" stroke-width="1.3"/><line x1="${cx + 2.5}" y1="${y - 10}" x2="${cx + 2.5}" y2="${y - 28}" stroke="${INK}" stroke-width="1.3"/>`, text(cx, y - 32, p.up, { size: 15, anchor: 'middle' }));
      if (p.down) out.push(`<line x1="${cx}" y1="${y + 10}" x2="${cx}" y2="${y + 26}" stroke="${INK}" stroke-width="1.3"/>`, text(cx, y + 41, p.down, { size: 15, anchor: 'middle' }));
      x += 14;
    } else if ('text' in p) {
      const w = p.text.length * 9 + 10;
      out.push(text(x + w / 2, y + 5, p.text, { size: 15, anchor: 'middle' }));
      x += w;
    }
  });
  if (o.open) { out.push(bond(x, x + 22)); x += 22; }
  if (o.brackets) {
    const b2 = x - 14;
    for (const [bx, dir] of [[bracketAt[0], 1], [b2, -1]] as [number, number][]) out.push(`<path d="M${n(bx + dir * 6)},-46 L${n(bx)},-46 L${n(bx)},48 L${n(bx + dir * 6)},48" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
    out.push(text(b2 + 6, 56, 'n', { size: 14, italic: true }));
  }
  return { w: x + 24, h: 120, body: `<g transform="translate(12,62)">${out.join('')}</g>` };
}

const DEFS = `<defs><pattern id="st-hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${INK}" stroke-width="1"/></pattern>`
  + `<pattern id="st-dots" patternUnits="userSpaceOnUse" width="5" height="5"><circle cx="2.5" cy="2.5" r="0.9" fill="${INK}"/></pattern>`
  + `<pattern id="st-grid" patternUnits="userSpaceOnUse" width="6" height="6"><path d="M0,0 L6,0 M0,0 L0,6" stroke="${INK}" stroke-width="0.8"/></pattern></defs>`;

export function renderStructure(spec: StructureSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const items: { d: Piece2D; label?: string; then?: string }[] = [];

  for (const [k, mol] of (spec.molecules ?? []).entries()) {
    const tag = mol.label ?? mol.name ?? `structure ${k + 1}`;
    if (!mol.smiles) { problems.push(`No structure was found for ${tag}.`); continue; }
    const r = parseSmiles(mol.smiles);
    if (!r.mol) { problems.push(`${tag}: ${r.error}`); continue; }
    problems.push(...valenceProblems(r.mol).map((p) => `${tag}: ${p}`));
    items.push({ d: drawMolecule(r.mol), label: mol.label, then: mol.then });
  }
  if (spec.polymer) {
    const r = parseSmiles(spec.polymer.monomer);
    if (!r.mol) problems.push(`Monomer: ${r.error}`);
    else {
      if (spec.polymer.showMonomer) items.push({ d: drawMolecule(r.mol), label: spec.polymer.monomerLabel, then: '→' });
      const p = additionPolymer(r.mol, spec.polymer.repeat ? 1 : spec.polymer.units ?? 3);
      if (!p.mol) problems.push(p.error!);
      else items.push({ d: drawMolecule(p.mol, p.backbone, !!spec.polymer.repeat), label: spec.polymer.label });
    }
  }
  for (const b of spec.blocks ?? []) {
    const info = BLOCK_POLYMERS[b.polymer];
    if (!info) { problems.push(`"${b.polymer}" is not a polymer this app draws with boxes (use: ${Object.keys(BLOCK_POLYMERS).join(', ')}).`); continue; }
    if (b.show === 'monomers' && info.monomerPieces.length) {
      info.monomerPieces.forEach((pc, k) => items.push({ d: drawPieces(pc, {}), label: k === info.monomerPieces.length - 1 ? b.label : undefined, then: k < info.monomerPieces.length - 1 ? 'and' : undefined }));
    } else items.push({ d: drawPieces(info.unit, { open: b.polymer !== 'soap', units: b.polymer === 'soap' ? 1 : b.units ?? (b.repeat || b.polymer === 'protein' ? 1 : 2), brackets: b.repeat && b.polymer !== 'soap' }), label: b.label });
  }
  if (!items.length) return { svg: '', problems: problems.length ? problems : ['The structure figure has nothing to draw.'] };

  // Lay the drawings out in rows (wrapping), each with its letter underneath and any "+", "→" or "and" between.
  const MAXW = 900, GAP = 26;
  const rows: { x: number; it: typeof items[number] }[][] = [[]];
  let x = 0;
  for (const it of items) {
    const sepW = it.then ? (it.then === 'and' ? 44 : 36) : 0;
    if (x > 0 && x + it.d.w > MAXW) { rows.push([]); x = 0; }
    rows[rows.length - 1].push({ x, it });
    x += it.d.w + sepW + GAP;
  }
  const out: string[] = [DEFS];
  let y = 8, W = 0;
  for (const row of rows) {
    const rh = Math.max(...row.map((r) => r.it.d.h));
    for (const { x: rx, it } of row) {
      const top = y + (rh - it.d.h) / 2;
      out.push(`<g transform="translate(${n(rx + 10)},${n(top)})">${it.d.body}</g>`);
      if (it.label) out.push(text(rx + 10 + it.d.w / 2, y + rh + 18, it.label, { size: 16, anchor: 'middle', weight: 'bold' }));
      if (it.then) out.push(text(rx + 10 + it.d.w + (it.then === 'and' ? 22 : 18), y + rh / 2 + 6, it.then, { size: it.then === 'and' ? 14 : 20, anchor: 'middle' }));
      W = Math.max(W, rx + 10 + it.d.w + (it.then ? 40 : 0));
    }
    y += rh + (row.some((r) => r.it.label) ? 32 : 10);
  }
  return { svg: svg(W + 10, y + 4, out.join(''), spec.title), problems };
}

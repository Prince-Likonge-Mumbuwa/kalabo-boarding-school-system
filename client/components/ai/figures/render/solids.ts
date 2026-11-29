// @/components/ai/figures/render/solids.ts — two more Chemistry figures:
//   lattice  giant structures: an ionic lattice (± ions, charges worked out
//            from the compound), metallic bonding (positive ions in a sea of
//            electrons), diamond and graphite
//   states   the change-of-state triangle (solid, liquid, gas with lettered
//            arrows), with words or with particle boxes at the corners
import type { LatticeSpec, StatesSpec } from '../spec';
import { element, ionCharge, ionText, structureOf } from '../chemMath';
import { particleBox } from './chem';
import { INK, n, svg, text } from './svg';

type P = [number, number];
const circ = (x: number, y: number, r: number, fill = '#fff', w = 1.2) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const line = (a: P, b: P, o: { w?: number; dash?: string } = {}) => `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${INK}" stroke-width="${o.w ?? 1.3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const chargeText = (q: number) => `${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}`;

/** Letters on parts of a lattice: a short leader from the part to the letter. */
function partLabels(out: string[], at: Record<string, { p: P; dir: P }>, labels: Record<string, string> | undefined, problems: string[]) {
  for (const [part, l] of Object.entries(labels ?? {})) {
    const a = at[part];
    if (!a) { problems.push(`This diagram has no part "${part}" (parts: ${Object.keys(at).join(', ')}).`); continue; }
    const end: P = [a.p[0] + a.dir[0] * 34, a.p[1] + a.dir[1] * 34];
    out.push(line(a.p, end, { w: 0.8 }), `<circle cx="${n(a.p[0])}" cy="${n(a.p[1])}" r="1.6" fill="${INK}"/>`);
    const isLetter = l.trim().length <= 3;
    out.push(text(end[0] + a.dir[0] * 6, end[1] + a.dir[1] * 6 + 5, l, { size: isLetter ? 15 : 11.5, anchor: a.dir[0] < -0.3 ? 'end' : a.dir[0] > 0.3 ? 'start' : 'middle', weight: isLetter ? 'bold' : undefined, halo: true }));
  }
}

export function renderLattice(spec: LatticeSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const out: string[] = [];
  const at: Record<string, { p: P; dir: P }> = {};
  let W = 420, H = 320;

  if (spec.kind === 'ionic') {
    const st = structureOf(spec.compound ?? 'NaCl');
    if (st.kind !== 'ionic') { problems.push(`${spec.compound} is not an ionic compound the app knows${st.kind === 'error' ? `: ${st.reason}` : ''}.`); return { svg: '', problems }; }
    const pos = st.solid.ions.find((i) => i.charge > 0)!, neg = st.solid.ions.find((i) => i.charge < 0)!;
    // Every (1 + ratio)th site is a positive ion, so the picture keeps the formula's ratio (NaCl 1:1, CaCl₂ 1:2).
    const ratio = Math.round(neg.count / pos.count) || 1;
    const rows = 5, cols = 6, dx = 46, x0 = 50, y0 = 50;
    const label = (ion: typeof pos) => (spec.symbols ? ionText(ion.symbol, ion.charge) : chargeText(ion.charge));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const isPos = ratio === 1 ? (r + c) % 2 === 0 : (c + r * (ratio === 2 ? 2 : 1)) % (ratio + 1) === 0;
      const x = x0 + c * dx, y = y0 + r * dx;
      const ion = isPos ? pos : neg;
      out.push(circ(x, y, isPos ? 13 : 19, isPos ? '#fff' : '#e4e4e4'), text(x, y + 4.5, label(ion), { size: spec.symbols ? 11.5 : 13, anchor: 'middle', weight: 'bold' }));
      if (!at['positive-ion'] && isPos && r === 0 && c >= 2) at['positive-ion'] = { p: [x, y - 13], dir: [0, -1] };
      if (!at['negative-ion'] && !isPos && r === rows - 1 && c >= 2) at['negative-ion'] = { p: [x, y + 19], dir: [0, 1] };
    }
    W = x0 + (cols - 1) * dx + 60; H = y0 + (rows - 1) * dx + 70;
  } else if (spec.kind === 'metallic') {
    const e = element(spec.metal ?? 'Mg');
    if (!e) { problems.push(`"${spec.metal}" is not an element the app knows.`); return { svg: '', problems }; }
    const q = ionCharge(e.z) ?? 1;
    const rows = 4, cols = 6, dx = 54, x0 = 46, y0 = 52;
    let seed = 11;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    out.push(`<rect x="${x0 - 32}" y="${y0 - 32}" width="${(cols - 1) * dx + 64}" height="${(rows - 1) * dx + 64}" fill="#f3f3f3" stroke="${INK}" stroke-width="1" stroke-dasharray="4 3"/>`);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = x0 + c * dx, y = y0 + r * dx;
      out.push(circ(x, y, 15), text(x, y + 4.5, spec.symbols ? ionText(e.symbol, q) : chargeText(q), { size: spec.symbols ? 11 : 13, anchor: 'middle', weight: 'bold' }));
    }
    // Electrons in the gaps (q per ion on average, a few drawn).
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) for (let k = 0; k < Math.min(2, q); k++) {
      const x = x0 + c * dx + dx / 2 + (rnd() - 0.5) * 18, y = y0 + r * dx + dx / 2 + (k ? 10 : -6) + (rnd() - 0.5) * 6;
      out.push(text(x, y + 4, 'e⁻', { size: 10, anchor: 'middle' }));
      if (r === rows - 2 && c === 0 && k === 0) at.electrons = { p: [x - 6, y], dir: [-1, 0.6] };
    }
    at['metal-ion'] = { p: [x0 + 2 * dx, y0 - 15], dir: [0, -1] };
    W = x0 + (cols - 1) * dx + 70; H = y0 + (rows - 1) * dx + 70;
  } else if (spec.kind === 'diamond') {
    // Diamond cubic: each carbon joined tetrahedrally to four others, shown in perspective.
    const basis: [number, number, number][] = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
    const pts: [number, number, number][] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const b of basis) for (const off of [[0, 0, 0], [0.25, 0.25, 0.25]]) {
      const p: [number, number, number] = [i + b[0] + off[0], j + b[1] + off[1], k + b[2] + off[2]];
      if (p.every((v) => v >= -0.01 && v <= 1.01) && !pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.01)) pts.push(p);
    }
    const th = 0.5, ph = 0.32, sc = 230;
    const proj = (p: [number, number, number]): [number, number, number] => {
      const x = p[0] * Math.cos(th) + p[2] * Math.sin(th), z = -p[0] * Math.sin(th) + p[2] * Math.cos(th);
      const y = p[1] * Math.cos(ph) - z * Math.sin(ph), d = p[1] * Math.sin(ph) + z * Math.cos(ph);
      return [70 + x * sc, 300 - y * sc, d];
    };
    const P2 = pts.map(proj);
    const bonds: [number, number][] = [];
    for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) if (Math.abs(Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]) - Math.sqrt(3) / 4) < 0.02) bonds.push([a, b]);
    // The unit cell: corner and face atoms joined to the four atoms inside; atoms with no bond in the cell are left out.
    const deg = pts.map((_, i) => bonds.filter(([a, b]) => a === i || b === i).length);
    const keep = (i: number) => deg[i] >= 1;
    // The cube's edges, faint, so the shape reads in 3-D.
    const corner = (x: number, y: number, z: number) => proj([x, y, z]);
    for (const [a, b] of [[[0,0,0],[1,0,0]],[[0,0,0],[0,1,0]],[[0,0,0],[0,0,1]],[[1,1,1],[0,1,1]],[[1,1,1],[1,0,1]],[[1,1,1],[1,1,0]],[[1,0,0],[1,1,0]],[[1,0,0],[1,0,1]],[[0,1,0],[1,1,0]],[[0,1,0],[0,1,1]],[[0,0,1],[1,0,1]],[[0,0,1],[0,1,1]]] as [number, number, number][][]) {
      const A = corner(...(a as [number, number, number])), B = corner(...(b as [number, number, number]));
      out.push(line([A[0], A[1]], [B[0], B[1]], { w: 0.7, dash: '3 3' }));
    }
    const order = pts.map((_, i) => i).filter(keep).sort((a, b) => P2[b][2] - P2[a][2]);
    for (const [a, b] of bonds) if (keep(a) && keep(b)) out.push(line([P2[a][0], P2[a][1]], [P2[b][0], P2[b][1]], { w: 1.5 }));
    for (const i of order) out.push(circ(P2[i][0], P2[i][1], 8, '#fff', 1.4));
    const xs = order.map((i) => P2[i][0]), ys = order.map((i) => P2[i][1]);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const shift = (s: string) => `<g transform="translate(${n(50 - minX)},${n(40 - minY)})">${s}</g>`;
    const top = order.reduce((a, b) => (P2[b][1] < P2[a][1] ? b : a));
    const left = order.reduce((a, b) => (P2[b][0] < P2[a][0] ? b : a));
    const bondMid = bonds.find(([a, b]) => a === left || b === left)!;
    at['carbon-atom'] = { p: [P2[top][0] + 50 - minX, P2[top][1] - 8 + 40 - minY], dir: [0, -1] };
    at['covalent-bond'] = { p: [(P2[bondMid[0]][0] + P2[bondMid[1]][0]) / 2 + 50 - minX, (P2[bondMid[0]][1] + P2[bondMid[1]][1]) / 2 + 40 - minY], dir: [-1, 0] };
    const body = shift(out.splice(0).join(''));
    out.push(body);
    W = Math.max(...xs) - minX + 110; H = Math.max(...ys) - minY + 90;
  } else if (spec.kind === 'graphite') {
    // Three layers of hexagons, seen at a slant, held by weak forces (dashed).
    const L = 26, layers = 3, gapY = 92, ox = 50, oy = 30;
    const hexPts: P[] = [];
    for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
      const x = col * L * Math.sqrt(3) + (row % 2 ? (L * Math.sqrt(3)) / 2 : 0), y = row * L * 1.5;
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; hexPts.push([x + L * Math.cos(a), y + L * Math.sin(a)]); }
    }
    const uniq: P[] = [];
    for (const p of hexPts) if (!uniq.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)) uniq.push(p);
    const flat = (p: P, layer: number, shiftX: number): P => [ox + p[0] + p[1] * 0.4 + shiftX, oy + layer * gapY + p[1] * 0.45];
    for (let layer = 0; layer < layers; layer++) {
      const sx = layer % 2 ? L * 0.87 : 0;
      for (let a = 0; a < uniq.length; a++) for (let b = a + 1; b < uniq.length; b++) if (Math.abs(Math.hypot(uniq[a][0] - uniq[b][0], uniq[a][1] - uniq[b][1]) - L) < 0.5) out.push(line(flat(uniq[a], layer, sx), flat(uniq[b], layer, sx), { w: 1.3 }));
      for (const p of uniq) out.push(circ(...flat(p, layer, sx), 3.6, INK, 0.5));
      if (layer < layers - 1) for (const k of [2, 13, 24, 35]) {
        const p = uniq[k % uniq.length];
        const a = flat(p, layer, sx), b = flat(p, layer + 1, (layer + 1) % 2 ? L * 0.87 : 0);
        out.push(line([a[0], a[1] + 4], [b[0], b[1] - 4], { w: 1, dash: '3 3' }));
        if (layer === 0 && k === 24) at['weak-forces'] = { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dir: [1, 0] };
      }
    }
    const xs = uniq.map((p) => flat(p, 0, L * 0.87)[0]);
    W = Math.max(...xs) + 60; H = oy + (layers - 1) * gapY + 3 * L * 1.5 * 0.45 + 40;
    const top = flat(uniq[0], 0, 0), e1 = flat(uniq[1], 0, 0);
    at['carbon-atom'] = { p: [top[0], top[1] - 3], dir: [-0.6, -1] };
    at['covalent-bond'] = { p: [(top[0] + e1[0]) / 2, (top[1] + e1[1]) / 2], dir: [0, -1] };
    at.layer = { p: [ox - 6, oy + gapY * 2 + 10], dir: [-1, 0] };
  } else {
    return { svg: '', problems: [`Unknown lattice "${(spec as { kind: string }).kind}" (use ionic, metallic, diamond or graphite).`] };
  }
  partLabels(out, at, spec.labels, problems);
  // Room round the edge for letters on leaders.
  const pad = spec.labels && Object.keys(spec.labels).length ? 40 : 6;
  return { svg: svg(W + pad * 2, H + pad * 2, `<g transform="translate(${pad},${pad})">${out.join('')}</g>`, spec.title), problems };
}

// ───────────────────────────── Changes of state ─────────────────────────────

const STATES = ['solid', 'liquid', 'gas'] as const;
type State = typeof STATES[number];

export function renderStates(spec: StatesSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const top: State = spec.top ?? 'liquid';
  const rest = STATES.filter((s) => s !== top);
  const boxed = !!spec.particles;
  const W = 470, H = boxed ? 400 : 300;
  const bw = boxed ? 92 : 96, bh = boxed ? 92 : 34;
  const where: Record<State, P> = { [top]: [W / 2, boxed ? 70 : 50], [rest[0]]: [boxed ? 80 : 74, H - (boxed ? 90 : 50)], [rest[1]]: [W - (boxed ? 80 : 74), H - (boxed ? 90 : 50)] } as Record<State, P>;
  const out: string[] = [`<defs><marker id="stx-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`];
  let seed = 3;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const s of STATES) {
    const [cx, cy] = where[s];
    const name = spec.names?.[s] ?? s[0].toUpperCase() + s.slice(1);
    out.push(`<rect x="${n(cx - bw / 2)}" y="${n(cy - bh / 2)}" width="${bw}" height="${bh}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
    if (boxed) { particleBox(out, cx - bw / 2, cy - bh / 2, bw, s, rnd); out.push(text(cx, cy + bh / 2 + 18, name, { size: 13, anchor: 'middle' })); }
    else out.push(text(cx, cy + 5, name, { size: 14, anchor: 'middle' }));
  }
  const centre: P = [(where.solid[0] + where.liquid[0] + where.gas[0]) / 3, (where.solid[1] + where.liquid[1] + where.gas[1]) / 3];
  // Where a line from the centre of a box leaves it.
  const edge = (c: P, toward: P): P => {
    const dx = toward[0] - c[0], dy = toward[1] - c[1];
    const t = Math.min(Math.abs((bw / 2 + 6) / (dx || 1e-9)), Math.abs((bh / 2 + 6 + (boxed && dy > 0 ? 20 : 0)) / (dy || 1e-9)));
    return [c[0] + dx * t, c[1] + dy * t];
  };
  const seen = new Set<string>();
  for (const a of spec.arrows ?? []) {
    if (!STATES.includes(a.from as State) || !STATES.includes(a.to as State) || a.from === a.to) { problems.push(`An arrow must go between two different states (solid, liquid, gas): ${a.from} → ${a.to}.`); continue; }
    const key = `${a.from}>${a.to}`;
    if (seen.has(key)) problems.push(`Two arrows go from ${a.from} to ${a.to}.`);
    seen.add(key);
    const both = (spec.arrows ?? []).some((b) => b.from === a.to && b.to === a.from);
    const A = where[a.from as State], B = where[a.to as State];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len;
    // Two arrows between the same pair sit side by side, each on its own side.
    const off = both ? 8 : 0;
    const px = uy, py = -ux;
    const s0 = edge(A, B), e0 = edge(B, A);
    const s1: P = [s0[0] + px * off, s0[1] + py * off], e1: P = [e0[0] + px * off, e0[1] + py * off];
    out.push(`<line x1="${n(s1[0])}" y1="${n(s1[1])}" x2="${n(e1[0])}" y2="${n(e1[1])}" stroke="${INK}" stroke-width="1.5" marker-end="url(#stx-arr)"/>`);
    if (a.label) {
      const mid: P = [(s1[0] + e1[0]) / 2, (s1[1] + e1[1]) / 2];
      // Put the label on the arrow's own side: away from its partner, or away from the centre.
      let sx = px, sy = py;
      if (!both) { const toC = (centre[0] - mid[0]) * px + (centre[1] - mid[1]) * py; if (toC > 0) { sx = -px; sy = -py; } }
      out.push(text(mid[0] + sx * 15, mid[1] + sy * 15 + 5, a.label, { size: 14, anchor: 'middle', weight: a.label.length <= 2 ? 'bold' : undefined, halo: true }));
    }
  }
  return { svg: svg(W, H, out.join(''), spec.title), problems };
}

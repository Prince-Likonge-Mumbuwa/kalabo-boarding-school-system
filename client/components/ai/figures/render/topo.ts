// @/components/ai/figures/render/topo.ts — draws a 1:50 000 topographical map
// extract made by topoMath.ts from the figure's seed, in black and white as a
// photocopied survey sheet: contours (index contours heavier and labelled),
// rivers, roads, railway, buildings and huts, point symbols, the kilometre grid
// with eastings and northings, a scale bar, a north arrow and a key; woodland,
// swamp and estate symbols inside dotted boundaries; and, with "section": true,
// the line A–B. "view": "section" draws the cross-section A–B instead of the map.
import type { TopoSpec } from '../spec';
import { buildTopo, CELL, LAND_WORDS, sectionOf, sectionProfile, intervisible, type LandUse, type TopoMap, type TopoPoint } from '../topoMath';
import { INK, esc, n, svg, text } from './svg';

const PX = 84;                 // pixels per kilometre (one grid square)
const ML = 34, MT = 46, MR = 34, MB = 34;

/** Contour lines at height `level` by marching squares; returns polylines in km. */
function contour(m: TopoMap, level: number): TopoPoint[][] { return isoLines(m.z, m.step, 0, level); }

/** Where a land-use region ends: the 0.5 line of its cell mask (cells at their centres, a blank border round it). */
function boundary(m: TopoMap, lu: LandUse): TopoPoint[][] {
  const ni = Math.round(m.w / CELL), nj = Math.round(m.h / CELL), set = new Set(lu.cells);
  const g: number[][] = [];
  for (let j = -1; j <= nj; j++) { const row: number[] = []; for (let i = -1; i <= ni; i++) row.push(i >= 0 && j >= 0 && i < ni && j < nj && set.has(j * ni + i) ? 1 : 0); g.push(row); }
  return isoLines(g, CELL, -CELL / 2, 0.5);
}

function isoLines(z: number[][], step: number, off: number, level: number): TopoPoint[][] {
  const segs: [TopoPoint, TopoPoint][] = [];
  for (let j = 0; j < z.length - 1; j++) for (let i = 0; i < z[0].length - 1; i++) {
    const v = [z[j][i], z[j][i + 1], z[j + 1][i + 1], z[j + 1][i]];
    const c = (v[0] > level ? 1 : 0) | (v[1] > level ? 2 : 0) | (v[2] > level ? 4 : 0) | (v[3] > level ? 8 : 0);
    if (c === 0 || c === 15) continue;
    const P = [{ x: i, y: j }, { x: i + 1, y: j }, { x: i + 1, y: j + 1 }, { x: i, y: j + 1 }];
    const edge = (a: number, b: number): TopoPoint => { const t = (level - v[a]) / (v[b] - v[a]); return { x: (P[a].x + t * (P[b].x - P[a].x)) * step + off, y: (P[a].y + t * (P[b].y - P[a].y)) * step + off }; };
    const e = [edge(0, 1), edge(1, 2), edge(2, 3), edge(3, 0)];
    const table: Record<number, [number, number][]> = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]] };
    for (const [a, b] of table[c]) segs.push([e[a], e[b]]);
  }
  // Join the small segments into long lines.
  const key = (p: TopoPoint) => `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)}`;
  const ends = new Map<string, number[]>();
  segs.forEach(([a, b], k) => { for (const p of [a, b]) { const kk = key(p); ends.set(kk, [...(ends.get(kk) ?? []), k]); } });
  const usedSeg = new Uint8Array(segs.length);
  const lines: TopoPoint[][] = [];
  for (let s = 0; s < segs.length; s++) {
    if (usedSeg[s]) continue;
    usedSeg[s] = 1;
    const line = [segs[s][0], segs[s][1]];
    for (const dir of [1, 0]) {
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0];
        const next = (ends.get(key(tip)) ?? []).find((k) => !usedSeg[k]);
        if (next === undefined) break;
        usedSeg[next] = 1;
        const [a, b] = segs[next];
        const other = key(a) === key(tip) ? b : a;
        if (dir) line.push(other); else line.unshift(other);
      }
    }
    lines.push(line);
  }
  return lines;
}

export function renderTopo(spec: TopoSpec): { svg: string; problems: string[] } {
  const m = buildTopo(spec.seed);
  if (spec.view === 'section') return renderSection(m, spec);
  const W = m.w * PX, H = m.h * PX;
  const X = (x: number) => ML + x * PX, Y = (y: number) => MT + H - y * PX;
  const line = (pts: TopoPoint[]) => pts.map((p, k) => `${k ? 'L' : 'M'}${n(X(p.x))},${n(Y(p.y))}`).join(' ');
  const smoothLine = (pts: TopoPoint[]) => {
    if (pts.length < 3) return line(pts);
    let d = `M${n(X(pts[0].x))},${n(Y(pts[0].y))}`;
    for (let k = 1; k < pts.length - 1; k++) { const mx = (pts[k].x + pts[k + 1].x) / 2, my = (pts[k].y + pts[k + 1].y) / 2; d += ` Q${n(X(pts[k].x))},${n(Y(pts[k].y))} ${n(X(mx))},${n(Y(my))}`; }
    const last = pts[pts.length - 1];
    return `${d} L${n(X(last.x))},${n(Y(last.y))}`;
  };
  const parts: string[] = [];
  const clip = `tp${spec.seed % 100000}`;
  parts.push(`<defs><clipPath id="${clip}"><rect x="${ML}" y="${MT}" width="${W}" height="${H}"/></clipPath></defs>`);
  parts.push(`<rect x="${ML}" y="${MT}" width="${W}" height="${H}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  const body: string[] = [];
  // Contours: every 20 m thin, every 100 m heavier with its height written on it.
  let lo = Infinity, hi = -Infinity;
  for (const row of m.z) for (const v of row) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let level = Math.ceil(lo / m.vi) * m.vi; level <= hi; level += m.vi) {
    const index = level % 100 === 0;
    for (const l of contour(m, level)) {
      if (l.length < 4) continue;
      body.push(`<path d="${smoothLine(l)}" fill="none" stroke="#555" stroke-width="${index ? 1.1 : 0.55}"/>`);
      if (index && l.length > 40) {
        const p = l[Math.floor(l.length / 2)], q = l[Math.floor(l.length / 2) + 2];
        let ang = (Math.atan2(-(q.y - p.y), q.x - p.x) * 180) / Math.PI;
        if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        body.push(`<g transform="translate(${n(X(p.x))},${n(Y(p.y))}) rotate(${n(ang)})"><rect x="-13" y="-6" width="26" height="11" fill="#fff"/>${text(0, 4, String(level), { size: 8.5, anchor: 'middle' })}</g>`);
      }
    }
  }
  // Land use: symbols on a jittered lattice inside each region, and a dotted boundary.
  const ni = Math.round(m.w / CELL);
  for (const lu of m.landUse) {
    const set = new Set(lu.cells), inside = (x: number, y: number) => x > 0 && y > 0 && set.has(Math.floor(y / CELL) * ni + Math.floor(x / CELL));
    let jit = lu.cells.length * 17 + 3;
    const rnd = () => { jit = (jit * 16807) % 2147483647; return jit / 2147483647; };
    const [sx, sy] = lu.kind === 'plantation' ? [0.13, 0.13] : lu.kind === 'swamp' ? [0.21, 0.13] : [0.17, 0.16];
    for (let y = sy / 2, row = 0; y < m.h; y += sy, row++) for (let x = (row % 2 ? sx / 2 : 0) + sx / 4; x < m.w; x += sx) {
      const px = lu.kind === 'plantation' ? x : x + (rnd() - 0.5) * sx * 0.5, py = lu.kind === 'plantation' ? y : y + (rnd() - 0.5) * sy * 0.5;
      if (!inside(px, py)) continue;
      const X0 = X(px), Y0 = Y(py);
      if (lu.kind === 'woodland') body.push(`<circle cx="${n(X0)}" cy="${n(Y0 - 1.5)}" r="2.3" fill="#fff" stroke="${INK}" stroke-width="0.7"/><path d="M${n(X0)},${n(Y0 + 0.8)} v2.4" stroke="${INK}" stroke-width="0.7"/>`);
      else if (lu.kind === 'swamp') body.push(`<path d="M${n(X0 - 4.5)},${n(Y0)} h9 M${n(X0 - 2)},${n(Y0)} l-0.8,-3 M${n(X0)},${n(Y0)} v-3.8 M${n(X0 + 2)},${n(Y0)} l0.8,-3" stroke="${INK}" stroke-width="0.6" fill="none"/>`);
      else body.push(`<circle cx="${n(X0)}" cy="${n(Y0)}" r="1.25" fill="${INK}"/>`);
    }
    for (const l of boundary(m, lu)) if (l.length > 3) body.push(`<path d="${smoothLine(l)}" fill="none" stroke="${INK}" stroke-width="0.8" stroke-dasharray="1 2.2" stroke-linecap="round"/>`);
    const big = lu.cells.map((k) => ({ x: ((k % ni) + 0.5) * CELL, y: (Math.floor(k / ni) + 0.5) * CELL }));
    // The name goes where the region is clear of other features and huts.
    const deep = (p: TopoPoint) => [[0.3, 0], [-0.3, 0], [0, 0.2], [0, -0.2]].filter(([dx, dy]) => inside(p.x + dx, p.y + dy)).length;
    const clear = (p: TopoPoint) => Math.min(1, ...m.features.map((f) => Math.hypot(f.x - p.x, f.y - p.y)), ...m.huts.map((u) => Math.hypot(u.x - p.x, u.y - p.y) * 2)) + deep(p) * 0.3;
    if (lu.kind !== 'swamp' && big.length) { const c = big.filter((_, i) => i % 3 === 0).reduce((bst, p) => (clear(p) + Math.min(p.x, m.w - p.x) * 0.2 > clear(bst) + Math.min(bst.x, m.w - bst.x) * 0.2 ? p : bst), big[0]); body.push(text(X(c.x), Y(c.y) + 3, lu.name, { size: 9, anchor: 'middle', italic: true, halo: true })); }
  }
  // Dam and reservoir.
  if (m.dam) body.push(`<path d="${line([...m.dam.water, m.dam.water[0]])}" fill="#ddd" stroke="${INK}" stroke-width="0.8"/>`, `<path d="${line(m.dam.wall)}" stroke="${INK}" stroke-width="3.2"/>`);
  // Rivers: thin at the source, thicker downstream; names along the bigger ones.
  for (const rv of m.rivers) {
    body.push(`<path d="${smoothLine(rv.pts)}" fill="none" stroke="#fff" stroke-width="${rv.main ? 5 : 3}"/>`);
    body.push(`<path d="${smoothLine(rv.pts)}" fill="none" stroke="${INK}" stroke-width="${rv.main ? 2.2 : 1.1}" stroke-linecap="round"/>`);
    if (rv.name) {
      const k = Math.floor(rv.pts.length * 0.45), p = rv.pts[k];
      body.push(text(X(p.x) + 6, Y(p.y) - 6, `${rv.name}${rv.main ? ' River' : ''}`, { size: rv.main ? 11 : 9.5, italic: true, halo: true }));
    }
  }
  // Railway: a line with cross ticks. Track: dashed. Main road: a double line.
  body.push(`<path d="${line(m.railway)}" fill="none" stroke="${INK}" stroke-width="2"/>`);
  // Cross ticks every quarter of a kilometre along the line.
  for (let k = 1, run = 0; k < m.railway.length; k++) {
    const p = m.railway[k], q = m.railway[k - 1], dx = p.x - q.x, dy = p.y - q.y, L = Math.hypot(dx, dy) || 1;
    run += L;
    if (run < 0.25) continue;
    run = 0;
    body.push(`<line x1="${n(X(p.x) - (dy / L) * 4)}" y1="${n(Y(p.y) - (dx / L) * 4)}" x2="${n(X(p.x) + (dy / L) * 4)}" y2="${n(Y(p.y) + (dx / L) * 4)}" stroke="${INK}" stroke-width="1"/>`);
  }
  if (m.track.length) body.push(`<path d="${line(m.track)}" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="5 3"/>`);
  body.push(`<path d="${smoothLine(m.road)}" fill="none" stroke="${INK}" stroke-width="5"/>`, `<path d="${smoothLine(m.road)}" fill="none" stroke="#fff" stroke-width="2.6"/>`);
  // Town buildings (solid blocks) and huts (small open squares).
  for (const p of m.buildings) body.push(`<rect x="${n(X(p.x) - 3.4)}" y="${n(Y(p.y) - 3.4)}" width="6.8" height="6.8" fill="${INK}"/>`);
  for (const p of m.huts) body.push(`<rect x="${n(X(p.x) - 2)}" y="${n(Y(p.y) - 2)}" width="4" height="4" fill="#fff" stroke="${INK}" stroke-width="0.9"/>`);
  body.push(text(X(m.buildings[0]?.x ?? 0), Y((m.buildings[0]?.y ?? 0)) + 26, m.names.town.toUpperCase(), { size: 12, anchor: 'middle', weight: 'bold', halo: true }));
  // Point features.
  for (const f of m.features) {
    const x = X(f.x), y = Y(f.y);
    const label = (s: string, dx = 7, dy = 4) => text(x + dx, y + dy, s, { size: 9, halo: true });
    switch (f.kind) {
      case 'trig': body.push(`<path d="M${n(x)},${n(y - 6)} L${n(x + 5.5)},${n(y + 4)} L${n(x - 5.5)},${n(y + 4)} Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="${n(x)}" cy="${n(y)}" r="1.2" fill="${INK}"/>`, label(`${f.height}`), text(x, y - 10, f.name, { size: 9.5, anchor: 'middle', italic: true, halo: true })); break;
      case 'spot-height': body.push(`<circle cx="${n(x)}" cy="${n(y)}" r="1.8" fill="${INK}"/>`, label(`${f.height}`, 5, 3)); break;
      case 'school': body.push(`<rect x="${n(x - 3.5)}" y="${n(y - 3.5)}" width="7" height="7" fill="#fff" stroke="${INK}"/>`, label('Sch')); break;
      case 'clinic': body.push(`<path d="M${n(x - 4)},${n(y)} L${n(x + 4)},${n(y)} M${n(x)},${n(y - 4)} L${n(x)},${n(y + 4)}" stroke="${INK}" stroke-width="2"/>`, label('Cl')); break;
      case 'church': body.push(`<circle cx="${n(x)}" cy="${n(y)}" r="3" fill="${INK}"/><path d="M${n(x)},${n(y - 3)} L${n(x)},${n(y - 10)} M${n(x - 3)},${n(y - 7)} L${n(x + 3)},${n(y - 7)}" stroke="${INK}" stroke-width="1.2"/>`); break;
      case 'post-office': body.push(label('P', -3, 4)); break;
      case 'police': body.push(label('Pol', -6, 4)); break;
      case 'dip-tank': body.push(`<circle cx="${n(x)}" cy="${n(y)}" r="3" fill="#fff" stroke="${INK}"/>`, label('DT')); break;
      case 'quarry': body.push(`<path d="M${n(x - 6)},${n(y + 3)} Q${n(x)},${n(y - 7)} ${n(x + 6)},${n(y + 3)}" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M${n(x - 4)},${n(y)} l2,3 M${n(x)},${n(y - 2)} l0,4 M${n(x + 4)},${n(y)} l-2,3" stroke="${INK}" stroke-width="0.8"/>`, label('Quarry', 8)); break;
      case 'bridge': body.push(`<path d="M${n(x - 6)},${n(y - 5)} l3,2 l0,6 l-3,2 M${n(x + 6)},${n(y - 5)} l-3,2 l0,6 l3,2" fill="none" stroke="${INK}" stroke-width="1"/>`); break;
      case 'dam': body.push(text(x + 9, y + 12, f.name, { size: 9, italic: true, halo: true })); break;
    }
  }
  if (spec.section) {
    const sec = sectionOf(m);
    if (sec) {
      const A = { x: X(sec.a.x), y: Y(sec.a.y) }, B = { x: X(sec.b.x), y: Y(sec.b.y) }, L = Math.hypot(B.x - A.x, B.y - A.y) || 1, ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
      body.push(`<path d="M${n(A.x)},${n(A.y)} L${n(B.x)},${n(B.y)}" stroke="${INK}" stroke-width="1.3"/>`);
      // Each letter takes the spot round its end that is farthest from symbols, names and height labels (and off the line).
      const busy: { x: number; y: number }[] = [];
      for (const f of m.features) { const fx = X(f.x), fy = Y(f.y); busy.push({ x: fx, y: fy }, { x: fx + 18, y: fy + 1 }, { x: fx + 30, y: fy + 1 }); if (f.kind === 'trig') busy.push({ x: fx - 14, y: fy - 12 }, { x: fx, y: fy - 12 }, { x: fx + 14, y: fy - 12 }); }
      const place = (P: { x: number; y: number }, back: number) => {
        let best = { x: P.x, y: P.y }, bestD = -1;
        for (let k = 0; k < 8; k++) {
          const t = (k * Math.PI) / 4, c = { x: P.x + 16 * Math.cos(t), y: P.y + 16 * Math.sin(t) };
          if (Math.cos(t - back) > 0.8) continue;                      // not on the line itself
          const d = Math.min(...busy.map((b) => Math.hypot(b.x - c.x, b.y - c.y)), c.x - ML, ML + W - c.x, c.y - MT, MT + H - c.y);
          if (d > bestD) { bestD = d; best = c; }
        }
        busy.push(best);
        return best;
      };
      const pa = place(A, Math.atan2(uy, ux)), pb = place(B, Math.atan2(-uy, -ux));
      body.push(text(pa.x, pa.y + 5, 'A', { size: 14, anchor: 'middle', weight: 'bold', halo: true }), text(pb.x, pb.y + 5, 'B', { size: 14, anchor: 'middle', weight: 'bold', halo: true }));
    }
  }
  parts.push(`<g clip-path="url(#${clip})">${body.join('')}</g>`);
  // The kilometre grid and its numbers.
  for (let i = 0; i <= m.w; i++) {
    parts.push(`<line x1="${X(i)}" y1="${MT}" x2="${X(i)}" y2="${MT + H}" stroke="${INK}" stroke-width="0.6"/>`);
    if (i < m.w) for (const yy of [MT - 6, MT + H + 14]) parts.push(text(X(i) + 2, yy, String((m.e0 + i) % 100).padStart(2, '0'), { size: 10, anchor: 'middle' }));
  }
  for (let j = 0; j <= m.h; j++) {
    parts.push(`<line x1="${ML}" y1="${Y(j)}" x2="${ML + W}" y2="${Y(j)}" stroke="${INK}" stroke-width="0.6"/>`);
    if (j < m.h) { parts.push(text(ML - 5, Y(j) + 4, String((m.n0 + j) % 100).padStart(2, '0'), { size: 10, anchor: 'end' })); parts.push(text(ML + W + 5, Y(j) + 4, String((m.n0 + j) % 100).padStart(2, '0'), { size: 10 })); }
  }
  // Title, scale bar, north arrow.
  parts.push(text(ML, 16, `Extract from the 1:50 000 map sheet ${m.names.sheet}`, { size: 12, weight: 'bold' }), text(ML + W, 16, `Contour interval ${m.vi} metres`, { size: 10, anchor: 'end' }));
  parts.push(`<path d="M${ML - 22},${MT + 34} L${ML - 16},${MT + 14} L${ML - 10},${MT + 34} L${ML - 16},${MT + 28} Z" fill="${INK}"/>`, text(ML - 16, MT + 10, 'N', { size: 11, anchor: 'middle', weight: 'bold' }));
  // Key.
  const ky = MT + H + MB + 4;
  // (the scale bar sits on the right under the key's first row)
  const key: [string, string][] = [
    [`<path d="M0,0 h22" stroke="${INK}" stroke-width="5"/><path d="M0,0 h22" stroke="#fff" stroke-width="2.6"/>`, 'Main road'], [`<path d="M0,0 h22" stroke="${INK}" stroke-dasharray="5 3"/>`, 'Track'],
    [`<path d="M0,0 h22" stroke="${INK}" stroke-width="2"/><path d="M6,-4 v8 M16,-4 v8" stroke="${INK}"/>`, 'Railway'], [`<path d="M0,0 q11,-6 22,0" fill="none" stroke="${INK}" stroke-width="1.6"/>`, 'River'],
    [`<rect x="7" y="-3.4" width="6.8" height="6.8" fill="${INK}"/>`, 'Buildings'], [`<rect x="9" y="-2" width="4" height="4" fill="#fff" stroke="${INK}"/>`, 'Huts'],
    [`<path d="M11,-6 l5.5,10 h-11 Z" fill="#fff" stroke="${INK}"/>`, 'Trig station'], [`<circle cx="11" cy="0" r="1.8" fill="${INK}"/>`, 'Spot height'],
    [`<path d="M0,0 q11,-8 22,0" fill="none" stroke="#555" stroke-width="0.55"/>`, `Contour (${m.vi} m)`],
    ...m.landUse.map((lu): [string, string] => [lu.kind === 'woodland' ? `<circle cx="7" cy="-1.5" r="2.3" fill="#fff" stroke="${INK}" stroke-width="0.7"/><path d="M7,0.8 v2.4" stroke="${INK}" stroke-width="0.7"/><circle cx="16" cy="-1.5" r="2.3" fill="#fff" stroke="${INK}" stroke-width="0.7"/><path d="M16,0.8 v2.4" stroke="${INK}" stroke-width="0.7"/>`
      : lu.kind === 'swamp' ? `<path d="M6.5,2 h9 M9,2 l-0.8,-3 M11,2 v-3.8 M13,2 l0.8,-3" stroke="${INK}" stroke-width="0.6" fill="none"/>`
      : `<circle cx="5" cy="0" r="1.25" fill="${INK}"/><circle cx="11" cy="0" r="1.25" fill="${INK}"/><circle cx="17" cy="0" r="1.25" fill="${INK}"/>`, LAND_WORDS[lu.kind].key]),
    ['', 'Sch School  Cl Clinic  DT Dip tank  P Post office'],
  ];
  const cols = 4, cw = (W + ML - 2 * PX) / cols;
  key.forEach(([sym, label], k) => {
    const kx = 6 + (k % cols) * cw, yy = ky + Math.floor(k / cols) * 18 + 10;
    parts.push(`<g transform="translate(${n(kx)},${n(yy)})">${sym}</g>`, text(kx + (sym ? 28 : 0), yy + 4, label, { size: 9 }));
  });
  const sx = ML + W - 2 * PX - 8, sy = ky + Math.ceil(key.length / 4) * 18 + 22;
  parts.push(`<path d="M${sx},${sy} h${2 * PX} M${sx},${sy - 4} v8 M${sx + PX},${sy - 4} v8 M${sx + 2 * PX},${sy - 4} v8" stroke="${INK}" stroke-width="1.4" fill="none"/>`, text(sx, sy - 7, '0', { size: 9, anchor: 'middle' }), text(sx + PX, sy - 7, '1', { size: 9, anchor: 'middle' }), text(sx + 2 * PX, sy - 7, '2 km', { size: 9, anchor: 'middle' }));
  const TW = ML + W + MR, TH = sy + 14;
  return { svg: svg(TW, TH, `<rect width="${TW}" height="${TH}" fill="#fff"/>${parts.join('')}`, esc(spec.title ?? `Map extract ${m.names.sheet}`)), problems: [] };
}

// ── The cross-section A–B, as the marking key draws it: horizontal scale of the map
// (1 cm = 500 m), the vertical scale chosen to fit, heights on the left, the rivers,
// road and railway it crosses marked, and the line of sight when B can be seen from A. ──
function renderSection(m: TopoMap, spec: TopoSpec): { svg: string; problems: string[] } {
  const sec = sectionOf(m);
  if (!sec) return { svg: svg(300, 60, text(10, 30, 'No cross-section on this map.', { size: 11 })), problems: ['This map has no cross-section line.'] };
  const pr = sectionProfile(sec), iv = intervisible(m, sec);
  const cm = PX / 2, pxKm = PX, pxM = cm / pr.vScale;
  const lo = Math.floor((pr.low.h - pr.vScale) / pr.vScale) * pr.vScale, hi = Math.ceil((pr.top.h + pr.vScale / 2) / pr.vScale) * pr.vScale;
  const L = 64, T = 40, Wd = sec.len * pxKm, Hd = (hi - lo) * pxM;
  const X = (km: number) => L + km * pxKm, Y = (h: number) => T + Hd - (h - lo) * pxM;
  const parts: string[] = [];
  parts.push(`<path d="M${L},${T} V${n(T + Hd)} H${n(L + Wd)} V${T}" fill="none" stroke="${INK}" stroke-width="1.2"/>`);
  for (let h = lo; h <= hi; h += pr.vScale) parts.push(`<line x1="${L - 5}" y1="${n(Y(h))}" x2="${L}" y2="${n(Y(h))}" stroke="${INK}"/>`, `<line x1="${L}" y1="${n(Y(h))}" x2="${n(L + Wd)}" y2="${n(Y(h))}" stroke="#ddd" stroke-width="0.6"/>`, text(L - 8, Y(h) + 4, String(h), { size: 9.5, anchor: 'end' }));
  parts.push(`<g transform="translate(16,${n(T + Hd / 2)}) rotate(-90)">${text(0, 0, 'Height (m)', { size: 10, anchor: 'middle' })}</g>`);
  const pts = sec.xs.map((x, k) => `${k ? 'L' : 'M'}${n(X(x))},${n(Y(sec.hs[k]))}`).join(' ');
  parts.push(`<path d="${pts} L${n(X(sec.len))},${n(T + Hd)} L${L},${n(T + Hd)} Z" fill="#eee" stroke="none"/>`, `<path d="${pts}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`);
  for (const c of sec.crossings) {
    const k = Math.round(c.at / (sec.len / (sec.xs.length - 1))), x = X(c.at), y = Y(sec.hs[Math.min(k, sec.hs.length - 1)]);
    parts.push(`<path d="M${n(x)},${n(y - 4)} V${n(y - 26)}" stroke="${INK}" stroke-width="0.8"/>`, text(x, y - 30, c.what.replace(/^the /, ''), { size: 9, anchor: 'middle', halo: true }));
  }
  if (iv.visible) parts.push(`<path d="M${n(X(0))},${n(Y(sec.hs[0]))} L${n(X(sec.len))},${n(Y(sec.hs[sec.hs.length - 1]))}" stroke="${INK}" stroke-width="0.9" stroke-dasharray="6 4"/>`);
  parts.push(text(X(0), T - 10, 'A', { size: 14, anchor: 'middle', weight: 'bold' }), text(X(sec.len), T - 10, 'B', { size: 14, anchor: 'middle', weight: 'bold' }));
  for (let km = 0; km <= sec.len + 1e-9; km += 1) parts.push(`<line x1="${n(X(km))}" y1="${n(T + Hd)}" x2="${n(X(km))}" y2="${n(T + Hd + 5)}" stroke="${INK}"/>`, text(X(km), T + Hd + 17, `${km}`, { size: 9.5, anchor: 'middle' }));
  parts.push(text(L + Wd / 2, T + Hd + 32, `Distance from A (km).  Horizontal scale 1:50 000; vertical scale 1 cm to ${pr.vScale} m (vertical exaggeration ${pr.ve})`, { size: 9.5, anchor: 'middle' }));
  const TW = L + Wd + 30, TH = T + Hd + 44;
  return { svg: svg(TW, TH, `<rect width="${TW}" height="${TH}" fill="#fff"/>${parts.join('')}`, esc(spec.title ?? `Cross-section A–B, map ${m.names.sheet}`)), problems: [] };
}

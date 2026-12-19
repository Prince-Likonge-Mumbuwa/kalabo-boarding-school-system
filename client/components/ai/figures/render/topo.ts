// @/components/ai/figures/render/topo.ts — draws a 1:50 000 topographical map
// extract made by topoMath.ts from the figure's seed, in black and white as a
// photocopied survey sheet: contours (index contours heavier and labelled),
// rivers, roads, railway, buildings and huts, point symbols, the kilometre grid
// with eastings and northings, a scale bar, a north arrow and a key.
import type { TopoSpec } from '../spec';
import { buildTopo, type TopoMap, type TopoPoint } from '../topoMath';
import { INK, esc, n, svg, text } from './svg';

const PX = 84;                 // pixels per kilometre (one grid square)
const ML = 34, MT = 46, MR = 34, MB = 34;

/** Contour lines at height `level` by marching squares; returns polylines in km. */
function contour(m: TopoMap, level: number): TopoPoint[][] {
  const { z, step } = m;
  const segs: [TopoPoint, TopoPoint][] = [];
  for (let j = 0; j < z.length - 1; j++) for (let i = 0; i < z[0].length - 1; i++) {
    const v = [z[j][i], z[j][i + 1], z[j + 1][i + 1], z[j + 1][i]];
    const c = (v[0] > level ? 1 : 0) | (v[1] > level ? 2 : 0) | (v[2] > level ? 4 : 0) | (v[3] > level ? 8 : 0);
    if (c === 0 || c === 15) continue;
    const P = [{ x: i, y: j }, { x: i + 1, y: j }, { x: i + 1, y: j + 1 }, { x: i, y: j + 1 }];
    const edge = (a: number, b: number): TopoPoint => { const t = (level - v[a]) / (v[b] - v[a]); return { x: (P[a].x + t * (P[b].x - P[a].x)) * step, y: (P[a].y + t * (P[b].y - P[a].y)) * step }; };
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
  const sx = ML + W - 2 * PX - 8, sy = MT + H + MB + 50;
  parts.push(`<path d="M${sx},${sy} h${2 * PX} M${sx},${sy - 4} v8 M${sx + PX},${sy - 4} v8 M${sx + 2 * PX},${sy - 4} v8" stroke="${INK}" stroke-width="1.4" fill="none"/>`, text(sx, sy - 7, '0', { size: 9, anchor: 'middle' }), text(sx + PX, sy - 7, '1', { size: 9, anchor: 'middle' }), text(sx + 2 * PX, sy - 7, '2 km', { size: 9, anchor: 'middle' }));
  parts.push(`<path d="M${ML - 22},${MT + 34} L${ML - 16},${MT + 14} L${ML - 10},${MT + 34} L${ML - 16},${MT + 28} Z" fill="${INK}"/>`, text(ML - 16, MT + 10, 'N', { size: 11, anchor: 'middle', weight: 'bold' }));
  // Key.
  const ky = MT + H + MB + 4;
  // (the scale bar sits on the right under the key's first row)
  const key: [string, string][] = [
    [`<path d="M0,0 h22" stroke="${INK}" stroke-width="5"/><path d="M0,0 h22" stroke="#fff" stroke-width="2.6"/>`, 'Main road'], [`<path d="M0,0 h22" stroke="${INK}" stroke-dasharray="5 3"/>`, 'Track'],
    [`<path d="M0,0 h22" stroke="${INK}" stroke-width="2"/><path d="M6,-4 v8 M16,-4 v8" stroke="${INK}"/>`, 'Railway'], [`<path d="M0,0 q11,-6 22,0" fill="none" stroke="${INK}" stroke-width="1.6"/>`, 'River'],
    [`<rect x="7" y="-3.4" width="6.8" height="6.8" fill="${INK}"/>`, 'Buildings'], [`<rect x="9" y="-2" width="4" height="4" fill="#fff" stroke="${INK}"/>`, 'Huts'],
    [`<path d="M11,-6 l5.5,10 h-11 Z" fill="#fff" stroke="${INK}"/>`, 'Trig station'], [`<circle cx="11" cy="0" r="1.8" fill="${INK}"/>`, 'Spot height'],
    [`<path d="M0,0 q11,-8 22,0" fill="none" stroke="#555" stroke-width="0.55"/>`, `Contour (${m.vi} m)`], ['', 'Sch School  Cl Clinic  DT Dip tank  P Post office'],
  ];
  const cols = 4, cw = (W + ML - 2 * PX) / cols;
  key.forEach(([sym, label], k) => {
    const kx = 6 + (k % cols) * cw, yy = ky + Math.floor(k / cols) * 18 + 10;
    parts.push(`<g transform="translate(${n(kx)},${n(yy)})">${sym}</g>`, text(kx + (sym ? 28 : 0), yy + 4, label, { size: 9 }));
  });
  const TW = ML + W + MR, TH = ky + 3 * 18 + 16;
  return { svg: svg(TW, TH, `<rect width="${TW}" height="${TH}" fill="#fff"/>${parts.join('')}`, esc(spec.title ?? `Map extract ${m.names.sheet}`)), problems: [] };
}

// topoMath.ts — a 1:50 000 topographical map extract, made from one number.
//
// ECZ Geography Paper 1 opens with about twelve map-work questions on a survey
// map extract: grid references, heights, distances, directions and bearings,
// gradients, relief, drainage and settlement patterns. Real extracts are few,
// so learners meet the same ones again and again. This builds a new map every
// time from a seed: terrain (contours every 20 m), rivers that run down the
// valleys and join, a town with its services, scattered huts, a main road with
// a bridge, a railway, dip tanks, a dam, trig stations and spot heights, all on
// a kilometre grid with eastings and northings.
//
// Used twice, like figureMath.ts:
//   client/components/ai/figures/topoMath.ts      (render/topo.ts draws it)
//   ai-server/src/services/figures/topoMath.ts    (the server works out the answers)
// KEEP THE TWO COPIES IDENTICAL. Everything depends only on the seed.

export interface TopoPoint { x: number; y: number }
export interface TopoFeature { id: string; kind: string; name: string; x: number; y: number; height: number }
export type LandKind = 'woodland' | 'swamp' | 'plantation';
export interface LandUse { kind: LandKind; name: string; crop?: string; cells: number[] }
/** Land use is kept on a grid of 0.1 km cells. */
export const CELL = 0.1;

export interface TopoMap {
  seed: number;
  /** Size in kilometres (one grid square = 1 km). */
  w: number; h: number;
  /** The grid numbers at the left edge and the bottom edge. */
  e0: number; n0: number;
  /** Contour interval in metres. */
  vi: number;
  /** Heights sampled every `step` km: z[j][i] at x = i·step, y = j·step (y up from the bottom edge). */
  step: number; z: number[][];
  rivers: { name: string; main: boolean; pts: TopoPoint[] }[];
  road: TopoPoint[];
  track: TopoPoint[];
  railway: TopoPoint[];
  huts: TopoPoint[];
  buildings: TopoPoint[];
  dam: { wall: [TopoPoint, TopoPoint]; water: TopoPoint[] } | null;
  features: TopoFeature[];
  drainage: string;
  /** Land use (added in round 6): each region is a set of 0.1 km cells, cell index = j·80 + i. */
  landUse: LandUse[];
  settlement: { town: string; rural: string };
  names: { town: string; sheet: string };
}

/** The same small random generator as the figure kits (variety.ts). */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const SYL = ['ka', 'la', 'mu', 'si', 'na', 'li', 'mbo', 'nga', 'chi', 'lu', 'wa', 'nde', 'mo', 'ku', 'ba', 'zi', 'nyi', 'to', 'pe', 'sa'];
function name(r: () => number, parts = 3) {
  let s = '';
  for (let i = 0; i < parts; i++) s += SYL[Math.floor(r() * SYL.length)];
  return s[0].toUpperCase() + s.slice(1);
}

export function buildTopo(seed: number): TopoMap {
  const r = rng(seed);
  const w = 8, h = 6, step = 0.05, vi = 20;
  const e0 = 10 + Math.floor(r() * 80), n0 = 10 + Math.floor(r() * 80);
  // ── Terrain: a tilted plateau with hills and ridges, and a little roughness ──
  const base = 1000 + Math.floor(r() * 30) * 10;
  const tilt = { x: (r() - 0.5) * 40, y: (r() - 0.5) * 40 };
  const radial = r() < 0.3;                                   // one big central hill: radial drainage
  const hills: { x: number; y: number; a: number; s: number; ex: number }[] = [];
  if (radial) hills.push({ x: 3 + r() * 2, y: 2.4 + r() * 1.2, a: 260 + r() * 80, s: 1.4 + r() * 0.4, ex: 1 });
  const nh = radial ? 3 : 6 + Math.floor(r() * 4);
  for (let k = 0; k < nh; k++) hills.push({ x: r() * w, y: r() * h, a: (radial ? 40 : 70) + r() * (radial ? 60 : 190), s: 0.45 + r() * 1.1, ex: 0.6 + r() * 0.9 });
  const waves = Array.from({ length: 4 }, () => ({ kx: 0.6 + r() * 1.6, ky: 0.6 + r() * 1.6, p: r() * 6.28, a: 4 + r() * 8 }));
  const height = (x: number, y: number) => {
    let z = base + tilt.x * x + tilt.y * y;
    for (const q of hills) { const dx = (x - q.x) / q.ex, dy = y - q.y; z += q.a * Math.exp(-(dx * dx + dy * dy) / (2 * q.s * q.s)); }
    for (const v of waves) z += v.a * Math.sin(v.kx * x + v.p) * Math.cos(v.ky * y - v.p);
    return z;
  };
  const nx = Math.round(w / step) + 1, ny = Math.round(h / step) + 1;
  const z: number[][] = [];
  for (let j = 0; j < ny; j++) { const row: number[] = []; for (let i = 0; i < nx; i++) row.push(height(i * step, j * step)); z.push(row); }

  // ── Rivers: water runs downhill (pits filled), and enough of it makes a stream ──
  const cs = 0.1, cx = Math.round(w / cs) + 1, cy = Math.round(h / cs) + 1;
  const ch: number[] = [];
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) ch.push(height(i * cs, j * cs));
  // Priority flood from the edges, so every cell drains to the edge of the map.
  const filled = ch.slice();
  const done = new Uint8Array(cx * cy);
  const heap: number[] = [];
  const less = (a: number, b: number) => filled[a] < filled[b] || (filled[a] === filled[b] && a < b);
  const push = (k: number) => { heap.push(k); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (less(heap[c], heap[p])) { [heap[c], heap[p]] = [heap[p], heap[c]]; c = p; } else break; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, rr = l + 1; let m = c; if (l < heap.length && less(heap[l], heap[m])) m = l; if (rr < heap.length && less(heap[rr], heap[m])) m = rr; if (m === c) break; [heap[c], heap[m]] = [heap[m], heap[c]]; c = m; } } return top; };
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) if (i === 0 || j === 0 || i === cx - 1 || j === cy - 1) { done[j * cx + i] = 1; push(j * cx + i); }
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (heap.length) {
    const k = pop(), i = k % cx, j = (k - i) / cx;
    for (const [di, dj] of N8) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= cx || b >= cy) continue;
      const q = b * cx + a;
      if (done[q]) continue;
      done[q] = 1;
      if (filled[q] <= filled[k]) filled[q] = filled[k] + 1e-3;
      push(q);
    }
  }
  const down = new Int32Array(cx * cy).fill(-1);
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const k = j * cx + i;
    if (i === 0 || j === 0 || i === cx - 1 || j === cy - 1) continue;
    let best = -1, drop = 0;
    for (const [di, dj] of N8) { const q = (j + dj) * cx + (i + di); const d = (filled[k] - filled[q]) / Math.hypot(di, dj); if (d > drop) { drop = d; best = q; } }
    down[k] = best;
  }
  const order = Array.from({ length: cx * cy }, (_, k) => k).sort((a, b) => filled[b] - filled[a]);
  const acc = new Float64Array(cx * cy).fill(1);
  for (const k of order) if (down[k] >= 0) acc[down[k]] += acc[k];
  const T = 70;                                               // 0.7 km² of catchment makes a stream
  const isRiver = (k: number) => acc[k] >= T;
  const rivers: TopoMap['rivers'] = [];
  const used = new Uint8Array(cx * cy);
  const heads = order.filter((k) => isRiver(k) && !N8.some(([di, dj]) => { const i = k % cx, j = (k - i) / cx, q = (j + dj) * cx + (i + di); return q >= 0 && q < cx * cy && down[q] === k && isRiver(q); }));
  const pt = (k: number): TopoPoint => { const i = k % cx; return { x: i * cs, y: ((k - i) / cx) * cs }; };
  const flowAt: number[][] = [];
  for (const head of heads) {
    const pts: TopoPoint[] = [], f: number[] = [];
    let k = head;
    while (k >= 0) { pts.push(pt(k)); f.push(acc[k]); if (used[k]) break; used[k] = 1; k = down[k]; }
    if (pts.length >= 6) { rivers.push({ name: '', main: false, pts }); flowAt.push(f); }
  }
  // The grid makes rivers run in straight 45° steps: wobble them a little, then round the corners.
  const meander = (pts: TopoPoint[]) => {
    let out = pts.map((p, k) => (k === 0 || k === pts.length - 1 ? p : { x: p.x + (r() - 0.5) * 0.07, y: p.y + (r() - 0.5) * 0.07 }));
    for (let it = 0; it < 3; it++) {
      const nxt: TopoPoint[] = [out[0]];
      for (let k = 0; k < out.length - 1; k++) { const a = out[k], b = out[k + 1]; nxt.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y }); }
      nxt.push(out[out.length - 1]);
      out = nxt;
    }
    return out;
  };
  rivers.forEach((rv) => { rv.pts = meander(rv.pts); });
  // The main river is the one carrying the most water at its end.
  let mainAcc = 0, mainIdx = -1;
  rivers.forEach((rv, ix) => { const e = rv.pts[rv.pts.length - 1]; const a = acc[Math.round(e.y / cs) * cx + Math.round(e.x / cs)]; if (a > mainAcc) { mainAcc = a; mainIdx = ix; } });
  rivers.forEach((rv, ix) => { rv.main = ix === mainIdx; rv.name = rv.main || rv.pts.length > 30 ? name(r, 2) : ''; });
  const onRiver = (x: number, y: number, d = 0.15) => rivers.some((rv) => rv.pts.some((p) => Math.hypot(p.x - x, p.y - y) < d));
  // Rivers cut valleys: the land is lowered along each river, deeper and wider downstream,
  // so the contours bend upstream in a V where they cross it (as on a real map).
  const carvePts: { x: number; y: number; d: number; s: number }[] = [];
  rivers.forEach((rv, ix) => {
    const f = flowAt[ix];
    rv.pts.forEach((p, k) => { if (k % 3) return; const a = f[Math.min(f.length - 1, Math.floor((k / rv.pts.length) * f.length))]; carvePts.push({ x: p.x, y: p.y, d: 10 + 16 * Math.log10(a / 70), s: 0.1 + 0.05 * Math.log10(a / 70) }); });
  });
  const carve = (x: number, y: number) => { let c = 0; for (const q of carvePts) { const dd = (q.x - x) ** 2 + (q.y - y) ** 2; if (dd < 0.36) c = Math.max(c, q.d * Math.exp(-dd / (2 * q.s * q.s))); } return c; };
  const land = (x: number, y: number) => height(x, y) - carve(x, y);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j][i] = land(i * step, j * step);

  // ── Town: flat, low ground near the main river, away from the edge ──
  const slope = (x: number, y: number) => Math.hypot(height(x + 0.05, y) - height(x - 0.05, y), height(x, y + 0.05) - height(x, y - 0.05)) / 0.1;
  let town = { x: w / 2, y: h / 2 }, bestScore = Infinity;
  const mainPts = mainIdx >= 0 ? rivers[mainIdx].pts : [];
  for (let k = 0; k < 400; k++) {
    const x = 1.2 + r() * (w - 2.4), y = 1.0 + r() * (h - 2.0);
    const dr = mainPts.length ? Math.min(...mainPts.map((p) => Math.hypot(p.x - x, p.y - y))) : 1;
    if (dr < 0.35) continue;
    const s = slope(x, y) * 8 + Math.abs(dr - 0.6) * 60 + (height(x, y) - base) * 0.05;
    if (s < bestScore) { bestScore = s; town = { x, y }; }
  }
  const buildings: TopoPoint[] = [];
  for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) {
    const x = town.x + a * 0.12 + (r() - 0.5) * 0.03, y = town.y + b * 0.12 + (r() - 0.5) * 0.03;
    if (Math.hypot(a / 3.2, b / 2.2) <= 1 && !onRiver(x, y, 0.12) && r() < 0.85) buildings.push({ x, y });
  }
  const townName = name(r, 3);

  // ── Main road: edge to edge through the town, keeping to gentle ground ──
  let avoid: TopoPoint[] = [];
  const route = (from: TopoPoint, to: TopoPoint): TopoPoint[] => {
    // A* on the 0.1 km grid, cost = distance × (1 + steepness), rivers costly to cross.
    const key = (i: number, j: number) => j * cx + i;
    const si = Math.round(from.x / cs), sj = Math.round(from.y / cs), ti = Math.round(to.x / cs), tj = Math.round(to.y / cs);
    const g = new Float64Array(cx * cy).fill(Infinity), prev = new Int32Array(cx * cy).fill(-1), closed = new Uint8Array(cx * cy);
    const open: [number, number][] = [[0, key(si, sj)]];
    g[key(si, sj)] = 0;
    while (open.length) {
      open.sort((p, q) => p[0] - q[0]);
      const [, k] = open.shift()!;
      if (closed[k]) continue;
      closed[k] = 1;
      const i = k % cx, j = (k - i) / cx;
      if (i === ti && j === tj) break;
      for (const [di, dj] of N8) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= cx || b >= cy) continue;
        const q = key(a, b), d = Math.hypot(di, dj) * cs;
        const climb = Math.abs(ch[q] - ch[k]) / (d * 1000);
        const near = avoid.length && avoid.some((p) => Math.abs(p.x - a * cs) < 0.3 && Math.abs(p.y - b * cs) < 0.3) ? 0.5 : 0;
        const edge = Math.min(a, b, cx - 1 - a, cy - 1 - b) < 4 && Math.hypot(a - ti, b - tj) > 5 && Math.hypot(a - si, b - sj) > 5 ? 3 : 0;
        const c = g[k] + d * (1 + climb * 40 + near * 4 + edge) + (isRiver(q) ? 0.6 : 0);
        if (c < g[q]) { g[q] = c; prev[q] = k; open.push([c + Math.hypot(a - ti, b - tj) * cs, q]); }
      }
    }
    const out: TopoPoint[] = [];
    for (let k = key(ti, tj); k >= 0; k = prev[k]) out.unshift(pt(k));
    return out;
  };
  const left = { x: 0, y: 0.8 + r() * (h - 1.6) }, right = { x: w, y: 0.8 + r() * (h - 1.6) };
  const road = [...route(left, town), ...route(town, right).slice(1)];
  // A railway: a straighter line across the map, south of the town or north of it.
  avoid = road;
  const ry = town.y + (town.y > h / 2 ? -1.6 : 1.6);
  const railway = route({ x: 0, y: Math.min(h - 0.4, Math.max(0.4, ry + (r() - 0.5))) }, { x: w, y: Math.min(h - 0.4, Math.max(0.4, ry + (r() - 0.5))) });

  // ── Rural settlement: huts scattered (dispersed), or strung along the road (linear) ──
  const linear = r() < 0.35;
  const huts: TopoPoint[] = [];
  for (let k = 0; k < 900 && huts.length < 46; k++) {
    let x: number, y: number;
    if (linear) { const p = road[Math.floor(r() * road.length)]; x = p.x + (r() - 0.5) * 0.25; y = p.y + (r() - 0.5) * 0.25; }
    else { x = 0.2 + r() * (w - 0.4); y = 0.2 + r() * (h - 0.4); }
    if (Math.hypot(x - town.x, y - town.y) < 0.6 || onRiver(x, y, 0.12) || slope(x, y) > 120 || huts.some((u) => Math.hypot(u.x - x, u.y - y) < 0.18)) continue;
    huts.push({ x, y });
  }

  // ── Point features, each placed where it belongs ──
  const features: TopoFeature[] = [];
  const add = (kind: string, nm: string, x: number, y: number) => features.push({ id: `${kind}-${features.length}`, kind, name: nm, x, y, height: Math.round(land(x, y)) });
  add('school', `${townName} School`, town.x + 0.22, town.y + 0.18);
  add('clinic', `${townName} Clinic`, town.x - 0.24, town.y + 0.14);
  add('church', 'Church', town.x + 0.06, town.y - 0.22);
  add('post-office', 'Post Office', town.x - 0.1, town.y + 0.02);
  add('police', 'Police Station', town.x + 0.26, town.y - 0.12);
  // Trig stations on the two highest hilltops; spot heights elsewhere.
  const tops = hills.map((q) => ({ x: Math.min(w - 0.3, Math.max(0.3, q.x)), y: Math.min(h - 0.3, Math.max(0.3, q.y)) }))
    .map((p) => { let best = p; for (let k = 0; k < 40; k++) { const c = { x: p.x + (r() - 0.5) * 0.4, y: p.y + (r() - 0.5) * 0.4 }; if (c.x > 0.2 && c.y > 0.2 && c.x < w - 0.2 && c.y < h - 0.2 && height(c.x, c.y) > height(best.x, best.y)) best = c; } return best; })
    .sort((a, b) => height(b.x, b.y) - height(a.x, a.y));
  const hillNames: string[] = [];
  tops.slice(0, 2).forEach((p) => { const nm = `${name(r, 2)} Hill`; hillNames.push(nm); add('trig', nm, p.x, p.y); });
  for (const p of tops.slice(2, 5)) if (!features.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 0.5)) add('spot-height', 'spot height', p.x, p.y);
  for (let k = 0; k < 60 && features.filter((f) => f.kind === 'spot-height').length < 5; k++) {
    const x = 0.4 + r() * (w - 0.8), y = 0.4 + r() * (h - 0.8);
    if (!onRiver(x, y) && !features.some((f) => Math.hypot(f.x - x, f.y - y) < 0.7)) add('spot-height', 'spot height', x, y);
  }
  // Dip tanks near huts, a quarry on a hillside, a bridge where the road crosses a river.
  for (let k = 0; k < 1 && huts.length; k++) { const p = huts[Math.floor(r() * huts.length)]; add('dip-tank', 'Dip Tank', p.x + 0.08, p.y + 0.05); }
  const side = tops[2] ?? tops[0];
  if (side) add('quarry', 'Quarry', side.x + 0.35, side.y - 0.25);
  const crossing = road.find((p) => isRiver(Math.round(p.y / cs) * cx + Math.round(p.x / cs)));
  if (crossing) add('bridge', 'Bridge', crossing.x, crossing.y);
  // A track from the road to the quarry.
  const q = features.find((f) => f.kind === 'quarry');
  avoid = [];
  const smoothRoute = (pts: TopoPoint[]) => { let out = pts; for (let it = 0; it < 2; it++) { const nx2: TopoPoint[] = [out[0]]; for (let k = 0; k < out.length - 1; k++) { const a = out[k], b = out[k + 1]; nx2.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y }); } nx2.push(out[out.length - 1]); out = nx2; } return out; };
  const track = q ? smoothRoute(route(road[Math.floor(road.length * 0.3)], q)) : [];
  // A dam on a tributary: a short wall across it and the reservoir behind.
  let dam: TopoMap['dam'] = null;
  const trib = rivers.filter((rv) => !rv.main && rv.pts.length > 14).sort((a, b) => b.pts.length - a.pts.length)[0];
  if (trib) {
    const k = Math.floor(trib.pts.length * 0.55), p = trib.pts[k], nxt = trib.pts[k + 1] ?? p, prv = trib.pts[k - 3] ?? p;
    const dx = nxt.x - p.x, dy = nxt.y - p.y, len = Math.hypot(dx, dy) || 1, ux = -dy / len, uy = dx / len;
    dam = { wall: [{ x: p.x + ux * 0.12, y: p.y + uy * 0.12 }, { x: p.x - ux * 0.12, y: p.y - uy * 0.12 }],
      water: [{ x: p.x + ux * 0.12, y: p.y + uy * 0.12 }, { x: prv.x + ux * 0.16, y: prv.y + uy * 0.16 }, { x: prv.x - ux * 0.16, y: prv.y - uy * 0.16 }, { x: p.x - ux * 0.12, y: p.y - uy * 0.12 }] };
    add('dam', `${name(r, 2)} Dam`, p.x, p.y);
  }
  return addLandUse({
    seed, w, h, e0, n0, vi, step, z, rivers, road: smoothRoute(road), track, railway: smoothRoute(railway), huts, buildings, dam, features, landUse: [],
    drainage: radial ? 'radial (streams flow outwards from the central hill)' : 'dendritic (tributaries join the main river like the branches of a tree)',
    settlement: { town: 'nucleated (clustered)', rural: linear ? 'linear (along the road)' : 'dispersed (scattered)' },
    names: { town: townName, sheet: `${townName} ${['SE', 'NW', 'NE', 'SW'][Math.floor(r() * 4)]}` },
  });
}

// ── Land use: a swamp on the flat valley floor of the main river, woodland round a hill
// away from the town, and an estate on gentle ground near water. It has its own random
// numbers, so the rivers, roads and features of a seed are the same as before. ──
function addLandUse(m: TopoMap): TopoMap {
  const r = rng((m.seed * 7919 + 104729) % 2147483647 || 1);
  const ni = Math.round(m.w / CELL), nj = Math.round(m.h / CELL);
  const centre = (k: number): TopoPoint => ({ x: ((k % ni) + 0.5) * CELL, y: (Math.floor(k / ni) + 0.5) * CELL });
  // Cells close to a line (rivers, road, railway) or to buildings.
  const near = (lines: TopoPoint[][], d: number) => {
    const out = new Uint8Array(ni * nj), rc = Math.ceil(d / CELL) + 1;
    for (const pts of lines) for (const p of pts) {
      const ci = Math.floor(p.x / CELL), cj = Math.floor(p.y / CELL);
      for (let a = ci - rc; a <= ci + rc; a++) for (let b = cj - rc; b <= cj + rc; b++) {
        if (a < 0 || b < 0 || a >= ni || b >= nj) continue;
        const c = centre(b * ni + a);
        if (Math.hypot(c.x - p.x, c.y - p.y) <= d) out[b * ni + a] = 1;
      }
    }
    return out;
  };
  const featNear = near([m.features.map((f) => ({ x: f.x, y: f.y }))], 0.14), damNear = near(m.dam ? [m.dam.water, m.dam.wall] : [], 0.35), riverNear = near(m.rivers.map((rv) => rv.pts), 0.07), roadNear = near([m.road, m.railway, m.track], 0.08), townNear = near([m.buildings], 0.25), hutNear = near([m.huts], 0.06);
  const taken = new Uint8Array(ni * nj);
  const slope = (x: number, y: number) => Math.hypot(heightAt(m, x + 0.05, y) - heightAt(m, x - 0.05, y), heightAt(m, x, y + 0.05) - heightAt(m, x, y - 0.05)) / 0.1;
  const town = m.buildings.length ? { x: m.buildings.reduce((t, p) => t + p.x, 0) / m.buildings.length, y: m.buildings.reduce((t, p) => t + p.y, 0) / m.buildings.length } : { x: m.w / 2, y: m.h / 2 };
  const keep = (kind: LandKind, nm: string, cells: number[], crop?: string) => { if (cells.length >= 40) { cells.forEach((k) => (taken[k] = 1)); m.landUse.push({ kind, name: nm, cells, crop }); } };

  // Swamp: the flattest 2–3 km stretch of the main river, away from the town and the edge.
  const main = m.rivers.find((rv) => rv.main);
  if (main && main.pts.length > 40) {
    const P = main.pts, cum = [0];
    for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k].x - P[k - 1].x, P[k].y - P[k - 1].y));
    const span = 2.4 + r() * 1.2;
    let best = -1, bestDrop = Infinity;
    for (let s0 = 0; s0 < P.length; s0 += 4) {
      let e = s0; while (e < P.length - 1 && cum[e] - cum[s0] < span) e++;
      if (cum[e] - cum[s0] < span * 0.9) break;
      const seg = P.slice(s0, e + 1);
      if (seg.some((p) => Math.hypot(p.x - town.x, p.y - town.y) < 0.9 || p.x < 0.3 || p.y < 0.3 || p.x > m.w - 0.3 || p.y > m.h - 0.3)) continue;
      const drop = (heightAt(m, P[s0].x, P[s0].y) - heightAt(m, P[e].x, P[e].y)) / span;
      if (drop < bestDrop) { bestDrop = drop; best = s0; }
    }
    if (best >= 0) {
      let e = best; while (e < P.length - 1 && cum[e] - cum[best] < span) e++;
      const set = new Set<number>(), ph = r() * 6.28;
      for (let k = best; k <= e; k++) {
        const t = (cum[k] - cum[best]) / span, wd = 0.16 + 0.34 * Math.sin(Math.PI * t) * (0.85 + 0.3 * Math.sin(9 * t + ph));
        const hr = heightAt(m, P[k].x, P[k].y), ci = Math.floor(P[k].x / CELL), cj = Math.floor(P[k].y / CELL), rc = Math.ceil(wd / CELL);
        for (let a = ci - rc; a <= ci + rc; a++) for (let b = cj - rc; b <= cj + rc; b++) {
          if (a < 0 || b < 0 || a >= ni || b >= nj) continue;
          const kk = b * ni + a, c = centre(kk);
          if (Math.hypot(c.x - P[k].x, c.y - P[k].y) <= wd && heightAt(m, c.x, c.y) <= hr + 30 && !roadNear[kk] && !townNear[kk] && !damNear[kk]) set.add(kk);
        }
      }
      keep('swamp', `${main.name} Swamp`, [...set]);
    }
  }
  // Woodland: round the hill farthest from the town.
  const hills = m.features.filter((f) => f.kind === 'trig' || f.kind === 'spot-height').sort((a, b) => Math.hypot(b.x - town.x, b.y - town.y) - Math.hypot(a.x - town.x, a.y - town.y));
  const hill = hills.find((f) => Math.hypot(f.x - town.x, f.y - town.y) > 1.6);
  if (hill) {
    const R0 = 1.0 + r() * 0.5, p1 = r() * 6.28, p2 = r() * 6.28, cells: number[] = [];
    for (let k = 0; k < ni * nj; k++) {
      const c = centre(k), dx = c.x - hill.x, dy = c.y - hill.y;
      if (Math.abs(dx) > 1.6 * R0 || Math.abs(dy) > 1.6 * R0) continue;
      const th = Math.atan2(dy, dx);
      const R = R0 * (1 + 0.28 * Math.sin(3 * th + p1) + 0.14 * Math.sin(5 * th + p2));
      if (Math.hypot(dx, dy) <= R && !taken[k] && !damNear[k] && !featNear[k] && !roadNear[k] && !townNear[k] && !hutNear[k]) cells.push(k);
    }
    keep('woodland', `${name(r, 2)} Forest Reserve`, cells);
  }
  // Estate: a rectangle on gentle ground within reach of water, clear of the town, huts and roads.
  const crop = ['Sugar', 'Tobacco', 'Coffee', 'Citrus'][Math.floor(r() * 4)];
  const water = [...(main?.pts ?? []), ...(m.dam?.water ?? [])];
  let bestE: number[] | null = null, bestScore = Infinity;
  for (let t = 0; t < 160; t++) {
    const cx2 = 1 + r() * (m.w - 2), cy2 = 0.9 + r() * (m.h - 1.8), a = 0.85 + r() * 0.45, b = 0.55 + r() * 0.3, ang = (r() - 0.5) * 0.5;
    const dTown = Math.hypot(cx2 - town.x, cy2 - town.y), dWater = water.length ? Math.min(...water.map((p) => Math.hypot(p.x - cx2, p.y - cy2))) : 0;
    if (dTown < 1.3 || dWater > 1.4) continue;
    const cells: number[] = [];
    let bad = 0, sl = 0;
    const box = Math.ceil((a + b) / CELL) + 1, i0 = Math.floor(cx2 / CELL), j0 = Math.floor(cy2 / CELL);
    for (let bj = Math.max(0, j0 - box); bj < Math.min(nj, j0 + box); bj++) for (let bi = Math.max(0, i0 - box); bi < Math.min(ni, i0 + box); bi++) {
      const k = bj * ni + bi, c = centre(k), dx = c.x - cx2, dy = c.y - cy2, u = dx * Math.cos(ang) + dy * Math.sin(ang), v = -dx * Math.sin(ang) + dy * Math.cos(ang);
      if (Math.abs(u) > a || Math.abs(v) > b) continue;
      if (taken[k] || townNear[k] || damNear[k] || featNear[k] || c.x < 0.1 || c.y < 0.1 || c.x > m.w - 0.1 || c.y > m.h - 0.1) { bad += 3; continue; }
      if (hutNear[k] || roadNear[k]) bad++;
      if (riverNear[k] || roadNear[k]) continue;
      cells.push(k); sl += slope(c.x, c.y);
    }
    if (cells.length < 120) continue;
    const score = sl / cells.length + bad * 4;
    if (score < bestScore) { bestScore = score; bestE = cells; }
  }
  if (bestE) keep('plantation', `${name(r, 2)} ${crop} Estate`, bestE, crop);
  return m;
}

/** What each kind of land use is called in a key and an answer. */
export const LAND_WORDS: Record<LandKind, { key: string; veg: string; use: string }> = {
  woodland: { key: 'Woodland', veg: 'woodland (forest)', use: 'forestry / a forest reserve (conservation, timber)' },
  swamp: { key: 'Swamp', veg: 'swamp (marsh) vegetation', use: 'none - waterlogged land (fishing, reeds, grazing in the dry season)' },
  plantation: { key: 'Plantation', veg: 'plantation (estate crops)', use: 'commercial farming on an estate' },
};

/** Area of a region: exact, by counting squares (full + half the part squares), the squares it covers and the square it covers most. */
export function landArea(m: TopoMap, lu: LandUse) {
  const ni = Math.round(m.w / CELL), per = Math.round(1 / CELL) ** 2;
  const count = new Map<string, number>();
  for (const k of lu.cells) { const i = k % ni, j = Math.floor(k / ni); const key = `${Math.floor(i * CELL + 1e-9)},${Math.floor(j * CELL + 1e-9)}`; count.set(key, (count.get(key) ?? 0) + 1); }
  let full = 0, part = 0, top = '', topN = 0;
  const squares: string[] = [];
  for (const [key, c] of count) {
    const [gx, gy] = key.split(',').map(Number), sq = gridSquare(m, { x: gx + 0.5, y: gy + 0.5 });
    if (c >= 0.95 * per) full++; else if (c >= 0.05 * per) part++;
    if (c >= 0.05 * per) squares.push(sq);
    if (c > topN) { topN = c; top = sq; }
  }
  const exact = lu.cells.length * CELL * CELL, est = full + part / 2;
  const lo = Math.max(0.5, Math.floor(Math.min(exact, est) * 2) / 2 - 0.5), hi = Math.ceil(Math.max(exact, est) * 2) / 2 + 0.5;
  return { exact: Math.round(exact * 10) / 10, full, part, est, lo, hi, squares: squares.sort(), top };
}

// ── Cross-section between two features: chosen from the map, the same every time ──
export interface Section { a: TopoFeature; b: TopoFeature; len: number; xs: number[]; hs: number[]; crossings: { what: string; at: number }[] }
function crossAt(a: TopoPoint, b: TopoPoint, line: TopoPoint[]): number[] {
  const out: number[] = [], L = Math.hypot(b.x - a.x, b.y - a.y);
  for (let k = 1; k < line.length; k++) {
    const p = line[k - 1], q = line[k], d = (b.x - a.x) * (q.y - p.y) - (b.y - a.y) * (q.x - p.x);
    if (Math.abs(d) < 1e-12) continue;
    const t = ((p.x - a.x) * (q.y - p.y) - (p.y - a.y) * (q.x - p.x)) / d, u = ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / d;
    if (t > 0.02 && t < 0.98 && u >= 0 && u <= 1) out.push(t * L);
  }
  return out.filter((x, i, arr) => !arr.slice(0, i).some((y) => Math.abs(y - x) < 0.15));
}
export function sectionOf(m: TopoMap): Section | null {
  const cand = m.features.filter((f) => ['trig', 'spot-height', 'school', 'dip-tank', 'quarry'].includes(f.kind));
  const main = m.rivers.find((rv) => rv.main);
  let best: [TopoFeature, TopoFeature] | null = null, bestS = -Infinity;
  for (let i = 0; i < cand.length; i++) for (let j = i + 1; j < cand.length; j++) {
    const a = cand[i], b = cand[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 3.2 || d > 6.8) continue;
    const s = (main && crossAt(a, b, main.pts).length ? 2 : 0) + (crossAt(a, b, m.road).length ? 1 : 0) + (a.kind === 'trig' || b.kind === 'trig' ? 0.5 : 0) - Math.abs(d - 5) * 0.3 + Math.abs(a.height - b.height) / 400;
    if (s > bestS) { bestS = s; best = a.x <= b.x ? [a, b] : [b, a]; }
  }
  if (!best) return null;
  const [a, b] = best, len = Math.hypot(a.x - b.x, a.y - b.y), n = Math.max(2, Math.round(len / 0.05));
  const xs: number[] = [], hs: number[] = [];
  for (let k = 0; k <= n; k++) { const t = k / n; xs.push(t * len); hs.push(heightAt(m, a.x + t * (b.x - a.x), a.y + t * (b.y - a.y))); }
  hs[0] = a.height; hs[n] = b.height;
  const crossings: Section['crossings'] = [];
  for (const rv of [...m.rivers].sort((p, q) => +q.main - +p.main)) for (const at of crossAt(a, b, rv.pts)) {
    if (crossings.some((c) => Math.abs(c.at - at) < 0.2)) continue; // where a stream joins the river, name the river once
    crossings.push({ what: rv.name ? `the ${rv.name}${rv.main ? ' River' : ' stream'}` : 'a stream', at });
  }
  for (const at of crossAt(a, b, m.road)) crossings.push({ what: 'the main road', at });
  for (const at of crossAt(a, b, m.railway)) crossings.push({ what: 'the railway', at });
  for (const at of crossAt(a, b, m.track)) crossings.push({ what: 'the track', at });
  crossings.sort((p, q) => p.at - q.at);
  return { a, b, len, xs, hs, crossings };
}
/** Line of sight from A to B over the ground: blocked when the land between rises above it. */
export function intervisible(m: TopoMap, s: Section): { visible: boolean; at?: number; height?: number; gr?: string } {
  let worst = 2, at = -1;
  const n = s.xs.length - 1;
  for (let k = 1; k < n; k++) { const line = s.hs[0] + ((s.hs[n] - s.hs[0]) * k) / n, over = s.hs[k] - line; if (over > worst) { worst = over; at = k; } }
  if (at < 0) return { visible: true };
  const t = s.xs[at] / s.len;
  return { visible: false, at: s.xs[at], height: Math.round(s.hs[at]), gr: gridRef(m, { x: s.a.x + t * (s.b.x - s.a.x), y: s.a.y + t * (s.b.y - s.a.y) }) };
}
/** The cross-section in words (rises and falls of 15 m or more), and a vertical scale that fits it on the page. */
export function sectionProfile(s: Section): { words: string; top: { h: number; at: number }; low: { h: number; at: number }; vScale: number; ve: number; oneWay: boolean } {
  const sm = s.hs.map((_, k) => { const w = s.hs.slice(Math.max(0, k - 2), k + 3); return w.reduce((t, v) => t + v, 0) / w.length; });
  sm[0] = s.hs[0]; sm[sm.length - 1] = s.hs[s.hs.length - 1];
  // Zigzag: a rise or fall only counts once the land turns back by 15 m or more.
  const turns: number[] = [0];
  let dir = 0, ext = 0;
  for (let k = 1; k < sm.length; k++) {
    if (dir === 0) { if (Math.abs(sm[k] - sm[0]) >= 15) { dir = Math.sign(sm[k] - sm[0]); ext = k; } continue; }
    if (dir * (sm[k] - sm[ext]) > 0) ext = k;
    else if (dir * (sm[ext] - sm[k]) >= 15) { turns.push(ext); dir = -dir; ext = k; }
  }
  turns.push(sm.length - 1);
  const pts = turns.filter((k, i) => i === 0 || k !== turns[i - 1]);
  const named = (k: number) => { const c = s.crossings.find((x) => Math.abs(x.at - s.xs[k]) < 0.25 && /River|stream/.test(x.what)); return c ? ` at ${c.what}` : ''; };
  let words = `from A (${Math.round(s.hs[0])} m)`;
  if (dir === 0) words += ' the land is almost level';
  for (let i = 1; dir !== 0 && i < pts.length; i++) {
    const k = pts[i], up = sm[k] > sm[pts[i - 1]];
    words += `${i > 1 ? ',' : ''} the land ${up ? 'rises' : 'falls'} to ${Math.round(i === pts.length - 1 ? s.hs[k] : sm[k])} m${i === pts.length - 1 ? ' at B' : `${named(k)} (${s.xs[k].toFixed(1)} km from A)`}`;
  }
  let top = 0, low = 0;
  s.hs.forEach((h, k) => { if (h > s.hs[top]) top = k; if (h < s.hs[low]) low = k; });
  const range = s.hs[top] - s.hs[low], vScale = [10, 20, 25, 50, 100].find((v) => range / v <= 5) ?? 100;
  return { words: words.replace(/^from A/, 'From A'), top: { h: Math.round(s.hs[top]), at: s.xs[top] }, low: { h: Math.round(s.hs[low]), at: s.xs[low] }, vScale, ve: 500 / vScale, oneWay: pts.length <= 2 };
}

// ── Reading the map, as a learner would ──

/** Height of the land at a point (from the sample grid). */
export function heightAt(m: TopoMap, x: number, y: number): number {
  const i = Math.min(m.z[0].length - 2, Math.max(0, Math.floor(x / m.step))), j = Math.min(m.z.length - 2, Math.max(0, Math.floor(y / m.step)));
  const fx = x / m.step - i, fy = y / m.step - j;
  const a = m.z[j][i], b = m.z[j][i + 1], c = m.z[j + 1][i], d = m.z[j + 1][i + 1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}
/** Six-figure grid reference: easting then northing, each to a tenth of a square. */
export function gridRef(m: TopoMap, p: TopoPoint): string {
  const e = Math.floor((m.e0 + p.x) * 10) % 1000, n = Math.floor((m.n0 + p.y) * 10) % 1000;
  return `${String(e).padStart(3, '0')}${String(n).padStart(3, '0')}`;
}
/** Four-figure reference of the grid square a point is in. */
export function gridSquare(m: TopoMap, p: TopoPoint): string {
  return `${String((m.e0 + Math.floor(p.x)) % 100).padStart(2, '0')}${String((m.n0 + Math.floor(p.y)) % 100).padStart(2, '0')}`;
}
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Bearing (degrees clockwise from grid north) and compass direction of b from a. */
export function direction(a: TopoPoint, b: TopoPoint): { bearing: number; compass: string } {
  const bearing = (Math.round((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI) + 360) % 360;
  return { bearing, compass: COMPASS[Math.round(bearing / 45) % 8] };
}
/** Length of a line through points, in km. */
export function lineLength(pts: TopoPoint[]): number {
  let s = 0;
  for (let k = 1; k < pts.length; k++) s += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
  return s;
}
/** Distance along a line (the road) between the points of it nearest to a and b, in km. */
export function alongLine(line: TopoPoint[], a: TopoPoint, b: TopoPoint): number {
  const near = (p: TopoPoint) => line.reduce((best, q, k) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(line[best].x - p.x, line[best].y - p.y) ? k : best), 0);
  const [i, j] = [near(a), near(b)].sort((u, v) => u - v);
  return lineLength(line.slice(i, j + 1));
}
/** Average gradient from a to b: vertical interval over horizontal equivalent, as "1 in n". */
export function gradient(m: TopoMap, a: TopoFeature, b: TopoFeature): { vi: number; he: number; text: string } {
  const vi = Math.abs(a.height - b.height), he = Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1000);
  return { vi, he, text: vi ? `1 in ${Math.round(he / vi)}` : 'level' };
}
/** Relief of one part of the map, from how close the contours are there. */
export function reliefOf(m: TopoMap, x0: number, y0: number, x1: number, y1: number): string {
  let lo = Infinity, hi = -Infinity, steep = 0, n = 0;
  for (let y = y0; y <= y1; y += 0.25) for (let x = x0; x <= x1; x += 0.25) {
    const zz = heightAt(m, Math.min(m.w, x), Math.min(m.h, y));
    lo = Math.min(lo, zz); hi = Math.max(hi, zz);
    const s = Math.hypot(heightAt(m, Math.min(m.w, x + 0.1), y) - zz, heightAt(m, x, Math.min(m.h, y + 0.1)) - zz) / 0.1;
    steep += s; n++;
  }
  const mean = steep / Math.max(1, n);
  return mean > 90 ? `hilly and steep (land from ${Math.round(lo)} m to ${Math.round(hi)} m; contours close together)`
    : mean > 40 ? `undulating (gently rolling, ${Math.round(lo)} m to ${Math.round(hi)} m)`
    : `fairly flat / gently sloping (${Math.round(lo)} m to ${Math.round(hi)} m; contours far apart)`;
}

/**
 * What a learner can read from the map, worked out exactly: the answers the marking key
 * must give. `pairs` picks the features the distance, direction and gradient questions use.
 */
export function topoFacts(m: TopoMap): { lines: string[]; answers: Record<string, string> } {
  const lines: string[] = [], answers: Record<string, string> = {};
  const f = (kind: string) => m.features.filter((x) => x.kind === kind);
  const GENERIC = ['church', 'post-office', 'police', 'dip-tank', 'quarry', 'bridge'];
  const desc = (x: TopoFeature) => (x.kind === 'spot-height' ? `the spot height ${x.height}` : x.kind === 'trig' ? `the trig station on ${x.name} (${x.height} m)` : GENERIC.includes(x.kind) ? `the ${x.name.toLowerCase()}` : x.name);
  for (const x of m.features) {
    const line = `${desc(x)}: grid reference ${gridRef(m, x)}, grid square ${gridSquare(m, x)}, height about ${x.height} m`;
    lines.push(line);
    answers[`${x.name} (${x.kind})`] = `GR ${gridRef(m, x)}; square ${gridSquare(m, x)}; ${x.height} m`;
  }
  const school = f('school')[0], trig = f('trig'), spots = f('spot-height'), dip = f('dip-tank')[0], quarry = f('quarry')[0], bridge = f('bridge')[0], dam = f('dam')[0];
  const pair = (a: TopoFeature | undefined, b: TopoFeature | undefined, what: string) => {
    if (!a || !b) return;
    const d = direction(a, b), km = Math.hypot(a.x - b.x, a.y - b.y);
    lines.push(`${what}: ${desc(b)} is ${d.compass} of ${desc(a)}, bearing ${String(d.bearing).padStart(3, '0')}°, ${km.toFixed(1)} km away in a straight line`);
    answers[`${b.name} from ${a.name}`] = `${d.compass}; bearing ${String(d.bearing).padStart(3, '0')}°; ${km.toFixed(1)} km`;
  };
  pair(school, trig[0], 'Direction and distance');
  pair(dip, quarry, 'Direction and distance');
  if (trig[0] && spots[0]) {
    const g = gradient(m, trig[0], spots[0]);
    lines.push(`Gradient from ${desc(trig[0])} to ${desc(spots[0])}: vertical interval ${g.vi} m, horizontal equivalent ${g.he} m, gradient ${g.text}`);
    answers['Gradient'] = `VI ${g.vi} m ÷ HE ${g.he} m = ${g.text}`;
  }
  if (trig.length > 1) { lines.push(`Height difference between the two trig stations: ${Math.abs(trig[0].height - trig[1].height)} m`); answers['Height difference of the trig stations'] = `${Math.abs(trig[0].height - trig[1].height)} m`; }
  if (bridge) { const km = alongLine(m.road, m.road[0], bridge); lines.push(`Distance along the main road from where it enters the extract on the west edge (grid line ${String(m.e0 % 100).padStart(2, '0')}) to the bridge at ${gridRef(m, bridge)}: ${km.toFixed(1)} km`); answers['Road distance, west edge to the bridge'] = `${km.toFixed(1)} km`; }
  const main = m.rivers.find((rv) => rv.main);
  if (main) {
    const a = main.pts[0], b = main.pts[main.pts.length - 1], d = direction(a, b);
    lines.push(`The ${main.name} River flows from the ${direction(b, a).compass} towards the ${d.compass} (generally ${d.compass}wards)`);
    answers[`Direction of flow of the ${main.name} River`] = `towards the ${d.compass}`;
  }
  if (dam) lines.push(`The dam is ${dam.name}, at ${gridRef(m, dam)}`);
  lines.push(`Contour interval: ${m.vi} m`);
  lines.push(`Drainage pattern: ${m.drainage}`);
  lines.push(`Settlement pattern: ${m.names.town} is ${m.settlement.town}; in the countryside the huts are ${m.settlement.rural}`);
  answers['Contour interval'] = `${m.vi} m`; answers['Drainage pattern'] = m.drainage; answers['Settlement pattern'] = `${m.names.town}: ${m.settlement.town}; rural: ${m.settlement.rural}`;
  const half = (x0: number, y0: number, x1: number, y1: number, label: string) => { const t = reliefOf(m, x0, y0, x1, y1); lines.push(`Relief of the ${label} part of the map: ${t}`); answers[`Relief, ${label}`] = t; };
  half(0, m.h / 2, m.w / 2, m.h, 'north-western'); half(m.w / 2, 0, m.w, m.h / 2, 'south-eastern');
  lines.push(`Services in ${m.names.town}: school, clinic, church, post office, police station (it is a service centre)`);
  answers['Main road length on the extract'] = `${lineLength(m.road).toFixed(1)} km`;
  // Land use and vegetation, with areas worked out the exact way and the counting-squares way.
  for (const lu of m.landUse) {
    const A = landArea(m, lu), W = LAND_WORDS[lu.kind];
    const what = lu.kind === 'plantation' ? `the ${lu.name} (${lu.crop?.toLowerCase()})` : `the ${lu.name}`;
    lines.push(`${W.key}: ${what} covers grid squares ${A.squares.join(', ')}; area ${A.exact} km² (counting squares: ${A.full} full + ${A.part} part squares ÷ 2 = ${A.est} km²; accept ${A.lo}–${A.hi} km²); vegetation in grid square ${A.top}: ${W.veg}; land use: ${W.use}`);
    answers[`Area of ${what}`] = `about ${A.exact} km² (${A.full} full + ${A.part}/2 part squares = ${A.est} km²; accept ${A.lo}–${A.hi} km²)`;
    answers[`Vegetation in grid square ${A.top}`] = W.veg;
  }
  if (m.landUse.some((lu) => lu.kind === 'plantation')) answers['Main economic activity shown'] = `commercial farming (the ${m.landUse.find((lu) => lu.kind === 'plantation')!.name}), with subsistence farming round the huts and services in ${m.names.town}`;
  // The cross-section A–B (drawn on the map when the figure has "section": true).
  const sec = sectionOf(m);
  if (sec) {
    const pr = sectionProfile(sec), iv = intervisible(m, sec);
    const cr = sec.crossings.map((c) => `${c.what} at ${c.at.toFixed(1)} km`).join(', ') || 'no river, road or railway';
    lines.push(`Cross-section A–B (only when the map has "section": true): A is ${desc(sec.a)} (GR ${gridRef(m, sec.a)}, ${sec.a.height} m), B is ${desc(sec.b)} (GR ${gridRef(m, sec.b)}, ${sec.b.height} m), ${sec.len.toFixed(1)} km apart; going from A it crosses ${cr}; ${pr.words}; highest point ${pr.top.h} m (${pr.top.at.toFixed(1)} km from A), lowest ${pr.low.h} m; drawn at a vertical scale of 1 cm to ${pr.vScale} m the vertical exaggeration is ${pr.ve} (1 cm = 500 m across); ${iv.visible ? 'B IS visible from A (no land between rises above the line of sight)' : `B is NOT visible from A: ${pr.oneWay ? 'the convex slope' : 'higher land'} at GR ${iv.gr} (${iv.height} m, ${iv.at!.toFixed(1)} km from A) blocks the line of sight`}`);
    answers['Cross-section A–B'] = `${pr.words}; crosses ${cr}`;
    answers['Vertical exaggeration of the cross-section'] = `horizontal 1 cm = 500 m, vertical 1 cm = ${pr.vScale} m, VE = 500 ÷ ${pr.vScale} = ${pr.ve}`;
    answers['Is B visible from A?'] = iv.visible ? 'Yes: no land between rises above the line of sight' : `No: ${pr.oneWay ? 'the convex slope' : 'higher land'} at GR ${iv.gr} (${iv.height} m) blocks the view`;
  }
  return { lines, answers };
}

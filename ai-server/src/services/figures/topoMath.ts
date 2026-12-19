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
  return {
    seed, w, h, e0, n0, vi, step, z, rivers, road: smoothRoute(road), track, railway: smoothRoute(railway), huts, buildings, dam, features,
    drainage: radial ? 'radial (streams flow outwards from the central hill)' : 'dendritic (tributaries join the main river like the branches of a tree)',
    settlement: { town: 'nucleated (clustered)', rural: linear ? 'linear (along the road)' : 'dispersed (scattered)' },
    names: { town: townName, sheet: `${townName} ${['SE', 'NW', 'NE', 'SW'][Math.floor(r() * 4)]}` },
  };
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
  return { lines, answers };
}

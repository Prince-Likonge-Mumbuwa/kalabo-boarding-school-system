// @/components/ai/figures/render/magnet.ts — magnetism and electromagnetism:
//   bar         a bar magnet and its field lines (traced from the field of its poles)
//   two-bars    two magnets facing each other: unlike poles (lines join) or like poles (a neutral point X)
//   wire        the field round a straight wire carrying current into or out of the paper
//   solenoid    a coil carrying current, its field and its poles (right-hand grip rule)
//   transformer two coils on a soft-iron core, with the turns and voltages
//   induction   a magnet pushed into or pulled out of a coil joined to a galvanometer
//   motor       a d.c. motor: a coil between two poles, split-ring commutator, brushes, battery
//   generator   an a.c. generator (slip rings) or a d.c. dynamo (split ring) turning a coil in a field
import type { MagnetSpec } from '../spec';
import { solenoidNorth } from '../physicsMath';
import { INK, n, svg, text, uid } from './svg';

interface Q { x: number; y: number; q: number }
interface Box { x0: number; y0: number; x1: number; y1: number }
const L = (x1: number, y1: number, x2: number, y2: number, o: { w?: number; dash?: boolean; grey?: boolean } = {}) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${o.grey ? '#888' : INK}" stroke-width="${o.w ?? 1.3}"${o.dash ? ' stroke-dasharray="4 3"' : ''}/>`;
const lbl = (spec: MagnetSpec, key: string, fallback: string) => (spec.labels && key in spec.labels ? spec.labels[key] : fallback);

function arrowAt(x: number, y: number, ang: number, s = 7) {
  const a1 = ang + 2.65, a2 = ang - 2.65;
  return `<path d="M${n(x + 3 * Math.cos(ang))},${n(y + 3 * Math.sin(ang))} L${n(x + s * Math.cos(a1))},${n(y + s * Math.sin(a1))} L${n(x + s * Math.cos(a2))},${n(y + s * Math.sin(a2))} Z" fill="${INK}"/>`;
}

/**
 * Field of magnetic "poles" (north +, south −) at p. A 1/r fall-off (the
 * field in a flat slice) makes every line leaving a north pole curve round
 * into a south pole, as textbook drawings show them.
 */
function field(qs: Q[], x: number, y: number) {
  let fx = 0, fy = 0;
  for (const c of qs) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy + 1e-6; fx += (c.q * dx) / r2; fy += (c.q * dy) / r2; }
  return { fx, fy };
}
const inside = (b: Box, x: number, y: number, pad = 0) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;

/** Field lines traced from points near the north poles until they reach a south pole, a magnet or the edge. */
function fieldLines(qs: Q[], bodies: Box[], starts: { x: number; y: number }[], W: number, H: number) {
  const out: string[] = [];
  for (const s0 of starts) {
    let x = s0.x, y = s0.y;
    const pts: [number, number][] = [[x, y]];
    for (let k = 0; k < 2500; k++) {
      const { fx, fy } = field(qs, x, y), m = Math.hypot(fx, fy);
      if (m < 1e-12) break;
      x += (2.5 * fx) / m; y += (2.5 * fy) / m;
      pts.push([x, y]);
      // Traced well beyond the picture (lines leave it and come back); the picture's edge clips them.
      if (x < -W || y < -H || x > 2 * W || y > 2 * H) break;
      if (k > 4 && bodies.some((b) => inside(b, x, y))) break;
      if (qs.some((c) => c.q < 0 && Math.hypot(c.x - x, c.y - y) < 4)) break;
    }
    if (pts.length < 6) continue;
    out.push(`<polyline points="${pts.map(([a, b]) => `${n(a)},${n(b)}`).join(' ')}" fill="none" stroke="${INK}" stroke-width="1.1"/>`);
    // The arrow goes in the middle of the part that is in the picture.
    const seen = pts.map((p, i) => i).filter((i) => pts[i][0] > 10 && pts[i][0] < W - 10 && pts[i][1] > 10 && pts[i][1] < H - 10);
    if (seen.length < 4) { out.pop(); continue; }
    const m = seen[Math.floor(seen.length / 2)], [ax, ay] = pts[m], [bx, by] = pts[Math.min(pts.length - 1, m + 2)];
    out.push(arrowAt(ax, ay, Math.atan2(by - ay, bx - ax)));
  }
  return out.join('');
}

/** A bar magnet with N and S written on its halves; `nLeft` = north pole on the left. */
function barMagnet(b: Box, nLeft: boolean, showPoles = true) {
  const mid = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  return `<rect x="${n(b.x0)}" y="${n(b.y0)}" width="${n(b.x1 - b.x0)}" height="${n(b.y1 - b.y0)}" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`
    + `<rect x="${n(nLeft ? b.x0 : mid)}" y="${n(b.y0)}" width="${n(mid - b.x0)}" height="${n(b.y1 - b.y0)}" fill="#e4e4e4" stroke="${INK}" stroke-width="1.8"/>`
    + (showPoles ? text((b.x0 + mid) / 2, cy + 6, nLeft ? 'N' : 'S', { size: 17, anchor: 'middle', weight: 'bold' }) + text((mid + b.x1) / 2, cy + 6, nLeft ? 'S' : 'N', { size: 17, anchor: 'middle', weight: 'bold' }) : '');
}

/** Pole charges spread over a magnet's end face, so the lines leave the whole end. */
const faceCharges = (x: number, y: number, h: number, q: number): Q[] => [-0.35, 0, 0.35].map((t) => ({ x, y: y + t * h, q: q / 3 }));
/** Start points round a pole, skipping those inside the magnet. */
function startsAround(x: number, y: number, r: number, count: number, bodies: Box[]) {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < count; i++) { const a = (2 * Math.PI * (i + 0.5)) / count, p = { x: x + r * Math.cos(a), y: y + r * Math.sin(a) }; if (!bodies.some((b) => inside(b, p.x, p.y, 2))) out.push(p); }
  return out;
}

function bars(spec: MagnetSpec) {
  const W = 600, H = 360, cy = H / 2, h = 40;
  const out: string[] = [];
  if (spec.setup === 'bar') {
    const b = { x0: 220, y0: cy - h / 2, x1: 380, y1: cy + h / 2 };
    const qs = [...faceCharges(b.x0 + 6, cy, h, 1), ...faceCharges(b.x1 - 6, cy, h, -1)];
    if (spec.showField !== false) out.push(fieldLines(qs, [b], startsAround(b.x0 + 6, cy, 26, 16, [b]), W, H));
    out.push(barMagnet(b, true, spec.showPoles !== false));
    return svg(W, H, out.join(''), spec.title);
  }
  // Two magnets end to end with a gap: facing = the two poles that face each other.
  const facing = spec.facing ?? 'N-S';
  const [inA, inB] = facing.split('-') as ['N' | 'S', 'N' | 'S'];
  const a = { x0: 40, y0: cy - h / 2, x1: 220, y1: cy + h / 2 }, b = { x0: 380, y0: cy - h / 2, x1: 560, y1: cy + h / 2 };
  const qs = [
    ...faceCharges(a.x0 + 6, cy, h, inA === 'N' ? -1 : 1), ...faceCharges(a.x1 - 6, cy, h, inA === 'N' ? 1 : -1),
    ...faceCharges(b.x0 + 6, cy, h, inB === 'N' ? 1 : -1), ...faceCharges(b.x1 - 6, cy, h, inB === 'N' ? -1 : 1),
  ];
  if (spec.showField !== false) {
    const norths = qs.filter((q) => q.q > 0);
    const poles = [...new Set(norths.map((q) => q.x))];
    const starts = poles.flatMap((x) => startsAround(x, cy, 26, 22, [a, b]));
    out.push(fieldLines(qs, [a, b], starts, W, H));
    if (inA === inB) out.push(text(W / 2, cy + 6, lbl(spec, 'neutral', 'X'), { size: 16, anchor: 'middle', weight: 'bold', halo: true }));
  }
  out.push(barMagnet(a, inA === 'S', spec.showPoles !== false), barMagnet(b, inB === 'N', spec.showPoles !== false));
  return svg(W, H, out.join(''), spec.title);
}

function wire(spec: MagnetSpec) {
  const W = 340, H = 300, cx = W / 2, cy = H / 2 - 6;
  const out = !spec.current || spec.current === 'out' || spec.current === 'up' ? 'out' : 'in';
  const parts: string[] = [];
  if (spec.showField !== false)
    for (const r of [36, 66, 100]) {
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="1.1"/>`);
      // Out of the paper: anticlockwise, so at the top the field points left.
      parts.push(arrowAt(cx, cy - r, out === 'out' ? Math.PI : 0, 8), arrowAt(cx, cy + r, out === 'out' ? 0 : Math.PI, 8));
    }
  parts.push(`<circle cx="${cx}" cy="${cy}" r="11" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`);
  parts.push(out === 'out' ? `<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>` : L(cx - 7, cy - 7, cx + 7, cy + 7, { w: 1.8 }) + L(cx - 7, cy + 7, cx + 7, cy - 7, { w: 1.8 }));
  parts.push(text(cx, H - 12, lbl(spec, 'wire', out === 'out' ? 'current out of the paper' : 'current into the paper'), { size: 13, anchor: 'middle' }));
  return svg(W, H, parts.join(''), spec.title);
}

/** Coil turns drawn as ellipses with a solid front and a faint back, and the current's direction on the front. */
function coil(x0: number, x1: number, cy: number, ry: number, turns: number, current: 'up' | 'down' | undefined) {
  const out: string[] = [];
  const pitch = (x1 - x0) / Math.max(1, turns - 1);
  for (let i = 0; i < turns; i++) {
    const x = x0 + i * pitch, rx = Math.min(8, pitch / 2.5);
    out.push(`<path d="M${n(x)},${n(cy - ry)} A${n(rx)},${ry} 0 0 0 ${n(x)},${n(cy + ry)}" fill="none" stroke="#999" stroke-width="1.1"/>`);
    out.push(`<path d="M${n(x)},${n(cy - ry)} A${n(rx)},${ry} 0 0 1 ${n(x)},${n(cy + ry)}" fill="none" stroke="${INK}" stroke-width="2"/>`);
    if (current && i % 2 === 0) out.push(arrowAt(x + rx, cy, current === 'up' ? -Math.PI / 2 : Math.PI / 2, 7));
  }
  return out.join('');
}

function solenoid(spec: MagnetSpec) {
  const W = 620, H = 340, cy = 160, x0 = 210, x1 = 410, ry = 40;
  const current = spec.current === 'down' ? 'down' : 'up';
  const nSide = solenoidNorth(current);
  const out: string[] = [];
  const body = { x0: x0 - 4, y0: cy - ry, x1: x1 + 4, y1: cy + ry };
  if (spec.showField !== false) {
    const nx = nSide === 'left' ? x0 : x1, sx = nSide === 'left' ? x1 : x0;
    const qs = [...faceCharges(nx, cy, ry * 1.6, 1), ...faceCharges(sx, cy, ry * 1.6, -1)];
    out.push(fieldLines(qs, [body], startsAround(nx, cy, 30, 24, [body]), W, H));
    // Inside the coil the field runs straight from the S end to the N end.
    for (const dy of [-18, 0, 18]) {
      out.push(L(x0 - 2, cy + dy, x1 + 2, cy + dy, { w: 1 }));
      out.push(arrowAt((x0 + x1) / 2, cy + dy, nSide === 'left' ? Math.PI : 0, 7));
    }
  }
  out.push(coil(x0, x1, cy, ry, spec.turns ?? 9, spec.showCurrent === false ? undefined : current));
  // Leads down to the supply.
  out.push(L(x0, cy + ry, x0, cy + ry + 60), L(x1, cy + ry, x1, cy + ry + 60), L(x0, cy + ry + 60, x1, cy + ry + 60));
  out.push(text((x0 + x1) / 2, cy + ry + 80, lbl(spec, 'supply', 'd.c. supply'), { size: 13, anchor: 'middle' }));
  if (spec.showPoles !== false) {
    const left = nSide === 'left' ? 'N' : 'S', right = nSide === 'left' ? 'S' : 'N';
    out.push(text(x0 - 34, cy - ry - 8, lbl(spec, 'left', left), { size: 17, weight: 'bold', anchor: 'middle', halo: true }));
    out.push(text(x1 + 34, cy - ry - 8, lbl(spec, 'right', right), { size: 17, weight: 'bold', anchor: 'middle', halo: true }));
  } else {
    if (spec.labels?.left) out.push(text(x0 - 34, cy - ry - 8, spec.labels.left, { size: 17, weight: 'bold', anchor: 'middle', halo: true }));
    if (spec.labels?.right) out.push(text(x1 + 34, cy - ry - 8, spec.labels.right, { size: 17, weight: 'bold', anchor: 'middle', halo: true }));
  }
  return svg(W, H, out.join(''), spec.title);
}

function transformerFig(spec: MagnetSpec) {
  const W = 600, H = 330;
  const cx0 = 190, cx1 = 410, cy0 = 60, cy1 = 260, t = 34; // core outline and thickness
  const out: string[] = [];
  out.push(`<path d="M${cx0},${cy0} H${cx1} V${cy1} H${cx0} Z M${cx0 + t},${cy0 + t} V${cy1 - t} H${cx1 - t} V${cy0 + t} Z" fill="#e8e8e8" fill-rule="evenodd" stroke="${INK}" stroke-width="1.6"/>`);
  const np = spec.primaryTurns ?? 100, ns = spec.secondaryTurns ?? 200;
  // Turns drawn in proportion (between 3 and 14 loops each).
  const big = Math.max(np, ns);
  const loops = (k: number) => Math.max(3, Math.round((14 * k) / big));
  const wind = (x: number, count: number) => {
    const y0 = cy0 + t + 10, y1 = cy1 - t - 10, step = (y1 - y0) / Math.max(1, count - 1);
    let s = '';
    for (let i = 0; i < count; i++) s += `<ellipse cx="${x + t / 2}" cy="${n(y0 + i * step)}" rx="${t / 2 + 8}" ry="4" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
    return { s, y0, y1 };
  };
  const p = wind(cx0, loops(np)), q = wind(cx1 - t, loops(ns));
  out.push(p.s, q.s);
  // Leads to the terminals.
  const lx = cx0 - 8, rx = cx1 + 8;
  out.push(L(lx, p.y0, 70, p.y0), L(lx, p.y1, 70, p.y1), `<circle cx="66" cy="${p.y0}" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="66" cy="${p.y1}" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`);
  out.push(L(rx, q.y0, W - 70, q.y0), L(rx, q.y1, W - 70, q.y1), `<circle cx="${W - 66}" cy="${q.y0}" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/><circle cx="${W - 66}" cy="${q.y1}" r="4" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`);
  const vp = spec.primaryVolts;
  out.push(text(56, (p.y0 + p.y1) / 2 - 8, lbl(spec, 'input', vp !== undefined ? `${vp} V` : 'input'), { size: 13, anchor: 'end' }));
  out.push(text(56, (p.y0 + p.y1) / 2 + 10, 'a.c.', { size: 13, anchor: 'end' }));
  out.push(text(W - 56, (q.y0 + q.y1) / 2 + 4, lbl(spec, 'output', 'output'), { size: 13 }));
  out.push(text(cx0 + t / 2, cy1 + 26, lbl(spec, 'primary', `primary coil (${np} turns)`), { size: 13, anchor: 'middle' }));
  out.push(text(cx1 - t / 2, cy1 + 26, lbl(spec, 'secondary', `secondary coil (${ns} turns)`), { size: 13, anchor: 'middle' }));
  out.push(text((cx0 + cx1) / 2, cy0 - 12, lbl(spec, 'core', 'soft iron core'), { size: 13, anchor: 'middle' }));
  return svg(W, H, out.join(''), spec.title);
}

function induction(spec: MagnetSpec) {
  const W = 620, H = 300, cy = 110, x0 = 120, x1 = 290, ry = 36;
  const id = uid('ind');
  const out: string[] = [`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="${INK}"/></marker></defs>`];
  out.push(coil(x0, x1, cy, ry, spec.turns ?? 8, undefined));
  // Leads to a centre-zero galvanometer.
  const gx = (x0 + x1) / 2, gy = 240;
  out.push(L(x0, cy + ry, x0, gy), L(x0, gy, gx - 16, gy), L(x1, cy + ry, x1, gy), L(x1, gy, gx + 16, gy));
  out.push(`<circle cx="${gx}" cy="${gy}" r="16" fill="#fff" stroke="${INK}" stroke-width="1.7"/>`, text(gx, gy + 6, 'G', { size: 16, anchor: 'middle', weight: 'bold' }));
  out.push(text(gx + 24, gy + 30, lbl(spec, 'galvanometer', 'centre-zero galvanometer'), { size: 12, anchor: 'middle' }));
  // The magnet, north pole facing the coil, and its motion.
  const facing = spec.facing === 'S-N' || spec.facing === 'S-S' ? 'S' : 'N';
  const b = { x0: 360, y0: cy - 20, x1: 520, y1: cy + 20 };
  out.push(barMagnet(b, facing === 'N'));
  const toward = spec.motion !== 'out';
  const ay = cy + 52;
  out.push(`<line x1="${toward ? 480 : 400}" y1="${ay}" x2="${toward ? 400 : 480}" y2="${ay}" stroke="${INK}" stroke-width="1.5" marker-end="url(#${id})"/>`);
  out.push(text(440, ay + 22, lbl(spec, 'motion', toward ? 'magnet pushed in' : 'magnet pulled out'), { size: 13, anchor: 'middle' }));
  if (spec.labels?.coilEnd) out.push(text(x1 + 22, cy - ry - 8, spec.labels.coilEnd, { size: 16, weight: 'bold', anchor: 'middle' }));
  return svg(W, H, out.join(''), spec.title);
}

/**
 * Motor and generator, drawn in a simple oblique view: the coil ABCD lies
 * flat between the N pole (left) and the S pole (right), its sides AB and
 * CD running into the page; the axle comes towards the viewer to the
 * commutator (split ring) or the slip rings, with carbon brushes.
 */
function motorGen(spec: MagnetSpec) {
  const W = 680, H = 440;
  const id = uid('mg');
  const out: string[] = [`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="${INK}"/></marker></defs>`];
  // 3-D point (x right, y up, z into the page) → screen.
  const ox = 280, oy = 168, k = 0.5;
  const S = (x: number, y: number, z: number) => ({ x: ox + x + k * z * 1.3, y: oy - y - k * z * 0.8 });
  const poly = (ps: { x: number; y: number }[], fill: string) => `<path d="M${ps.map((p) => `${n(p.x)},${n(p.y)}`).join(' L')} Z" fill="${fill}" stroke="${INK}" stroke-width="1.5"/>`;
  // Pole pieces: boxes either side.
  const box = (x0: number, x1: number, fill: string) => {
    const y0 = -55, y1 = 55, z0 = -20, z1 = 180;
    return poly([S(x0, y1, z0), S(x1, y1, z0), S(x1, y1, z1), S(x0, y1, z1)], '#f2f2f2') // top
      + poly([S(x1, y0, z0), S(x1, y1, z0), S(x1, y1, z1), S(x1, y0, z1)], '#e6e6e6') // inner/right side
      + poly([S(x0, y0, z0), S(x1, y0, z0), S(x1, y1, z0), S(x0, y1, z0)], fill); // front
  };
  const showPoles = spec.showPoles !== false;
  out.push(box(-250, -140, '#ddd'));
  // Right pole: draw its front and its inner (left) side.
  {
    const x0 = 140, x1 = 250, y0 = -55, y1 = 55, z0 = -20, z1 = 180;
    out.push(poly([S(x0, y1, z0), S(x1, y1, z0), S(x1, y1, z1), S(x0, y1, z1)], '#f2f2f2'));
    out.push(poly([S(x0, y0, z0), S(x1, y0, z0), S(x1, y1, z0), S(x0, y1, z0)], '#ddd'));
  }
  if (showPoles) {
    const l = S(-195, 0, -20), r = S(195, 0, -20);
    out.push(text(l.x, l.y + 7, 'N', { size: 20, anchor: 'middle', weight: 'bold' }), text(r.x, r.y + 7, 'S', { size: 20, anchor: 'middle', weight: 'bold' }));
  }
  // The coil (flat, between the poles).
  const A = S(-90, 0, 0), B = S(-90, 0, 160), C = S(90, 0, 160), D = S(90, 0, 0);
  out.push(`<path d="M${n(A.x)},${n(A.y)} L${n(B.x)},${n(B.y)} L${n(C.x)},${n(C.y)} L${n(D.x)},${n(D.y)}" fill="none" stroke="${INK}" stroke-width="3"/>`);
  for (const [p, s2, dx] of [[A, 'A', -14], [B, 'B', -14], [C, 'C', 14], [D, 'D', 14]] as [{ x: number; y: number }, string, number][])
    out.push(text(p.x + dx, p.y - 6, lbl(spec, s2, s2), { size: 14, weight: 'bold', anchor: 'middle', halo: true }));
  // Current arrows: "current": "in" = along AB away from the viewer (A to B), then back along CD.
  if (spec.setup === 'motor' && spec.showCurrent !== false) {
    const away = spec.current !== 'out';
    const mid = (p: { x: number; y: number }, q: { x: number; y: number }, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    const [a1, a2] = away ? [mid(A, B, 0.35), mid(A, B, 0.6)] : [mid(A, B, 0.6), mid(A, B, 0.35)];
    const [c1, c2] = away ? [mid(C, D, 0.35), mid(C, D, 0.6)] : [mid(C, D, 0.6), mid(C, D, 0.35)];
    out.push(`<line x1="${n(a1.x)}" y1="${n(a1.y)}" x2="${n(a2.x)}" y2="${n(a2.y)}" stroke="${INK}" stroke-width="1.6" marker-end="url(#${id})" transform="translate(-12 8)"/>`);
    out.push(`<line x1="${n(c1.x)}" y1="${n(c1.y)}" x2="${n(c2.x)}" y2="${n(c2.y)}" stroke="${INK}" stroke-width="1.6" marker-end="url(#${id})" transform="translate(12 8)"/>`);
  }
  // Leads from A and D to the commutator / slip rings at the front.
  const ringZ = -110, slip = spec.setup === 'generator' && spec.output !== 'dc';
  const R1 = S(-12, 0, ringZ), R2 = S(12, 0, ringZ);
  out.push(L(A.x, A.y, S(-12, 0, -30).x, S(-12, 0, -30).y, { w: 2.4 }), L(S(-12, 0, -30).x, S(-12, 0, -30).y, R1.x, R1.y, { w: 2.4 }));
  out.push(L(D.x, D.y, S(12, 0, -30).x, S(12, 0, -30).y, { w: 2.4 }), L(S(12, 0, -30).x, S(12, 0, -30).y, R2.x, R2.y, { w: 2.4 }));
  const rc = S(0, 0, ringZ);
  let brushL: { x: number; y: number }, brushR: { x: number; y: number };
  if (slip) {
    // Two slip rings, one behind the other.
    for (const dz of [0, -26]) { const c = S(0, 0, ringZ + dz); out.push(`<ellipse cx="${n(c.x)}" cy="${n(c.y)}" rx="12" ry="26" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`); }
    const f = S(0, 0, ringZ - 26);
    brushL = { x: f.x - 12, y: f.y }; brushR = { x: rc.x + 12, y: rc.y };
    out.push(text(f.x - 40, f.y + 48, lbl(spec, 'rings', 'slip rings'), { size: 12, anchor: 'middle' }));
  } else {
    // Split ring: two half rings with gaps.
    out.push(`<path d="M${n(rc.x)},${n(rc.y - 28)} A14,28 0 0 0 ${n(rc.x)},${n(rc.y + 28)}" fill="none" stroke="${INK}" stroke-width="5"/>`);
    out.push(`<path d="M${n(rc.x + 3)},${n(rc.y - 26)} A14,28 0 0 1 ${n(rc.x + 3)},${n(rc.y + 26)}" fill="none" stroke="${INK}" stroke-width="5"/>`);
    brushL = { x: rc.x - 14, y: rc.y }; brushR = { x: rc.x + 17, y: rc.y };
    out.push(text(rc.x, rc.y + 50, lbl(spec, 'commutator', 'split-ring commutator'), { size: 12, anchor: 'middle' }));
  }
  // Carbon brushes and the external circuit.
  out.push(`<rect x="${n(brushL.x - 26)}" y="${n(brushL.y - 6)}" width="22" height="12" fill="#555"/>`, `<rect x="${n(brushR.x + 4)}" y="${n(brushR.y - 6)}" width="22" height="12" fill="#555"/>`);
  const ly = H - 40;
  const lx = brushL.x - 26, rx = brushR.x + 26;
  out.push(L(lx, brushL.y, lx - 40, brushL.y), L(lx - 40, brushL.y, lx - 40, ly), L(rx, brushR.y, rx + 40, brushR.y), L(rx + 40, brushR.y, rx + 40, ly));
  const mx = (lx + rx) / 2;
  if (spec.setup === 'motor') {
    // A battery: long and short plates.
    out.push(L(lx - 40, ly, mx - 5, ly), L(mx + 5, ly, rx + 40, ly));
    out.push(L(mx - 5, ly - 14, mx - 5, ly + 14, { w: 1.6 }), L(mx + 5, ly - 8, mx + 5, ly + 8, { w: 3.4 }));
    out.push(text(mx, ly + 30, lbl(spec, 'supply', 'battery'), { size: 12, anchor: 'middle' }));
    out.push(text(brushL.x - 30, brushL.y - 12, 'brush', { size: 12, anchor: 'end' }));
  } else {
    out.push(L(lx - 40, ly, mx - 14, ly), L(mx + 14, ly, rx + 40, ly), `<circle cx="${n(mx)}" cy="${ly}" r="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
    const d = 14 * Math.SQRT1_2;
    out.push(spec.meter === 'galvanometer' ? text(mx, ly + 5, 'G', { size: 15, anchor: 'middle', weight: 'bold' }) : L(mx - d, ly - d, mx + d, ly + d) + L(mx - d, ly + d, mx + d, ly - d));
    out.push(text(brushL.x - 30, brushL.y - 12, 'brush', { size: 12, anchor: 'end' }));
    // Turning direction of the coil.
    const t1 = S(0, 105, 60);
    out.push(`<path d="M${n(t1.x - 30)},${n(t1.y + 6)} Q${n(t1.x)},${n(t1.y - 18)} ${n(t1.x + 30)},${n(t1.y + 6)}" fill="none" stroke="${INK}" stroke-width="1.4" marker-end="url(#${id})"${spec.motion === 'out' ? ` transform="translate(${n(2 * t1.x)} 0) scale(-1 1)"` : ''}/>`);
    out.push(text(t1.x, t1.y - 20, lbl(spec, 'turning', 'rotation'), { size: 12, anchor: 'middle' }));
  }
  return svg(W, H, out.join(''), spec.title);
}

export function renderMagnet(spec: MagnetSpec): { svg: string; problems: string[] } {
  const s = spec.setup === 'motor' || spec.setup === 'generator' ? motorGen(spec) : spec.setup === 'wire' ? wire(spec) : spec.setup === 'solenoid' ? solenoid(spec) : spec.setup === 'transformer' ? transformerFig(spec) : spec.setup === 'induction' ? induction(spec) : bars(spec);
  return { svg: s, problems: [] };
}

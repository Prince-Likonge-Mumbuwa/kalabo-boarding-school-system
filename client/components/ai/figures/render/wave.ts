// @/components/ai/figures/render/wave.ts — waves:
//   transverse    a displacement–distance (or –time) graph of a wave with a
//                 scale, and the wavelength and amplitude marked when asked;
//   longitudinal  a row of particles (or a slinky's coils) bunched into
//                 compressions and spread into rarefactions;
//   spectrum      the electromagnetic spectrum as a strip, with letters for
//                 the parts the question asks about;
//   ripple        ripple-tank wavefronts seen from above: diffraction through a
//                 gap, refraction into shallow water, reflection at a barrier.
import type { WaveSpec } from '../spec';
import { EM_SPECTRUM, reflectDir, refractDir, type Vec } from '../physicsMath';
import { INK, n, niceStep, svg, text, ticks, uid } from './svg';

const L = (x1: number, y1: number, x2: number, y2: number, o: { w?: number; dash?: boolean } = {}) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${o.w ?? 1.2}"${o.dash ? ' stroke-dasharray="5 4"' : ''}/>`;

/** A dimension line with arrowheads at both ends and its label. */
function dimension(x1: number, y1: number, x2: number, y2: number, label: string, id: string, side: 'above' | 'right' = 'above') {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="1.1" marker-start="url(#${id}-a)" marker-end="url(#${id}-a)"/>`
    + text(side === 'above' ? mx : mx + 8, side === 'above' ? my - 7 : my + 5, label, { size: 14, anchor: side === 'above' ? 'middle' : 'start', halo: true, weight: /^[A-Z]$/.test(label) ? 'bold' : undefined });
}
const arrowDefs = (id: string) => `<defs><marker id="${id}-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${INK}"/></marker></defs>`;
const mark = (spec: WaveSpec, key: string) => spec.marks?.[key as keyof NonNullable<WaveSpec['marks']>];

function transverse(spec: WaveSpec) {
  const timeAxis = spec.axis === 'time';
  const rep = (timeAxis ? spec.period : spec.wavelength) ?? 4;
  const amp = spec.amplitude ?? 2;
  const cycles = spec.cycles ?? 2.5;
  const unitX = timeAxis ? spec.timeUnit ?? 's' : spec.unit ?? 'cm';
  const xMax = rep * cycles;
  const id = uid('wv');
  const x0 = 70, x1 = 560, yMid = 150, yA = 90; // yA: pixels for one amplitude
  const X = (v: number) => x0 + (v / xMax) * (x1 - x0), Y = (v: number) => yMid - (v / amp) * yA;
  const out: string[] = [arrowDefs(id)];
  const scale = spec.numbers !== false;
  if (spec.grid) {
    const gx = niceStep(xMax, 12) / 2, gy = niceStep(2 * amp, 8) / 2;
    for (const v of ticks(0, xMax, gx)) out.push(L(X(v), Y(amp * 1.25), X(v), Y(-amp * 1.25), { w: 0.4 }));
    for (const v of ticks(-amp * 1.25, amp * 1.25, gy)) out.push(L(x0, Y(v), X(xMax), Y(v), { w: 0.4 }));
  }
  // Axes.
  out.push(L(x0, Y(amp * 1.35), x0, Y(-amp * 1.35), { w: 1.4 }), L(x0, yMid, x1 + 20, yMid, { w: 1.4 }));
  out.push(text(x0 - 10, Y(amp * 1.35) - 8, `displacement${scale ? ` / ${spec.unit ?? 'cm'}` : ''}`, { size: 13 }));
  out.push(text(x1 + 22, yMid + 4, `${timeAxis ? 'time' : 'distance'}${scale ? ` / ${unitX}` : ''}`, { size: 13 }));
  if (scale) {
    const sx = niceStep(xMax, 8), sy = niceStep(2 * amp, 4);
    for (const v of ticks(sx, xMax, sx)) out.push(L(X(v), yMid, X(v), yMid + 5), text(X(v), yMid + 19, String(v), { size: 12, anchor: 'middle', halo: true }));
    for (const v of ticks(-amp * 1.2, amp * 1.2, sy)) out.push(L(x0 - 5, Y(v), x0, Y(v)), text(x0 - 8, Y(v) + 4, String(v), { size: 12, anchor: 'end' }));
  }
  // The wave.
  const pts: string[] = [];
  for (let i = 0; i <= 400; i++) { const v = (xMax * i) / 400; pts.push(`${n(X(v))},${n(Y(amp * Math.sin((2 * Math.PI * v) / rep)))}`); }
  out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${INK}" stroke-width="2"/>`);
  // Marks: the wavelength between two crests, the amplitude at a crest, letters at a crest and a trough.
  const wl = mark(spec, 'wavelength');
  if (wl !== undefined) {
    const c1 = rep / 4, c2 = c1 + rep, y = Y(amp) - 18;
    out.push(L(X(c1), Y(amp) - 4, X(c1), y - 6, { dash: true, w: 0.9 }), L(X(c2), Y(amp) - 4, X(c2), y - 6, { dash: true, w: 0.9 }));
    out.push(dimension(X(c1), y, X(c2), y, wl, id));
  }
  const am = mark(spec, 'amplitude');
  if (am !== undefined) {
    const c = rep / 4 + 2 * rep <= xMax ? rep / 4 + 2 * rep : rep / 4;
    out.push(dimension(X(c), yMid, X(c), Y(amp), am, id, 'right'));
  }
  const crest = mark(spec, 'crest'), trough = mark(spec, 'trough');
  if (crest) out.push(text(X(rep * 1.25), Y(amp) - 10, crest, { size: 14, anchor: 'middle', weight: 'bold', halo: true }));
  if (trough) out.push(text(X(rep * 0.75), Y(-amp) + 22, trough, { size: 14, anchor: 'middle', weight: 'bold', halo: true }));
  return svg(x1 + 110, Y(-amp * 1.35) + 40, out.join(''), spec.title);
}

function longitudinal(spec: WaveSpec) {
  const cycles = spec.cycles ?? 3;
  const id = uid('lw');
  const x0 = 40, width = 560, top = 60, h = 70;
  const px = width / cycles; // pixels per wavelength
  const out: string[] = [arrowDefs(id)];
  // Lines at x - a·sin(kx): bunched (compressions) at 0, λ, 2λ …; spread (rarefactions) halfway between.
  const k = (2 * Math.PI) / px, a = 0.75 / k;
  const lines = Math.round(cycles * 18);
  for (let i = 0; i <= lines; i++) {
    const x = (i * width) / lines, p = x - a * Math.sin(k * x);
    if (p >= 0 && p <= width) out.push(L(x0 + p, top, x0 + p, top + h, { w: 1.5 }));
  }
  if (spec.medium === 'spring') out.push(L(x0 - 10, top + h / 2, x0, top + h / 2, { w: 1.5 }));
  const c = mark(spec, 'compression'), r = mark(spec, 'rarefaction'), wl = mark(spec, 'wavelength');
  if (c) out.push(text(x0 + px, top - 10, c, { size: 14, anchor: 'middle', weight: /^[A-Z]$/.test(c) ? 'bold' : undefined, halo: true }));
  if (r) out.push(text(x0 + px * 1.5, top - 10, r, { size: 14, anchor: 'middle', weight: /^[A-Z]$/.test(r) ? 'bold' : undefined, halo: true }));
  if (wl !== undefined) out.push(dimension(x0 + px, top + h + 22, x0 + 2 * px, top + h + 22, wl, id));
  // Direction of travel.
  out.push(`<line x1="${x0 + width - 120}" y1="${top + h + 52}" x2="${x0 + width - 20}" y2="${top + h + 52}" stroke="${INK}" stroke-width="1.3" marker-end="url(#${id}-a)"/>`);
  out.push(text(x0 + width - 126, top + h + 56, 'direction of wave', { size: 12, anchor: 'end' }));
  return svg(width + 80, top + h + 72, out.join(''), spec.title);
}

function spectrum(spec: WaveSpec) {
  const id = uid('em');
  const names = [...EM_SPECTRUM];
  const bw = 96, x0 = 20, y = 40, h = 54;
  const out: string[] = [arrowDefs(id)];
  names.forEach((name, i) => {
    out.push(`<rect x="${x0 + i * bw}" y="${y}" width="${bw}" height="${h}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
    const shown = spec.labels?.[name] ?? name;
    const words = shown.split(' ');
    words.forEach((w, k) => out.push(text(x0 + i * bw + bw / 2, y + h / 2 + 5 + (k - (words.length - 1) / 2) * 15, w, { size: /^[A-Z]$/.test(shown) ? 16 : 13, anchor: 'middle', weight: /^[A-Z]$/.test(shown) ? 'bold' : undefined })));
  });
  const end = x0 + names.length * bw;
  const [ax1, ax2] = spec.direction === 'wavelength' ? [end, x0] : [x0, end];
  out.push(`<line x1="${ax1}" y1="${y + h + 24}" x2="${ax2}" y2="${y + h + 24}" stroke="${INK}" stroke-width="1.3" marker-end="url(#${id}-a)"/>`);
  out.push(text((x0 + end) / 2, y + h + 44, spec.direction === 'wavelength' ? 'increasing wavelength' : 'increasing frequency (decreasing wavelength)', { size: 13, anchor: 'middle' }));
  return svg(end + 20, y + h + 60, out.join(''), spec.title);
}

/** A limit "n·r ≤ c" on where lines may be drawn. */
interface Half { n: Vec; c: number }
const halfRect = (x0: number, y0: number, x1: number, y1: number): Half[] => [
  { n: { x: -1, y: 0 }, c: -x0 }, { n: { x: 1, y: 0 }, c: x1 }, { n: { x: 0, y: -1 }, c: -y0 }, { n: { x: 0, y: 1 }, c: y1 },
];
/** The part of the infinite line through p along d that meets every limit, or null. */
function clipLine(p: Vec, d: Vec, hs: Half[]): [Vec, Vec] | null {
  let lo = -1e6, hi = 1e6;
  for (const h of hs) {
    const a = h.n.x * d.x + h.n.y * d.y, b = h.c - (h.n.x * p.x + h.n.y * p.y);
    if (Math.abs(a) < 1e-12) { if (b < 0) return null; continue; }
    const t = b / a;
    if (a > 0) hi = Math.min(hi, t); else lo = Math.max(lo, t);
  }
  if (hi - lo < 2) return null;
  return [{ x: p.x + d.x * lo, y: p.y + d.y * lo }, { x: p.x + d.x * hi, y: p.y + d.y * hi }];
}
/** Straight wavefronts travelling along u with spacing lam (phase 0 through c), inside the limits. */
function fronts(c: Vec, u: Vec, lam: number, hs: Half[], o: { w?: number; dash?: boolean } = {}) {
  const out: string[] = [];
  const along = { x: -u.y, y: u.x };
  for (let m = -40; m <= 40; m++) {
    const seg = clipLine({ x: c.x + u.x * m * lam, y: c.y + u.y * m * lam }, along, hs);
    if (seg) out.push(L(seg[0].x, seg[0].y, seg[1].x, seg[1].y, { w: o.w ?? 1.6, dash: o.dash }));
  }
  return out.join('');
}
const travel = (id: string, x: number, y: number, u: Vec, len = 46) =>
  `<line x1="${n(x)}" y1="${n(y)}" x2="${n(x + u.x * len)}" y2="${n(y + u.y * len)}" stroke="${INK}" stroke-width="1.4" marker-end="url(#${id}-a)"/>`;

function ripple(spec: WaveSpec) {
  const id = uid('rp');
  const x0 = 30, y0 = 30, x1 = 590, y1 = 330, cx = 300, cy = 180;
  const rect = halfRect(x0, y0, x1, y1);
  const lam = 30; // pixels per wavelength in the deep water
  const out: string[] = [arrowDefs(id), `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#fff" stroke="${INK}" stroke-width="1"/>`];
  const effect = spec.effect ?? 'diffraction';
  if (effect === 'diffraction') {
    // Gap width as a multiple of the wavelength (from the figure's numbers if given).
    const ratio = spec.gap !== undefined && spec.wavelength ? spec.gap / spec.wavelength : spec.gap ?? 1;
    const g = Math.max(8, ratio * lam), bx = cx - 40, gy0 = cy - g / 2, gy1 = cy + g / 2;
    out.push(fronts({ x: bx, y: cy }, { x: 1, y: 0 }, lam, [...rect, { n: { x: 1, y: 0 }, c: bx - 4 }]));
    out.push(`<rect x="${bx - 3}" y="${y0}" width="7" height="${n(gy0 - y0)}" fill="${INK}"/><rect x="${bx - 3}" y="${n(gy1)}" width="7" height="${n(y1 - gy1)}" fill="${INK}"/>`);
    // Beyond the gap: straight in the middle, curved at the edges; the narrower the gap, the more they spread.
    const spread = ratio <= 1 ? Math.PI / 2 : Math.min(Math.PI / 2, Math.asin(Math.min(1, 1 / ratio)) * 1.4 + 0.12);
    for (let k = 1; bx + k * lam < x1 - 4; k++) {
      const r = k * lam;
      const pts: string[] = [];
      for (let t = 0; t <= 24; t++) { const a = -spread + (spread * t) / 24; pts.push(`${n(bx + r * Math.cos(a))},${n(gy0 + r * Math.sin(a))}`); }
      for (let t = 0; t <= 24; t++) { const a = (spread * t) / 24; pts.push(`${n(bx + r * Math.cos(a))},${n(gy1 + r * Math.sin(a))}`); }
      out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${INK}" stroke-width="1.6" clip-path="url(#${id}-clip)"/>`);
    }
    out.push(`<defs><clipPath id="${id}-clip"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath></defs>`);
    out.push(travel(id, x0 + 20, y1 - 18, { x: 1, y: 0 }));
    if (spec.marks?.wavelength) {
      out.push(dimension(bx - 3 * lam, y0 + 22, bx - 2 * lam, y0 + 22, spec.marks.wavelength, id));
    }
    out.push(text(bx + 10, y0 + 18, lbl(spec, 'barrier', 'barrier'), { size: 12, halo: true }));
  } else if (effect === 'refraction') {
    const a = ((spec.angle ?? 40) * Math.PI) / 180;
    const nb = { x: Math.cos(a), y: -Math.sin(a) }; // boundary normal, into the shallow water
    const deepC = nb.x * cx + nb.y * cy;
    const ratio = spec.shallowWavelength !== undefined && spec.wavelength ? spec.shallowWavelength / spec.wavelength : 0.6;
    const u1 = { x: 1, y: 0 };
    const u2 = refractDir(u1, { x: -nb.x, y: -nb.y }, ratio, 1)!;
    const tb = { x: -nb.y, y: nb.x };
    const shallow: Half[] = [...rect, { n: { x: -nb.x, y: -nb.y }, c: -deepC }];
    const seg = clipLine({ x: cx, y: cy }, tb, rect)!;
    // Shade the shallow water (a glass plate on the bottom of the tank).
    const corners = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }].filter((p) => nb.x * p.x + nb.y * p.y >= deepC);
    const poly = [seg[0], ...corners, seg[1]].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    out.push(`<path d="M${poly.map((p) => `${n(p.x)},${n(p.y)}`).join(' L')} Z" fill="#e9eef3"/>`);
    out.push(fronts({ x: cx, y: cy }, u1, lam, [...rect, { n: nb, c: deepC }]));
    out.push(fronts({ x: cx, y: cy }, u2, lam * ratio, shallow));
    out.push(L(seg[0].x, seg[0].y, seg[1].x, seg[1].y, { w: 1.2, dash: true }));
    out.push(travel(id, x0 + 16, y1 - 18, u1));
    out.push(travel(id, x1 - 90, y0 + 30, u2));
    out.push(text(x0 + 10, y0 + 20, lbl(spec, 'deep', 'deep water'), { size: 13, halo: true }));
    out.push(text(x1 - 10, y1 - 12, lbl(spec, 'shallow', 'shallow water'), { size: 13, anchor: 'end', halo: true }));
  } else {
    // Reflection at a straight barrier.
    const a = ((spec.angle ?? 40) * Math.PI) / 180;
    const bxp = { x: 430, y: cy };
    const nb = { x: -Math.cos(a), y: -Math.sin(a) }; // the barrier's face, towards the incoming waves
    const u1 = { x: 1, y: 0 }, u2 = reflectDir(u1, nb);
    const front: Half = { n: { x: -nb.x, y: -nb.y }, c: -(nb.x * bxp.x + nb.y * bxp.y) - 4 };
    const strip = (u: Vec, w: number): Half[] => { const p = { x: -u.y, y: u.x }, c0 = p.x * bxp.x + p.y * bxp.y; return [{ n: p, c: c0 + w }, { n: { x: -p.x, y: -p.y }, c: -(c0 - w) }]; };
    out.push(fronts(bxp, u1, lam, [...rect, front, ...strip(u1, 70)]));
    out.push(fronts(bxp, u2, lam, [...rect, front, ...strip(u2, 70)], { w: 1.2, dash: true }));
    const bt = { x: -nb.y, y: nb.x };
    const bs = clipLine(bxp, bt, halfRect(x0 + 10, y0 + 10, x1 - 10, y1 - 10))!;
    out.push(`<line x1="${n(bs[0].x)}" y1="${n(bs[0].y)}" x2="${n(bs[1].x)}" y2="${n(bs[1].y)}" stroke="${INK}" stroke-width="6"/>`);
    out.push(travel(id, x0 + 16, cy + 90, u1));
    out.push(travel(id, bxp.x - 60 + u2.x * 120, bxp.y + u2.y * 120, u2));
    out.push(text(bs[0].x + 10, bs[0].y + 4, lbl(spec, 'barrier', 'barrier'), { size: 12, halo: true }));
  }
  return svg(x1 + 20, y1 + 20, out.join(''), spec.title);
}
const lbl = (spec: WaveSpec, key: string, fallback: string) => (spec.labels && key in spec.labels ? spec.labels[key] : fallback);

export function renderWave(spec: WaveSpec): { svg: string; problems: string[] } {
  const s = spec.kind === 'ripple' ? ripple(spec) : spec.kind === 'longitudinal' ? longitudinal(spec) : spec.kind === 'spectrum' ? spectrum(spec) : transverse(spec);
  return { svg: s, problems: [] };
}

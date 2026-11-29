// @/components/ai/figures/render/scenes/chemlab.ts — Chemistry laboratory
// set-ups and industrial diagrams as ECZ Chemistry (5070) papers draw them:
// distillation (simple and fractional), filtration, crystallisation, paper
// chromatography, gas preparation trains (liquid A on solid B, washed, dried,
// collected), gas collection, titration, thermal decomposition, electrolysis
// (inert electrodes, electroplating, refining copper, molten salts, collecting
// the gases), the aluminium cell, the blast furnace, simple cells, the
// conductivity test, diffusion, rate apparatus and the crude-oil column.
//
// The first half is a kit of glassware (flasks, condenser, burette, wash
// bottle, burner …); the second half assembles the scenes from it. Each scene
// returns "anchors": the point of every part, which labels point to (see
// sceneCatalog.ts for the part names and what each one is).
import { INK, n } from '../svg';
import { GREY, MID, fill, path, words, type Anchor, type Drawer, type Drawn } from './kit';
import { circle, ellipse, roundRect } from './biokit';

type P = [number, number];
const ar = (id: string) => `${id}-arr`;
const LIQ = GREY;

// ───────────────────────────── The kit ─────────────────────────────

/** Glass tubing along straight segments: two ink walls, white (or filled) inside. */
export function pipe(pts: P[], width = 6, inside = '#fff') {
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)},${n(y)}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 2.6}" stroke-linejoin="miter" stroke-linecap="butt"/>`
    + `<path d="${d}" fill="none" stroke="${inside}" stroke-width="${width}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
}
/** A rubber bung (dark) centred at (cx, cy). */
export const bung = (cx: number, cy: number, w = 22, h = 12) => roundRect(cx - w / 2, cy - h / 2, w, h, 2, { fill: '#555', width: 1 });

/** A round-bottomed flask: bulb centre (cx, cy), radius r, neck up to cy − r − neck. Liquid as a fraction of the bulb. */
export function roundFlask(cx: number, cy: number, r = 40, neck = 40, liquid = 0.45, liquidFill = LIQ) {
  const nw = r * 0.32, top = cy - r - neck;
  const a = Math.asin(nw / r), sx = r * Math.sin(a), sy = r * Math.cos(a);
  let g = '';
  if (liquid > 0) {
    const ly = cy + r - 2 * r * liquid, hw = Math.sqrt(Math.max(0, r * r - (ly - cy) ** 2));
    g += `<path d="M${n(cx - hw)},${n(ly)} A${r},${r} 0 ${ly < cy ? 1 : 0} 0 ${n(cx + hw)},${n(ly)} Z" fill="${liquidFill}"/>`;
  }
  g += `<path d="M${n(cx - nw)},${n(top)} L${n(cx - nw)},${n(cy - sy)} A${r},${r} 0 1 0 ${n(cx + sx)},${n(cy - sy)} L${n(cx + nw)},${n(top)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  return g;
}
/** A conical flask on its base; returns the SVG. Liquid height in px. */
export function conicalFlask(cx: number, base: number, w = 80, h = 100, liquid = 0, liquidFill = LIQ) {
  const neck = w * 0.24, shoulder = base - h * 0.62, top = base - h;
  let g = '';
  if (liquid) { const k = (w / 2 - neck / 2) / (base - shoulder); const hw = w / 2 - liquid * k; g += `<path d="M${n(cx - hw)},${n(base - liquid)} L${n(cx + hw)},${n(base - liquid)} L${n(cx + w / 2)},${base} L${n(cx - w / 2)},${base} Z" fill="${liquidFill}"/>`; }
  g += `<path d="M${n(cx - neck / 2)},${n(top)} L${n(cx - neck / 2)},${n(shoulder)} L${n(cx - w / 2)},${base} L${n(cx + w / 2)},${base} L${n(cx + neck / 2)},${n(shoulder)} L${n(cx + neck / 2)},${n(top)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  return g;
}
/** A beaker (open top, small lip) with liquid up to `level` px. */
export function beaker(x: number, y: number, w: number, h: number, level = 0, liquidFill = LIQ) {
  return (level ? `<rect x="${x + 1}" y="${y + h - level}" width="${w - 2}" height="${level - 1}" fill="${liquidFill}"/>` : '')
    + `<path d="M${x - 4},${y} L${x},${y + 4} L${x},${y + h} L${x + w},${y + h} L${x + w},${y + 4} L${x + w + 4},${y}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
}
/** An upright test tube (round bottom), liquid or solid up to `level` px. */
export function testTube(x: number, top: number, w = 22, h = 110, level = 0, inside = LIQ) {
  const b = top + h, r = w / 2;
  return (level ? `<path d="M${x + 1},${b - level} L${x + w - 1},${b - level} L${x + w - 1},${b - r} A${r - 1},${r - 1} 0 0 1 ${x + 1},${b - r} Z" fill="${inside}"/>` : '')
    + `<path d="M${x},${top} L${x},${b - r} A${r},${r} 0 0 0 ${x + w},${b - r} L${x + w},${top}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
}
/** A Bunsen burner standing at (cx, base) with a flame. */
export function burner(cx: number, base: number, flame = true) {
  return roundRect(cx - 22, base - 8, 44, 8, 2, { fill: '#fff', width: 1.4 }) + `<rect x="${cx - 6}" y="${base - 58}" width="12" height="50" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`
    + `<rect x="${cx - 6}" y="${base - 30}" width="12" height="6" fill="${MID}" stroke="${INK}" stroke-width="0.8"/>`
    + (flame ? `<path d="M${cx},${base - 92} Q${cx - 11},${base - 70} ${cx - 6},${base - 59} L${cx + 6},${base - 59} Q${cx + 11},${base - 70} ${cx},${base - 92} Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`
      + `<path d="M${cx},${base - 78} Q${cx - 4},${base - 67} ${cx - 2},${base - 60} L${cx + 2},${base - 60} Q${cx + 4},${base - 67} ${cx},${base - 78} Z" fill="none" stroke="${INK}" stroke-width="0.8"/>` : '');
}
/** A tripod with a wire gauze on top at height `top`. */
export function tripod(cx: number, top: number, base: number, w = 90) {
  return path(`M${cx - w / 2 + 6},${base} L${cx - w / 2 + 14},${top} M${cx + w / 2 - 6},${base} L${cx + w / 2 - 14},${top}`, { width: 2.2 })
    + `<rect x="${cx - w / 2}" y="${top - 4}" width="${w}" height="4" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`
    + path(`M${cx - w / 2 + 4},${top - 2} L${cx + w / 2 - 4},${top - 2}`, { width: 0.8, dash: '2 2' });
}
/** A clamp stand: base at (x, base), rod up to `top`, an arm at height `armY` reaching to `armX`. */
export function clampStand(x: number, base: number, top: number, armY: number, armX: number) {
  return roundRect(x - 26, base - 7, 60, 7, 2, { fill: '#666', width: 1 }) + path(`M${x},${base - 7} L${x},${top}`, { width: 3 })
    + path(`M${x},${armY} L${armX},${armY}`, { width: 2.4 }) + roundRect(armX - 4, armY - 6, 10, 12, 2, { fill: '#fff', width: 1.2 });
}
/** A thermometer from (x, top) down to its bulb at (x, bottom). */
export function thermometer(x: number, top: number, bottom: number) {
  return `<rect x="${x - 3.5}" y="${top}" width="7" height="${bottom - top}" rx="3.5" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`
    + circle(x, bottom, 4.5, { fill: INK, width: 1 }) + path(`M${x},${bottom - 4} L${x},${bottom - (bottom - top) * 0.45}`, { width: 1.6 });
}
/**
 * A Liebig condenser from (x1, y1) (upper, vapour in) to (x2, y2) (lower):
 * inner tube in a water jacket, cold water in at the lower end, out at the upper end.
 * Returns the SVG and the points for "water in" and "water out".
 */
export function condenser(x1: number, y1: number, x2: number, y2: number) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, px = -uy, py = ux;
  const at = (t: number, s: number): P => [x1 + ux * t + px * s, y1 + uy * t + py * s];
  const j0 = 26, j1 = len - 26, R = 13;
  const jacket = [at(j0, -R), at(j1, -R), at(j1, R), at(j0, R)];
  let g = `<path d="M${jacket.map(([x, y]) => `${n(x)},${n(y)}`).join(' L')} Z" fill="url(#cw-fill)" stroke="${INK}" stroke-width="1.6"/>`;
  g += pipe([at(0, 0), at(len, 0)], 6);
  // Water stubs: in near the lower end (below the tube), out near the upper end (above it).
  const inA = at(j1 - 16, R), inB = at(j1 - 16, R + 22), outA = at(j0 + 16, -R), outB = at(j0 + 16, -R - 22);
  g += pipe([inA, inB], 6) + pipe([outA, outB], 6);
  return { svg: g, waterIn: inB, waterOut: outB, mid: at(len / 2, -R) };
}
/** A gas jar standing (open top) or inverted (open bottom), with a cover/glass plate. */
export function gasJar(x: number, top: number, w = 46, h = 100, inverted = false, gas = false) {
  const g = gas ? `<rect x="${x + 2}" y="${top + 2}" width="${w - 4}" height="${h - 4}" fill="url(#cw-gas)"/>` : '';
  if (inverted) return g + `<path d="M${x},${top + h} L${x},${top + 6} Q${x},${top} ${x + 6},${top} L${x + w - 6},${top} Q${x + w},${top} ${x + w},${top + 6} L${x + w},${top + h}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  return g + `<path d="M${x},${top} L${x},${top + h - 6} Q${x},${top + h} ${x + 6},${top + h} L${x + w - 6},${top + h} Q${x + w},${top + h} ${x + w},${top + h - 6} L${x + w},${top}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
}
/** A trough of water. */
export const trough = (x: number, y: number, w: number, h: number, level: number) => beaker(x, y, w, h, level, LIQ);
/** A wash/drying bottle: liquid inside, long inlet tube (to below the liquid) and short outlet. Returns in and out tops. */
export function washBottle(cx: number, base: number, w = 56, h = 110, liquid = 50, liquidFill = LIQ) {
  const x = cx - w / 2, top = base - h;
  let g = `<rect x="${x + 1}" y="${base - liquid}" width="${w - 2}" height="${liquid - 1}" fill="${liquidFill}"/>`;
  g += `<path d="M${x},${top + 16} L${x},${base} L${x + w},${base} L${x + w},${top + 16}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  g += roundRect(x - 2, top + 4, w + 4, 14, 2, { fill: '#555', width: 1 });
  const inX = cx - 10, outX = cx + 10;
  g += pipe([[inX, top - 22], [inX, base - 12]], 5) + pipe([[outX, top - 22], [outX, top + 26]], 5);
  return { svg: g, inTop: [inX, top - 22] as P, outTop: [outX, top - 22] as P, liquidAt: [cx + 14, base - liquid / 2] as P };
}
/** A tap-funnel (dropping funnel) whose stem ends at (cx, stemEnd). */
export function droppingFunnel(cx: number, top: number, stemEnd: number, liquid = true) {
  const bw = 34, bh = 46, tapY = top + bh + 14;
  let g = '';
  if (liquid) g += `<path d="M${cx - bw / 2 + 3},${top + 14} L${cx + bw / 2 - 3},${top + 14} L${cx + 4},${top + bh} L${cx - 4},${top + bh} Z" fill="${LIQ}"/>`;
  g += `<path d="M${cx - 4},${top - 8} L${cx - 4},${top} L${cx - bw / 2},${top + 6} L${cx - 4},${top + bh} M${cx + 4},${top - 8} L${cx + 4},${top} L${cx + bw / 2},${top + 6} L${cx + 4},${top + bh}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
  g += pipe([[cx, top + bh], [cx, stemEnd]], 5) + `<rect x="${cx - 9}" y="${tapY - 3}" width="18" height="6" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
  return { svg: g, liquidAt: [cx, top + 26] as P, tap: [cx + 9, tapY] as P };
}
/** A burette from (x, top) with graduations, tap at the bottom; liquid down from `level` px below the top. */
export function burette(x: number, top: number, h = 210, level = 20) {
  const w = 12, b = top + h;
  let g = `<rect x="${x - w / 2 + 1}" y="${top + level}" width="${w - 2}" height="${h - level}" fill="${LIQ}"/>`;
  g += `<path d="M${x - w / 2},${top} L${x - w / 2},${b} L${x - 2},${b + 18} L${x + 2},${b + 18} L${x + w / 2},${b} L${x + w / 2},${top}" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
  for (let k = 0; k <= 10; k++) g += path(`M${x - w / 2},${top + 12 + k * ((h - 24) / 10)} L${x - w / 2 + (k % 5 ? 4 : 7)},${top + 12 + k * ((h - 24) / 10)}`, { width: 0.7 });
  g += `<rect x="${x - 11}" y="${b + 6}" width="22" height="5" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
  return { svg: g, tap: [x + 11, b + 8] as P, tip: [x, b + 18] as P };
}
/** A battery (two cells) in a horizontal wire at height y between x1 and x2, the long plate (+) on the left. */
export function batteryAt(x1: number, x2: number, y: number) {
  const cx = (x1 + x2) / 2;
  return path(`M${x1},${y} L${cx - 13},${y} M${cx + 13},${y} L${x2},${y}`, { width: 1.5 })
    + path(`M${cx - 13},${y - 13} L${cx - 13},${y + 13} M${cx + 1},${y - 13} L${cx + 1},${y + 13}`, { width: 1.5 })
    + path(`M${cx - 6},${y - 7} L${cx - 6},${y + 7} M${cx + 8},${y - 7} L${cx + 8},${y + 7}`, { width: 3.4 });
}
/** A lamp (circle with a cross) at (cx, cy) in a horizontal wire. */
export const lampAt = (cx: number, cy: number) => circle(cx, cy, 10, { fill: '#fff', width: 1.5 }) + path(`M${cx - 7},${cy - 7} L${cx + 7},${cy + 7} M${cx - 7},${cy + 7} L${cx + 7},${cy - 7}`, { width: 1.2 });
/** An electrode (rod) from (x, top) to (x, bottom). */
export const rod = (x: number, top: number, bottom: number, fillValue = '#888', w = 10) => `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${bottom - top}" fill="${fillValue}" stroke="${INK}" stroke-width="1.2"/>`;
/** Gas bubbles rising from (x, y). */
export const bubbles = (x: number, y: number, k = 4) => Array.from({ length: k }, (_, i) => circle(x + (i % 2 ? 3 : -3), y - i * 9, 2.4, { fill: '#fff', width: 0.9 })).join('');

/** Patterns this file needs (cooling water, gas in a jar), added to the scene's defs. */
export const chemDefs = `<defs><pattern id="cw-fill" patternUnits="userSpaceOnUse" width="10" height="8"><rect width="10" height="8" fill="#eef2f6"/><path d="M1,5 q2,-2 4,0 t4,0" fill="none" stroke="#8a97a3" stroke-width="0.6"/></pattern>`
  + `<pattern id="cw-gas" patternUnits="userSpaceOnUse" width="9" height="9"><circle cx="2" cy="2" r="0.7" fill="#999"/><circle cx="6.5" cy="6" r="0.7" fill="#999"/></pattern></defs>`;

// ───────────────────────────── The scenes ─────────────────────────────

export const distillation: Drawer = ({ id, variant }): Drawn => {
  const frac = variant === 'fractional';
  let b = chemDefs;
  const fx = 110, fy = frac ? 290 : 210, r = 42, B = frac ? 420 : 340;
  b += clampStand(30, B, 60, frac ? 200 : 160, fx - 14);
  b += roundFlask(fx, fy, r, frac ? 22 : 38, 0.45);
  b += tripod(fx, fy + r + 4, B, 96) + burner(fx, B);
  for (const [x, y] of [[96, fy + 26], [118, fy + 32], [108, fy + 18]] as P[]) b += circle(x, y, 2.6, { fill: '#fff', width: 0.9 });
  let headY = fy - r - (frac ? 22 : 38);
  if (frac) {
    // Fractionating column packed with glass beads.
    const top = headY - 110;
    b += `<rect x="${fx - 11}" y="${top}" width="22" height="${headY - top}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
    for (let y = top + 14; y < headY - 6; y += 9) for (const dx of [-5, 5]) b += circle(fx + dx + ((y / 9) % 2 ? 1 : -1), y, 3.2, { fill: '#fff', width: 0.8 });
    headY = top;
  }
  // Still head with thermometer, side arm into the condenser.
  b += bung(fx, headY - 4, 24, 12);
  b += thermometer(fx, headY - 60, headY + 18);
  const armY = headY + 12;
  const c = condenser(fx + 14, armY, 390, armY + 110);
  b += pipe([[fx + 6, armY], [fx + 16, armY]], 6) + c.svg;
  // Receiver.
  b += conicalFlask(410, B, 64, 80, 22) + clampStand(300, B, 120, armY + 60, 300);
  b += words(c.waterIn[0] + 4, c.waterIn[1] + 14, 'water in', { size: 10, italic: true }) + words(c.waterOut[0], c.waterOut[1] - 6, 'water out', { size: 10, italic: true });
  const a: Record<string, Anchor> = {
    flask: { x: fx - r, y: fy - 6, side: 'l' }, mixture: { x: fx - 20, y: fy + 22, side: 'l' }, 'anti-bumping': { x: 96, y: fy + 26, side: 'l' },
    thermometer: { x: fx, y: headY - 46, side: 'l' }, condenser: { x: c.mid[0], y: c.mid[1] + 13, side: 'r' },
    'water-in': { x: c.waterIn[0], y: c.waterIn[1], side: 'r' }, 'water-out': { x: c.waterOut[0], y: c.waterOut[1], side: 'r' },
    receiver: { x: 432, y: B - 28, side: 'r' }, distillate: { x: 410, y: B - 8, side: 'r' }, heat: { x: fx, y: B - 70, side: 'l' }, tripod: { x: fx + 40, y: B - 40, side: 'r' },
  };
  if (frac) a.column = { x: fx + 11, y: headY + 60, side: 'r' };
  return { w: 470, h: B + 10, body: b, anchors: a };
};

export const filtration: Drawer = ({ id }): Drawn => {
  let b = clampStand(40, 330, 60, 110, 180);
  // Funnel with folded filter paper and the residue.
  b += `<path d="M140,90 L220,90 L188,150 L188,200 L172,200 L172,150 Z" fill="#fff" stroke="none"/>`;
  b += path('M136,86 L180,148 L224,86', { width: 1.2, dash: '4 2' });
  b += `<path d="M152,108 L208,108 L180,146 Z" fill="${fill(id, 'sand')}" stroke="none"/>`;
  b += path('M136,86 L174,150 L174,200 M224,86 L186,150 L186,200', { width: 1.6 });
  b += conicalFlask(180, 330, 90, 112, 36);
  for (let k = 0; k < 3; k++) b += circle(180, 210 + k * 14, 2, { fill: INK, width: 0 });
  return { w: 300, h: 340, body: b, anchors: {
    funnel: { x: 218, y: 92, side: 'r' }, 'filter-paper': { x: 146, y: 96, side: 'l' }, residue: { x: 180, y: 124, side: 'r' },
    filtrate: { x: 200, y: 314, side: 'r' }, flask: { x: 222, y: 300, side: 'r' }, stand: { x: 40, y: 200, side: 'l' },
  } };
};

export const crystallisation: Drawer = ({ variant }): Drawn => {
  let b = '';
  const bath = variant === 'water-bath';
  if (bath) {
    b += beaker(90, 170, 140, 70, 46) + `<path d="M110,170 Q160,212 210,170 Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
    b += `<path d="M124,178 Q160,200 196,178 Z" fill="${LIQ}"/>`;
  } else {
    b += `<path d="M100,214 Q160,266 220,214 Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + `<path d="M118,226 Q160,248 202,226 Z" fill="${LIQ}"/>`;
  }
  b += tripod(160, 244, 340, 110) + burner(160, 340);
  for (const x of [150, 162, 172]) b += `<rect x="${x}" y="${bath ? 186 : 233}" width="5" height="5" fill="#fff" stroke="${INK}" stroke-width="0.8" transform="rotate(20 ${x} 200)"/>`;
  const a: Record<string, Anchor> = {
    'evaporating-basin': { x: bath ? 206 : 214, y: bath ? 174 : 220, side: 'r' }, solution: { x: 136, y: bath ? 182 : 230, side: 'l' }, crystals: { x: 170, y: bath ? 190 : 236, side: 'r' },
    gauze: { x: 214, y: 242, side: 'r' }, tripod: { x: 200, y: 290, side: 'r' }, burner: { x: 160, y: 300, side: 'l' },
  };
  if (bath) a['water-bath'] = { x: 100, y: 222, side: 'l' };
  return { w: 320, h: 350, body: b, anchors: a };
};

export const chromatographySetup: Drawer = ({ id }): Drawn => {
  let b = beaker(80, 90, 160, 220, 36);
  b += `<rect x="70" y="80" width="180" height="10" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
  b += `<rect x="120" y="90" width="80" height="210" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
  b += path('M120,262 L200,262', { width: 1, dash: '3 2' });
  for (const [x, y] of [[135, 262], [160, 262], [185, 262]] as P[]) b += path(`M${x - 4},${y - 4} L${x + 4},${y + 4} M${x - 4},${y + 4} L${x + 4},${y - 4}`, { width: 1 });
  for (const [x, y] of [[135, 200], [160, 168], [160, 222], [185, 188]] as P[]) b += ellipse(x, y, 6, 4, { fill: MID, width: 1 });
  b += path('M120,130 L200,130', { width: 1, dash: '5 3' });
  return { w: 330, h: 320, body: b, anchors: {
    lid: { x: 240, y: 85, side: 'r' }, paper: { x: 120, y: 240, side: 'l' }, solvent: { x: 230, y: 296, side: 'r' }, baseline: { x: 200, y: 262, side: 'r' },
    spot: { x: 160, y: 168, side: 'r' }, 'solvent-front': { x: 200, y: 130, side: 'r' }, beaker: { x: 80, y: 200, side: 'l' },
  } };
};

/** Gas preparations as ECZ draws them: what is in the generator, what washes and dries the gas, how it is collected. */
const GASES: Record<string, { gen: 'funnel' | 'funnel-heat' | 'tube-heat' | 'thistle'; washes: ('water' | 'acid' | 'cao' | 'cacl2')[]; collect: 'down' | 'up' | 'water' }> = {
  chlorine: { gen: 'funnel-heat', washes: ['water', 'acid'], collect: 'down' },
  'hydrogen-chloride': { gen: 'funnel', washes: ['acid'], collect: 'down' },
  'sulphur-dioxide': { gen: 'funnel', washes: ['acid'], collect: 'down' },
  'carbon-dioxide': { gen: 'thistle', washes: [], collect: 'down' },
  hydrogen: { gen: 'thistle', washes: [], collect: 'water' },
  oxygen: { gen: 'funnel', washes: [], collect: 'water' },
  ammonia: { gen: 'tube-heat', washes: ['cao'], collect: 'up' },
};

export const gasPreparation: Drawer = ({ id, variant }): Drawn => {
  const g = GASES[variant] ?? GASES.chlorine;
  let b = chemDefs;
  const a: Record<string, Anchor> = {};
  let outlet: P;
  const base = 330;
  if (g.gen === 'tube-heat') {
    // A boiling tube of solids clamped almost level, its mouth a little lower than its closed end, heated under the solids.
    b += `<path d="M82,202 L150,208 L150,219 L80,212 Z" fill="${fill(id, 'dots')}"/>`;
    b += `<path d="M222,197 L80,186 A13,13 0 0 0 78,212 L220,223" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
    b += roundRect(218, 192, 14, 34, 2, { fill: '#555', width: 1 }) + clampStand(170, base, 150, 160, 180) + path('M180,166 L180,190', { width: 2 });
    b += burner(110, base);
    b += pipe([[232, 210], [262, 210]], 5);
    a['solid-reactant'] = { x: 110, y: 222, side: 'l' }; a['reaction-vessel'] = { x: 200, y: 222, side: 'b' }; a.heat = { x: 110, y: 262, side: 'l' };
    outlet = [262, 210];
  } else {
    const fx = 100, base0 = base - 20;
    b += conicalFlask(fx, base0, 90, 120, 26, g.gen === 'thistle' ? LIQ : '#fff');
    b += `<rect x="${fx - 40}" y="${base0 - 22}" width="80" height="20" fill="${fill(id, 'dots')}"/>`;
    b += bung(fx, base0 - 120, 30, 12);
    if (g.gen === 'thistle') {
      b += pipe([[fx - 6, base0 - 172], [fx - 6, base0 - 14]], 5) + `<path d="M${fx - 22},${base0 - 200} Q${fx - 6},${base0 - 186} ${fx - 6},${base0 - 172} Q${fx - 6},${base0 - 186} ${fx + 10},${base0 - 200}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
      a['thistle-funnel'] = { x: fx - 16, y: base0 - 190, side: 'l' };
    } else {
      const f = droppingFunnel(fx - 6, base0 - 210, base0 - 100);
      b += f.svg;
      a['dropping-funnel'] = { x: fx - 23, y: base0 - 196, side: 'l' }; a['liquid-reactant'] = { x: f.liquidAt[0], y: f.liquidAt[1], side: 'l' };
    }
    a['solid-reactant'] = { x: fx - 30, y: base0 - 12, side: 'l' }; a['reaction-vessel'] = { x: fx - 45, y: base0 - 40, side: 'l' };
    if (g.gen === 'funnel-heat') { b += tripod(fx, base0 + 2, base + 110, 100) + burner(fx, base + 110); a.heat = { x: fx, y: base + 40, side: 'l' }; }
    b += pipe([[fx + 8, base0 - 128], [fx + 8, base0 - 160], [170, base0 - 160]], 5);
    outlet = [170, base0 - 160];
  }
  // Wash and drying bottles in a row.
  let x = g.gen === 'tube-heat' ? 300 : 220;
  for (const w of g.washes) {
    const label = w === 'water' ? 'water' : w === 'acid' ? 'concentrated sulphuric acid' : w === 'cao' ? 'calcium oxide' : 'calcium chloride';
    if (w === 'cao' || w === 'cacl2') {
      // A drying tower of lumps.
      b += `<rect x="${x - 18}" y="${base - 170}" width="36" height="120" fill="${fill(id, 'dots')}" stroke="${INK}" stroke-width="1.6"/>`;
      b += pipe([[outlet[0], outlet[1]], [x - 30, outlet[1]], [x - 30, base - 60], [x - 18, base - 60]], 5);
      outlet = [x + 18, base - 160];
      b += pipe([[x + 18, base - 160], [x + 40, base - 160]], 5);
      outlet = [x + 40, base - 160];
      a['drying-agent'] = { x: x + 18, y: base - 110, side: 'r' };
    } else {
      const wb = washBottle(x, base, 56, 120, 54);
      b += wb.svg + pipe([outlet, [outlet[0], Math.min(outlet[1], wb.inTop[1] - 18)], [wb.inTop[0], Math.min(outlet[1], wb.inTop[1] - 18)], wb.inTop], 5);
      outlet = wb.outTop;
      a[w === 'water' ? 'wash-bottle' : 'drying-agent'] = { x: wb.liquidAt[0], y: wb.liquidAt[1], side: w === 'water' ? 'b' : 'r' };
      b += words(x, base + 14, label === 'water' ? 'water' : 'conc. H₂SO₄', { size: 10, italic: true });
    }
    x += 110;
  }
  // Collection (over water needs room for the trough).
  const jx = g.collect === 'water' ? x + 40 : x - 10;
  if (g.collect === 'water') {
    b += trough(jx - 50, base - 70, 170, 70, 50) + gasJar(jx, base - 160, 50, 110, true, true);
    b += `<rect x="${jx - 10}" y="${base - 50}" width="70" height="10" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
    b += pipe([outlet, [outlet[0], outlet[1] - 6], [jx - 30, outlet[1] - 6], [jx - 30, base - 30], [jx + 25, base - 30], [jx + 25, base - 70]], 5);
    a.trough = { x: jx + 110, y: base - 30, side: 'r' }; a['beehive-shelf'] = { x: jx + 55, y: base - 45, side: 'r' }; a.water = { x: jx - 40, y: base - 20, side: 'l' };
  } else if (g.collect === 'down') {
    b += gasJar(jx, base - 130, 54, 130, false, true) + `<rect x="${jx - 4}" y="${base - 134}" width="62" height="5" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
    b += pipe([outlet, [outlet[0], base - 160], [jx + 16, base - 160], [jx + 16, base - 14]], 5);
  } else {
    // Upward delivery: the jar is upside down and the tube comes up into it from below, to near the top.
    b += gasJar(jx, base - 220, 54, 140, true, true) + clampStand(jx + 110, base, base - 240, base - 150, jx + 54);
    b += pipe([outlet, [jx - 20, outlet[1]], [jx - 20, base - 50], [jx + 27, base - 50], [jx + 27, base - 206]], 5);
  }
  a['delivery-tube'] = g.collect === 'up' ? { x: jx + 5, y: base - 50, side: 'b' } : { x: (outlet[0] + jx) / 2, y: base - 160, side: 't' };
  a['gas-jar'] = { x: jx + 54, y: g.collect === 'up' ? base - 190 : base - 70, side: 'r' };
  a.gas = { x: jx + 40, y: g.collect === 'up' ? base - 180 : base - 60, side: 'r' };
  const W = Math.max(jx + 160, 460);
  return { w: W, h: g.gen === 'funnel-heat' ? base + 120 : base + 22, body: b, anchors: a };
};

export const gasCollection: Drawer = ({ variant }): Drawn => {
  let b = chemDefs;
  const a: Record<string, Anchor> = {};
  if (variant === 'gas-syringe') {
    b += conicalFlask(80, 260, 90, 110, 26) + bung(80, 150, 26, 12) + pipe([[86, 150], [86, 120], [160, 120]], 5);
    b += `<rect x="160" y="108" width="200" height="24" fill="#fff" stroke="${INK}" stroke-width="1.6"/><rect x="230" y="111" width="10" height="18" fill="${MID}" stroke="${INK}"/>`;
    b += path('M240,120 L380,120', { width: 3 }) + `<rect x="378" y="106" width="6" height="28" fill="${INK}"/>`;
    for (let k = 0; k < 10; k++) b += path(`M${170 + k * 18},108 L${170 + k * 18},${k % 5 ? 113 : 116}`, { width: 0.7 });
    Object.assign(a, { 'gas-syringe': { x: 300, y: 108, side: 't' }, plunger: { x: 330, y: 120, side: 'r' }, flask: { x: 40, y: 230, side: 'l' }, 'delivery-tube': { x: 120, y: 120, side: 't' } });
    return { w: 400, h: 270, body: b, anchors: a };
  }
  if (variant === 'over-water') {
    b += trough(40, 170, 260, 90, 70) + gasJar(150, 100, 54, 140, true, true) + `<rect x="136" y="220" width="82" height="10" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
    b += pipe([[10, 140], [70, 140], [70, 245], [177, 245], [177, 230]], 5);
    Object.assign(a, { 'gas-jar': { x: 204, y: 140, side: 'r' }, gas: { x: 177, y: 130, side: 'r' }, water: { x: 270, y: 230, side: 'r' }, trough: { x: 300, y: 200, side: 'r' }, 'beehive-shelf': { x: 218, y: 225, side: 'r' }, 'delivery-tube': { x: 40, y: 140, side: 't' } });
    return { w: 340, h: 270, body: b, anchors: a };
  }
  const up = variant === 'upward-delivery';
  b += up ? gasJar(120, 60, 60, 150, true, true) : gasJar(120, 80, 60, 150, false, true) + `<rect x="116" y="76" width="68" height="5" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
  b += up ? pipe([[20, 250], [150, 250], [150, 76]], 5) : pipe([[20, 60], [150, 60], [150, 214]], 5);
  Object.assign(a, { 'gas-jar': { x: 180, y: 150, side: 'r' }, gas: { x: 150, y: up ? 90 : 200, side: 'r' }, 'delivery-tube': { x: 60, y: up ? 250 : 60, side: 't' } });
  b += words(150, up ? 40 : 250, up ? 'gas lighter than air' : 'gas denser than air', { size: 10.5, italic: true });
  return { w: 260, h: 262, body: b, anchors: a };
};

export const titration: Drawer = (): Drawn => {
  let b = clampStand(60, 340, 20, 70, 140);
  const bu = burette(150, 30, 200, 26);
  b += bu.svg + conicalFlask(150, 320, 90, 90, 26) + `<rect x="95" y="320" width="110" height="10" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
  b += path('M150,250 L150,262', { width: 1, dash: '2 2' });
  // A pipette lying beside, for "name the apparatus".
  b += `<path d="M260,60 L260,150 Q248,160 248,180 Q248,200 260,210 L260,300 L262,300 L262,210 Q274,200 274,180 Q274,160 262,150 L262,60 Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` + path('M255,100 L267,100', { width: 1 });
  return { w: 320, h: 345, body: b, anchors: {
    burette: { x: 156, y: 120, side: 'r' }, tap: { x: bu.tap[0], y: bu.tap[1], side: 'r' }, 'conical-flask': { x: 195, y: 300, side: 'r' },
    'white-tile': { x: 200, y: 325, side: 'r' }, 'clamp-stand': { x: 60, y: 200, side: 'l' }, pipette: { x: 274, y: 180, side: 'r' }, solution: { x: 130, y: 312, side: 'l' },
  } };
};

export const thermalDecomposition: Drawer = ({ id }): Drawn => {
  let b = `<g transform="rotate(-10 120 170)">${testTube(80, 120, 26, 120, 24, '#fff')}<rect x="82" y="214" width="22" height="22" fill="${fill(id, 'dots')}"/>${bung(93, 120, 30, 12)}</g>`;
  b += burner(118, 330) + pipe([[100, 118], [100, 80], [270, 80], [270, 260]], 5);
  b += testTube(258, 180, 26, 120, 60, LIQ) + bubbles(270, 280);
  return { w: 330, h: 340, body: b, anchors: {
    'boiling-tube': { x: 76, y: 170, side: 'l' }, solid: { x: 112, y: 222, side: 'l' }, heat: { x: 118, y: 262, side: 'l' }, 'delivery-tube': { x: 200, y: 80, side: 't' }, limewater: { x: 284, y: 270, side: 'r' },
  } };
};

export const electrolysis: Drawer = ({ variant }): Drawn => {
  let b = chemDefs;
  const a: Record<string, Anchor> = {};
  if (variant === 'molten') {
    b += `<path d="M120,170 L130,260 L230,260 L240,170" fill="${LIQ}" stroke="${INK}" stroke-width="1.8"/>` + tripod(180, 266, 360, 120) + burner(180, 360);
    b += rod(150, 120, 230, '#777') + rod(210, 120, 230, '#777');
    b += path('M150,120 L150,60 L160,60 M200,60 L210,60 L210,120', { width: 1.5 }) + batteryAt(160, 200, 60);
    Object.assign(a, { anode: { x: 145, y: 200, side: 'l' }, cathode: { x: 215, y: 200, side: 'r' }, electrolyte: { x: 236, y: 230, side: 'r' }, crucible: { x: 126, y: 240, side: 'l' }, heat: { x: 180, y: 300, side: 'l' }, battery: { x: 180, y: 48, side: 't' } });
    return { w: 360, h: 370, body: b, anchors: a };
  }
  const plating = variant === 'plating', refining = variant === 'refining', gases = variant === 'gas-collection';
  b += beaker(80, 150, 220, 170, 130);
  const ax = 140, cx = 240;
  if (gases) {
    // Two test tubes full of electrolyte over the electrodes collect the gases.
    for (const x of [ax, cx]) b += `<path d="M${x - 14},300 L${x - 14},180 A14,14 0 0 1 ${x + 14},180 L${x + 14},300" fill="url(#cw-gas)" stroke="${INK}" stroke-width="1.5"/>`;
    b += rod(ax, 250, 312, '#333', 8) + rod(cx, 250, 312, '#333', 8) + bubbles(ax, 245) + bubbles(cx, 245);
    b += path(`M${ax},312 L${ax},340 L66,340 L66,60 L170,60 M210,60 L330,60 L330,340 L${cx},340 L${cx},312`, { width: 1.5 }) + batteryAt(170, 210, 60);
    Object.assign(a, { anode: { x: ax - 4, y: 290, side: 'l' }, cathode: { x: cx + 4, y: 290, side: 'r' }, electrolyte: { x: 290, y: 230, side: 'r' }, 'gas-at-anode': { x: ax, y: 200, side: 'l' }, 'gas-at-cathode': { x: cx, y: 200, side: 'r' }, battery: { x: 190, y: 48, side: 't' } });
    return { w: 360, h: 350, body: b, anchors: a };
  }
  // Electrodes hanging from a rod across the beaker.
  const aFill = refining ? '#b07a4a' : plating ? '#bbb' : '#333', cFill = refining ? '#c98a58' : plating ? '#fff' : '#333';
  b += rod(ax, 110, 290, aFill, refining ? 18 : 10);
  if (plating) b += `<path d="M${cx},110 L${cx},210" stroke="${INK}" stroke-width="1.4"/>` + `<ellipse cx="${cx}" cy="250" rx="14" ry="38" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + path(`M${cx},212 L${cx},286`, { width: 4 });
  else b += rod(cx, 110, 290, cFill, refining ? 14 : 10);
  if (refining) for (let k = 0; k < 9; k++) b += circle(ax - 18 + (k % 5) * 9, 312 - Math.floor(k / 5) * 5, 2.6, { fill: '#777', width: 0.6 });
  if (!plating && !refining) b += bubbles(ax, 280) + bubbles(cx, 280);
  b += path(`M${ax},110 L${ax},70 L170,70 M210,70 L${cx},70 L${cx},110`, { width: 1.5 }) + batteryAt(170, 210, 70);
  b += words(ax - 20, 96, '+', { size: 15, bold: true }) + words(cx + 20, 96, '−', { size: 15, bold: true });
  Object.assign(a, { anode: { x: ax - (refining ? 9 : 5), y: 200, side: 'l' }, cathode: { x: cx + (plating ? 14 : refining ? 7 : 5), y: 220, side: 'r' }, electrolyte: { x: 280, y: 280, side: 'r' }, beaker: { x: 80, y: 290, side: 'l' }, battery: { x: 190, y: 58, side: 't' } });
  if (plating) a.object = { x: cx + 14, y: 250, side: 'r' };
  if (refining) a['anode-sludge'] = { x: ax, y: 312, side: 'l' };
  if (!plating && !refining) a['gas-bubbles'] = { x: cx, y: 262, side: 'r' };
  return { w: 360, h: 330, body: b, anchors: a };
};

export const aluminiumCell: Drawer = ({ id }): Drawn => {
  let b = `<rect x="40" y="120" width="360" height="190" fill="#fff" stroke="${INK}" stroke-width="2.4"/>`;
  b += `<rect x="52" y="132" width="336" height="166" fill="#555" stroke="${INK}" stroke-width="1"/>`;
  b += `<rect x="64" y="140" width="312" height="110" fill="${fill(id, 'dots')}" stroke="none"/><rect x="64" y="140" width="312" height="110" fill="#fff" opacity="0.55"/>`;
  b += `<rect x="64" y="250" width="312" height="36" fill="#cfcfcf" stroke="${INK}" stroke-width="1"/>`;
  for (const x of [110, 190, 270, 350]) b += `<rect x="${x - 20}" y="70" width="40" height="130" fill="#333" stroke="${INK}" stroke-width="1"/>`;
  b += path('M90,60 L370,60', { width: 3 }) + path('M90,60 L90,70 M370,60 L370,70', { width: 2 });
  b += path('M400,280 L430,280 L430,320', { width: 3 }) + words(220, 52, '+', { size: 16, bold: true }) + words(450, 300, '−', { size: 16, bold: true });
  b += path('M40,276 L20,276', { width: 4 });
  return { w: 470, h: 330, body: b, anchors: {
    'carbon-anode': { x: 110, y: 100, side: 'l' }, 'carbon-lining': { x: 388, y: 220, side: 'r' }, electrolyte: { x: 300, y: 200, side: 'r' },
    'molten-aluminium': { x: 300, y: 270, side: 'r' }, 'tap-hole': { x: 24, y: 276, side: 'l' }, 'steel-case': { x: 40, y: 180, side: 'l' }, 'crust': { x: 150, y: 142, side: 'l' },
  } };
};

export const blastFurnace: Drawer = ({ id, variant }): Drawn => {
  const zinc = variant === 'zinc';
  let b = `<path d="M170,40 L250,40 L290,180 L300,300 L280,360 L140,360 L120,300 L130,180 Z" fill="#fff" stroke="${INK}" stroke-width="2.4"/>`;
  b += `<path d="M178,50 L242,50 L280,182 L289,300 L272,350 L148,350 L131,300 L140,182 Z" fill="${fill(id, 'dots')}" stroke="none"/>`;
  b += `<rect x="146" y="322" width="128" height="28" fill="#9a9a9a"/><rect x="146" y="304" width="128" height="18" fill="${fill(id, 'hatch')}"/>`;
  // Charge hopper, waste gases, hot air blast, tap holes.
  b += path('M190,20 L230,20 L222,40 L198,40 Z', { width: 1.6, fill: '#fff' }) + path('M240,44 L330,44', { width: 6 }) + path('M246,30 L320,30', { width: 1.2, arrow: ar(id) });
  b += path('M60,270 L128,270 M352,270 L292,270', { width: 6 }) + path('M70,256 L118,256', { width: 1.2, arrow: ar(id) }) + path('M348,256 L300,256', { width: 1.2, arrow: ar(id) });
  b += path('M140,336 L100,336 M280,312 L320,312', { width: 4 });
  return { w: 420, h: 375, body: b, anchors: {
    charge: { x: 210, y: 30, side: 't' }, 'waste-gases': { x: 330, y: 30, side: 'r' }, 'hot-air': { x: 60, y: 256, side: 'l' },
    slag: { x: 320, y: 312, side: 'r' }, [zinc ? 'molten-zinc' : 'molten-iron']: { x: 100, y: 336, side: 'l' }, 'reduction-zone': { x: 280, y: 160, side: 'r' }, 'hottest-zone': { x: 140, y: 240, side: 'l' },
  } };
};

export const simpleCell: Drawer = ({ variant }): Drawn => {
  let b = beaker(80, 140, 180, 150, 110);
  b += rod(130, 100, 260, '#c98a58', 14) + rod(210, 100, 260, '#bbb', 14);
  if (variant === 'bulb') b += path('M130,100 L130,60 L160,60 M180,60 L210,60 L210,100', { width: 1.5 }) + lampAt(170, 60);
  else b += path('M130,100 L130,60 L156,60 M184,60 L210,60 L210,100', { width: 1.5 }) + circle(170, 60, 14, { fill: '#fff', width: 1.5 }) + words(170, 65, 'V', { size: 14, bold: true });
  if (variant !== 'bulb') b += bubbles(130, 240);
  return { w: 340, h: 300, body: b, anchors: {
    'metal-1': { x: 123, y: 200, side: 'l' }, 'metal-2': { x: 217, y: 200, side: 'r' }, electrolyte: { x: 250, y: 270, side: 'r' }, meter: { x: 184, y: 60, side: 'r' },
  } };
};

export const conductivityTest: Drawer = (): Drawn => {
  let b = beaker(110, 170, 140, 120, 80);
  b += rod(150, 130, 270, '#333', 8) + rod(210, 130, 270, '#333', 8);
  // Electrode → battery → lamp → switch → back to the other electrode.
  b += path('M150,130 L150,60', { width: 1.5 }) + batteryAt(150, 220, 60) + path('M220,60 L235,60 M255,60 L276,60 M300,60 L310,60 L310,110 L210,110 L210,130', { width: 1.5 }) + lampAt(245, 60);
  b += circle(279, 60, 2.6, { fill: '#fff', width: 1 }) + circle(300, 60, 2.6, { fill: '#fff', width: 1 }) + path('M281,59 L298,48', { width: 1.5 });
  return { w: 340, h: 300, body: b, anchors: {
    bulb: { x: 255, y: 52, side: 'r' }, electrodes: { x: 146, y: 220, side: 'l' }, substance: { x: 240, y: 270, side: 'r' }, switch: { x: 298, y: 48, side: 'r' }, battery: { x: 185, y: 46, side: 't' },
  } };
};

export const diffusion: Drawer = ({ id, variant }): Drawn => {
  let b = chemDefs;
  if (variant === 'crystal-in-water') {
    b += beaker(70, 80, 130, 160, 140) + `<rect x="128" y="226" width="14" height="10" fill="${INK}"/>`;
    b += `<path d="M110,236 Q135,150 160,236" fill="${MID}" opacity="0.7"/>`;
    return { w: 280, h: 260, body: b, anchors: { crystal: { x: 140, y: 230, side: 'r' }, water: { x: 190, y: 120, side: 'r' }, 'coloured-region': { x: 130, y: 200, side: 'l' } } };
  }
  if (variant === 'gas-jars') {
    b += gasJar(120, 40, 70, 120, true, false) + gasJar(120, 170, 70, 120, false, true) + `<rect x="114" y="160" width="82" height="6" fill="#fff" stroke="${INK}" stroke-width="1"/>`;
    return { w: 300, h: 300, body: b, anchors: { 'upper-jar': { x: 190, y: 100, side: 'r' }, 'lower-jar': { x: 190, y: 230, side: 'r' }, 'glass-plate': { x: 196, y: 163, side: 'r' } } };
  }
  // Ammonia and hydrogen chloride: a white ring forms nearer the HCl end (HCl is heavier, diffuses more slowly).
  b += `<rect x="40" y="100" width="400" height="30" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
  b += bung(34, 115, 14, 34) + bung(446, 115, 14, 34);
  b += `<rect x="44" y="104" width="30" height="22" fill="${fill(id, 'dots')}"/><rect x="406" y="104" width="30" height="22" fill="${fill(id, 'dots')}"/>`;
  b += `<rect x="300" y="101" width="16" height="28" fill="#fff" stroke="${INK}" stroke-width="1" stroke-dasharray="2 1"/>`;
  return { w: 480, h: 200, body: b, anchors: {
    'ammonia-end': { x: 50, y: 115, side: 'l' }, 'hydrogen-chloride-end': { x: 430, y: 115, side: 'r' }, 'white-ring': { x: 308, y: 130, side: 'b' }, 'glass-tube': { x: 200, y: 130, side: 'b' },
  } };
};

export const rateApparatus: Drawer = ({ variant }): Drawn => {
  let b = chemDefs;
  if (variant === 'mass-loss') {
    b += `<rect x="60" y="250" width="200" height="40" fill="#fff" stroke="${INK}" stroke-width="1.6"/><rect x="120" y="262" width="80" height="18" fill="#fff" stroke="${INK}"/>`;
    b += words(160, 276, '152.34 g', { size: 12 }) + conicalFlask(160, 250, 100, 130, 40);
    b += `<path d="M148,118 Q140,104 152,96 Q164,88 172,100 Q180,112 168,120 Z" fill="#fff" stroke="${INK}" stroke-width="1" stroke-dasharray="2 1.5"/>`;
    for (let k = 0; k < 5; k++) b += `<rect x="${128 + k * 13}" y="236" width="9" height="8" fill="#fff" stroke="${INK}" stroke-width="0.9"/>`;
    return { w: 320, h: 300, body: b, anchors: { balance: { x: 60, y: 270, side: 'l' }, 'cotton-wool': { x: 176, y: 100, side: 'r' }, flask: { x: 210, y: 210, side: 'r' }, 'marble-chips': { x: 135, y: 240, side: 'l' }, acid: { x: 190, y: 228, side: 'r' } } };
  }
  return gasCollection({ variant: 'gas-syringe', items: [], id: '', labels: {} });
};

export const crudeOilColumn: Drawer = (): Drawn => {
  let b = `<path d="M150,40 L250,40 L250,360 L150,360 Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  const fr = ['refinery-gas', 'petrol', 'kerosene', 'diesel', 'lubricating-oil', 'bitumen'];
  const a: Record<string, Anchor> = {};
  fr.forEach((k, i) => {
    const y = 60 + i * 56;
    if (i) b += path(`M150,${y - 18} L250,${y - 18}`, { width: 1, dash: '4 3' });
    b += path(`M250,${y} L310,${y}`, { width: 4 });
    a[k] = { x: 310, y, side: 'r' };
  });
  b += path('M60,330 L150,330', { width: 6 }) + `<rect x="60" y="300" width="50" height="60" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
  b += words(85, 356, 'heater', { size: 10 }) + words(200, 30, 'cooler', { size: 10, italic: true }) + words(200, 374, 'hotter', { size: 10, italic: true });
  a['crude-oil'] = { x: 60, y: 330, side: 'l' }; a.column = { x: 150, y: 200, side: 'l' };
  return { w: 340, h: 380, body: b, anchors: a };
};

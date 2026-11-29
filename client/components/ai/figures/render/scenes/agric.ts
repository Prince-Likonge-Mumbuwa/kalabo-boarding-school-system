// @/components/ai/figures/render/scenes/agric.ts — Agricultural Science:
// the figures ECZ Agricultural Science Paper 1 Section A is built on.
//   implements    mouldboard plough, animal-drawn cultivator, disc plough
//   engine        the four strokes of a petrol engine (one stroke, or all four)
//   animals       the ruminant stomach, the digestive system of a hen
//   crops         maize and groundnut root systems; layering, grafting, budding
//   soil          soil shaken with water (sedimentation), capillarity tubes
//   structures    a raised maize crib, a knapsack sprayer, a top-bar hive, a fish pond
// Clean black-line textbook drawings with the parts a question names
// (Name the parts labelled A to E).
import { INK, n } from '../svg';
import { GREY, MID, area, arrow, fill, path, words, type Anchor, type Drawer, type Drawn } from './kit';
import { circle, ellipse, smooth, type Pt } from './biokit';

const rect = (x: number, y: number, w: number, h: number, fillValue = '#fff', width = 1.3) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fillValue}" stroke="${INK}" stroke-width="${width}"/>`;
/** A thick bar (beam, pole, lever) from a to b, `t` wide. */
const bar = (x1: number, y1: number, x2: number, y2: number, t: number, fillValue = '#fff', width = 1.3) => {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (-(y2 - y1) / len) * (t / 2), uy = ((x2 - x1) / len) * (t / 2);
  return area(`M${n(x1 + ux)},${n(y1 + uy)} L${n(x2 + ux)},${n(y2 + uy)} L${n(x2 - ux)},${n(y2 - uy)} L${n(x1 - ux)},${n(y1 - uy)} Z`, fillValue, { width });
};
const ground = (id: string, x0: number, x1: number, y: number, depth = 26) =>
  area(`M${x0},${y} H${x1} V${y + depth} H${x0} Z`, fill(id, 'dots'), { stroke: false }) + path(`M${x0},${y} H${x1}`, { width: 1.6 });
/** A spoked wheel. */
const wheel = (cx: number, cy: number, r: number, spokes = 6) => {
  let s = circle(cx, cy, r, { fill: '#fff', width: 2.2 }) + circle(cx, cy, r - 5, { width: 0.8 });
  for (let i = 0; i < spokes; i++) { const a = (i * Math.PI * 2) / spokes; s += path(`M${n(cx)},${n(cy)} L${n(cx + (r - 5) * Math.cos(a))},${n(cy + (r - 5) * Math.sin(a))}`, { width: 1.1 }); }
  return s + circle(cx, cy, 4, { fill: INK, width: 0 });
};

// ── Implements ──────────────────────────────────────────────────────────

/** Animal-drawn mouldboard plough, side view: hitch at the front (left), handles at the back. */
export const mouldboardPlough: Drawer = ({ id }): Drawn => {
  let b = ground(id, 10, 450, 262);
  // Beam, rising gently from the hitch to the standard.
  b += bar(44, 150, 336, 116, 10);
  // Hitch (clevis) with its ring.
  b += area('M22,140 h22 v20 h-22 Z', '#fff') + circle(16, 150, 7, { width: 1.6 });
  // Depth (land) wheel on a bracket under the front of the beam.
  b += bar(76, 146, 78, 222, 6) + wheel(78, 236, 24);
  // Standard (leg) down to the body, and the frog behind the mouldboard.
  b += bar(326, 120, 332, 214, 12);
  b += area('M318,212 h40 v30 h-40 Z', MID);
  // Mouldboard: the curved plate that turns the furrow slice.
  b += area('M300,256 C306,232 318,212 344,202 C364,195 386,194 404,198 L398,214 C376,214 356,222 344,236 C336,246 334,254 334,256 Z', GREY, { width: 1.5 });
  b += path('M318,236 C334,222 360,210 392,206', { width: 0.7 });
  // Share (point cuts the furrow slice) and landside (runs against the furrow wall).
  b += area('M282,260 L302,250 L346,250 L348,260 Z', '#fff', { width: 1.6 });
  b += area('M346,251 H424 V260 H346 Z', '#fff', { width: 1.4 });
  // Two handles to the back.
  b += bar(332, 122, 432, 58, 8) + bar(344, 132, 442, 72, 8, GREY);
  b += ellipse(437, 56, 9, 5, { fill: '#fff', width: 1.3, rot: -30 });
  const anchors: Record<string, Anchor> = {
    hitch: { x: 16, y: 143, side: 't' }, beam: { x: 200, y: 131, side: 't' }, 'depth-wheel': { x: 62, y: 236, side: 'l' },
    standard: { x: 333, y: 168, side: 'r' }, frog: { x: 350, y: 228, side: 'r' }, mouldboard: { x: 384, y: 205, side: 'r' },
    share: { x: 294, y: 255, side: 'b' }, landside: { x: 410, y: 256, side: 'b' }, handles: { x: 430, y: 62, side: 'r' },
  };
  return { w: 460, h: 300, body: b, anchors };
};

/** Animal-drawn cultivator (side view): tines with duck-foot sweeps. */
export const cultivator: Drawer = ({ id }): Drawn => {
  let b = ground(id, 10, 450, 262);
  b += bar(46, 150, 350, 140, 11);
  b += area('M24,140 h22 v20 h-22 Z', '#fff') + circle(18, 150, 7, { width: 1.6 });
  b += bar(84, 146, 86, 222, 6) + wheel(86, 236, 24);
  // Depth-adjusting lever on the wheel bracket.
  b += bar(86, 180, 128, 96, 5) + circle(86, 180, 3, { fill: INK, width: 0 }) + path('M112,128 l10,-4 M106,138 l10,-4 M100,148 l10,-4', { width: 1 });
  // Three spring tines, each ending in a sweep.
  for (const x of [170, 240, 310]) {
    b += path(`M${x},146 C${x + 22},170 ${x + 22},216 ${x + 4},248`, { width: 5 }) + path(`M${x},146 C${x + 22},170 ${x + 22},216 ${x + 4},248`, { width: 2.6, color: '#fff' });
    b += area(`M${x - 18},260 L${x + 2},246 L${x + 22},260 L${x + 2},256 Z`, GREY, { width: 1.4 });
  }
  b += bar(340, 142, 434, 66, 8) + bar(352, 150, 444, 80, 8, GREY);
  b += ellipse(439, 63, 9, 5, { fill: '#fff', width: 1.3, rot: -38 });
  const anchors: Record<string, Anchor> = {
    hitch: { x: 18, y: 143, side: 't' }, 'depth-wheel': { x: 70, y: 236, side: 'l' }, 'adjusting-lever': { x: 124, y: 100, side: 't' },
    frame: { x: 205, y: 144, side: 't' }, tine: { x: 260, y: 198, side: 'b' }, sweep: { x: 330, y: 256, side: 'b' }, handles: { x: 432, y: 70, side: 'r' },
  };
  return { w: 460, h: 300, body: b, anchors };
};

/** Tractor-drawn disc plough (side view): headstock with the three hitch points, frame, concave discs, scrapers, furrow wheel. */
export const discPlough: Drawer = ({ id }): Drawn => {
  let b = ground(id, 10, 450, 268);
  // Headstock (A-frame) with the top-link and lower-link pins.
  b += area('M50,80 L74,80 L96,186 L36,186 Z', '#fff', { width: 1.6 });
  b += circle(62, 92, 6, { fill: '#fff', width: 1.6 }) + circle(40, 176, 6, { fill: '#fff', width: 1.6 }) + circle(92, 176, 6, { fill: '#fff', width: 1.6 });
  // Main frame from the headstock to the furrow wheel.
  b += bar(84, 150, 400, 164, 12, GREY);
  // Three concave discs, each on a standard, with a scraper.
  for (const x of [160, 240, 320]) {
    b += bar(x, 158, x + 4, 196, 7);
    b += ellipse(x + 4, 222, 22, 42, { fill: '#fff', width: 1.8, rot: 14 }) + ellipse(x + 8, 222, 12, 30, { fill: GREY, width: 0.9, rot: 14 }) + circle(x + 5, 220, 4, { fill: INK, width: 0 });
    b += bar(x + 18, 166, x + 34, 226, 4) + area(`M${x + 30},224 l10,-2 l-2,14 l-10,2 Z`, MID, { width: 1 });
  }
  // Rear furrow wheel, set at an angle.
  b += bar(398, 162, 410, 218, 7) + ellipse(412, 236, 16, 30, { fill: '#fff', width: 2.2, rot: 16 }) + circle(412, 236, 4, { fill: INK, width: 0 });
  const anchors: Record<string, Anchor> = {
    headstock: { x: 66, y: 130, side: 'l' }, 'top-link': { x: 62, y: 86, side: 't' }, 'lower-link': { x: 40, y: 182, side: 'l' },
    frame: { x: 280, y: 160, side: 't' }, disc: { x: 238, y: 252, side: 'b' }, scraper: { x: 358, y: 230, side: 'r' }, 'furrow-wheel': { x: 426, y: 236, side: 'r' },
  };
  return { w: 460, h: 300, body: b, anchors };
};

// ── The four-stroke engine ──────────────────────────────────────────────

const STROKES = ['induction', 'compression', 'power', 'exhaust'] as const;
type Stroke = (typeof STROKES)[number];
/** One cylinder at one stroke, drawn at (ox, oy) scaled by k. Returns its body and anchors. */
function cylinder(id: string, stroke: Stroke, ox: number, oy: number, k: number, diesel = false) {
  const X = (v: number) => ox + v * k, Y = (v: number) => oy + v * k;
  const up = stroke === 'compression' || stroke === 'exhaust';
  // Crank angle from top dead centre, turning clockwise: the piston moves down for 0–180°, up for 180–360°.
  // Each stroke is drawn part-way through, so the four pictures differ (power just after the spark, near the top).
  const theta = ({ induction: 130, compression: 230, power: 50, exhaust: 310 }[stroke] * Math.PI) / 180;
  const R = 34, L = 170, CY = 330;
  const pinY = CY - (R * Math.cos(theta) + Math.sqrt(L * L - R * R * Math.sin(theta) ** 2));
  const top = pinY - 34;
  let b = '';
  // Cylinder walls and head.
  b += area(`M${X(60)},${Y(60)} H${X(200)} V${Y(80)} H${X(186)} V${Y(260)} H${X(74)} V${Y(80)} H${X(60)} Z`, GREY, { width: 1.5 });
  b += area(`M${X(74)},${Y(80)} H${X(186)} V${Y(260)} H${X(74)} Z`, '#fff', { width: 1 });
  // Ports: inlet up and to the left, exhaust up and to the right.
  b += area(`M${X(30)},${Y(20)} L${X(44)},${Y(14)} L${X(96)},${Y(60)} L${X(78)},${Y(60)} Z`, '#fff', { width: 1.3 });
  b += area(`M${X(230)},${Y(20)} L${X(216)},${Y(14)} L${X(164)},${Y(60)} L${X(182)},${Y(60)} Z`, '#fff', { width: 1.3 });
  // Valves: open = pushed down into the cylinder.
  const valve = (cx: number, open: boolean) => {
    const d = open ? 14 : 0;
    return path(`M${X(cx)},${Y(28 + d)} V${Y(74 + d)}`, { width: 2.4 * Math.max(k, 0.6) }) + area(`M${X(cx - 13)},${Y(80 + d)} L${X(cx - 5)},${Y(72 + d)} H${X(cx + 5)} L${X(cx + 13)},${Y(80 + d)} Z`, INK, { width: 1 });
  };
  b += valve(96, stroke === 'induction') + valve(164, stroke === 'exhaust');
  // Spark plug (petrol) or fuel injector (diesel) in the middle of the head.
  if (diesel) b += area(`M${X(124)},${Y(26)} H${X(136)} V${Y(74)} L${X(130)},${Y(82)} L${X(124)},${Y(74)} Z`, MID, { width: 1.2 });
  else b += rect(X(122), Y(30), 16 * k, 20 * k, MID, 1.2) + rect(X(126), Y(50), 8 * k, 26 * k, '#fff', 1.2) + path(`M${X(130)},${Y(76)} v${n(5 * k)}`, { width: 1.4 });
  if (stroke === 'power') {
    // The burning charge pushing the piston down.
    for (const [dx, dy] of [[0, 0], [-30, 4], [30, 4], [-14, 12], [16, 12]]) b += path(`M${X(130 + dx)},${Y(92 + dy)} l${n(-5 * k)},${n(-7 * k)} l${n(7 * k)},${n(2 * k)} l${n(-3 * k)},${n(-8 * k)}`, { width: 1 });
  }
  // Piston with rings, gudgeon pin.
  b += rect(X(78), Y(top), 104 * k, 52 * k, '#fff', 1.6);
  for (const r of [8, 15, 22]) b += path(`M${X(78)},${Y(top + r)} H${X(182)}`, { width: 0.9 });
  b += circle(X(130), Y(top + 34), 5 * k, { fill: INK, width: 0 });
  // Crankshaft and connecting rod: the crank pin at the stroke's angle.
  const cx = X(130), cy = Y(CY), r = R * k;
  const px = cx + r * Math.sin(theta), py = cy - r * Math.cos(theta);
  b += circle(cx, cy, 46 * k, { fill: GREY, width: 1.6 }) + circle(cx, cy, 8 * k, { fill: '#fff', width: 1.3 });
  b += bar(X(130), Y(top + 34), px, py, 12 * k) + circle(px, py, 6 * k, { fill: '#fff', width: 1.3 });
  // Movement: the piston arrow, and gases in or out.
  b += arrow(id, X(214), Y(up ? 210 : 130), X(214), Y(up ? 130 : 210), { width: 1.6 });
  if (stroke === 'induction') b += arrow(id, X(14), Y(6), X(82), Y(64));
  if (stroke === 'exhaust') b += arrow(id, X(176), Y(64), X(244), Y(6));
  const anchors: Record<string, Anchor> = {
    'inlet-valve': { x: X(88), y: Y(stroke === 'induction' ? 92 : 78), side: 'l' }, 'exhaust-valve': { x: X(172), y: Y(stroke === 'exhaust' ? 92 : 78), side: 'r' },
    'inlet-port': { x: X(40), y: Y(24), side: 'l' }, 'exhaust-port': { x: X(220), y: Y(24), side: 'r' },
    [diesel ? 'injector' : 'spark-plug']: { x: X(130), y: Y(34), side: 't' },
    'combustion-chamber': { x: X(100), y: Y((84 + top) / 2), side: 'l' }, cylinder: { x: X(186), y: Y(238), side: 'r' },
    piston: { x: X(160), y: Y(top + 40), side: 'r' }, 'piston-rings': { x: X(80), y: Y(top + 15), side: 'l' },
    'connecting-rod': { x: (X(130) + px) / 2, y: (Y(top + 34) + py) / 2, side: 'l' }, crankshaft: { x: cx + 40 * k, y: cy + 20 * k, side: 'r' },
  };
  return { body: b, anchors };
}
export const fourStrokeEngine: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'cycle') {
    // All four strokes side by side, each panel named (or lettered) underneath.
    let b = '';
    const anchors: Record<string, Anchor> = {};
    STROKES.forEach((s, i) => {
      const c = cylinder(id, s, 10 + i * 150, 30, 0.52);
      b += c.body;
      anchors[s] = { x: 10 + i * 150 + 68, y: 248, side: 'b' };
    });
    return { w: 610, h: 270, body: b, anchors };
  }
  const diesel = variant === 'diesel';
  const c = cylinder(id, diesel ? 'power' : (STROKES as readonly string[]).includes(variant) ? (variant as Stroke) : 'induction', 40, 20, 1, diesel);
  return { w: 330, h: 410, body: c.body, anchors: c.anchors };
};

// ── Animals ─────────────────────────────────────────────────────────────

/** The four chambers of a ruminant's stomach (cow, goat, sheep). */
export const ruminantStomach: Drawer = ({ id }): Drawn => {
  let b = '';
  // Oesophagus entering at the top between the rumen and reticulum.
  b += path('M232,20 C232,60 236,90 246,118', { width: 14 }) + path('M232,20 C232,60 236,90 246,118', { width: 10.5, color: '#fff' });
  // Rumen: the largest sac, with its sacs and pillars.
  const rumen = smooth([[60, 150], [90, 96], [170, 84], [236, 112], [252, 170], [240, 250], [190, 290], [110, 292], [58, 250], [44, 200]], true);
  b += area(rumen, '#fff', { width: 1.8 }) + path('M80,190 C120,176 170,182 226,196', { width: 0.9, dash: '5 4' });
  // Reticulum: small, honeycomb lining, in front of the rumen.
  b += circle(268, 180, 34, { fill: fill(id, 'cross'), width: 1.7 });
  // Omasum: round, with leaves (laminae).
  b += circle(318, 120, 30, { fill: '#fff', width: 1.7 });
  for (const dy of [-18, -9, 0, 9, 18]) b += path(`M${n(318 - Math.sqrt(900 - dy * dy) + 4)},${120 + dy} H${n(318 + Math.sqrt(900 - dy * dy) - 4)}`, { width: 0.8 });
  // Abomasum: the true stomach, long, leading on to the small intestine.
  b += area(smooth([[340, 140], [372, 150], [400, 196], [410, 250], [396, 280], [372, 270], [356, 226], [338, 176]], true), GREY, { width: 1.7 });
  b += path('M402,276 C416,300 440,302 452,288 C462,276 470,290 466,310', { width: 12 }) + path('M402,276 C416,300 440,302 452,288 C462,276 470,290 466,310', { width: 8.5, color: '#fff' });
  // Food path.
  b += arrow(id, 238, 128, 196, 160, { bend: 0.15 }) + arrow(id, 290, 158, 304, 142) + arrow(id, 342, 140, 362, 164);
  const anchors: Record<string, Anchor> = {
    oesophagus: { x: 232, y: 40, side: 'l' }, rumen: { x: 110, y: 240, side: 'l' }, reticulum: { x: 280, y: 210, side: 'b' },
    omasum: { x: 336, y: 100, side: 'r' }, abomasum: { x: 398, y: 220, side: 'r' }, 'small-intestine': { x: 462, y: 298, side: 'r' },
  };
  return { w: 480, h: 320, body: b, anchors };
};

/** The digestive system of a hen (fowl). */
export const henDigestive: Drawer = ({ id }): Drawn => {
  let b = '';
  const tube = (d: string, w: number) => path(d, { width: w + 3 }) + path(d, { width: w, color: '#fff' });
  // Head outline and beak.
  b += path('M40,62 C40,34 70,22 92,34 C104,42 106,58 100,70', { width: 1.2, dash: '4 3' });
  b += area('M20,52 L50,44 L50,62 Z', GREY, { width: 1.4 });
  // Oesophagus down the neck; the crop is a pouch at its side.
  b += tube('M92,64 C104,96 116,124 124,150', 9);
  b += area(smooth([[118, 128], [148, 108], [176, 122], [172, 158], [140, 166], [124, 152]], true), '#fff', { width: 1.6 });
  b += tube('M128,158 C134,184 140,198 146,210', 9);
  // Proventriculus (glandular stomach) then the muscular gizzard.
  b += ellipse(150, 230, 12, 24, { fill: fill(id, 'dots'), width: 1.6, rot: -12 });
  b += circle(172, 292, 40, { fill: GREY, width: 2.4 }) + circle(172, 292, 26, { fill: '#fff', width: 1.2 });
  // Liver lobes beside the stomachs.
  b += area(smooth([[78, 200], [116, 186], [128, 230], [112, 270], [80, 262], [66, 230]], true), MID, { width: 1.3 });
  // Duodenal loop with the pancreas inside it.
  b += tube('M206,276 C236,268 246,300 246,336 C246,366 216,368 214,340 C212,312 222,296 236,284', 7);
  b += area(smooth([[224, 300], [234, 298], [236, 330], [228, 350], [222, 330]], true), fill(id, 'sand'), { width: 1 });
  // Small intestine coils to the junction with the caeca.
  b += tube('M238,286 C270,260 300,300 290,320 C280,340 320,350 330,322 C340,296 370,308 366,334 C362,356 384,362 392,346', 7);
  // Two caeca: long blind sacs pointing forward.
  b += area(smooth([[392, 344], [384, 300], [386, 250], [394, 244], [400, 300], [398, 344]], true), '#fff', { width: 1.3 });
  b += area(smooth([[396, 346], [404, 300], [412, 254], [420, 258], [410, 304], [402, 348]], true), '#fff', { width: 1.3 });
  // Large intestine (rectum), cloaca and vent.
  b += tube('M398,350 C400,370 402,384 404,394', 9);
  b += ellipse(405, 406, 16, 11, { fill: GREY, width: 1.5 }) + path('M405,417 v10', { width: 2 });
  const anchors: Record<string, Anchor> = {
    beak: { x: 26, y: 54, side: 'l' }, oesophagus: { x: 108, y: 104, side: 'l' }, crop: { x: 166, y: 126, side: 'r' },
    proventriculus: { x: 158, y: 222, side: 'r' }, gizzard: { x: 172, y: 320, side: 'l' }, liver: { x: 76, y: 236, side: 'l' },
    duodenum: { x: 246, y: 330, side: 'b' }, pancreas: { x: 230, y: 324, side: 'l' }, 'small-intestine': { x: 312, y: 340, side: 'b' },
    caeca: { x: 416, y: 262, side: 'r' }, 'large-intestine': { x: 401, y: 378, side: 'r' }, cloaca: { x: 420, y: 404, side: 'r' }, vent: { x: 405, y: 424, side: 'b' },
  };
  return { w: 460, h: 440, body: b, anchors };
};

// ── Crops ───────────────────────────────────────────────────────────────

/** Maize (fibrous root system) and groundnut (tap root with nodules). */
export const rootSystems: Drawer = ({ id, variant }): Drawn => {
  const both = variant !== 'fibrous' && variant !== 'tap';
  const G = 120;
  let b = '';
  const anchors: Record<string, Anchor> = {};
  const w = both ? 460 : 250;
  b += area(`M0,${G} H${w} V320 H0 Z`, fill(id, 'sand'), { stroke: false }) + path(`M0,${G} H${w}`, { width: 1.6 });
  if (variant !== 'tap') {
    const x = 120;
    // Maize stem and leaves above ground.
    b += bar(x, G, x, 14, 9);
    // Long strap-shaped leaves arching out from the nodes.
    const leaf = (y: number, s: number, len: number) =>
      area(`M${x},${y} C${x + s * len * 0.4},${y - 30} ${x + s * len * 0.8},${y - 24} ${x + s * len},${y + 6} C${x + s * len * 0.75},${y - 14} ${x + s * len * 0.4},${y - 18} ${x},${y + 8} Z`, '#fff', { width: 1.2 })
      + path(`M${x},${y + 4} C${x + s * len * 0.4},${y - 22} ${x + s * len * 0.75},${y - 18} ${x + s * len},${y + 6}`, { width: 0.6 });
    b += leaf(36, 1, 88) + leaf(62, -1, 92) + leaf(92, 1, 80);
    // Prop (adventitious) roots from the lowest node above the soil.
    for (const dx of [-18, 18]) b += path(`M${x},${G - 18} C${x + dx * 0.6},${G - 10} ${x + dx},${G - 4} ${x + dx * 1.3},${G + 14}`, { width: 1.6 });
    // Fibrous roots: many roots of the same size from the base.
    for (let i = 0; i < 11; i++) {
      const a = -70 + i * 14, rad = (a * Math.PI) / 180, L = 120 + (i % 3) * 22;
      const ex = x + L * Math.sin(rad), ey = G + L * Math.cos(rad) * 0.9 + 4;
      b += path(`M${x},${G + 2} Q${n(x + L * 0.45 * Math.sin(rad))},${n(G + L * 0.5)} ${n(ex)},${n(ey)}`, { width: 1.2 });
      b += path(`M${n(x + L * 0.6 * Math.sin(rad))},${n(G + L * 0.55)} l${n(-8 + (i % 2) * 16)},10`, { width: 0.7 });
    }
    Object.assign(anchors, { 'maize-plant': { x: x - 72, y: 58, side: 't' }, 'fibrous-roots': { x: x - 80, y: 220, side: 'l' }, 'prop-roots': { x: x + 22, y: G - 2, side: 'r' } });
    if (!both) anchors.stem = { x: x + 4, y: 30, side: 'r' };
  }
  if (variant !== 'fibrous') {
    const x = both ? 340 : 120;
    // Groundnut: short bushy stem and leaflets.
    b += bar(x, G, x, 70, 6);
    for (const [dx, dy] of [[-38, 70], [38, 66], [-26, 48], [30, 44], [0, 38]]) b += ellipse(x + dx, dy, 14, 7, { fill: '#fff', width: 1.2, rot: dx * 0.6 }) + path(`M${x},${dy + 20} L${x + dx * 0.6},${dy + 2}`, { width: 1 });
    // Tap root with lateral roots and nodules.
    b += area(`M${x - 6},${G} C${x - 5},${G + 80} ${x - 2},${G + 150} ${x},${G + 190} C${x + 2},${G + 150} ${x + 5},${G + 80} ${x + 6},${G} Z`, '#fff', { width: 1.5 });
    for (let i = 0; i < 6; i++) {
      const y = G + 26 + i * 26, s = i % 2 ? 1 : -1, L = 70 - i * 8;
      b += path(`M${x + s * 3},${y} Q${x + s * L * 0.5},${y + 6} ${x + s * L},${y + 22}`, { width: 1.1 });
      for (const t of [0.35, 0.65, 0.9]) b += circle(x + s * L * t, y + 4 + 18 * t * t, 3.2, { fill: GREY, width: 1 });
    }
    Object.assign(anchors, {
      'groundnut-plant': { x: x + 40, y: 52, side: 't' }, 'tap-root': { x: x + 2, y: G + 176, side: 'b' },
      'lateral-roots': { x: x + 62, y: G + 56, side: 'r' }, 'root-nodules': { x: x + 40, y: G + 64, side: 'r' },
    });
    if (!both) anchors.stem = { x: x + 4, y: 92, side: 'r' };
  }
  anchors['soil-level'] = { x: both ? 230 : 228, y: G, side: 'r' };
  return { w, h: 320, body: b, anchors };
};

/** Vegetative propagation: layering, grafting or budding. */
export const vegetativePropagation: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  const anchors: Record<string, Anchor> = {};
  if (variant === 'grafting' || variant === 'budding') {
    const G = 270;
    b += area(`M0,${G} H360 V320 H0 Z`, fill(id, 'sand'), { stroke: false }) + path(`M0,${G} H360`, { width: 1.6 });
    for (let i = 0; i < 6; i++) b += path(`M180,${G} Q${150 + i * 12},${G + 22} ${130 + i * 20},${G + 44}`, { width: 1 });
    if (variant === 'grafting') {
      // Rootstock cut on a slant, scion with buds fitted on it, the union wrapped in grafting tape.
      b += area(`M168,${G} V150 L192,126 V${G} Z`, GREY, { width: 1.5 });
      b += area('M168,150 L192,126 V40 H170 V128 Z', '#fff', { width: 1.5 });
      for (const y of [60, 90]) b += path(`M192,${y} l12,-10 l-4,14 Z`, { width: 1.2, fill: '#fff' });
      for (let y = 112; y <= 170; y += 8) b += path(`M164,${y} L196,${y + 6}`, { width: 1.4 });
      Object.assign(anchors, { scion: { x: 172, y: 70, side: 'l' }, bud: { x: 202, y: 56, side: 'r' }, union: { x: 196, y: 140, side: 'r' }, tape: { x: 164, y: 152, side: 'l' }, rootstock: { x: 192, y: 220, side: 'r' } });
    } else {
      // Rootstock with a T-shaped cut; a bud shield slid in, tied above and below, the bud left showing.
      b += area(`M168,${G} V40 H192 V${G} Z`, GREY, { width: 1.5 });
      b += path('M172,118 H188 M180,118 V160', { width: 1.6 });
      b += area('M174,124 Q180,118 186,124 V156 Q180,162 174,156 Z', '#fff', { width: 1.3 }) + path('M180,140 l10,-8 l-2,12 Z', { width: 1.2, fill: '#fff' });
      for (const y of [104, 110, 116, 162, 168, 174]) b += path(`M164,${y} L196,${y + 5}`, { width: 1.4 });
      Object.assign(anchors, { 'bud-shield': { x: 176, y: 150, side: 'l' }, bud: { x: 190, y: 134, side: 'r' }, 't-cut': { x: 172, y: 118, side: 'l' }, tie: { x: 196, y: 172, side: 'r' }, rootstock: { x: 192, y: 230, side: 'r' } });
    }
    return { w: 360, h: 320, body: b, anchors };
  }
  // Layering: a low branch bent down, wounded, pegged into the soil; roots grow from the wound.
  const G = 220;
  b += area(`M0,${G} H440 V300 H0 Z`, fill(id, 'sand'), { stroke: false }) + path(`M0,${G} H440`, { width: 1.6 });
  b += bar(80, G, 84, 60, 10) + path('M84,100 C110,70 130,60 150,58 M84,82 C60,60 44,56 28,60 M84,130 C60,118 46,120 34,126', { width: 3 });
  for (const [x, y] of [[150, 58], [28, 60], [34, 126], [118, 66], [52, 58]]) b += ellipse(x, y, 13, 6, { fill: '#fff', width: 1.1, rot: 20 });
  b += path(`M82,190 C140,180 200,206 250,${G + 18} C276,${G + 24} 296,${G + 6} 304,${G - 30} C308,${G - 50} 312,${G - 70} 314,${G - 90}`, { width: 4 });
  for (const [x, y] of [[314, G - 92], [300, G - 64], [326, G - 70]]) b += ellipse(x, y, 12, 6, { fill: '#fff', width: 1.1, rot: -30 });
  // Peg over the stem, wound mark, new roots.
  b += path(`M238,${G - 4} V${G + 30} M262,${G - 4} V${G + 32} M234,${G - 4} Q250,${G - 18} 266,${G - 4}`, { width: 2.6 });
  b += path(`M270,${G + 22} l6,-6 M276,${G + 22} l6,-6`, { width: 1.3 });
  for (const [dx, dy] of [[-10, 30], [0, 36], [12, 34], [22, 28]]) b += path(`M${274},${G + 24} q${dx / 2},${dy / 2} ${dx},${dy}`, { width: 1 });
  Object.assign(anchors, {
    'parent-plant': { x: 80, y: 160, side: 'l' }, 'bent-stem': { x: 170, y: 194, side: 't' }, peg: { x: 250, y: G - 12, side: 't' },
    wound: { x: 276, y: G + 18, side: 'r' }, 'new-roots': { x: 286, y: G + 50, side: 'b' }, 'shoot-tip': { x: 326, y: G - 74, side: 'r' }, soil: { x: 60, y: G + 40, side: 'l' },
  });
  return { w: 440, h: 300, body: b, anchors };
};

// ── Soil ────────────────────────────────────────────────────────────────

/** Soil shaken with water in a measuring cylinder and left to settle. */
export const soilSedimentation: Drawer = ({ id }): Drawn => {
  const x0 = 170, x1 = 250, bot = 330;
  let b = '';
  // Layers from the bottom: gravel, sand, silt, clay, water, floating humus.
  const layer = (yTop: number, yBot: number, f: string) => area(`M${x0},${yTop} H${x1} V${yBot} H${x0} Z`, f, { width: 0 });
  b += layer(300, bot, '#fff') + layer(262, 300, fill(id, 'sand')) + layer(236, 262, fill(id, 'dots')) + layer(216, 236, GREY) + layer(70, 216, fill(id, 'water'));
  for (const [x, y, r] of [[182, 318, 7], [200, 312, 9], [222, 320, 8], [240, 310, 7], [190, 304, 5], [232, 302, 5]]) b += circle(x, y, r, { fill: MID, width: 1 });
  for (const [x, y] of [[180, 74], [194, 77], [210, 73], [226, 78], [240, 74]]) b += path(`M${x},${y} l6,-3 l4,4 l-6,2 Z`, { width: 0.9, fill: INK });
  for (const y of [216, 236, 262, 300]) b += path(`M${x0},${y} H${x1}`, { width: 0.8 });
  // Cylinder: walls, spout, base, scale marks.
  b += path(`M${x0},40 V${bot} H${x1} V40 M${x0},40 l-8,-6 M${x1},40 l6,-4`, { width: 1.8 });
  b += area(`M${x0 - 30},${bot} H${x1 + 30} V${bot + 12} H${x0 - 30} Z`, GREY);
  for (let y = 60; y < bot; y += 20) b += path(`M${x0},${y} h12`, { width: 0.8 });
  const anchors: Record<string, Anchor> = {
    humus: { x: 214, y: 75, side: 'r' }, water: { x: 210, y: 150, side: 'r' }, clay: { x: 210, y: 226, side: 'r' }, silt: { x: 210, y: 249, side: 'r' },
    sand: { x: 210, y: 281, side: 'r' }, gravel: { x: 210, y: 315, side: 'r' }, 'measuring-cylinder': { x: x0, y: 120, side: 'l' },
  };
  return { w: 420, h: 350, body: b, anchors };
};

/** Capillarity: three soils in glass tubes standing in water; the water rises highest in the last. */
export const soilCapillarity: Drawer = ({ id, items }): Drawn => {
  const names = items.length >= 2 ? items.slice(0, 4) : ['sand', 'loam', 'clay'];
  const k = names.length;
  const W = 120 + k * 90, base = 300;
  let b = '';
  // Trough of water.
  b += area(`M40,${base - 30} H${W - 40} V${base} H40 Z`, fill(id, 'water')) + path(`M40,${base - 48} V${base} H${W - 40} V${base - 48}`, { width: 1.8 });
  b += path(`M30,40 H${W - 30}`, { width: 3 }) + words(W / 2, 32, 'clamp stand rod', { size: 10, italic: true });
  const anchors: Record<string, Anchor> = {};
  names.forEach((name, i) => {
    const cx = 100 + i * 90, rise = 60 + (i * 140) / Math.max(1, k - 1);
    b += area(`M${cx - 14},50 H${cx + 14} V${base - 14} H${cx - 14} Z`, fill(id, i === 0 ? 'sand' : i === k - 1 ? 'dots' : 'cross'), { width: 0 });
    // Wet soil (grey) up to the height the water has risen.
    b += area(`M${cx - 14},${base - 14 - rise} H${cx + 14} V${base - 14} H${cx - 14} Z`, GREY, { width: 0 }) + path(`M${cx - 14},${base - 14 - rise} H${cx + 14}`, { width: 1.4, dash: '4 2' });
    b += path(`M${cx - 15},40 V${base - 10} M${cx + 15},40 V${base - 10}`, { width: 1.6 }) + area(`M${cx - 14},${base - 14} H${cx + 14} V${base - 6} H${cx - 14} Z`, '#fff', { width: 1 });
    b += words(cx, base + 18, name, { size: 12, bold: true });
    if (i === k - 1) Object.assign(anchors, { 'capillary-rise': { x: cx + 15, y: base - 14 - rise, side: 'r' }, 'glass-tube': { x: cx + 15, y: 70, side: 'r' } });
    if (i === 0) Object.assign(anchors, { soil: { x: cx - 15, y: 90, side: 'l' }, 'cotton-wool': { x: cx - 15, y: base - 10, side: 'l' } });
  });
  anchors.water = { x: W - 40, y: base - 16, side: 'r' };
  return { w: W, h: 330, body: b, anchors, inline: [] };
};

// ── Structures and equipment ────────────────────────────────────────────

/** A raised traditional maize store (crib) with rat guards. */
export const maizeCrib: Drawer = ({ id }): Drawn => {
  const G = 300;
  let b = ground(id, 10, 430, G, 18);
  // Four legs (two seen) with rat guards (metal cones).
  for (const x of [130, 310]) {
    b += bar(x, 210, x, G, 12, GREY);
    b += area(`M${x - 26},258 L${x},240 L${x + 26},258 Z`, '#fff', { width: 1.5 });
  }
  // Floor platform.
  b += rect(100, 200, 240, 12, MID, 1.4);
  // Slatted walls with gaps for air; cobs inside.
  b += rect(112, 112, 216, 88, '#fff', 1.4);
  for (let x = 120; x < 328; x += 16) for (const y of [118, 140, 162, 182]) b += ellipse(x + 4, y, 7, 4, { fill: GREY, width: 0.8, rot: (x * 7) % 40 - 20 });
  for (let x = 112; x <= 328; x += 18) b += path(`M${x},112 V200`, { width: 3.2 });
  // Thatched roof with a wide overhang.
  b += area('M82,118 L220,40 L358,118 Z', fill(id, 'vlines'), { width: 1.6 });
  for (let x = 96; x < 350; x += 14) b += path(`M${x},118 l-4,8`, { width: 0.9 });
  const anchors: Record<string, Anchor> = {
    roof: { x: 300, y: 84, side: 'r' }, 'slatted-wall': { x: 328, y: 150, side: 'r' }, cobs: { x: 160, y: 140, side: 'l' }, floor: { x: 104, y: 206, side: 'l' },
    'rat-guard': { x: 336, y: 254, side: 'r' }, leg: { x: 130, y: 285, side: 'l' },
  };
  return { w: 440, h: 330, body: b, anchors };
};

/** A knapsack (lever-operated) sprayer. */
export const knapsackSprayer: Drawer = ({ id }): Drawn => {
  let b = '';
  // Tank, filler lid with strainer, shoulder straps behind.
  b += path('M70,70 C40,110 40,220 66,262 M84,60 C56,110 56,210 80,256', { width: 4, color: MID });
  b += area('M80,60 Q80,40 110,40 H180 Q206,40 206,64 V256 Q206,280 180,280 H106 Q80,280 80,256 Z', GREY, { width: 1.8 });
  b += rect(122, 26, 46, 14, '#fff', 1.5) + rect(128, 18, 34, 8, MID, 1.2);
  b += path('M100,250 H190', { width: 0.8, dash: '4 3' }) + words(143, 244, 'spray liquid', { size: 9, italic: true });
  // Pump chamber on the side and the lever that works it.
  b += rect(206, 150, 20, 110, '#fff', 1.5) + path('M216,150 V128', { width: 3 });
  b += bar(216, 128, 292, 74, 7) + circle(216, 270, 5, { fill: INK, width: 0 }) + ellipse(296, 70, 10, 6, { fill: '#fff', width: 1.4, rot: -36 });
  // Hose to the cut-off (trigger) valve, lance and nozzle.
  b += path('M206,250 C260,300 300,290 316,250', { width: 6 }) + path('M206,250 C260,300 300,290 316,250', { width: 3.5, color: '#fff' });
  b += rect(310, 232, 22, 24, '#fff', 1.4) + path('M322,256 q-4,12 6,14', { width: 1.6 });
  b += bar(332, 244, 444, 196, 5);
  b += area('M444,192 L456,184 L462,198 L450,204 Z', INK);
  b += path('M462,192 l18,-8 M462,198 l20,0 M462,204 l18,8', { width: 0.9, dash: '2 2' });
  const anchors: Record<string, Anchor> = {
    tank: { x: 150, y: 170, side: 'l' }, lid: { x: 145, y: 22, side: 't' }, strap: { x: 48, y: 160, side: 'l' }, pump: { x: 216, y: 236, side: 'b' },
    lever: { x: 270, y: 88, side: 't' }, hose: { x: 290, y: 284, side: 'b' }, 'cut-off-valve': { x: 332, y: 240, side: 't' },
    lance: { x: 390, y: 220, side: 't' }, nozzle: { x: 456, y: 196, side: 'r' },
  };
  return { w: 490, h: 310, body: b, anchors };
};

/** A top-bar beehive seen from the end (cross-section), with one comb. */
export const topBarHive: Drawer = ({ id }): Drawn => {
  let b = ground(id, 10, 390, 300, 16);
  // Stand: two posts with a grease/water guard against ants.
  for (const x of [120, 280]) b += bar(x, 236, x, 300, 10, GREY) + rect(x - 14, 262, 28, 8, '#fff', 1.2);
  // Hive body: sloping sides, entrance hole low on one side.
  b += area('M70,90 H330 L280,236 H120 Z', '#fff', { width: 1.8 });
  b += ellipse(302, 196, 6, 9, { fill: INK, width: 0 });
  // Top bars across the top, comb hanging from one.
  b += rect(70, 80, 260, 12, MID, 1.4);
  for (let x = 90; x < 330; x += 30) b += path(`M${x},80 v12`, { width: 0.9 });
  b += area('M90,92 H310 L270,214 Q200,236 130,214 Z', fill(id, 'cross'), { width: 1.2 });
  // Roof.
  b += area('M50,82 L200,24 L350,82 Z', fill(id, 'hatch'), { width: 1.6 });
  // Bees at the entrance.
  for (const [x, y] of [[318, 186], [330, 200], [322, 210]]) b += ellipse(x, y, 4, 2.5, { fill: INK, width: 0 }) + path(`M${x - 2},${y - 3} l-3,-4 M${x + 1},${y - 3} l3,-4`, { width: 0.7 });
  const anchors: Record<string, Anchor> = {
    roof: { x: 120, y: 54, side: 'l' }, 'top-bar': { x: 330, y: 86, side: 'r' }, comb: { x: 160, y: 160, side: 'l' },
    'hive-body': { x: 305, y: 140, side: 'r' }, entrance: { x: 302, y: 196, side: 'r' }, stand: { x: 120, y: 285, side: 'l' }, 'ant-guard': { x: 294, y: 266, side: 'r' },
  };
  return { w: 400, h: 320, body: b, anchors };
};

/** A fish pond in cross-section: inlet with screen, dykes, sloping bottom, outlet (monk). */
export const fishPond: Drawer = ({ id }): Drawn => {
  let b = '';
  // Ground and the dug pond with dykes (embankments) on both sides; bottom slopes to the outlet.
  const earth = 'M0,120 H40 L80,90 H110 L150,230 L370,262 L410,90 H440 L480,120 H520 V330 H0 Z';
  b += area(earth, fill(id, 'dots'), { width: 1.6 });
  b += area('M108,104 L150,230 L370,262 L404,104 Z', fill(id, 'water'), { width: 0 }) + path('M108,104 H404', { width: 1.2 });
  // Fish.
  for (const [x, y] of [[200, 170], [280, 200], [240, 140], [320, 160]]) b += ellipse(x, y, 16, 7, { fill: '#fff', width: 1.2 }) + path(`M${x + 15},${y} l9,-6 v12 Z`, { width: 1.1, fill: '#fff' }) + circle(x - 9, y - 1, 1.2, { fill: INK, width: 0 });
  // Inlet pipe through the left dyke with a screen.
  b += bar(30, 78, 112, 96, 9) + path('M112,86 v20', { width: 3 }) + path('M108,84 v24 M112,84 v24 M116,84 v24', { width: 0.8 });
  b += arrow(id, 118, 100, 136, 116);
  // Outlet: monk (standpipe) at the deepest point and the drain through the right dyke.
  b += rect(352, 110, 18, 150, '#fff', 1.5) + bar(370, 252, 500, 236, 9);
  b += arrow(id, 470, 240, 508, 236);
  const anchors: Record<string, Anchor> = {
    inlet: { x: 60, y: 84, side: 't' }, screen: { x: 112, y: 92, side: 't' }, dyke: { x: 440, y: 100, side: 'r' }, water: { x: 160, y: 120, side: 'l' },
    fish: { x: 216, y: 170, side: 'b' }, 'pond-bottom': { x: 260, y: 247, side: 'b' }, monk: { x: 361, y: 140, side: 'r' }, outlet: { x: 470, y: 242, side: 'b' },
  };
  return { w: 520, h: 330, body: b, anchors };
};

// @/components/ai/figures/render/scenes/homeec.ts — Food and Nutrition (and
// the cookery side of Hospitality): table covers, heat transfer in cooking,
// the wheat grain, the hen's egg, kitchen layouts, the refrigerator, the
// pressure cooker and the food pyramid. Clean black-line textbook drawings
// with the parts a question names.
import { INK, n } from '../svg';
import { GREY, area, arrow, fill, path, words, type Anchor, type Drawer, type Drawn } from './kit';
import { circle, ellipse, roundRect, smooth, type Pt } from './biokit';

/** Puts a drawing made upright at the origin at (x, y), turned by `deg`. */
const place = (s: string, x: number, y: number, deg = 0) => `<g transform="translate(${n(x)},${n(y)})${deg ? ` rotate(${deg})` : ''}">${s}</g>`;

// ── Cutlery, drawn upright from the top of the head (y = 0) down to the handle end (y = len) ──
const handle = (y0: number, len: number, w = 9) => roundRect(-w / 2, y0, w, len - y0, w / 2, { fill: '#fff', width: 1.2 });
function fork(len = 140, fish = false) {
  const head = fish ? 40 : 36, w = fish ? 20 : 16;
  let s = area(`M${-w / 2},0 L${-w / 2},${head - 10} Q${-w / 2},${head} -3,${head + 6} L-3,${head + 14} L3,${head + 14} L3,${head + 6} Q${w / 2},${head} ${w / 2},${head - 10} L${w / 2},0 Z`, '#fff');
  const tines = fish ? 3 : 4;
  for (let i = 1; i < tines; i++) { const x = -w / 2 + (w * i) / tines; s += path(`M${n(x)},0 L${n(x)},${head - 14}`, { width: 1 }); }
  if (fish) s += path(`M${-w / 2},${head - 22} L${-w / 2 + 3},${head - 18}`, { width: 1 });
  return s + handle(head + 14, len);
}
function knife(len = 150, fish = false) {
  // Cutting edge on the LEFT (towards the plate when laid on the right of the cover).
  const blade = fish ? 62 : 70;
  const s = fish
    ? area(`M2,0 Q-11,8 -10,24 L-6,30 L-10,34 L-8,${blade} L5,${blade} L5,6 Z`, '#fff')
    : area(`M5,0 Q-8,10 -7,${blade} L5,${blade} Z`, '#fff');
  return s + path(`M-2,${blade} L4,${blade}`, { width: 2 }) + handle(blade + 2, len, 10);
}
function spoon(len = 140, bowl = 13, deep = 26) {
  return ellipse(0, deep / 2 + 1, bowl / 2 + 2, deep / 2, { fill: '#fff', width: 1.3 }) + path(`M0,${deep + 1} L0,${deep + 8}`, { width: 3 }) + handle(deep + 8, len, 7);
}

// ── Table cover (a place setting), seen from above ──
const COVER_PARTS: Record<string, string[]> = {
  lunch: ['main-fork', 'main-knife', 'soup-spoon', 'dessert-spoon', 'dessert-fork', 'side-plate', 'side-knife', 'water-glass', 'napkin', 'cruet'],
  breakfast: ['main-fork', 'main-knife', 'cereal-spoon', 'cup-saucer', 'teaspoon', 'side-plate', 'side-knife', 'napkin', 'cruet'],
  'a-la-carte': ['fish-fork', 'fish-knife', 'side-plate', 'side-knife', 'napkin', 'wine-glass', 'cruet'],
};
export const tableCover: Drawer = ({ variant }): Drawn => {
  const v = COVER_PARTS[variant] ? variant : 'lunch';
  let b = '';
  const a: Record<string, Anchor> = {};
  // Edge of the table, nearest the guest.
  b += path('M20,330 L520,330', { width: 1.6 }) + words(270, 348, 'edge of the table (guest sits here)', { size: 10, italic: true });
  // Napkin folded in the centre of the cover (where the plate will go).
  b += area('M232,214 L308,214 L308,290 L232,290 Z', '#fff') + path('M232,214 L308,290', { width: 0.9 }) + path('M232,214 L308,214 L308,290', { width: 1.6 });
  a.napkin = { x: 280, y: 262, side: 'b' };
  // Side plate (left) with the side knife across its right side.
  b += circle(110, 220, 40, { fill: '#fff', width: 1.4 }) + circle(110, 220, 30, { width: 0.8 });
  b += place(knife(78), 128, 186);
  a['side-plate'] = { x: 82, y: 210, side: 'l' }; a['side-knife'] = { x: 129, y: 240, side: 'l' };
  // Cruet (salt and pepper) at the top of the cover.
  b += circle(262, 64, 8, { fill: '#fff' }) + circle(284, 64, 8, { fill: GREY });
  a.cruet = { x: 273, y: 58, side: 't' };
  if (v === 'lunch') {
    b += place(fork(140), 200, 176); a['main-fork'] = { x: 200, y: 200, side: 'l' };
    b += place(knife(150), 342, 170); a['main-knife'] = { x: 342, y: 210, side: 'r' };
    b += place(spoon(146, 15, 30), 380, 168); a['soup-spoon'] = { x: 380, y: 184, side: 'r' };
    // Dessert cutlery above the cover: spoon handle to the right, fork handle to the left.
    b += place(spoon(130, 12, 24), 206, 112, -90); a['dessert-spoon'] = { x: 196, y: 112, side: 'l' };
    b += place(fork(126), 336, 140, 90); a['dessert-fork'] = { x: 330, y: 140, side: 'r' };
    b += circle(374, 128, 16, { fill: '#fff', width: 1.4 }) + circle(374, 128, 11, { width: 0.7 });
    a['water-glass'] = { x: 386, y: 120, side: 'r' };
  } else if (v === 'breakfast') {
    b += place(fork(136), 200, 180); a['main-fork'] = { x: 200, y: 204, side: 'l' };
    b += place(knife(146), 342, 174); a['main-knife'] = { x: 342, y: 214, side: 'r' };
    b += place(spoon(132, 13, 26), 376, 184); a['cereal-spoon'] = { x: 376, y: 196, side: 'r' };
    // Cup on its saucer, handle to the right, teaspoon on the saucer.
    b += circle(430, 130, 30, { fill: '#fff', width: 1.3 }) + circle(430, 130, 18, { fill: '#fff', width: 1.4 }) + path('M448,124 Q460,130 448,138', { width: 2.6 });
    b += place(spoon(56, 8, 14), 446, 146, -45);
    a['cup-saucer'] = { x: 450, y: 108, side: 'r' }; a.teaspoon = { x: 476, y: 176, side: 'r' };
  } else {
    b += place(fork(140, true), 206, 176); a['fish-fork'] = { x: 206, y: 196, side: 'l' };
    b += place(knife(148, true), 338, 172); a['fish-knife'] = { x: 336, y: 196, side: 'r' };
    b += circle(368, 132, 13, { fill: '#fff', width: 1.4 }) + circle(368, 132, 4, { width: 0.8 });
    a['wine-glass'] = { x: 380, y: 126, side: 'r' };
  }
  return { w: 540, h: 360, body: b, anchors: Object.fromEntries(Object.entries(a).filter(([k]) => COVER_PARTS[v].includes(k))) };
};
export const COVER_VARIANTS = Object.keys(COVER_PARTS);

// ── Heat transfer in cooking: conduction, convection and radiation ──
export const heatTransfer: Drawer = ({ id }): Drawn => {
  let b = '';
  // Saucepan of water on a gas flame.
  b += area('M60,140 L60,250 Q60,262 72,262 L208,262 Q220,262 220,250 L220,140', '#fff', { width: 2.2 });
  b += area('M64,160 L216,160 L216,250 Q216,258 208,258 L72,258 Q64,258 64,250 Z', fill(id, 'water'), { stroke: false });
  b += path('M64,160 L216,160', { width: 0.8 });
  b += area('M54,134 L226,134 L226,140 L54,140 Z', '#fff') + area('M120,118 Q140,108 160,118 L160,124 L120,124 Z', '#fff') + path('M110,124 L170,124 L170,134 L110,134 Z', { width: 1.2 }); // lid and knob
  // Metal handle, then a wooden grip (a poor conductor).
  b += area('M220,170 L262,170 L262,178 L220,178 Z', GREY) + roundRect(262, 166, 66, 16, 7, { fill: '#fff', width: 1.3 });
  for (const x of [276, 290, 304]) b += path(`M${x},168 L${x},180`, { width: 0.5 });
  // Flame and burner.
  b += path('M80,300 L200,300', { width: 3 });
  for (const x of [96, 120, 144, 168, 188]) b += path(`M${x},298 Q${x - 7},284 ${x},268 Q${x + 7},284 ${x},298`, { width: 1.2 });
  // Convection currents: water rises in the middle (heated from below) and sinks at the sides.
  b += arrow(id, 140, 248, 140, 172) + arrow(id, 136, 170, 84, 190, { bend: 0.25 }) + arrow(id, 80, 196, 96, 244, { bend: 0.15 }) + arrow(id, 144, 170, 196, 190, { bend: -0.25 }) + arrow(id, 200, 196, 184, 244, { bend: -0.15 });
  // Conduction along the metal: base to the handle.
  b += arrow(id, 224, 160, 258, 160, { width: 1.2 });
  b += words(140, 316, 'saucepan on a gas flame', { size: 10, italic: true });
  // Grill: a red-hot element radiating down onto bread under it.
  b += area('M380,90 L540,90 L540,104 L380,104 Z', GREY, { width: 1.4 });
  b += path('M392,110 Q398,116 404,110 Q410,104 416,110 Q422,116 428,110 Q434,104 440,110 Q446,116 452,110 Q458,104 464,110 Q470,116 476,110 Q482,104 488,110 Q494,116 500,110 Q506,104 512,110 Q518,116 524,110 Q530,104 536,110', { width: 2.4 });
  for (const x of [410, 450, 490, 528]) b += path(`M${x},122 q5,6 0,12 q-5,6 0,12 q5,6 0,12 q-5,6 0,12`, { width: 1.1, arrow: `${id}-arr` });
  b += roundRect(400, 196, 120, 20, 6, { fill: '#fff', width: 1.4 }) + path('M390,222 L530,222 L530,232 L390,232 Z', { width: 1.4 });
  b += words(460, 252, 'bread under a grill', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = {
    saucepan: { x: 60, y: 200, side: 'l' }, lid: { x: 70, y: 137, side: 'l' }, water: { x: 74, y: 230, side: 'l' }, flame: { x: 96, y: 288, side: 'l' },
    convection: { x: 104, y: 182, side: 't' }, conduction: { x: 244, y: 160, side: 't' }, handle: { x: 316, y: 174, side: 'b' },
    grill: { x: 530, y: 97, side: 'r' }, radiation: { x: 530, y: 152, side: 'r' }, bread: { x: 516, y: 206, side: 'r' },
  };
  return { w: 560, h: 330, body: b, anchors };
};

// ── Longitudinal section of a wheat grain ──
export const wheatGrain: Drawer = ({ id }): Drawn => {
  const out: Pt[] = [[150, 40], [190, 70], [206, 150], [200, 250], [174, 318], [150, 334], [126, 318], [100, 250], [94, 150], [110, 70]];
  const inner = out.map(([x, y]) => [150 + (x - 150) * 0.9, 187 + (y - 187) * 0.93] as Pt);
  const alu = out.map(([x, y]) => [150 + (x - 150) * 0.82, 187 + (y - 187) * 0.87] as Pt);
  let b = area(smooth(out, true), '#fff', { width: 1.8 });
  b += area(smooth(inner, true), '#fff', { width: 1 });
  b += area(smooth(alu, true), fill(id, 'dots'), { width: 0.9 });
  // Germ (embryo) at the base, to one side.
  b += area('M150,300 Q176,296 178,318 Q166,332 150,332 Q134,324 136,310 Q138,300 150,300 Z', GREY, { width: 1.3 });
  b += path('M144,304 Q156,312 164,326', { width: 1 });
  // Beard (brush) of fine hairs at the top.
  for (const dx of [-12, -6, 0, 6, 12]) b += path(`M${150 + dx},${44 - Math.abs(dx) / 3} L${150 + dx * 1.6},${20}`, { width: 0.9 });
  const anchors: Drawn['anchors'] = {
    beard: { x: 160, y: 24, side: 'r' }, bran: { x: 203, y: 120, side: 'r' }, 'aleurone-layer': { x: 192, y: 200, side: 'r' },
    endosperm: { x: 140, y: 170, side: 'l' }, germ: { x: 160, y: 318, side: 'r' },
  };
  return { w: 300, h: 350, body: b, anchors };
};

// ── Structure of a hen's egg (section along its length) ──
export const henEgg: Drawer = ({ id }): Drawn => {
  // Broad end on the right, narrow end on the left: x = a·cos t, y = b·sin t·(1 + 0.16·cos t).
  const egg = (k: number) => smooth(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * Math.PI; return [212 + 150 * k * Math.cos(t), 160 + 84 * k * Math.sin(t) * (1 + 0.16 * Math.cos(t))] as Pt; }), true);
  let b = area(egg(1), GREY, { width: 1.8 }) + area(egg(0.965), '#fff', { width: 1 }) + path(egg(0.945), { width: 0.8, dash: '3 2' });
  // Air space at the broad end, between the two shell membranes.
  b += `<clipPath id="${id}-egg"><path d="${egg(0.945)}"/></clipPath>`;
  b += `<path d="M334,96 Q316,160 334,224 L380,224 L380,96 Z" fill="#fff" stroke="${INK}" stroke-width="1.2" clip-path="url(#${id}-egg)"/>`;
  // Thick white (inner) and thin white (outer).
  b += area(smooth([[110, 160], [150, 112], [220, 100], [290, 120], [312, 160], [290, 200], [220, 220], [150, 208]], true), fill(id, 'dots'), { width: 1 });
  // Chalazae: twisted cords holding the yolk in the middle.
  b += path('M110,160 q8,-5 14,0 q6,5 12,0 q6,-5 12,0 q6,5 12,0', { width: 1.2 }) + path('M264,160 q8,-5 14,0 q6,5 12,0 q6,-5 12,0 q6,5 12,0', { width: 1.2 });
  // Yolk with its membrane and the germinal disc on top.
  b += circle(212, 160, 52, { fill: '#fff', width: 1.6 }) + circle(212, 160, 48, { width: 0.6 }) + circle(212, 160, 47, { fill: GREY, width: 0 });
  b += ellipse(212, 116, 9, 3.5, { fill: '#fff', width: 1 });
  const anchors: Drawn['anchors'] = {
    shell: { x: 200, y: 79, side: 't' }, 'shell-membrane': { x: 120, y: 216, side: 'l' }, 'air-space': { x: 346, y: 160, side: 'r' },
    'thin-white': { x: 90, y: 140, side: 'l' }, 'thick-white': { x: 258, y: 204, side: 'b' }, yolk: { x: 226, y: 172, side: 'r' },
    'yolk-membrane': { x: 254, y: 140, side: 'r' }, chalaza: { x: 122, y: 160, side: 'l' }, 'germinal-disc': { x: 212, y: 115, side: 't' },
  };
  return { w: 420, h: 320, body: b, anchors };
};

// ── Kitchen layouts (plan view) with the work triangle ──
type Unit = { x: number; y: number; w: number; h: number };
const sink = ({ x, y, w, h }: Unit) => area(`M${x},${y} h${w} v${h} h${-w} Z`, '#fff', { width: 1.3 }) + roundRect(x + 6, y + 6, w - 12, h - 12, 8, { width: 1.1 }) + circle(x + w / 2, y + h / 2, 2.5, { fill: INK, width: 0 });
const cooker = ({ x, y, w, h }: Unit) => area(`M${x},${y} h${w} v${h} h${-w} Z`, '#fff', { width: 1.3 }) + [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].map(([u, v]) => circle(x + w * u, y + h * v, Math.min(w, h) * 0.16, { width: 1.1 }) + circle(x + w * u, y + h * v, Math.min(w, h) * 0.07, { width: 0.8 })).join('');
const fridge = ({ x, y, w, h }: Unit) => area(`M${x},${y} h${w} v${h} h${-w} Z`, GREY, { width: 1.4 }) + path(`M${x + 4},${y + 4} L${x + w - 4},${y + h - 4} M${x + w - 4},${y + 4} L${x + 4},${y + h - 4}`, { width: 0.6 });
const LAYOUTS = ['l-shape', 'u-shape', 'galley', 'single-line', 'island'];
export const kitchenLayout: Drawer = ({ variant }): Drawn => {
  const v = LAYOUTS.includes(variant) ? variant : 'l-shape';
  const X0 = 40, Y0 = 30, X1 = 420, Y1 = 300, D = 46;
  let b = area(`M${X0 - 6},${Y0 - 6} H${X1 + 6} V${Y1 + 6} H${X0 - 6} Z M${X0},${Y0} V${Y1} H${X1} V${Y0} Z`, INK, { stroke: false });
  const runs: Unit[] = [];
  const top = { x: X0, y: Y0, w: X1 - X0, h: D }, left = { x: X0, y: Y0 + D, w: D, h: Y1 - Y0 - D }, right = { x: X1 - D, y: Y0 + D, w: D, h: Y1 - Y0 - D }, bottom = { x: X0, y: Y1 - D, w: X1 - X0 - 90, h: D };
  let S: Unit, C: Unit, F: Unit, door: 'bottom' | 'left' = 'bottom', doorX = X1 - 16;
  const island: Unit = { x: 190, y: 160, w: 120, h: 60 };
  if (v === 'single-line') { runs.push(top); F = { x: X0 + 4, y: Y0 + 4, w: 54, h: 42 }; S = { x: 200, y: Y0 + 4, w: 70, h: 38 }; C = { x: 330, y: Y0 + 4, w: 50, h: 38 }; }
  else if (v === 'galley') { runs.push(top, bottom); door = 'left'; F = { x: X1 - 60, y: Y0 + 4, w: 54, h: 42 }; S = { x: 170, y: Y0 + 4, w: 70, h: 38 }; C = { x: 200, y: Y1 - D + 4, w: 50, h: 38 }; }
  else if (v === 'u-shape') { runs.push(top, left, right); doorX = 262; S = { x: 195, y: Y0 + 4, w: 70, h: 38 }; C = { x: X0 + 4, y: 170, w: 38, h: 50 }; F = { x: X1 - D + 2, y: 200, w: 42, h: 54 }; }
  else if (v === 'island') { runs.push(top, left); S = { x: 210, y: Y0 + 4, w: 70, h: 38 }; F = { x: X0 + 2, y: 210, w: 42, h: 54 }; C = { x: 225, y: 165, w: 50, h: 50 }; }
  else { runs.push(top, left); S = { x: 200, y: Y0 + 4, w: 70, h: 38 }; C = { x: X0 + 4, y: 170, w: 38, h: 50 }; F = { x: X1 - 60, y: Y0 + 4, w: 54, h: 42 }; }
  for (const r of runs) b += area(`M${r.x},${r.y} h${r.w} v${r.h} h${-r.w} Z`, '#fff', { width: 1.2 }) + path(`M${r.x},${r.y} h${r.w} v${r.h} h${-r.w} Z`, { width: 0.4 });
  if (v === 'island') b += area(`M${island.x},${island.y} h${island.w} v${island.h} h${-island.w} Z`, '#fff', { width: 1.4 });
  b += sink(S) + cooker(C) + fridge(F);
  // Window over the sink (top wall) and the door with its swing.
  b += area(`M${S.x - 10},${Y0 - 6} h${S.w + 20} v6 h${-(S.w + 20)} Z`, '#fff', { width: 1 }) + path(`M${S.x - 10},${Y0 - 3} h${S.w + 20}`, { width: 0.8 });
  let doorA: Anchor;
  if (door === 'bottom') { b += area(`M${doorX - 64},${Y1} h64 v6 h-64 Z`, '#fff', { stroke: false }) + path(`M${doorX},${Y1} L${doorX},${Y1 - 64} M${doorX},${Y1 - 64} A64,64 0 0,0 ${doorX - 64},${Y1}`, { width: 1, dash: '4 2' }); doorA = { x: doorX - 24, y: Y1 - 30, side: 'r' }; }
  else { b += area(`M${X0 - 6},${130} h6 v64 h-6 Z`, '#fff', { stroke: false }) + path(`M${X0},130 L${X0 + 64},130 M${X0 + 64},130 A64,64 0 0,1 ${X0},194`, { width: 1, dash: '4 2' }); doorA = { x: X0 + 30, y: 160, side: 'l' }; }
  // Work triangle joining the centres of the sink, cooker and fridge.
  const c = (u: Unit): Pt => [u.x + u.w / 2, u.y + u.h / 2];
  const [s, k, f] = [c(S), c(C), c(F)];
  b += path(`M${n(s[0])},${n(s[1])} L${n(k[0])},${n(k[1])} L${n(f[0])},${n(f[1])} Z`, { width: 1.6, dash: '7 4' });
  const mid = (p: Pt, q: Pt): Anchor => ({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 });
  const anchors: Drawn['anchors'] = {
    sink: { x: s[0], y: s[1] - 8, side: 'r' }, cooker: { x: k[0], y: k[1], side: v === 'single-line' ? 'r' : 'l' }, fridge: { x: f[0], y: f[1], side: f[0] > 230 ? 'r' : 'l' },
    worktop: { x: v === 'galley' ? 110 : 120, y: Y0 + 22, side: 'l' }, 'work-triangle': { ...mid(s, k), side: v === 'single-line' ? 'b' : 'l' }, door: doorA, window: { x: S.x + S.w + 8, y: Y0 - 3, side: 'r' },
  };
  if (v === 'island') anchors['island-unit'] = { x: island.x + island.w - 8, y: island.y + island.h - 8, side: 'r' };
  return { w: 460, h: 330, body: b, anchors };
};
export const KITCHEN_VARIANTS = LAYOUTS;

// ── The refrigerator: where foods are stored (front view, door open) ──
export const refrigerator: Drawer = (): Drawn => {
  let b = area('M60,30 L240,30 L240,370 L60,370 Z', '#fff', { width: 2 }) + area('M70,40 L230,40 L230,360 L70,360 Z', '#fff', { width: 1 });
  // Freezer compartment and drip (chiller) tray.
  b += area('M70,40 L230,40 L230,110 L70,110 Z', GREY, { width: 1.3 }) + path('M80,50 L220,50 L220,100 L80,100 Z', { width: 0.8 });
  for (const x of [100, 130]) b += roundRect(x, 70, 22, 16, 2, { fill: '#fff', width: 0.8 });   // ice trays
  b += path('M70,122 L230,122 L226,128 L74,128 Z', { width: 1.2, fill: '#fff' });
  // Shelves: cooked foods and dairy on top, raw meat and fish (covered) at the bottom, above the crisper.
  for (const y of [190, 250]) b += path(`M70,${y} L230,${y}`, { width: 2.2 });
  b += roundRect(84, 168, 40, 20, 3, { fill: '#fff', width: 1 }) + roundRect(136, 160, 30, 28, 3, { fill: '#fff', width: 1 });      // dishes
  b += roundRect(90, 228, 60, 20, 4, { fill: GREY, width: 1 }) + path('M90,228 Q120,218 150,228', { width: 0.8 });                // covered meat
  // Crisper drawers for vegetables and fruit.
  b += roundRect(76, 262, 148, 46, 4, { fill: '#fff', width: 1.3 }) + roundRect(76, 312, 148, 44, 4, { fill: '#fff', width: 1.3 });
  for (const y of [284, 334]) b += path(`M134,${y} L166,${y}`, { width: 3 });
  // Thermostat dial on the side wall.
  b += circle(212, 166, 9, { fill: '#fff', width: 1.2 }) + path('M212,166 L212,159', { width: 1.4 });
  // Open door on the right with its racks and the rubber seal.
  b += area('M240,30 L330,10 L330,390 L240,370 Z', '#fff', { width: 1.8 }) + path('M246,38 L324,22 L324,378 L246,362 Z', { width: 0.8, dash: '3 2' });
  for (const [y0, y1] of [[100, 84], [200, 190], [300, 296]]) b += area(`M250,${y0} L320,${y1} L320,${y1 + 22} L250,${y0 + 18} Z`, '#fff', { width: 1.2 });
  for (const x of [262, 280, 298]) b += ellipse(x, 86 - (x - 250) / 5, 5, 7, { fill: '#fff', width: 0.8 });                                  // eggs
  for (const x of [266, 290]) b += roundRect(x - 7, 254 - (x - 250) / 5, 14, 40, 3, { fill: '#fff', width: 1 });                              // bottles
  const anchors: Drawn['anchors'] = {
    freezer: { x: 72, y: 60, side: 'l' }, 'drip-tray': { x: 72, y: 125, side: 'l' }, thermostat: { x: 212, y: 166, side: 'b' },
    'upper-shelf': { x: 72, y: 178, side: 'l' }, 'lower-shelf': { x: 72, y: 238, side: 'l' }, crisper: { x: 78, y: 300, side: 'l' },
    'egg-rack': { x: 318, y: 82, side: 'r' }, 'door-rack': { x: 318, y: 276, side: 'r' }, 'door-seal': { x: 324, y: 340, side: 'r' },
  };
  return { w: 360, h: 400, body: b, anchors };
};

// ── Pressure cooker (section) ──
export const pressureCooker: Drawer = ({ id }): Drawn => {
  let b = '';
  // Body: thick base, walls, cut away to show the inside.
  b += area('M90,140 L90,300 Q90,318 108,318 L292,318 Q310,318 310,300 L310,140 L302,140 L302,300 Q302,308 292,308 L108,308 Q98,308 98,300 L98,140 Z', '#fff', { width: 1.6 });
  b += area('M98,296 L302,296 L302,300 Q302,308 292,308 L108,308 Q98,308 98,300 Z', fill(id, 'hatch'), { width: 0.8 });        // thick base
  b += area('M98,220 L302,220 L302,296 L98,296 Z', fill(id, 'water'), { stroke: false }) + path('M98,220 L302,220', { width: 0.8 });
  // Trivet (separator) with holes, and two containers of food on it.
  b += path('M110,258 L290,258', { width: 3 }) + path('M120,258 L120,292 M280,258 L280,292', { width: 2 });
  for (const x of [140, 170, 200, 230, 260]) b += circle(x, 258, 1.6, { fill: '#fff', width: 0.6 });
  b += roundRect(122, 200, 70, 56, 4, { fill: '#fff', width: 1.2 }) + roundRect(208, 206, 70, 50, 4, { fill: '#fff', width: 1.2 });
  // Lid locked on the rim, with the gasket (sealing ring) in the join.
  b += area('M84,140 Q84,104 200,98 Q316,104 316,140 L306,140 Q306,112 200,108 Q94,112 94,140 Z', '#fff', { width: 1.6 });
  b += area('M82,136 L98,136 L98,146 L82,146 Z', INK, { stroke: false }) + area('M302,136 L318,136 L318,146 L302,146 Z', INK, { stroke: false });
  // Vent pipe with the weight (pressure regulator) and the safety valve.
  b += area('M195,82 L205,82 L205,100 L195,100 Z', '#fff', { width: 1.2 }) + area('M186,60 L214,60 L210,84 L190,84 Z', GREY, { width: 1.4 });
  b += area('M246,92 L258,92 L258,104 L246,104 Z', '#fff', { width: 1.2 }) + ellipse(252, 90, 8, 4, { fill: GREY, width: 1 });
  // Steam escaping from the weight.
  for (const dx of [-8, 0, 8]) b += path(`M${200 + dx},56 q5,-6 0,-12 q-5,-6 0,-12`, { width: 0.9 });
  // Handles: long body handle (left) and lid handle above it.
  b += roundRect(-10, 150, 100, 16, 7, { fill: '#fff', width: 1.3 }) + roundRect(-4, 124, 98, 14, 6, { fill: GREY, width: 1.3 });
  b += roundRect(310, 150, 50, 14, 6, { fill: '#fff', width: 1.3 });
  const anchors: Drawn['anchors'] = {
    'weight-valve': { x: 186, y: 70, side: 'l' }, 'vent-pipe': { x: 205, y: 92, side: 'r' }, 'safety-valve': { x: 258, y: 96, side: 'r' }, lid: { x: 290, y: 118, side: 'r' },
    gasket: { x: 316, y: 141, side: 'r' }, 'lid-handle': { x: 10, y: 131, side: 'l' }, 'body-handle': { x: 10, y: 158, side: 'l' }, body: { x: 310, y: 240, side: 'r' },
    trivet: { x: 290, y: 258, side: 'r' }, water: { x: 110, y: 282, side: 'l' }, base: { x: 200, y: 312, side: 'b' },
  };
  return { w: 380, h: 340, body: place(b, 10, 0), anchors: Object.fromEntries(Object.entries(anchors).map(([k, a]) => [k, { ...a, x: a.x + 10 }])) };
};

// ── Food pyramid: the levels come from "items", bottom (eat most) to top (eat least) ──
const LEVEL_KEYS = ['level-1', 'level-2', 'level-3', 'level-4', 'level-5'];
export const foodPyramid: Drawer = ({ items }): Drawn => {
  const names = (items.length ? items : ['Cereals, roots and tubers', 'Fruits and vegetables', 'Legumes, meat, fish, eggs and milk', 'Fats, oils and sugar']).slice(0, 5);
  const H = 300, W = 480, cx = 250, base = 320, top = base - H, bh = H / names.length;
  let b = '';
  const anchors: Drawn['anchors'] = {};
  const half = (y: number) => (W / 2) * (0.16 + 0.84 * ((y - top) / H));   // flat top, so the top level has room for its words
  names.forEach((name, i) => {
    const y1 = base - i * bh, y0 = y1 - bh;
    b += area(`M${n(cx - half(y1))},${n(y1)} L${n(cx + half(y1))},${n(y1)} L${n(cx + half(y0))},${n(y0)} L${n(cx - half(y0))},${n(y0)} Z`, i % 2 ? GREY : '#fff', { width: 1.5 });
    const room = half(y0 + bh / 2) * 2 - 12;
    const size = Math.max(8, Math.min(12, room / (name.length * 0.56)));
    b += words(cx, y0 + bh / 2 + 4, name, { size, bold: true });
    anchors[LEVEL_KEYS[i]] = { x: cx + half(y0 + bh / 2) - 6, y: y0 + bh / 2, side: 'r' };
  });
  b += words(cx, base + 18, 'eat most (base) → eat least (top)', { size: 10, italic: true });
  return { w: 500, h: 350, body: b, anchors };
};

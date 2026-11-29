// @/components/ai/figures/render/scenes/chemlab2.ts — more Chemistry set-ups
// that ECZ Science (5124) and Chemistry (5070) papers draw, built from the
// glassware kit in chemlab.ts:
//   separating-funnel   two immiscible liquids (or the empty funnel to name)
//   apparatus-set       a row of apparatus to name or choose from (A, B, C, D)
//   rusting             nails in test tubes: air + water, boiled water + oil, dry air, salt water
//   reduction-tube      a gas passed over a heated oxide (hydrogen over copper(II) oxide),
//                       or copper(II) oxide heated with carbon
//   sublimation         separating iodine or ammonium chloride from salt
//   candle-products     testing the products of a burning candle
//   metals-in-acid      a row of test tubes, a metal in dilute acid in each
//                       (the bubbles follow the reactivity series)
//   gas-test-tubes      a gas bubbled through two test solutions in turn
//   water-baths         test tubes standing in water baths at different temperatures
//   crucible-heating    heating magnesium in a crucible
// Parts (and what each one is) are listed in sceneCatalog.ts.
import { INK, n } from '../svg';
import { GREY, MID, fill, path, words, type Anchor, type Drawer, type Drawn } from './kit';
import { circle, ellipse, roundRect } from './biokit';
import { beaker, bubbles, bung, burette, burner, chemDefs, clampStand, condenser, conicalFlask, droppingFunnel, gasJar, pipe, roundFlask, testTube, thermometer, tripod } from './chemlab';
import { acidReaction } from '../../chemMath';

type P = [number, number];
const LIQ = GREY;
const isLetter = (s: string | undefined) => !!s && /^([A-Za-z]{1,2}\d{0,2}|\d{1,2}|[ivx]{1,4})$/.test(s.trim());
/** A label written under a tube by the drawer itself: a bold letter, or words in up to two short lines. */
function under(x: number, y: number, s: string | undefined): string {
  if (!s) return '';
  if (isLetter(s)) return words(x, y + 6, s.trim(), { size: 15, bold: true });
  const w = s.trim().split(/\s+/);
  if (s.length <= 16 || w.length < 2) return words(x, y, s, { size: 10.5 });
  const half = Math.ceil(w.length / 2);
  return words(x, y, w.slice(0, half).join(' '), { size: 10.5 }) + words(x, y + 13, w.slice(half).join(' '), { size: 10.5 });
}

// ───────────────────────────── Separating funnel ─────────────────────────────

/** A separating funnel (pear-shaped) with stopper and tap; the stem ends at (cx, stemEnd). */
function sepFunnel(id: string, cx: number, top: number, stemEnd: number, layers: boolean) {
  const neckTop = top + 8, bodyTop = top + 20, wide = top + 78, bot = top + 150;
  const body = `M${cx - 7},${neckTop} L${cx - 7},${bodyTop} C${cx - 58},${bodyTop + 30} ${cx - 56},${wide + 40} ${cx - 7},${bot} L${cx + 7},${bot} C${cx + 56},${wide + 40} ${cx + 58},${bodyTop + 30} ${cx + 7},${bodyTop} L${cx + 7},${neckTop}`;
  let g = `<clipPath id="${id}-sf"><path d="${body} Z"/></clipPath>`;
  const iface = top + 96;
  if (layers) {
    g += `<g clip-path="url(#${id}-sf)"><rect x="${cx - 60}" y="${top + 48}" width="120" height="${iface - top - 48}" fill="${LIQ}"/><rect x="${cx - 60}" y="${iface}" width="120" height="${bot - iface + 2}" fill="${MID}"/></g>`;
    g += path(`M${cx - 49},${iface} L${cx + 49},${iface}`, { width: 1 });
  }
  g += `<path d="${body}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  g += roundRect(cx - 9, top - 6, 18, 15, 3, { fill: '#555', width: 1 });
  g += pipe([[cx, bot], [cx, stemEnd]], 5) + `<rect x="${cx - 12}" y="${bot + 10}" width="24" height="8" fill="#fff" stroke="${INK}" stroke-width="1.2"/>` + path(`M${cx + 12},${bot + 14} L${cx + 22},${bot + 14}`, { width: 2.4 });
  return { svg: g, upper: [cx + 26, top + 72] as P, lower: [cx + 22, top + 120] as P, tap: [cx + 22, bot + 14] as P, stopper: [cx + 9, top] as P, body: [cx + 44, wide] as P, iface };
}

export const separatingFunnel: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'empty') {
    const f = sepFunnel(id, 110, 40, 260, false);
    return { w: 230, h: 275, body: f.svg, anchors: {
      'separating-funnel': { x: f.body[0], y: f.body[1], side: 'r' }, stopper: { x: f.stopper[0], y: f.stopper[1], side: 'r' }, tap: { x: f.tap[0], y: f.tap[1], side: 'r' },
    } };
  }
  const cx = 170;
  let b = clampStand(50, 400, 30, 150, cx - 50);
  b += ellipse(cx, 150, 52, 6, { fill: 'none', width: 2 });
  const f = sepFunnel(id, cx, 40, 290, true);
  b += f.svg + beaker(cx - 42, 300, 84, 92, 22) + path(`M${cx},${290} L${cx},${370}`, { width: 1, dash: '2 3' });
  return { w: 300, h: 405, body: b, anchors: {
    'separating-funnel': { x: f.body[0], y: f.body[1] - 30, side: 'r' }, stopper: { x: f.stopper[0], y: f.stopper[1], side: 'r' }, tap: { x: f.tap[0], y: f.tap[1], side: 'r' },
    'upper-layer': { x: f.upper[0], y: f.upper[1], side: 'r' }, 'lower-layer': { x: f.lower[0], y: f.lower[1], side: 'r' }, beaker: { x: cx + 42, y: 370, side: 'r' }, 'ring-stand': { x: 50, y: 250, side: 'l' },
  } };
};

// ───────────────────────────── Apparatus to name ─────────────────────────────

/** A flask with a round bulb cut flat at the bottom (radius r) and a neck of half-width nw up to `height` above the base. */
function flatBulb(cx: number, base: number, r: number, nw: number, height: number) {
  const cy = base - r * 0.78, hw = Math.sqrt(r * r - (base - cy) ** 2), ny = cy - Math.sqrt(r * r - nw * nw);
  return `<path d="M${n(cx - nw)},${n(base - height)} L${n(cx - nw)},${n(ny)} A${r},${r} 0 0 0 ${n(cx - hw)},${n(base)} L${n(cx + hw)},${n(base)} A${r},${r} 0 0 0 ${n(cx + nw)},${n(ny)} L${n(cx + nw)},${n(base - height)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
}

/** Each piece of apparatus drawn standing on the line y = base, centred on x = cx (about 90 px wide, up to 220 px tall). Returns the SVG and the top. */
const PIECES: Record<string, (id: string, cx: number, base: number) => { svg: string; top: number }> = {
  beaker: (_, cx, base) => {
    let g = beaker(cx - 34, base - 92, 68, 92, 34);
    for (let k = 1; k <= 3; k++) g += path(`M${cx - 34},${base - k * 22} L${cx - 24},${base - k * 22}`, { width: 0.8 });
    return { svg: g, top: base - 92 };
  },
  'conical-flask': (_, cx, base) => ({ svg: conicalFlask(cx, base, 78, 112, 24), top: base - 112 }),
  'round-bottomed-flask': (_, cx, base) => ({ svg: roundFlask(cx, base - 40, 38, 52, 0.35) + ellipse(cx, base - 2, 22, 4, { fill: '#fff', width: 1.2 }), top: base - 130 }),
  'flat-bottomed-flask': (_, cx, base) => ({ svg: flatBulb(cx, base, 42, 12, 128), top: base - 128 }),
  'measuring-cylinder': (_, cx, base) => {
    const w = 30, top = base - 200;
    let g = `<rect x="${cx - w / 2 + 1}" y="${base - 90}" width="${w - 2}" height="80" fill="${LIQ}"/>`;
    g += `<path d="M${cx - w / 2},${top} L${cx - w / 2},${base - 10} M${cx + w / 2},${top + 6} L${cx + w / 2},${base - 10} M${cx - w / 2},${top} L${cx + w / 2 + 6},${top - 4}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
    g += `<path d="M${cx - 30},${base} L${cx - 24},${base - 10} L${cx + 24},${base - 10} L${cx + 30},${base} Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
    for (let k = 0; k <= 16; k++) g += path(`M${cx - w / 2},${base - 20 - k * 10} L${cx - w / 2 + (k % 5 ? 5 : 10)},${base - 20 - k * 10}`, { width: 0.7 });
    return { svg: g, top };
  },
  pipette: (_, cx, base) => {
    const top = base - 215;
    const g = `<path d="M${cx - 2.5},${top} L${cx - 2.5},${base - 140} Q${cx - 14},${base - 132} ${cx - 14},${base - 108} Q${cx - 14},${base - 84} ${cx - 2.5},${base - 76} L${cx - 2.5},${base - 14} L${cx},${base} L${cx + 2.5},${base - 14} L${cx + 2.5},${base - 76} Q${cx + 14},${base - 84} ${cx + 14},${base - 108} Q${cx + 14},${base - 132} ${cx + 2.5},${base - 140} L${cx + 2.5},${top}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`
      + path(`M${cx - 8},${top + 30} L${cx + 8},${top + 30}`, { width: 1.1 }) + words(cx, base - 104, '25', { size: 8 });
    return { svg: g, top };
  },
  burette: (_, cx, base) => ({ svg: burette(cx, base - 215, 176, 22).svg, top: base - 215 }),
  'volumetric-flask': (_, cx, base) => {
    let g = flatBulb(cx, base, 34, 7, 205);
    g += path(`M${cx - 10},${base - 140} L${cx + 10},${base - 140}`, { width: 1.1 }) + roundRect(cx - 8, base - 214, 16, 10, 2, { fill: '#555', width: 1 });
    return { svg: g, top: base - 214 };
  },
  'separating-funnel': (id, cx, base) => ({ svg: sepFunnel(`${id}-p`, cx, base - 220, base, false).svg, top: base - 226 }),
  'filter-funnel': (_, cx, base) => ({ svg: `<path d="M${cx - 40},${base - 150} L${cx - 4},${base - 96} L${cx - 4},${base} M${cx + 40},${base - 150} L${cx + 4},${base - 96} L${cx + 4},${base}" fill="none" stroke="${INK}" stroke-width="1.6"/>`, top: base - 150 }),
  'thistle-funnel': (_, cx, base) => ({ svg: `<path d="M${cx - 18},${base - 210} Q${cx - 16},${base - 186} ${cx - 3},${base - 180} M${cx + 18},${base - 210} Q${cx + 16},${base - 186} ${cx + 3},${base - 180}" fill="none" stroke="${INK}" stroke-width="1.5"/>` + circle(cx, base - 168, 10, { fill: '#fff', width: 1.4 }) + pipe([[cx, base - 158], [cx, base]], 5), top: base - 210 }),
  'dropping-funnel': (_, cx, base) => ({ svg: droppingFunnel(cx, base - 180, base).svg, top: base - 188 }),
  'evaporating-basin': (_, cx, base) => ({ svg: `<path d="M${cx - 44},${base - 34} Q${cx - 40},${base} ${cx},${base} Q${cx + 40},${base} ${cx + 44},${base - 34} L${cx + 50},${base - 38}" fill="none" stroke="${INK}" stroke-width="1.7"/>`, top: base - 40 }),
  crucible: (_, cx, base) => ({ svg: `<path d="M${cx - 26},${base - 56} L${cx - 18},${base} L${cx + 18},${base} L${cx + 26},${base - 56}" fill="#fff" stroke="${INK}" stroke-width="1.7"/>` + `<path d="M${cx - 30},${base - 60} Q${cx},${base - 72} ${cx + 30},${base - 60} Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` + roundRect(cx - 5, base - 76, 10, 8, 2, { fill: '#fff', width: 1.2 }), top: base - 76 }),
  'test-tube': (_, cx, base) => ({ svg: testTube(cx - 11, base - 120, 22, 120, 0), top: base - 120 }),
  'boiling-tube': (_, cx, base) => ({ svg: testTube(cx - 16, base - 150, 32, 150, 0), top: base - 150 }),
  'gas-jar': (_, cx, base) => ({ svg: gasJar(cx - 28, base - 140, 56, 140) + `<rect x="${cx - 34}" y="${base - 145}" width="68" height="5" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`, top: base - 145 }),
  'gas-syringe': (_, cx, base) => {
    let g = `<rect x="${cx - 13}" y="${base - 200}" width="26" height="170" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + pipe([[cx, base - 30], [cx, base]], 4);
    g += `<rect x="${cx - 11}" y="${base - 140}" width="22" height="8" fill="${MID}" stroke="${INK}"/>` + path(`M${cx},${base - 140} L${cx},${base - 222}`, { width: 3 }) + `<rect x="${cx - 14}" y="${base - 226}" width="28" height="5" fill="${INK}"/>`;
    for (let k = 0; k < 8; k++) g += path(`M${cx + 13},${base - 44 - k * 18} L${cx + (k % 5 ? 8 : 5)},${base - 44 - k * 18}`, { width: 0.7 });
    return { svg: g, top: base - 226 };
  },
  'bunsen-burner': (_, cx, base) => ({ svg: burner(cx, base), top: base - 92 }),
  tripod: (_, cx, base) => ({ svg: tripod(cx, base - 80, base, 84), top: base - 84 }),
  thermometer: (_, cx, base) => ({ svg: thermometer(cx, base - 210, base - 8), top: base - 210 }),
  'watch-glass': (_, cx, base) => ({ svg: `<path d="M${cx - 44},${base - 14} Q${cx},${base + 4} ${cx + 44},${base - 14}" fill="none" stroke="${INK}" stroke-width="1.7"/>`, top: base - 16 }),
  condenser: (_, cx, base) => { const c = condenser(cx - 28, base - 210, cx + 28, base - 10); return { svg: c.svg, top: base - 215 }; },
};
export const APPARATUS = Object.keys(PIECES);

export const apparatusSet: Drawer = ({ id, items, labels }): Drawn => {
  const list = (items.length ? items : ['beaker', 'pipette', 'measuring-cylinder', 'burette']).slice(0, 6);
  const cell = 110, base = 250;
  let b = chemDefs;
  const anchors: Record<string, Anchor> = {};
  list.forEach((name, k) => {
    const cx = 60 + k * cell;
    const draw = PIECES[name];
    if (!draw) { b += words(cx, base - 60, `(${name}?)`, { size: 11 }); return; }
    const d = draw(`${id}-${k}`, cx, base);
    b += d.svg + under(cx, base + 22, labels[name]);
    anchors[name] = { x: cx, y: base + 10, side: 'b' };
  });
  return { w: 10 + list.length * cell, h: base + 48, body: b, anchors, inline: list };
};

// ───────────────────────────── Rusting ─────────────────────────────

/** An iron nail from (x1, y1) (head) to (x2, y2) (point). */
function nail(x1: number, y1: number, x2: number, y2: number, rusty = false) {
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  return path(`M${n(x1)},${n(y1)} L${n(x2 - ux * 6)},${n(y2 - uy * 6)} L${n(x2)},${n(y2)}`, { width: 3.4, color: rusty ? '#555' : INK })
    + path(`M${n(x1 - uy * 6)},${n(y1 + ux * 6)} L${n(x1 + uy * 6)},${n(y1 - ux * 6)}`, { width: 3.4 });
}

export const rusting: Drawer = ({ id, variant, labels }): Drawn => {
  const four = variant === 'four-tubes';
  const tubes = four ? ['tube-water', 'tube-boiled', 'tube-dry', 'tube-salt'] : ['tube-water', 'tube-boiled', 'tube-dry'];
  const top = 50, h = 170, w = 34, gap = 165, x0 = 70;
  let b = chemDefs;
  const a: Record<string, Anchor> = {};
  const inline: string[] = [...tubes];
  // A part inside a middle tube: a letter goes through the usual labelling; words are written in the gap to the tube's right.
  const inner = (key: string, x: number, y: number) => {
    const l = labels[key];
    a[key] = { x, y, side: 'r' };
    if (!l || isLetter(l)) return;
    inline.push(key);
    const tx = x + 22, wds = l.split(/\s+/);
    const lines = l.length > 16 && wds.length > 1 ? [wds.slice(0, Math.ceil(wds.length / 2)).join(' '), wds.slice(Math.ceil(wds.length / 2)).join(' ')] : [l];
    b += path(`M${x},${y} L${tx - 3},${y}`, { width: 0.8 }) + circle(x, y, 1.6, { fill: INK, width: 0 });
    lines.forEach((t, i) => { b += words(tx, y + 4 + i * 12 - (lines.length - 1) * 6, t, { size: 10.5, anchor: 'start' }); });
  };
  tubes.forEach((t, k) => {
    const x = x0 + k * gap, bot = top + h, cx = x + w / 2;
    if (t === 'tube-water' || t === 'tube-salt') {
      b += testTube(x, top, w, h, 90, LIQ);
      if (t === 'tube-salt') b += `<rect x="${x + 2}" y="${bot - 88}" width="${w - 4}" height="70" fill="${fill(id, 'dots')}"/>`;
      b += nail(x + 7, bot - 120, x + w - 8, bot - 14);
      if (t === 'tube-water') { a['tap-water'] = { x: x + 2, y: bot - 50, side: 'l' }; a.nail = { x: x + 9, y: bot - 112, side: 'l' }; }
      else a['salt-water'] = { x: x + w - 2, y: bot - 50, side: 'r' };
    } else if (t === 'tube-boiled') {
      b += testTube(x, top, w, h, 128, LIQ) + `<rect x="${x + 1}" y="${bot - 140}" width="${w - 2}" height="12" fill="${INK}" opacity="0.75"/>`;
      b += nail(x + 7, bot - 110, x + w - 8, bot - 14);
      inner('oil', x + w - 1, bot - 134);
      inner('boiled-water', x + w - 1, bot - 70);
    } else {
      b += testTube(x, top, w, h, 46, '#fff') + `<rect x="${x + 2}" y="${bot - 44}" width="${w - 4}" height="30" fill="${fill(id, 'dots')}"/>`;
      for (let i = 0; i < 6; i++) b += circle(x + 7 + (i % 3) * 10, bot - 38 + Math.floor(i / 3) * 12, 3.6, { fill: '#fff', width: 0.9 });
      b += `<path d="M${x + 1},${bot - 72} q6,-8 12,0 q6,-8 12,0 q4,-6 ${w - 26},0 L${x + w - 1},${bot - 52} q-6,6 -12,0 q-6,6 -12,0 q-4,5 ${-(w - 26)},0 Z" fill="#fff" stroke="${INK}" stroke-width="0.9"/>`;
      b += bung(cx, top + 2, w + 8, 14) + nail(x + 8, top + 22, x + w - 8, bot - 84);
      inner('bung', x + w + 4, top + 2);
      inner('cotton-wool', x + w - 1, bot - 62);
      inner('calcium-chloride', x + w - 1, bot - 30);
    }
    b += under(cx, bot + 26, labels[t]);
    a[t] = { x: cx, y: bot, side: 'b' };
  });
  return { w: x0 + (tubes.length - 1) * gap + w + (four ? 60 : 130), h: top + h + 52, body: b, anchors: a, inline };
};

// ───────────────────────────── A gas over a heated oxide ─────────────────────────────

export const reductionTube: Drawer = ({ id, variant }): Drawn => {
  let b = chemDefs;
  if (variant === 'carbon-copper-oxide') {
    b += `<g transform="rotate(-12 110 170)">${testTube(80, 110, 30, 130, 26, '#fff')}<rect x="82" y="214" width="26" height="24" fill="${fill(id, 'dots')}"/>${bung(95, 110, 34, 12)}</g>`;
    b += burner(122, 340) + pipe([[102, 108], [102, 70], [290, 70], [290, 270]], 5) + testTube(276, 180, 28, 120, 66, LIQ) + bubbles(290, 290);
    return { w: 350, h: 350, body: b, anchors: {
      'boiling-tube': { x: 74, y: 160, side: 'l' }, mixture: { x: 108, y: 226, side: 'l' }, heat: { x: 122, y: 272, side: 'l' }, 'delivery-tube': { x: 200, y: 70, side: 't' }, limewater: { x: 304, y: 278, side: 'r' },
    } };
  }
  // Hydrogen from zinc and dilute acid, over heated copper(II) oxide; the excess burns at the jet.
  b += conicalFlask(80, 330, 100, 130, 40) + bung(80, 206, 26, 12);
  for (let i = 0; i < 6; i++) b += roundRect(52 + i * 9, 316, 8, 7, 2, { fill: MID, width: 0.8 });
  b += bubbles(70, 310, 3) + bubbles(96, 312, 3);
  b += `<path d="M58,110 Q60,132 74,136 M102,110 Q100,132 86,136" fill="none" stroke="${INK}" stroke-width="1.5"/>` + circle(80, 146, 9, { fill: '#fff', width: 1.4 }) + pipe([[80, 155], [80, 318]], 5);
  b += pipe([[92, 206], [92, 170], [170, 170]], 5);
  // The combustion tube, the oxide in it (in a porcelain boat), heat under it, and the jet.
  b += `<rect x="170" y="158" width="220" height="24" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + bung(176, 170, 12, 24) + bung(384, 170, 12, 24);
  b += `<path d="M240,168 L330,168 L326,180 L244,180 Z" fill="#fff" stroke="${INK}" stroke-width="1.1"/><rect x="246" y="168" width="78" height="10" fill="${INK}" opacity="0.8"/>`;
  b += burner(285, 290) + pipe([[390, 170], [440, 170], [450, 160]], 4);
  b += `<path d="M452,158 Q462,140 456,124 Q470,140 466,158 Z" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
  for (const x of [350, 362]) b += circle(x, 178, 2, { fill: '#fff', width: 0.8 });
  return { w: 500, h: 345, body: b, anchors: {
    'thistle-funnel': { x: 58, y: 112, side: 'l' }, 'dilute-acid': { x: 44, y: 304, side: 'l' }, zinc: { x: 58, y: 320, side: 'l' }, flask: { x: 34, y: 280, side: 'l' },
    'combustion-tube': { x: 210, y: 158, side: 't' }, 'copper-oxide': { x: 285, y: 168, side: 't' }, heat: { x: 285, y: 222, side: 'r' }, 'water-droplets': { x: 356, y: 182, side: 'b' }, 'burning-gas': { x: 466, y: 140, side: 'r' },
  } };
};

// ───────────────────────────── Sublimation ─────────────────────────────

export const sublimation: Drawer = ({ id, variant }): Drawn => {
  let b = chemDefs;
  const cx = 150;
  if (variant === 'cold-flask') {
    b += beaker(cx - 60, 170, 120, 80, 0) + `<rect x="${cx - 56}" y="226" width="112" height="22" fill="${fill(id, 'dots')}"/>`;
    b += roundFlask(cx, 128, 48, 40, 0.8, '#eef2f6');
    for (const dx of [-30, -12, 8, 26]) b += `<path d="M${cx + dx},176 l4,7 l4,-7 z" fill="${INK}"/>`;
    b += tripod(cx, 254, 360, 140) + burner(cx, 360);
    return { w: 300, h: 365, body: b, anchors: {
      flask: { x: cx + 46, y: 110, side: 'r' }, 'cold-water': { x: cx - 30, y: 128, side: 'l' }, sublimate: { x: cx + 26, y: 180, side: 'r' }, beaker: { x: cx + 60, y: 212, side: 'r' },
      mixture: { x: cx - 56, y: 238, side: 'l' }, heat: { x: cx, y: 292, side: 'l' }, tripod: { x: cx + 56, y: 320, side: 'r' },
    } };
  }
  // Evaporating basin with the mixture, an inverted filter funnel over it, cotton wool in the stem.
  b += `<path d="M${cx - 70},200 Q${cx - 64},244 ${cx},244 Q${cx + 64},244 ${cx + 70},200" fill="#fff" stroke="${INK}" stroke-width="1.7"/>`;
  b += `<path d="M${cx - 56},228 Q${cx},244 ${cx + 56},228 Z" fill="${fill(id, 'dots')}" stroke="none"/>`;
  b += `<path d="M${cx - 66},204 L${cx - 8},120 L${cx - 8},60 M${cx + 66},204 L${cx + 8},120 L${cx + 8},60" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  b += `<path d="M${cx - 7},62 q3,-8 7,0 q3,-8 7,0 L${cx + 7},84 q-4,5 -7,0 q-3,5 -7,0 Z" fill="#fff" stroke="${INK}" stroke-width="0.9"/>`;
  for (const [x, y] of [[cx - 40, 168], [cx - 30, 154], [cx + 34, 160], [cx + 42, 174], [cx - 20, 138]] as P[]) b += `<path d="M${x},${y} l4,6 l4,-6 z" fill="${INK}"/>`;
  b += tripod(cx, 248, 360, 150) + burner(cx, 360);
  return { w: 300, h: 365, body: b, anchors: {
    funnel: { x: cx + 40, y: 160, side: 'r' }, 'cotton-wool': { x: cx + 7, y: 72, side: 'r' }, sublimate: { x: cx - 36, y: 158, side: 'l' }, 'evaporating-basin': { x: cx + 68, y: 214, side: 'r' },
    mixture: { x: cx - 40, y: 234, side: 'l' }, heat: { x: cx, y: 292, side: 'l' }, tripod: { x: cx + 60, y: 320, side: 'r' },
  } };
};

// ───────────────────────────── Products of a burning candle ─────────────────────────────

export const candleProducts: Drawer = ({ id }): Drawn => {
  let b = chemDefs;
  // Candle under an inverted funnel.
  b += `<rect x="52" y="220" width="20" height="80" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` + path('M62,220 L62,212', { width: 1.2 });
  b += `<path d="M62,186 Q54,200 58,212 L66,212 Q70,200 62,186 Z" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
  b += `<path d="M18,190 L56,140 L56,100 M106,190 L68,140 L68,100" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  b += pipe([[62, 100], [62, 70], [160, 70], [160, 150]], 5);
  // U-tube in a beaker of ice; water collects at the bottom.
  b += beaker(130, 120, 110, 150, 120, '#fff') + `<rect x="131" y="152" width="108" height="117" fill="${fill(id, 'dots')}" opacity="0.6"/>`;
  b += `<path d="M152,96 L152,230 Q152,250 172,250 L198,250 Q218,250 218,230 L218,96 M168,96 L168,226 Q168,234 176,234 L194,234 Q202,234 202,226 L202,96" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
  b += `<path d="M153,232 Q156,249 172,249 L198,249 Q215,249 217,232 L201,232 Q201,234 194,234 L176,234 Q169,234 169,232 Z" fill="${LIQ}"/>`;
  for (const [x, y] of [[138, 140], [226, 160], [140, 200], [228, 214], [184, 262]] as P[]) b += roundRect(x - 6, y - 5, 12, 10, 2, { fill: '#fff', width: 0.9 });
  b += pipe([[210, 96], [210, 70], [320, 70], [320, 250]], 5);
  b += testTube(304, 150, 32, 140, 70, LIQ) + bubbles(320, 270);
  b += pipe([[330, 150], [330, 110], [410, 110]], 5) + `<rect x="410" y="96" width="52" height="28" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` + words(436, 114, 'pump', { size: 10, italic: true }) + path('M424,90 l12,-10 l12,10', { width: 1.1 });
  return { w: 480, h: 335, body: b, anchors: {
    candle: { x: 52, y: 260, side: 'l' }, funnel: { x: 30, y: 172, side: 'l' }, 'u-tube': { x: 219, y: 130, side: 'r' }, ice: { x: 236, y: 190, side: 'r' },
    'water-collected': { x: 185, y: 266, side: 'b' }, limewater: { x: 336, y: 260, side: 'r' }, pump: { x: 462, y: 110, side: 'r' },
  } };
};

// ───────────────────────────── Metals in acid ─────────────────────────────

export const metalsInAcid: Drawer = ({ items, labels }): Drawn => {
  const metals = (items.length ? items : ['magnesium', 'zinc', 'iron', 'copper']).slice(0, 5);
  const top = 60, h = 150, w = 34, gap = 100, x0 = 50;
  let b = chemDefs;
  const anchors: Record<string, Anchor> = {};
  const inline: string[] = [];
  metals.forEach((m, k) => {
    const x = x0 + k * gap, bot = top + h, cx = x + w / 2, key = `tube-${k + 1}`;
    b += testTube(x, top, w, h, 80, LIQ);
    b += `<rect x="${x + 8}" y="${bot - 22}" width="${w - 16}" height="9" fill="${MID}" stroke="${INK}" stroke-width="0.9"/>`;
    const r = acidReaction(m);
    const count = r ? [0, 1, 3, 5, 8, 10][r.rate] : 0;
    for (let i = 0; i < count; i++) b += circle(x + 8 + ((i * 7) % (w - 14)), bot - 30 - ((i * 13) % 52), 2.3, { fill: '#fff', width: 0.9 });
    const lab = labels[key];
    b += under(cx, bot + 24, isLetter(lab) ? lab : m);
    inline.push(key);
    anchors[key] = { x: cx, y: bot, side: 'b' };
    if (k === 0) { anchors.acid = { x: x - 1, y: bot - 60, side: 'l' }; anchors.metal = { x: x + 8, y: bot - 18, side: 'l' }; }
    if (k === metals.length - 1 && count) anchors.bubbles = { x: x + w - 4, y: bot - 40, side: 'r' };
  });
  return { w: x0 + (metals.length - 1) * gap + w + 50, h: top + h + 48, body: b, anchors, inline };
};

// ───────────────────────────── A gas through two test solutions ─────────────────────────────

export const gasTestTubes: Drawer = ({ items, labels }): Drawn => {
  const sols = items.length >= 2 ? items.slice(0, 2) : ['potassium iodide solution', 'acidified potassium manganate(VII)'];
  let b = chemDefs;
  b += testTube(110, 100, 36, 150, 80, LIQ) + bung(128, 100, 44, 12) + testTube(270, 100, 36, 150, 80, MID) + bung(288, 100, 44, 12);
  b += pipe([[20, 70], [120, 70], [120, 236]], 5) + bubbles(120, 230) + pipe([[136, 96], [136, 60], [280, 60], [280, 236]], 5) + bubbles(280, 230) + pipe([[296, 96], [296, 70], [380, 70]], 5);
  b += `<path d="M44,62 l10,8 l-10,8" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M350,62 l10,8 l-10,8" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
  b += under(128, 276, isLetter(labels['tube-1']) ? labels['tube-1'] : sols[0]) + under(288, 276, isLetter(labels['tube-2']) ? labels['tube-2'] : sols[1]);
  return { w: 450, h: 300, body: b, anchors: { 'gas-in': { x: 40, y: 70, side: 't' }, 'gas-out': { x: 370, y: 70, side: 't' }, 'tube-1': { x: 128, y: 250, side: 'b' }, 'tube-2': { x: 288, y: 250, side: 'b' } }, inline: ['tube-1', 'tube-2'] };
};

// ───────────────────────────── Water baths ─────────────────────────────

export const waterBaths: Drawer = ({ items, labels }): Drawn => {
  const baths = (items.length >= 2 ? items : ['hot water (60 °C)', 'cold water (20 °C)']).slice(0, 4);
  let b = chemDefs;
  const anchors: Record<string, Anchor> = {};
  baths.forEach((t, k) => {
    const x = 30 + k * 160, cx = x + 60;
    b += beaker(x, 110, 120, 120, 92) + testTube(cx - 30, 70, 26, 140, 60, MID) + thermometer(cx + 24, 40, 210);
    if (/ice|cold/i.test(t)) for (const [dx, dy] of [[-48, 150], [36, 190], [44, 140]]) b += roundRect(cx + dx - 6, dy, 12, 10, 2, { fill: '#fff', width: 0.9 });
    const key = `tube-${k + 1}`;
    b += under(cx, 258, isLetter(labels[key]) ? labels[key] : t);
    anchors[key] = { x: cx, y: 230, side: 'b' };
    if (k === 0) { anchors['water-bath'] = { x, y: 170, side: 'l' }; anchors.thermometer = { x: cx + 24, y: 42, side: 't' }; anchors['reaction-mixture'] = { x: cx - 30, y: 190, side: 'l' }; }
  });
  return { w: 30 + baths.length * 160, h: 290, body: b, anchors, inline: baths.map((_, k) => `tube-${k + 1}`) };
};

// ───────────────────────────── Heating magnesium in a crucible ─────────────────────────────

export const crucibleHeating: Drawer = ({ id }): Drawn => {
  const cx = 160;
  let b = chemDefs;
  b += `<path d="M${cx - 44},120 L${cx - 30},190 L${cx + 30},190 L${cx + 44},120" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`;
  b += `<path d="M${cx - 26},176 L${cx + 26},176 L${cx + 28},186 L${cx - 28},186 Z" fill="${fill(id, 'hatch')}" stroke="none"/>`;
  b += `<path d="M${cx - 50},112 Q${cx},98 ${cx + 50},112 Z" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + roundRect(cx - 6, 94, 12, 9, 2, { fill: '#fff', width: 1.2 });
  // Pipeclay triangle on the tripod.
  b += path(`M${cx - 80},164 L${cx + 80},164`, { width: 2.2 }) + path(`M${cx - 52},166 L${cx - 32},150 M${cx + 52},166 L${cx + 32},150`, { width: 3, color: '#777' });
  b += path(`M${cx - 66},166 L${cx - 76},300 M${cx + 66},166 L${cx + 76},300`, { width: 2.4 }) + burner(cx, 300);
  return { w: 320, h: 305, body: b, anchors: {
    crucible: { x: cx + 40, y: 150, side: 'r' }, lid: { x: cx + 40, y: 108, side: 'r' }, magnesium: { x: cx - 20, y: 181, side: 'l' }, 'pipeclay-triangle': { x: cx - 44, y: 160, side: 'l' },
    tripod: { x: cx + 72, y: 250, side: 'r' }, heat: { x: cx, y: 226, side: 'l' },
  } };
};

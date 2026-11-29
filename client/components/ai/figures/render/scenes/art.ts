// @/components/ai/figures/render/scenes/art.ts — Art and Design: the figures
// ECZ Art and Design Paper 1 uses (a picture study with lettered parts) and the
// technique diagrams lessons and notes need.
//   perspective-scene   a landscape for picture study (overlapping, diminishing
//                       size, aerial perspective, hatching, horizon), or one-point
//                       and two-point construction drawings
//   shading-techniques  hatching, cross-hatching, stippling, blending, scumbling,
//                       contour shading; a tonal scale; a shaded sphere
//   colour-wheel        the twelve colours (named; printed in black and white)
//   loom                a frame loom with warp and weft
//   pattern-repeats     one motif in block, half-drop and mirror repeats
// Clean black-line drawings with the parts a question can letter.
import { INK, n } from '../svg';
import { GREY, MID, area, arrow, fill, path, words, type Anchor, type Drawer, type Drawn } from './kit';
import { circle, ellipse } from './biokit';

const rect = (x: number, y: number, w: number, h: number, fillValue = '#fff', width = 1.3) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fillValue}" stroke="${INK}" stroke-width="${width}"/>`;
const hatchLines = (x: number, y: number, w: number, h: number, gap: number, angle: 'h' | 'd' | 'x', width = 0.8) => {
  let s = '';
  if (angle === 'h') for (let yy = y + gap / 2; yy < y + h; yy += gap) s += path(`M${n(x)},${n(yy)} H${n(x + w)}`, { width });
  else {
    for (let k = -h; k < w; k += gap) {
      const x1 = Math.max(x, x + k), y1 = y + (x1 - (x + k)), x2 = Math.min(x + w, x + k + h), y2 = y + (x2 - (x + k));
      if (x2 > x1) s += path(`M${n(x1)},${n(y + h - (y1 - y))} L${n(x2)},${n(y + h - (y2 - y))}`, { width });
    }
    if (angle === 'x') for (let k = -h; k < w; k += gap) {
      const x1 = Math.max(x, x + k), x2 = Math.min(x + w, x + k + h);
      if (x2 > x1) s += path(`M${n(x1)},${n(y + (x1 - (x + k)))} L${n(x2)},${n(y + (x2 - (x + k)))}`, { width });
    }
  }
  return s;
};
/** A simple tree: trunk and a rounded crown, `s` its height. */
const tree = (x: number, base: number, s: number, faint = false) =>
  path(`M${n(x)},${n(base)} V${n(base - s * 0.45)}`, { width: Math.max(1, s / 22), color: faint ? MID : INK }) +
  ellipse(x, base - s * 0.68, s * 0.3, s * 0.32, { fill: faint ? '#fff' : GREY, width: faint ? 0.7 : 1.1 });

// ── Perspective ─────────────────────────────────────────────────────────

/** A landscape for picture study, or a one-point or two-point perspective construction. */
export const perspectiveScene: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'one-point') {
    const H = 150, vx = 240;
    let b = path(`M20,${H} H460`, { width: 1.4 }) + circle(vx, H, 3.5, { fill: INK, width: 0 });
    // A road and two rows of posts converging on the vanishing point.
    b += area(`M150,320 L${vx},${H} L330,320 Z`, GREY, { width: 1.2 });
    for (const t of [0, 0.35, 0.58, 0.74, 0.85]) {
      const xl = 70 + (vx - 70) * t, xr = 410 + (vx - 410) * t, yb = 320 + (H - 320) * t, hh = 110 * (1 - t);
      b += path(`M${n(xl)},${n(yb)} V${n(yb - hh)} M${n(xr)},${n(yb)} V${n(yb - hh)}`, { width: 2.2 * (1 - t) + 0.6 });
    }
    b += path(`M70,210 L${vx},${H} M410,210 L${vx},${H} M70,320 L${vx},${H} M410,320 L${vx},${H}`, { width: 0.8, dash: '5 4' });
    const anchors: Record<string, Anchor> = {
      horizon: { x: 440, y: H, side: 'r' }, 'vanishing-point': { x: vx, y: H - 4, side: 't' }, orthogonals: { x: 120, y: 196, side: 'l' }, road: { x: 240, y: 300, side: 'b' },
    };
    return { w: 480, h: 340, body: b, anchors };
  }
  if (variant === 'two-point') {
    const H = 160, L = 30, R = 450, cx = 230;
    let b = path(`M10,${H} H470`, { width: 1.4 }) + circle(L, H, 3.5, { fill: INK, width: 0 }) + circle(R, H, 3.5, { fill: INK, width: 0 });
    // A box-shaped building seen from its corner: the leading edge, two faces going back to each vanishing point.
    const top = 80, bot = 290, t1 = 0.42, t2 = 0.4;
    const lx = cx + (L - cx) * t1, rx = cx + (R - cx) * t2;
    const yOn = (x0: number, y0: number, vx: number, x: number) => y0 + (H - y0) * ((x - x0) / (vx - x0));
    const ltop = yOn(cx, top, L, lx), lbot = yOn(cx, bot, L, lx), rtop = yOn(cx, top, R, rx), rbot = yOn(cx, bot, R, rx);
    b += area(`M${cx},${top} L${n(lx)},${n(ltop)} L${n(lx)},${n(lbot)} L${cx},${bot} Z`, '#fff', { width: 1.5 });
    b += area(`M${cx},${top} L${n(rx)},${n(rtop)} L${n(rx)},${n(rbot)} L${cx},${bot} Z`, GREY, { width: 1.5 });
    b += path(`M${cx},${top} L${L},${H} M${cx},${bot} L${L},${H} M${cx},${top} L${R},${H} M${cx},${bot} L${R},${H}`, { width: 0.7, dash: '5 4' });
    // A door on the left face, drawn to the same vanishing point.
    const d0 = cx + (lx - cx) * 0.35, d1 = cx + (lx - cx) * 0.6;
    b += area(`M${n(d0)},${n(yOn(cx, bot, L, d0))} L${n(d0)},${n(yOn(cx, 200, L, d0))} L${n(d1)},${n(yOn(cx, 200, L, d1))} L${n(d1)},${n(yOn(cx, bot, L, d1))} Z`, MID, { width: 1.1 });
    const anchors: Record<string, Anchor> = {
      horizon: { x: 300, y: H, side: 't' }, 'left-vanishing-point': { x: L, y: H - 4, side: 't' }, 'right-vanishing-point': { x: R, y: H - 4, side: 't' },
      'leading-edge': { x: cx, y: 200, side: 'b' }, 'eye-level': { x: 460, y: H, side: 'r' },
    };
    return { w: 480, h: 310, body: b, anchors };
  }
  // The picture-study landscape: pots overlapping in the foreground, a hatched post,
  // a path narrowing to the horizon, trees getting smaller, pale distant hills.
  const H = 150;
  let b = '';
  // Background: distant hills, paler and less detailed (aerial perspective).
  b += area(`M0,${H} C60,110 110,96 170,118 C220,86 290,92 340,120 C390,100 440,104 480,${H} Z`, '#fff', { width: 0.8 });
  b += path(`M0,${H} H480`, { width: 1.3 });
  // Middle ground: field and trees diminishing towards the horizon.
  b += area(`M0,${H} H480 V330 H0 Z`, fill(id, 'dots'), { stroke: false });
  b += area(`M206,330 C222,260 236,190 244,${H} C252,190 270,260 300,330 Z`, '#fff', { width: 1 });
  for (const [x, s] of [[380, 90], [330, 60], [296, 40], [276, 26], [264, 17]] as const) b += tree(x, H + 10 + s * 0.9, s, s < 30);
  for (const [x, s] of [[130, 50], [176, 30], [204, 18]] as const) b += tree(x, H + 10 + s * 0.9, s, s < 30);
  // Foreground: a wooden post shaded by hatching, and three clay pots overlapping.
  b += rect(40, 200, 22, 130, '#fff', 1.4) + hatchLines(40, 200, 22, 130, 5, 'd', 0.8);
  const pot = (cx: number, by: number, w: number) => area(`M${cx - w * 0.3},${by - w * 1.1} C${cx - w * 0.9},${by - w * 0.9} ${cx - w * 0.8},${by} ${cx},${by} C${cx + w * 0.8},${by} ${cx + w * 0.9},${by - w * 0.9} ${cx + w * 0.3},${by - w * 1.1} Z`, '#fff', { width: 1.4 }) + ellipse(cx, by - w * 1.1, w * 0.3, w * 0.08, { fill: '#fff', width: 1.1 });
  b += pot(400, 326, 46) + pot(440, 320, 36) + pot(364, 330, 34);
  const anchors: Record<string, Anchor> = {
    horizon: { x: 476, y: H, side: 'r' }, background: { x: 120, y: 112, side: 't' }, 'middle-ground': { x: 330, y: 168, side: 'r' },
    foreground: { x: 380, y: 300, side: 'b' }, overlapping: { x: 420, y: 292, side: 'r' }, diminishing: { x: 276, y: 136, side: 't' },
    'aerial-perspective': { x: 250, y: 100, side: 't' }, hatching: { x: 40, y: 250, side: 'l' }, path: { x: 236, y: 300, side: 'b' },
  };
  return { w: 480, h: 340, body: b, anchors };
};

// ── Shading ─────────────────────────────────────────────────────────────

export const shadingTechniques: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'tonal-scale') {
    let b = '';
    const anchors: Record<string, Anchor> = {};
    for (let i = 0; i < 9; i++) {
      const g = Math.round(255 - (i * 255) / 8);
      b += `<rect x="${30 + i * 48}" y="40" width="48" height="60" fill="rgb(${g},${g},${g})" stroke="${INK}" stroke-width="1"/>`;
    }
    anchors.white = { x: 54, y: 100, side: 'b' }; anchors['mid-tone'] = { x: 246, y: 100, side: 'b' }; anchors.black = { x: 438, y: 100, side: 'b' };
    return { w: 490, h: 140, body: b, anchors };
  }
  if (variant === 'sphere') {
    const cx = 200, cy = 150, r = 90;
    let b = area(`M${cx - 10},${cy + r - 6} C${cx + 60},${cy + r + 30} ${cx + 170},${cy + r + 20} ${cx + 180},${cy + r - 4} C${cx + 150},${cy + r - 22} ${cx + 60},${cy + r - 26} ${cx - 10},${cy + r - 6} Z`, MID, { width: 0.8 });
    b += `<defs><radialGradient id="${id}-sph" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="0.55" stop-color="#bbb"/><stop offset="0.85" stop-color="#555"/><stop offset="1" stop-color="#888"/></radialGradient></defs>`;
    b += circle(cx, cy, r, { fill: `url(#${id}-sph)`, width: 1.4 }) + ellipse(cx - 30, cy - 34, 10, 7, { fill: '#fff', width: 0 });
    b += arrow(id, 40, 30, 110, 82) + words(36, 22, '☼', { size: 18 });
    const anchors: Record<string, Anchor> = {
      'light-source': { x: 36, y: 26, side: 'l' }, highlight: { x: cx - 30, y: cy - 34, side: 't' }, 'light-side': { x: cx - 60, y: cy - 10, side: 'l' },
      'core-shadow': { x: cx + 58, y: cy + 40, side: 'r' }, 'reflected-light': { x: cx + 30, y: cy + 82, side: 'b' }, 'cast-shadow': { x: cx + 150, y: cy + r + 6, side: 'r' },
    };
    return { w: 420, h: 280, body: b, anchors };
  }
  // Six panels, each a technique, graded from light to dark.
  const names = ['hatching', 'cross-hatching', 'stippling', 'blending', 'scumbling', 'contour-shading'];
  let b = '';
  const anchors: Record<string, Anchor> = {};
  names.forEach((name, i) => {
    const x = 20 + (i % 3) * 150, y = 20 + Math.floor(i / 3) * 140, w = 120, h = 90;
    b += rect(x, y, w, h, '#fff', 1.2);
    if (name === 'hatching') for (let k = 0; k < 24; k++) { const xx = x + 4 + k * 4.8; b += path(`M${n(xx)},${y + 6} l${n(-6)},${h - 12}`, { width: 0.4 + k * 0.05 }); }
    if (name === 'cross-hatching') b += hatchLines(x + 40, y, 80, h, 6, 'd', 0.7) + hatchLines(x + 80, y, 40, h, 6, 'x', 0.7);
    if (name === 'stippling') { let seed = 7; for (let k = 0; k < 420; k++) { seed = (seed * 9301 + 49297) % 233280; const u = seed / 233280; seed = (seed * 9301 + 49297) % 233280; const v = seed / 233280; const xx = x + 2 + Math.pow(u, 0.6) * (w - 4); b += circle(xx, y + 3 + v * (h - 6), 0.9, { fill: INK, width: 0 }); } }
    if (name === 'blending') b += `<defs><linearGradient id="${id}-bl" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#333"/></linearGradient></defs><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="url(#${id}-bl)"/>`;
    if (name === 'scumbling') for (let k = 0; k < 60; k++) { const xx = x + 10 + (k % 10) * 11, yy = y + 12 + Math.floor(k / 10) * 13; b += circle(xx, yy, 4 + (k % 10) * 0.2, { width: 0.4 + (k % 10) * 0.12 }); }
    if (name === 'contour-shading') for (let k = 0; k < 12; k++) b += path(`M${x + 6},${y + 8 + k * 7} C${x + 40},${y + k * 7 - 4} ${x + 80},${y + 18 + k * 7} ${x + w - 6},${y + 6 + k * 7}`, { width: 0.5 + k * 0.08 });
    anchors[name] = { x: x + w / 2, y: y + h, side: 'b' };
  });
  return { w: 470, h: 300, body: b, anchors };
};

// ── Colour ──────────────────────────────────────────────────────────────

const WHEEL = ['yellow', 'yellow-orange', 'orange', 'red-orange', 'red', 'red-violet', 'violet', 'blue-violet', 'blue', 'blue-green', 'green', 'yellow-green'];
/** The twelve-part colour wheel: primaries shaded darkest, secondaries dotted, tertiaries plain (black and white print). */
export const colourWheel: Drawer = ({ id }): Drawn => {
  const cx = 200, cy = 190, R = 150, r = 62;
  let b = '';
  const anchors: Record<string, Anchor> = {};
  WHEEL.forEach((name, i) => {
    const a0 = ((i * 30 - 105) * Math.PI) / 180, a1 = (((i + 1) * 30 - 105) * Math.PI) / 180;
    const P = (rad: number, a: number) => `${n(cx + rad * Math.cos(a))},${n(cy + rad * Math.sin(a))}`;
    const kind = i % 4 === 0 ? 'primary' : i % 4 === 2 ? 'secondary' : 'tertiary';
    const f = kind === 'primary' ? MID : kind === 'secondary' ? fill(id, 'dots') : '#fff';
    b += area(`M${P(r, a0)} L${P(R, a0)} A${R},${R} 0 0,1 ${P(R, a1)} L${P(r, a1)} A${r},${r} 0 0,0 ${P(r, a0)} Z`, f, { width: 1.2 });
    const am = (a0 + a1) / 2;
    anchors[name] = { x: cx + (R - 6) * Math.cos(am), y: cy + (R - 6) * Math.sin(am), side: Math.cos(am) >= 0 ? 'r' : 'l' };
  });
  b += words(cx, cy - 8, 'primary: shaded', { size: 10, italic: true }) + words(cx, cy + 6, 'secondary: dotted', { size: 10, italic: true }) + words(cx, cy + 20, 'tertiary: plain', { size: 10, italic: true });
  return { w: 400, h: 380, body: b, anchors };
};

// ── Crafts ──────────────────────────────────────────────────────────────

/** A simple frame loom with the warp threads, the weft woven over and under, and a shed stick. */
export const loom: Drawer = ({ id }): Drawn => {
  const x0 = 60, x1 = 340, y0 = 40, y1 = 320;
  let b = rect(x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32, GREY, 1.6) + rect(x0, y0, x1 - x0, y1 - y0, '#fff', 1.2);
  // Warp: vertical threads from top bar to bottom bar.
  const warps: number[] = [];
  for (let x = x0 + 14; x < x1; x += 20) { warps.push(x); b += path(`M${x},${y0 - 12} V${y1 + 12}`, { width: 1.1 }); }
  // Woven part at the bottom: weft rows over and under.
  for (let row = 0; row < 9; row++) {
    const y = y1 - 12 - row * 10;
    let d = `M${x0 + 4},${y}`;
    warps.forEach((x, i) => { d += ` L${x},${y + ((i + row) % 2 ? -3 : 3)}`; });
    b += path(`${d} L${x1 - 4},${y}`, { width: 3.4, color: row % 3 === 2 ? MID : INK }) + path(`${d} L${x1 - 4},${y}`, { width: 1.8, color: row % 3 === 2 ? '#ddd' : '#fff' });
  }
  // Shed stick and the next weft thread on its needle (shuttle).
  b += rect(x0 + 6, 150, x1 - x0 - 12, 8, MID, 1);
  b += path(`M${x0 + 8},200 C140,196 220,204 300,198`, { width: 1.6 }) + area('M300,194 L330,198 L300,202 Z', INK);
  const anchors: Record<string, Anchor> = {
    frame: { x: x0 - 16, y: 90, side: 'l' }, warp: { x: warps[3], y: 110, side: 't' }, weft: { x: x1 - 4, y: y1 - 32, side: 'r' },
    'woven-cloth': { x: 200, y: y1 - 50, side: 'b' }, 'shed-stick': { x: x1 - 6, y: 154, side: 'r' }, shuttle: { x: 330, y: 198, side: 'r' },
  };
  return { w: 400, h: 360, body: b, anchors };
};

/** One motif printed in block (full-drop), half-drop and mirror repeats. */
export const patternRepeats: Drawer = ({ variant }): Drawn => {
  const motif = (x: number, y: number, s = 1, flip = false) => {
    const k = flip ? -1 : 1;
    return area(`M${n(x)},${n(y + 16 * s)} C${n(x + k * 14 * s)},${n(y + 4 * s)} ${n(x + k * 6 * s)},${n(y - 14 * s)} ${n(x)},${n(y - 18 * s)} C${n(x - k * 4 * s)},${n(y - 6 * s)} ${n(x - k * 4 * s)},${n(y + 6 * s)} ${n(x)},${n(y + 16 * s)} Z`, GREY, { width: 1 })
      + circle(x + k * 10 * s, y + 12 * s, 3 * s, { fill: INK, width: 0 });
  };
  const panel = (ox: number, kind: 'block' | 'half-drop' | 'mirror') => {
    let s = rect(ox, 30, 140, 160, '#fff', 1.2);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      const x = ox + 20 + c * 34, y = 52 + r * 38 + (kind === 'half-drop' && c % 2 ? 19 : 0);
      if (y > 180) continue;
      s += motif(x, y, 0.8, kind === 'mirror' && c % 2 === 1);
    }
    return s;
  };
  const kinds = (['block', 'half-drop', 'mirror'] as const).filter((k) => !variant || variant === 'all' || variant === k);
  let b = '';
  const anchors: Record<string, Anchor> = {};
  kinds.forEach((k, i) => { const ox = 20 + i * 160; b += panel(ox, k); anchors[k] = { x: ox + 70, y: 190, side: 'b' }; });
  anchors.motif = { x: 40, y: 52, side: 't' };
  return { w: 30 + kinds.length * 160, h: 230, body: b, anchors };
};

// @/components/ai/figures/render/scenes/hospitality.ts — Hospitality
// Management: bar and restaurant glassware, face shapes for make-up
// (face mapping), the structure of a hair, the nail, and laundry care
// symbols. Black-line drawings with the parts a question names.
import { INK, n } from '../svg';
import { GREY, area, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, ellipse, smooth, type Pt } from './biokit';

/** Writes each part's label (a letter or words) centred under it: for rows of separate objects. */
function under(anchors: Drawn['anchors'], labels: Record<string, string>, y: number) {
  return Object.entries(anchors).map(([k, a]) => {
    const s = labels[k]?.trim();
    if (!s) return '';
    const letter = /^([A-Za-z]{1,2}\d{0,2}|\d{1,2}|[ivx]{1,4})$/.test(s);
    return words(a.x, y, s, letter ? { size: 15, bold: true } : { size: s.length > 14 ? 10 : 11 });
  }).join('');
}

// ── Glassware, side by side, standing on one line ──
const FLOOR = 250;
/** A stemmed glass: bowl outline (left half, from the rim down to the stem), mirrored. */
function stemmed(cx: number, half: Pt[], foot: number) {
  const right = half.map(([x, y]) => `${n(cx + x)},${n(y)}`), left = [...half].reverse().map(([x, y]) => `${n(cx - x)},${n(y)}`);
  const bottom = half[half.length - 1][1];
  return path(`M${right.join(' L')} L${left.join(' L')}`, { width: 1.5 }) + path(`M${n(cx - half[0][0])},${n(half[0][1])} L${n(cx + half[0][0])},${n(half[0][1])}`, { width: 1 })
    + path(`M${cx},${bottom} L${cx},${FLOOR - 3}`, { width: 2.2 }) + ellipse(cx, FLOOR - 2, foot, 3, { fill: '#fff', width: 1.3 });
}
const tumblerShape = (cx: number, topW: number, botW: number, h: number) =>
  path(`M${n(cx - topW)},${FLOOR - h} L${n(cx - botW)},${FLOOR} L${n(cx + botW)},${FLOOR} L${n(cx + topW)},${FLOOR - h}`, { width: 1.5 }) + ellipse(cx, FLOOR - h, topW, 3, { width: 1 }) + path(`M${n(cx - botW)},${FLOOR - 6} L${n(cx + botW)},${FLOOR - 6}`, { width: 0.8 });
export const glassware: Drawer = ({ labels }): Drawn => {
  let b = path('M10,250 L770,250', { width: 0.8, dash: '2 3' });
  b += stemmed(60, ([[30, 120], [31, 150], [26, 172], [12, 184], [3, 188]]), 24);          // water goblet
  b += stemmed(160, ([[18, 128], [24, 150], [22, 168], [10, 180], [3, 184]]), 20);         // wine glass
  b += stemmed(250, ([[12, 92], [14, 130], [12, 160], [6, 176], [2, 180]]), 18);           // champagne flute
  b += stemmed(350, ([[22, 150], [36, 168], [36, 190], [24, 208], [4, 214]]), 22);         // brandy balloon
  b += stemmed(460, ([[40, 132], [4, 176]]), 22);                                          // cocktail (martini) glass
  b += tumblerShape(560, 22, 20, 120);                                                                    // highball
  b += tumblerShape(660, 30, 26, 70);                                                                     // old-fashioned tumbler
  b += path('M720,250 L720,170 Q720,160 730,160 L750,160 Q760,160 760,170 L760,250', { width: 1.5 }) + path('M760,182 Q778,184 778,204 Q778,224 760,226', { width: 2.4 }); // beer mug
  const anchors: Drawn['anchors'] = {
    'water-goblet': { x: 60, y: 150, side: 'b' }, 'wine-glass': { x: 160, y: 156, side: 'b' }, 'champagne-flute': { x: 250, y: 130, side: 'b' },
    'brandy-balloon': { x: 350, y: 184, side: 'b' }, 'cocktail-glass': { x: 460, y: 150, side: 'b' }, highball: { x: 560, y: 200, side: 'b' },
    tumbler: { x: 660, y: 214, side: 'b' }, 'beer-mug': { x: 740, y: 210, side: 'b' },
  };
  return { w: 790, h: 290, body: b + under(anchors, labels, FLOOR + 22), anchors, inline: Object.keys(anchors) };
};

// ── Face shapes (face mapping for make-up) ──
// Half-widths at the forehead, cheekbones and jaw, the face length, and the chin (0 pointed … 1 broad).
const FACES: Record<string, { fh: number; ck: number; jw: number; len: number; chin: number }> = {
  oval: { fh: 64, ck: 74, jw: 52, len: 250, chin: 0.35 },
  round: { fh: 74, ck: 88, jw: 76, len: 214, chin: 0.8 },
  square: { fh: 82, ck: 82, jw: 82, len: 224, chin: 1 },
  heart: { fh: 86, ck: 80, jw: 42, len: 240, chin: 0 },
  oblong: { fh: 62, ck: 64, jw: 60, len: 290, chin: 0.7 },
  diamond: { fh: 42, ck: 88, jw: 40, len: 252, chin: 0.1 },
};
export const FACE_VARIANTS = Object.keys(FACES);
export const faceShape: Drawer = ({ variant }): Drawn => {
  const f = FACES[variant] ?? FACES.oval;
  const cx = 160, top = 40, bot = top + f.len;
  const yF = top + f.len * 0.22, yC = top + f.len * 0.48, yJ = top + f.len * 0.78;
  // The outline is sampled from a width profile: forehead → cheekbones → jaw, with a rounded top and
  // a chin that is pointed (heart, diamond) or broad (square, round) by the shape of its last part.
  const lerp = (t: number) => t <= 0.22 ? f.fh : t <= 0.48 ? f.fh + (f.ck - f.fh) * (t - 0.22) / 0.26 : t <= 0.78 ? f.ck + (f.jw - f.ck) * (t - 0.48) / 0.3 : f.jw;
  const qt = 2 + f.chin * 1.5, qb = 1.3 + f.chin * 3;
  const cap = (t: number) => t < 0.22 ? (1 - ((0.22 - t) / 0.22) ** qt) ** (1 / qt) : t > 0.78 ? (1 - ((t - 0.78) / 0.22) ** qb) ** (1 / qb) : 1;
  const N = 60, side: Pt[] = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [lerp(t) * cap(t), top + f.len * t] as Pt; });
  const pts: Pt[] = [...side.map(([x, y]) => [cx + x, y] as Pt), ...side.slice(1, -1).reverse().map(([x, y]) => [cx - x, y] as Pt)];
  let b = path('M' + pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' L') + ' Z', { width: 2 });
  // Features: brows, eyes, nose, mouth, ears.
  const eyeY = top + f.len * 0.42;
  for (const s of [-1, 1]) {
    b += path(`M${cx + s * 14},${eyeY - 14} Q${cx + s * 30},${eyeY - 22} ${cx + s * 46},${eyeY - 14}`, { width: 2 });
    b += ellipse(cx + s * 30, eyeY, 12, 5, { width: 1.2 }) + circle(cx + s * 30, eyeY, 3, { fill: INK, width: 0 });
    b += path(`M${cx + s * (f.ck - 2)},${eyeY - 4} q${s * 12},4 ${s * 10},24 q${-s * 4},6 ${-s * 10},4`, { width: 1.2 });
  }
  const noseY = top + f.len * 0.6, mouthY = top + f.len * 0.72;
  b += path(`M${cx - 2},${eyeY + 6} L${cx - 6},${noseY} Q${cx},${noseY + 5} ${cx + 6},${noseY}`, { width: 1.2 });
  b += path(`M${cx - 20},${mouthY} Q${cx},${mouthY + 8} ${cx + 20},${mouthY}`, { width: 1.4 }) + path(`M${cx - 20},${mouthY} Q${cx},${mouthY - 4} ${cx + 20},${mouthY}`, { width: 0.9 });
  // T-zone (forehead across, nose down): oily in many skins.
  b += path(`M${cx - f.fh * 0.6},${yF - 14} L${cx + f.fh * 0.6},${yF - 14} L${cx + f.fh * 0.6},${yF + 6} L${cx + 10},${yF + 6} L${cx + 10},${noseY + 6} L${cx - 10},${noseY + 6} L${cx - 10},${yF + 6} L${cx - f.fh * 0.6},${yF + 6} Z`, { width: 1, dash: '4 3' });
  // Guide lines across the forehead, cheekbones and jaw.
  for (const [y, w] of [[yF, f.fh], [yC, f.ck], [yJ, f.jw]] as [number, number][]) b += path(`M${cx - w},${y} L${cx + w},${y}`, { width: 0.7, dash: '2 3' });
  const anchors: Drawn['anchors'] = {
    forehead: { x: cx - f.fh * 0.4, y: yF - 22, side: 'l' }, 't-zone': { x: cx + f.fh * 0.6, y: yF - 4, side: 'r' }, cheekbones: { x: cx + f.ck, y: yC, side: 'r' },
    jawline: { x: cx - f.jw, y: yJ, side: 'l' }, chin: { x: cx, y: bot - 2, side: 'b' },
  };
  return { w: 320, h: bot + 20, body: b, anchors };
};

// ── Structure of a hair: the shaft cut away and its cross-section ──
export const hairShaft: Drawer = ({ id }): Drawn => {
  const y0 = 120, y1 = 200, x0 = 50, x1 = 380;
  let b = '';
  // Cuticle: overlapping scales on the outside (the free edges point to the tip, on the right).
  b += area(`M${x0},${y0} L${x1},${y0} L${x1},${y1} L${x0},${y1} Z`, '#fff', { width: 1.6 });
  for (let x = x0 + 6; x < 200; x += 18) b += path(`M${x},${y0} q10,${(y1 - y0) / 2} 0,${y1 - y0}`, { width: 0.9 });
  // Cortex (long fibres with melanin granules), then the medulla in the core: shown where the cuticle is cut away.
  b += area(`M200,${y0 + 8} L${x1},${y0 + 8} L${x1},${y1 - 8} L200,${y1 - 8} Z`, '#fff', { width: 1.2 });
  for (const y of [y0 + 16, y0 + 24, y1 - 24, y1 - 16]) b += path(`M206,${y} Q290,${y + 2} ${x1 - 4},${y}`, { width: 0.6 });
  for (const [x, y] of [[230, y0 + 20], [270, y1 - 20], [320, y0 + 18], [350, y1 - 22], [250, y1 - 14]]) b += ellipse(x, y, 4, 1.8, { fill: INK, width: 0 });
  b += area(`M240,${(y0 + y1) / 2 - 8} L${x1},${(y0 + y1) / 2 - 8} L${x1},${(y0 + y1) / 2 + 8} L240,${(y0 + y1) / 2 + 8} Z`, fill(id, 'dots'), { width: 1 });
  // Cross-section at the end.
  const cx = 470, cy = (y0 + y1) / 2;
  b += ellipse(cx, cy, 44, 44, { fill: '#fff', width: 1.6 }) + ellipse(cx, cy, 36, 36, { width: 1 }) + ellipse(cx, cy, 12, 12, { fill: GREY, width: 1 });
  for (const [dx, dy] of [[-22, -10], [18, 14], [10, -24], [-14, 20]]) b += ellipse(cx + dx, cy + dy, 3, 1.5, { fill: INK, width: 0 });
  b += path(`M${x1 + 6},${cy} L${cx - 52},${cy}`, { width: 0.8, dash: '3 3' }) + words(cx, cy + 66, 'cross-section', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = {
    cuticle: { x: 120, y: y0, side: 't' }, cortex: { x: 300, y: y0 + 12, side: 't' }, medulla: { x: 320, y: cy, side: 'b' }, melanin: { x: 250, y: y1 - 14, side: 'b' },
  };
  return { w: 540, h: 260, body: b, anchors };
};

// ── The nail: from above, and in section along the finger ──
export const nail: Drawer = ({ variant }): Drawn => {
  let b = '';
  if (variant === 'section') {
    // Finger tip in section: bone, nail bed under the plate, matrix at the root under the cuticle fold.
    b += path(smooth([[40, 110], [200, 96], [330, 104], [380, 140], [372, 196], [320, 214], [200, 214], [40, 210]], false), { width: 1.8 });
    b += area('M60,150 Q200,136 300,150 Q318,170 300,186 Q200,196 60,186 Z', GREY, { width: 1.2 });                // bone
    b += area('M150,104 L330,96 Q362,98 378,112 L376,118 Q356,106 330,104 L150,112 Z', '#fff', { width: 1.6 });    // nail plate and free edge
    b += path('M150,112 L330,104', { width: 0.8 }) + path('M150,116 L330,110', { width: 1, dash: '3 2' });           // nail bed
    b += area('M120,108 Q132,96 152,100 L150,112 Q134,112 120,108 Z', '#fff', { width: 1.3 });                       // cuticle (eponychium) fold
    b += area('M128,114 Q140,108 156,112 L156,124 Q140,124 128,120 Z', '#fff', { width: 1 }) + path('M132,118 L152,118', { width: 0.6, dash: '2 2' }); // matrix
    b += path('M330,108 Q350,116 360,120', { width: 1 });                                                                // hyponychium
    const anchors: Drawn['anchors'] = {
      'nail-plate': { x: 240, y: 100, side: 't' }, 'free-edge': { x: 368, y: 108, side: 'r' }, cuticle: { x: 130, y: 102, side: 'l' }, matrix: { x: 140, y: 120, side: 'l' },
      'nail-bed': { x: 260, y: 112, side: 'b' }, hyponychium: { x: 352, y: 118, side: 'r' }, 'nail-root': { x: 150, y: 108, side: 'l' },
    };
    return { w: 420, h: 250, body: b, anchors };
  }
  // From above: finger tip, nail plate with the lunula, cuticle, free edge and the side folds (nail walls).
  b += path('M80,330 L80,120 Q80,40 160,40 Q240,40 240,120 L240,330', { width: 1.8 });
  b += area('M100,140 L100,90 Q100,60 160,60 Q220,60 220,90 L220,140 Q220,160 200,160 L120,160 Q100,160 100,140 Z', '#fff', { width: 1.6 });
  b += path('M100,84 Q100,58 160,58 Q220,58 220,84', { width: 1, dash: '3 2' });                                          // free edge (white tip)
  b += area('M118,160 Q160,126 202,160 Z', GREY, { width: 1 });                                                            // lunula
  b += path('M104,166 Q160,176 216,166', { width: 1.6 }) + path('M108,172 Q160,184 212,172', { width: 0.8 });           // cuticle and the fold
  b += path('M94,150 L94,90 M226,150 L226,90', { width: 1 });                                                               // nail walls (side folds)
  const anchors: Drawn['anchors'] = {
    'free-edge': { x: 180, y: 68, side: 'r' }, 'nail-plate': { x: 140, y: 112, side: 'l' }, lunula: { x: 172, y: 152, side: 'r' },
    cuticle: { x: 130, y: 170, side: 'l' }, 'nail-wall': { x: 226, y: 120, side: 'r' },
  };
  return { w: 320, h: 340, body: b, anchors };
};
export const NAIL_VARIANTS = ['top', 'section'];

// ── Laundry care symbols ──
const tub = (x: number, y: number) => path(`M${x - 22},${y - 12} L${x - 18},${y + 14} L${x + 18},${y + 14} L${x + 22},${y - 12}`, { width: 1.6 }) + path(`M${x - 22},${y - 8} q5.5,-5 11,0 q5.5,5 11,0 q5.5,-5 11,0 q5.5,5 11,0`, { width: 1.4 });
const iron = (x: number, y: number) => path(`M${x - 22},${y + 12} L${x + 22},${y + 12} Q${x + 20},${y - 10} ${x - 4},${y - 10} L${x - 14},${y - 10} Q${x - 16},${y} ${x - 22},${y + 12} Z M${x - 14},${y - 10} L${x - 14},${y - 16} L${x + 6},${y - 16}`, { width: 1.6 });
const cross = (x: number, y: number, r = 22) => path(`M${x - r},${y - r} L${x + r},${y + r} M${x + r},${y - r} L${x - r},${y + r}`, { width: 1.6 });
const dots = (x: number, y: number, k: number) => Array.from({ length: k }, (_, i) => circle(x - (k - 1) * 4 + i * 8, y + 3, 2, { fill: INK, width: 0 })).join('');
const triangle = (x: number, y: number) => path(`M${x},${y - 18} L${x + 22},${y + 16} L${x - 22},${y + 16} Z`, { width: 1.6 });
const square = (x: number, y: number) => path(`M${x - 18},${y - 18} h36 v36 h-36 Z`, { width: 1.6 });
const SYMBOLS: Record<string, (x: number, y: number) => string> = {
  'wash-40': (x, y) => tub(x, y) + words(x, y + 10, '40', { size: 11, bold: true }),
  'hand-wash': (x, y) => tub(x, y) + path(`M${x - 8},${y + 8} L${x - 8},${y - 2} M${x - 3},${y + 8} L${x - 3},${y - 4} M${x + 2},${y + 8} L${x + 2},${y - 4} M${x + 7},${y + 8} L${x + 7},${y - 1} M${x - 12},${y + 4} L${x - 8},${y + 8}`, { width: 1.1 }),
  'do-not-wash': (x, y) => tub(x, y) + cross(x, y + 1, 20),
  bleach: (x, y) => triangle(x, y),
  'do-not-bleach': (x, y) => triangle(x, y) + cross(x, y, 20),
  'iron-cool': (x, y) => iron(x, y) + dots(x + 2, y, 1),
  'iron-hot': (x, y) => iron(x, y) + dots(x + 2, y, 3),
  'do-not-iron': (x, y) => iron(x, y) + cross(x, y, 20),
  'tumble-dry': (x, y) => square(x, y) + circle(x, y, 14, { width: 1.4 }),
  'do-not-tumble-dry': (x, y) => square(x, y) + circle(x, y, 14, { width: 1.4 }) + cross(x, y, 18),
  'dry-clean': (x, y) => circle(x, y, 18, { width: 1.6 }),
  'do-not-dry-clean': (x, y) => circle(x, y, 18, { width: 1.6 }) + cross(x, y, 16),
};
export const careSymbols: Drawer = ({ labels }): Drawn => {
  let b = '';
  const anchors: Drawn['anchors'] = {};
  Object.entries(SYMBOLS).forEach(([key, draw], i) => {
    const x = 60 + (i % 4) * 130, y = 50 + Math.floor(i / 4) * 110;
    b += draw(x, y);
    anchors[key] = { x, y: y + 24, side: 'b' };
  });
  for (const [key, a] of Object.entries(anchors)) b += under({ [key]: a }, labels, a.y + 22);
  return { w: 520, h: 340, body: b, anchors, inline: Object.keys(anchors) };
};

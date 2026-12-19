// @/components/ai/figures/render/scenes/fungi.ts — Rhizopus (bread mould) and the jaws
// and teeth of mammals: two figures ECZ Biology Paper 1 uses often (2016–2025) that the
// app could not draw before.
import { INK, n } from '../svg';
import { fill, path, type Drawer, type Drawn } from './kit';
import { blob, circle, curve, ellipse, type Pt } from './biokit';

// ── Rhizopus on bread ──
export const rhizopus: Drawer = ({ id, variant }): Drawn => {
  const sand = fill(id, 'sand');
  let b = '';
  // The bread (substrate) the mould feeds on.
  b += `<rect x="10" y="300" width="500" height="54" fill="#fff" stroke="none"/><rect x="10" y="300" width="500" height="54" fill="${fill(id, 'dots')}" stroke="none"/>`;
  b += path('M10,300 L510,300', { width: 1.6 });
  // Stolons: hyphae arching over the surface from one node to the next.
  const nodes: Pt[] = [[70, 300], [230, 300], [400, 300]];
  b += curve([[20, 290], [44, 270], [70, 300]], 1.6) + curve([[70, 300], [150, 248], [230, 300]], 1.6) + curve([[230, 300], [315, 246], [400, 300]], 1.6) + curve([[400, 300], [450, 268], [500, 286]], 1.6);
  // Rhizoids: branched hyphae growing into the bread, releasing enzymes and absorbing the food.
  const rhizoid = (x: number) => {
    let g = '';
    for (const [dx, d2] of [[-22, -12], [-6, 8], [12, -6], [26, 14]] as const) g += curve([[x, 300], [x + dx * 0.5, 318], [x + dx, 338]], 1.2) + curve([[x + dx * 0.6, 322], [x + dx * 0.6 + d2, 344]], 0.9);
    return g;
  };
  for (const [x] of nodes) b += rhizoid(x);
  // Sporangiophores: upright hyphae, each carrying a sporangium full of spores round a domed columella.
  const sporangium = (x: number, top: number, open: boolean) => {
    let g = path(`M${x - 2.5},300 L${x - 2.5},${top + 26} M${x + 2.5},300 L${x + 2.5},${top + 26}`, { width: 1.4 });
    if (open) {
      // A burst sporangium: the columella left bare, spores scattering.
      g += path(`M${x - 18},${top + 30} Q${x},${top - 6} ${x + 18},${top + 30} Z`, { fill: '#fff', width: 1.4 });
      for (const [dx, dy] of [[-34, -6], [-24, -26], [-4, -38], [20, -30], [34, -10], [-40, 16], [40, 14]] as const) g += circle(x + dx, top + dy, 3, { fill: sand, width: 0.8 });
      g += path(`M${x - 18},${top + 30} l-10,6 M${x + 18},${top + 30} l10,6`, { width: 1 });
      return g;
    }
    g += circle(x, top, 34, { fill: '#fff', width: 1.6 });
    for (let a = 0; a < 360; a += 26) for (const r of [26, 16]) {
      const ax = x + r * Math.cos((a * Math.PI) / 180), ay = top + r * Math.sin((a * Math.PI) / 180);
      if (ay < top + 26 - (r === 16 ? 6 : 0)) g += circle(ax, ay, 2.6, { fill: sand, width: 0.7 });
    }
    g += path(`M${x - 18},${top + 28} Q${x},${top - 10} ${x + 18},${top + 28}`, { fill: '#fff', width: 1.3 });
    return g;
  };
  b += sporangium(70, 120, false) + sporangium(230, 96, variant === 'burst') + sporangium(400, 130, false);
  return { w: 520, h: 360, body: b, edge: true, anchors: {
    sporangium: { x: 54, y: 96, side: 'l' }, spores: { x: 88, y: 102, side: 'l' }, columella: { x: 70, y: 138, side: 'l' }, sporangiophore: { x: 67, y: 220, side: 'l' },
    stolon: { x: 315, y: 246, side: 'r' }, rhizoids: { x: 412, y: 330, side: 'r' }, hypha: { x: 450, y: 268, side: 'r' }, substrate: { x: 470, y: 330, side: 'r' },
  } };
};

// ── Jaws and teeth of a herbivore or a carnivore (side view) ──
export const mammalTeeth: Drawer = ({ id, variant }): Drawn => {
  const herb = variant !== 'carnivore';
  const bone = fill(id, 'sand');
  const UP = 150, LOW = 190, BITE = 170;                                     // jaw edges and the bite line
  let b = '';
  // Skull with the upper jaw, the eye socket; the lower jaw (mandible) with its ramus rising to the jaw joint.
  b += blob([[40, 150], [38, 118], [70, 84], [160, 52], [300, 40], [420, 52], [500, 84], [530, 118], [526, 142], [500, 150]], '#fff', 1.6);
  b += ellipse(430, 96, 30, 24, { fill: '#fff', width: 1.4 });
  b += `<path d="M40,${LOW} L430,${LOW} Q452,160 462,120 L480,114 Q486,134 494,138 L508,126 L522,132 Q516,150 500,170 Q494,214 496,246 Q470,272 430,276 L130,270 Q70,256 44,226 Z" fill="#fff" stroke="none"/>`;
  b += `<path d="M40,${LOW} L430,${LOW} Q452,160 462,120 L480,114 Q486,134 494,138 L508,126 L522,132 Q516,150 500,170 Q494,214 496,246 Q470,272 430,276 L130,270 Q70,256 44,226 Z" fill="${bone}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  b += circle(514, 134, 8, { fill: '#fff', width: 1.4 });
  /** A tooth from the jaw edge towards the bite line; `reach` lets canines and incisors go past it. */
  const tooth = (x: number, w: number, up: boolean, kind: string, reach = 0) => {
    const y0 = up ? UP : LOW, s = up ? 1 : -1, tip = BITE + s * reach, L = x - w / 2, R = x + w / 2;
    let d = '';
    if (kind === 'incisor') d = `M${L},${y0} L${L + 1},${tip - s * 3} Q${x},${tip + s * 1} ${R - 1},${tip - s * 3} L${R},${y0}`;
    else if (kind === 'canine') d = `M${L},${y0} Q${L + w * 0.1},${(y0 + tip) / 2} ${x},${tip} Q${R - w * 0.1},${(y0 + tip) / 2} ${R},${y0}`;
    else if (kind === 'ridged') { d = `M${L},${y0} L${L},${tip}`; for (let k = 0; k < 4; k++) d += ` L${n(L + (w * (2 * k + 1)) / 8)},${n(tip - s * 6)} L${n(L + (w * (k + 1)) / 4)},${n(tip)}`; d += ` L${R},${y0}`; }
    else { const cusps = kind === 'carnassial' ? 2 : 1; d = `M${L},${y0} L${L},${n(tip - s * 8)}`; for (let k = 0; k < cusps; k++) d += ` L${n(L + (w * (2 * k + 1)) / (2 * cusps))},${tip} L${n(L + (w * (k + 1)) / cusps)},${n(tip - s * 8)}`; d += ` L${R},${y0}`; }
    return `<path d="${d} Z" fill="#fff" stroke="${INK}" stroke-width="${kind === 'carnassial' ? 1.7 : 1.4}" stroke-linejoin="round"/>`;
  };
  const anchors: Drawn['anchors'] = { 'upper-jaw': { x: 220, y: 90, side: 'r' }, 'lower-jaw': { x: 300, y: 240, side: 'r' }, 'jaw-joint': { x: 514, y: 134, side: 'r' }, 'eye-socket': { x: 430, y: 96, side: 'r' } };
  if (herb) {
    // Herbivore: lower incisors bite on a horny pad; no canines but a gap (diastema); broad ridged cheek teeth that grind.
    b += `<rect x="44" y="${UP}" width="72" height="9" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1.2"/>`;
    for (const x of [56, 76, 96]) b += tooth(x, 18, false, 'incisor', 11);
    for (const x of [232, 272, 312, 352, 392, 432]) b += tooth(x, 40, true, 'ridged') + tooth(x, 40, false, 'ridged');
    Object.assign(anchors, { incisor: { x: 76, y: 176, side: 'l' }, pad: { x: 60, y: 154, side: 'l' }, diastema: { x: 160, y: 186, side: 'l' }, premolar: { x: 272, y: 160, side: 'r' }, molar: { x: 392, y: 180, side: 'r' } });
  } else {
    // Carnivore: small incisors, long pointed canines, sharp premolars, the large carnassial, then the molars.
    for (const x of [50, 64, 78]) b += tooth(x, 13, true, 'incisor') + tooth(x + 4, 13, false, 'incisor');
    b += tooth(146, 22, false, 'canine', 14) + tooth(112, 24, true, 'canine', 16);
    for (const x of [190, 230, 270]) b += tooth(x, 38, true, 'pointed') + tooth(x + 18, 36, false, 'pointed');
    b += tooth(340, 70, true, 'carnassial') + tooth(352, 64, false, 'carnassial');
    b += tooth(410, 40, true, 'pointed') + tooth(420, 40, false, 'pointed');
    Object.assign(anchors, { incisor: { x: 64, y: 162, side: 'l' }, canine: { x: 112, y: 168, side: 'l' }, premolar: { x: 230, y: 162, side: 'r' }, carnassial: { x: 340, y: 160, side: 'r' }, molar: { x: 410, y: 160, side: 'r' } });
  }
  return { w: 540, h: 282, body: b, edge: true, anchors };
};

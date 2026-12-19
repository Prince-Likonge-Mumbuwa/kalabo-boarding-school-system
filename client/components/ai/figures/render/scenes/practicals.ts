// @/components/ai/figures/render/scenes/practicals.ts — Biology practicals and
// apparatus that ECZ papers draw: the compound microscope, the photosynthesis
// experiments (pondweed giving off oxygen; the starch test on a variegated
// leaf and on a leaf partly covered with foil) and a food test in a water
// bath. Black and white; grey only for liquids.
import { INK, n } from '../svg';
import { GREY, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, curve, ellipse, roundRect, type Pt } from './biokit';
import { beaker } from './apparatus';

// ── Compound light microscope (side view) ──
export const microscope: Drawer = ({ id, variant }): Drawn => {
  // Three-quarter view, as ECZ draws it: a horseshoe base and pillar; above the inclination joint,
  // the arm, body tube, stage and mirror tilt back together. Metal is stippled; lenses and glass white.
  const metal = fill(id, 'sand');
  const P = (d: string, f = metal, w = 1.6) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const JOINT = { x: 238, y: 336 }, TILT = -10;
  let b = '';
  // Fixed part: horseshoe base (top face and front edge) and the pillar up to the inclination joint.
  b += P('M66,432 L74,406 Q82,390 116,388 L252,388 Q286,390 294,406 L302,432 Z');
  b += P('M66,432 L302,432 L302,444 Q300,450 292,450 L76,450 Q68,450 66,444 Z', '#fff', 1.4);
  b += P('M224,390 L222,344 Q222,334 232,332 L246,332 Q256,334 256,344 L254,390 Z');
  // The tilting part, drawn upright and turned about the joint.
  let t = '';
  // Arm: from the joint, curving up behind the tube to the rack that holds it.
  t += P('M226,340 Q214,302 222,262 Q232,214 226,166 Q220,144 196,144 L196,114 Q238,110 250,150 Q260,210 246,262 Q238,300 250,340 Z');
  t += circle(JOINT.x, JOINT.y, 7, { fill: '#fff', width: 1.4 });
  // Stage with its hole, the slide and two clips; condenser and iris diaphragm beneath.
  t += P('M60,312 L200,312 L240,288 L100,288 Z', '#fff', 1.6) + P('M60,312 L200,312 L200,320 L60,320 Z', metal, 1.4) + P('M200,312 L240,288 L240,296 L200,320 Z', metal, 1.4);
  t += P('M96,306 L178,306 L196,294 L114,294 Z', '#fff', 1.1) + ellipse(148, 300, 12, 3.4, { fill: GREY, width: 0.8 });
  t += path('M80,302 L118,302 M190,296 L226,292', { width: 2.4 }) + circle(80, 302, 3.2, { fill: INK, width: 0 }) + circle(226, 292, 3.2, { fill: INK, width: 0 });
  t += P('M134,320 L162,320 L160,336 L136,336 Z', '#fff', 1.3) + ellipse(148, 342, 22, 5, { fill: '#fff', width: 1.3 }) + path('M168,343 L188,348', { width: 1.8 });
  // Light: a mirror on a fork (fixed to the arm), or a lamp in the base.
  if (variant !== 'lamp') {
    t += path('M228,352 L176,370', { width: 2 }) + path('M128,372 L122,362 M168,372 L174,362', { width: 1.8 });
    t += ellipse(148, 374, 24, 8, { fill: '#fff', width: 1.7 }) + path('M128,379 Q148,387 168,379', { width: 1 });
    t += path('M148,364 L148,350', { width: 1.1, arrow: `${id}-arr` });
  }
  // Body tube with the eyepiece; the rack joins it to the arm.
  t += P('M168,118 L198,118 L198,142 L168,142 Z', metal, 1.3);
  t += P('M128,238 L168,238 L168,98 L128,98 Z', '#fff', 1.6);
  t += P('M134,98 L162,98 L162,56 L134,56 Z', '#fff', 1.6) + path('M130,56 L166,56', { width: 3.2 });
  // Revolving nosepiece and three objectives (the middle one in use).
  t += P('M112,238 L184,238 L174,256 L122,256 Z', '#fff', 1.5);
  t += `<g transform="rotate(26 128 256)">${P('M122,256 L136,256 L135,282 L123,282 Z', '#fff', 1.3)}</g>`;
  t += `<g transform="rotate(-26 168 256)">${P('M160,256 L176,256 L175,284 L161,284 Z', '#fff', 1.3)}</g>`;
  t += P('M140,256 L156,256 L155,276 L141,276 Z', '#fff', 1.5) + P('M143,276 L153,276 L152,282 L144,282 Z', '#fff', 1.1);
  // Focusing knobs on the arm: coarse (large) and fine (small).
  t += circle(236, 176, 19, { fill: '#fff', width: 1.7 }) + circle(236, 176, 7.5, { fill: metal, width: 1.2 }) + circle(236, 176, 2.4, { fill: INK, width: 0 });
  t += circle(230, 232, 10.5, { fill: '#fff', width: 1.5 }) + circle(230, 232, 2.2, { fill: INK, width: 0 });
  b += `<g transform="rotate(${TILT} ${JOINT.x} ${JOINT.y})">${t}</g>`;
  if (variant === 'lamp') {
    b += P('M124,390 L172,390 L170,376 L126,376 Z', '#fff', 1.3) + circle(148, 381, 7, { fill: '#fff', width: 1.1 });
    b += path('M150,372 L154,352', { width: 1.1, arrow: `${id}-arr` });
  } else b += path('M14,352 L122,388', { width: 1.1, dash: '5 3', arrow: `${id}-arr` });
  // Anchors: given upright, turned like the drawing.
  const turn = (x: number, y: number, side: 'l' | 'r') => {
    const a = (TILT * Math.PI) / 180, dx = x - JOINT.x, dy = y - JOINT.y;
    return { x: JOINT.x + dx * Math.cos(a) - dy * Math.sin(a), y: JOINT.y + dx * Math.sin(a) + dy * Math.cos(a), side };
  };
  const anchors: Drawn['anchors'] = {
    eyepiece: turn(136, 70, 'l'), 'body-tube': turn(130, 170, 'l'), nosepiece: turn(118, 247, 'l'), objective: turn(126, 270, 'l'),
    clip: turn(92, 302, 'l'), slide: turn(112, 300, 'l'), stage: turn(72, 316, 'l'), condenser: turn(138, 328, 'l'),
    mirror: turn(132, 375, 'l'), lamp: { x: 130, y: 383, side: 'l' }, base: { x: 96, y: 422, side: 'l' },
    arm: turn(246, 262, 'r'), 'coarse-focus': turn(252, 170, 'r'), 'fine-focus': turn(238, 236, 'r'), diaphragm: turn(184, 346, 'r'),
  };
  delete anchors[variant === 'lamp' ? 'mirror' : 'lamp'];
  return { w: 310, h: 454, body: b, edge: true, anchors };
};

// ── Photosynthesis ──

/** A simple leaf outline (pointing up), its midrib and a few veins; returns the outline path for clipping. */
function leaf(cx: number, cy: number, w: number, h: number) {
  const top: Pt = [cx, cy - h / 2], bot: Pt = [cx, cy + h / 2];
  const d = `M${n(bot[0])},${n(bot[1])} C${n(cx - w * 0.75)},${n(cy + h * 0.2)} ${n(cx - w * 0.55)},${n(cy - h * 0.35)} ${n(top[0])},${n(top[1])} C${n(cx + w * 0.55)},${n(cy - h * 0.35)} ${n(cx + w * 0.75)},${n(cy + h * 0.2)} ${n(bot[0])},${n(bot[1])} Z`;
  let veins = path(`M${n(cx)},${n(bot[1] + 26)} L${n(cx)},${n(bot[1])} L${n(cx)},${n(top[1] + 8)}`, { width: 1.4 });
  for (let k = 0.2; k < 0.9; k += 0.17) {
    const y = bot[1] - h * k, s = w * 0.36 * Math.sin(Math.PI * Math.min(1, k * 1.2));
    veins += path(`M${n(cx)},${n(y)} Q${n(cx - s * 0.6)},${n(y - 8)} ${n(cx - s)},${n(y - 20)} M${n(cx)},${n(y)} Q${n(cx + s * 0.6)},${n(y - 8)} ${n(cx + s)},${n(y - 20)}`, { width: 0.7 });
  }
  return { d, veins };
}

export const photosynthesis: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'variegated-leaf' || variant === 'foil-leaf') {
    const foil = variant === 'foil-leaf';
    let b = '';
    const one = (cx: number, after: boolean) => {
      const L = leaf(cx, 150, 150, 220);
      const clip = `${id}-lf${after ? 'a' : 'b'}`;
      let g = `<clipPath id="${clip}"><path d="${L.d}"/></clipPath>`;
      // Before: green (grey) with white edges (variegated), or green with a foil strip across.
      // After the iodine test: blue-black (black hatch) where starch was made, brown (dots) where it was not.
      const made = after ? '#3c3c3c' : '#a9a9a9';
      const noStarch = (shape: string) => `<g clip-path="url(#${clip})">${shape.replace('FILL', '#fff')}${after ? shape.replace('FILL', fill(id, 'dots')) : ''}</g>`;
      g += `<path d="${L.d}" fill="${made}"/>`;
      if (foil) g += noStarch(`<rect x="${cx - 90}" y="122" width="180" height="46" fill="FILL"/>`);
      else g += noStarch(`<path d="${L.d}" fill="none" stroke="FILL" stroke-width="44"/>`);
      g += `<path d="${L.d}" fill="none" stroke="${INK}" stroke-width="1.6"/>` + L.veins;
      if (foil && !after) g += `<rect x="${cx - 86}" y="122" width="172" height="46" fill="url(#${id}-hatch)" stroke="${INK}" stroke-width="1.4" opacity="0.9"/>` + path(`M${cx - 86},122 L${cx - 86},168 M${cx + 86},122 L${cx + 86},168`, { width: 3 });
      return g;
    };
    b += one(110, false) + one(330, true);
    b += words(110, 300, foil ? 'Leaf partly covered with foil' : 'Variegated leaf at the start', { size: 11.5, bold: true }) + words(110, 314, foil ? '(on a destarched plant, left in light)' : '(green and white parts)', { size: 10 });
    b += words(330, 300, 'After testing with iodine', { size: 11.5, bold: true }) + words(330, 314, '(blue-black: starch; brown: no starch)', { size: 10 });
    b += path('M196,150 L244,150', { width: 1.6, arrow: `${id}-arr` });
    return { w: 440, h: 322, body: b, edge: true, anchors: foil ? {
      foil: { x: 50, y: 145, side: 'l' }, 'uncovered-part': { x: 110, y: 214, side: 'l' }, 'blue-black': { x: 330, y: 214, side: 'r' }, brown: { x: 380, y: 145, side: 'r' },
    } : {
      'green-part': { x: 110, y: 200, side: 'l' }, 'white-part': { x: 52, y: 172, side: 'l' }, 'blue-black': { x: 330, y: 200, side: 'r' }, brown: { x: 392, y: 172, side: 'r' },
    } };
  }
  // Pondweed in light gives off bubbles of oxygen, collected in an inverted test tube.
  let b = beaker(150, 120, 200, 210, 186, '#ececec');
  // Lamp shining on the beaker from the left, with a metre rule for its distance.
  b += `<path d="M30,180 L70,166 L70,234 L30,220 Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>` + circle(76, 200, 12, { fill: '#fff', width: 1.5 });
  b += path('M50,234 L50,330 M24,330 L78,330', { width: 2 });
  for (const dy of [-22, 0, 22]) b += path(`M92,${200 + dy} L140,${200 + dy * 1.2}`, { width: 1, dash: '6 3', arrow: `${id}-arr` });
  b += path('M76,350 L150,350', { width: 1, arrow: `${id}-arr`, both: true }) + words(113, 366, 'distance d', { size: 10.5, italic: true });
  // Inverted funnel over the pondweed, raised on small supports; test tube full of water over its stem.
  b += `<path d="M196,312 L232,256 L232,182 M304,312 L268,256 L268,182" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  b += roundRect(188, 312, 14, 12, 1, { fill: '#555', width: 1 }) + roundRect(298, 312, 14, 12, 1, { fill: '#555', width: 1 });
  b += `<path d="M224,190 L224,64 Q224,54 250,54 Q276,54 276,64 L276,190" fill="#ececec" stroke="${INK}" stroke-width="1.6"/>`;
  b += `<path d="M226,90 L226,66 Q226,56 250,56 Q274,56 274,66 L274,90 Z" fill="#fff"/>` + path('M226,90 L274,90', { width: 0.9 });
  // Elodea: a stem with whorls of small leaves, cut end at the top giving off bubbles.
  b += curve([[248, 318], [252, 286], [246, 250], [250, 216]], 1.8);
  for (const [y, s] of [[300, 1], [282, -1], [264, 1], [246, -1], [228, 1]] as const) for (const k of [-1, 1]) b += ellipse(250 + k * 9, y + (s * k > 0 ? -2 : 2), 9, 3, { fill: '#fff', width: 1, rot: k * 28 });
  for (const [x, y, r] of [[250, 206, 2.6], [252, 188, 2.2], [248, 168, 2.8], [251, 146, 2.2], [249, 124, 2.6], [251, 104, 2.2]] as const) b += circle(x, y, r, { width: 0.9 });
  return { w: 360, h: 372, body: b, edge: true, anchors: {
    lamp: { x: 50, y: 190, side: 'l' }, beaker: { x: 152, y: 260, side: 'l' }, water: { x: 176, y: 220, side: 'l' }, funnel: { x: 210, y: 290, side: 'l' },
    oxygen: { x: 266, y: 72, side: 'r' }, 'test-tube': { x: 276, y: 130, side: 'r' }, bubbles: { x: 252, y: 146, side: 'r' }, pondweed: { x: 260, y: 282, side: 'r' },
  } };
};

// ── Food test in a boiling water bath (Benedict's test for reducing sugar) ──
export const foodTest: Drawer = ({ id }): Drawn => {
  // Tripod and gauze over a Bunsen burner; a beaker of water heated on it; a test tube standing in the water.
  let b = path('M110,300 L96,392 M290,300 L304,392 M200,300 L200,392', { width: 2.4 }) + path('M92,300 L308,300', { width: 3 });
  b += `<path d="M96,296 L304,296" stroke="${INK}" stroke-width="5" stroke-dasharray="2 2"/>`;
  b += beaker(120, 140, 160, 156, 116, '#ececec');
  // Bubbles in the boiling water.
  for (const [x, y] of [[140, 280], [160, 262], [252, 276], [266, 252], [146, 236], [258, 224], [236, 284]] as const) b += circle(x, y, 2.6, { width: 0.8 });
  // Test tube: the food solution with Benedict's solution; a thermometer beside it.
  b += `<path d="M184,100 L184,262 Q184,282 200,282 Q216,282 216,262 L216,100" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`;
  b += `<path d="M186,206 L186,262 Q186,280 200,280 Q214,280 214,262 L214,206 Z" fill="${fill(id, 'dots')}"/>` + path('M186,206 L214,206', { width: 0.9 });
  b += path('M180,100 L220,100', { width: 2 });
  b += roundRect(236, 70, 8, 196, 4, { width: 1.3 }) + circle(240, 264, 6, { fill: INK, width: 0 }) + path('M240,250 L240,140', { width: 2.2 });
  for (let y = 90; y <= 240; y += 15) b += path(`M236,${y} L240,${y}`, { width: 0.8 });
  // Bunsen burner and flame.
  b += roundRect(186, 330, 28, 62, 2, { width: 1.5 }) + roundRect(160, 388, 80, 10, 2, { fill: '#555', width: 1 });
  b += `<path d="M200,326 Q186,312 194,300 Q198,316 202,306 Q206,316 210,300 Q216,312 200,326 Z" fill="#fff" stroke="${INK}" stroke-width="1.3"/>`;
  return { w: 360, h: 400, body: b, edge: true, anchors: {
    'test-tube': { x: 186, y: 140, side: 'l' }, 'food-solution': { x: 196, y: 250, side: 'l' }, 'water-bath': { x: 134, y: 214, side: 'l' }, tripod: { x: 102, y: 352, side: 'l' },
    thermometer: { x: 244, y: 120, side: 'r' }, beaker: { x: 280, y: 200, side: 'r' }, gauze: { x: 286, y: 296, side: 'r' }, 'bunsen-burner': { x: 214, y: 360, side: 'r' },
  } };
};

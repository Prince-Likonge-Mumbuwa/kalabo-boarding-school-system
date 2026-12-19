// @/components/ai/figures/render/scenes/human1.ts — the human body, part 1:
// heart and circulation, digestion and teeth, breathing, kidney and
// nephron. Drawn as O Level textbook diagrams (front views with the
// person's left on the reader's right).
import { INK, n } from '../svg';
import { fill, path, words, type Drawer, type Drawn } from './kit';
import { blob, circle, curve, ellipse, roundRect, smooth as smoothPath, tube, type Pt } from './biokit';

const ar = (id: string) => `${id}-arr`;

// ── Heart (longitudinal section, front view) ──
// The person's right is on the reader's left. Thin-walled right ventricle,
// thick left ventricle and septum; the four valves; the four main vessels
// with arrows for the direction of blood.
export const heart: Drawer = ({ id, variant }): Drawn => {
  // Front view of a longitudinal section, as O Level books and ECZ draw it: the heart's right side
  // is on the viewer's left. Muscle is stippled, blood spaces are white, vessels are open tubes.
  const muscle = fill(id, 'sand');
  const band = (pts: Pt[], w: number) => `<path d="${smoothPath(pts)}" fill="none" stroke="#fff" stroke-width="${n(w)}" stroke-linecap="butt" stroke-linejoin="round"/>`;
  let b = '';
  // Behind the heart: the descending aorta (the body's left = the viewer's right), the pulmonary veins, the venae cavae.
  b += tube([[404, 118], [410, 170], [412, 236]], 26);
  b += tube([[456, 182], [420, 184], [372, 190]], 14) + tube([[456, 222], [422, 222], [370, 218]], 14);
  b += tube([[130, 120], [132, 166]], 30);
  b += tube([[26, 330], [62, 296], [100, 258], [114, 240]], 26);
  // The heart: outer wall, then the four chambers. The left ventricle's wall is about three times the right's.
  const outer: Pt[] = [[98, 176], [122, 150], [170, 146], [226, 158], [290, 150], [350, 146], [384, 172], [394, 234], [380, 306], [340, 378], [284, 436], [252, 454], [224, 436], [160, 374], [110, 306], [90, 240]];
  b += blob(outer, muscle, 2.2);
  const RA: Pt[] = [[108, 186], [134, 162], [176, 164], [200, 188], [200, 232], [178, 252], [130, 254], [106, 222]];
  const LA: Pt[] = [[286, 176], [320, 160], [358, 168], [376, 198], [368, 234], [336, 250], [298, 246], [282, 210]];
  const RV: Pt[] = [[112, 280], [156, 270], [204, 276], [214, 312], [220, 372], [214, 414], [184, 394], [138, 340], [114, 306]];
  const LV: Pt[] = [[264, 284], [300, 276], [336, 286], [344, 318], [328, 360], [294, 396], [264, 410], [252, 370], [254, 316]];
  for (const c of [RA, LA, RV, LV]) b += blob(c, '#fff', 1.3);
  // Openings: atrium into ventricle (through the valves), veins into the atria.
  b += band([[154, 246], [156, 280]], 42) + band([[316, 242], [314, 286]], 40);
  b += band([[131, 146], [132, 176]], 28) + band([[106, 246], [120, 232]], 22) + band([[356, 190], [380, 190]], 12) + band([[354, 218], [378, 218]], 12);
  // Ascending aorta: out of the top of the left ventricle, up between the atria, arching over to the body's left.
  b += tube([[272, 300], [270, 240], [266, 170], [270, 112], [292, 70], [336, 50], [380, 62], [400, 94], [404, 122]], 26);
  b += band([[272, 302], [271, 276]], 24);
  b += tube([[304, 62], [300, 34], [298, 6]], 9) + tube([[334, 52], [334, 26], [336, 4]], 9) + tube([[364, 54], [370, 28], [376, 6]], 9);
  // Pulmonary artery: out of the right ventricle, in front of the aorta, then one branch to each lung.
  b += tube([[196, 296], [198, 240], [204, 180], [216, 138], [236, 116]], 22);
  b += tube([[226, 124], [190, 106], [140, 100], [70, 102]], 14) + tube([[232, 118], [270, 122], [306, 128], [338, 134]], 14);
  b += band([[196, 298], [196, 270]], 20);
  // The right pulmonary artery passes behind the superior vena cava.
  b += tube([[130, 4], [130, 128]], 30);
  // Atrioventricular valves: flaps held by tendons to papillary muscles on the ventricle wall.
  const flap = (x1: number, y1: number, x2: number, y2: number, bend: number) => path(`M${x1},${y1} Q${(x1 + x2) / 2 + bend},${(y1 + y2) / 2} ${x2},${y2}`, { width: 3.4 });
  const cord = (x1: number, y1: number, x2: number, y2: number) => path(`M${x1},${y1} L${x2},${y2}`, { width: 0.8 });
  const papilla = (x: number, y: number, rot: number) => ellipse(x, y, 8, 5, { fill: muscle, width: 1.1, rot });
  b += flap(133, 254, 146, 292, -3) + flap(178, 252, 166, 294, 3) + cord(146, 292, 148, 330) + cord(166, 294, 172, 332) + papilla(148, 335, 35) + papilla(176, 337, -30);
  b += flap(296, 246, 304, 290, -3) + flap(336, 250, 324, 292, 3) + cord(304, 290, 294, 326) + cord(324, 292, 314, 328) + papilla(292, 331, 25) + papilla(316, 333, -25);
  // Semilunar valves: pockets at the bases of the two arteries.
  b += path('M260,276 Q266,288 272,276 M272,276 Q278,288 284,276', { width: 1.8 });
  b += path('M185,270 Q190,282 196,270 M196,270 Q202,282 207,270', { width: 1.8 });
  if (variant === 'flow') {
    // Direction of blood flow: deoxygenated blood (dashed) through the right side, oxygenated (solid) through the left.
    const ar = (d: string, dash?: string) => path(d, { width: 1.4, arrow: `${id}-arr`, dash });
    b += ar('M130,20 L130,60', '4 3') + ar('M36,322 L66,294', '4 3') + ar('M154,222 L156,262', '4 3') + ar('M190,372 L198,312', '4 3') + ar('M199,246 L203,190', '4 3') + ar('M140,101 L84,102', '4 3');
    b += ar('M448,182 L424,184') + ar('M448,222 L424,222') + ar('M326,212 L318,260') + ar('M276,370 L272,306') + ar('M270,240 L267,182') + ar('M402,94 L404,118');
  }
  return { w: 460, h: 458, body: b, edge: true, anchors: {
    'vena-cava': { x: 130, y: 40, side: 'l' }, 'pulmonary-artery': { x: 92, y: 102, side: 'l' }, 'right-atrium': { x: 152, y: 204, side: 'l' },
    'tricuspid-valve': { x: 138, y: 270, side: 'l' }, tendons: { x: 147, y: 312, side: 'l' }, 'right-ventricle': { x: 180, y: 366, side: 'l' }, 'inferior-vena-cava': { x: 50, y: 308, side: 'l' },
    aorta: { x: 356, y: 54, side: 'r' }, 'pulmonary-vein': { x: 440, y: 222, side: 'r' }, 'left-atrium': { x: 340, y: 212, side: 'r' }, 'semilunar-valve': { x: 280, y: 280, side: 'r' },
    'bicuspid-valve': { x: 330, y: 268, side: 'r' }, 'left-ventricle': { x: 302, y: 340, side: 'r' }, septum: { x: 236, y: 400, side: 'r' }, 'muscle-wall': { x: 362, y: 316, side: 'r' },
  } };
};

// ── Double circulation (schematic) ──
export const circulation: Drawer = ({ id }): Drawn => {
  let b = '';
  const box = (x: number, y: number, w: number, h: number, t: string) => roundRect(x, y, w, h, 8) + words(x + w / 2, y + h / 2 + 4, t, { size: 12, bold: true });
  b += box(120, 10, 160, 44, 'Lungs');
  b += roundRect(150, 140, 100, 90, 6, { fill: fill(id, 'sand') });
  b += `<line x1="200" y1="140" x2="200" y2="230" stroke="${INK}" stroke-width="2"/><line x1="150" y1="185" x2="250" y2="185" stroke="${INK}" stroke-width="1"/>`;
  b += words(175, 168, 'RA', { size: 11, bold: true }) + words(225, 168, 'LA', { size: 11, bold: true }) + words(175, 212, 'RV', { size: 11, bold: true }) + words(225, 212, 'LV', { size: 11, bold: true });
  b += box(100, 300, 90, 40, 'Liver') + box(100, 380, 90, 40, 'Gut') + box(230, 340, 90, 40, 'Kidneys') + box(130, 450, 140, 40, 'Rest of body');
  const line = (d: string) => path(d, { width: 1.6, arrow: ar(id) });
  b += line('M170,200 L130,200 L130,35 L118,35') + line('M282,35 L270,35 L270,160 L252,160');
  b += line('M240,232 L240,260 L340,260 L340,470 L272,470') + line('M128,470 L60,470 L60,160 L148,160');
  b += line('M340,300 L250,300 L250,320 L192,320') + line('M145,380 L145,342') + line('M100,320 L60,320');
  b += line('M340,360 L322,360') + line('M230,370 L60,370') + line('M340,400 L192,400');
  return { w: 380, h: 500, body: b, edge: true, anchors: {
    'pulmonary-artery': { x: 130, y: 110, side: 'l' }, 'pulmonary-vein': { x: 270, y: 110, side: 'r' }, aorta: { x: 340, y: 230, side: 'r' },
    'vena-cava': { x: 60, y: 230, side: 'l' }, 'hepatic-artery': { x: 220, y: 300, side: 'r' }, 'hepatic-portal-vein': { x: 145, y: 362, side: 'l' },
    'hepatic-vein': { x: 80, y: 320, side: 'l' }, 'renal-artery': { x: 331, y: 360, side: 'r' }, 'renal-vein': { x: 120, y: 370, side: 'l' },
  } };
};

// ── Digestive system ──
export const digestiveSystem: Drawer = ({ id }): Drawn => {
  // Front view, as ECZ draws the alimentary canal: the body's right on the viewer's left.
  const sand = fill(id, 'sand'), dots = fill(id, 'dots');
  let b = '';
  // A stippled organ on a white base, so nothing behind it shows through.
  const solid = (pts: Pt[], f: string, w = 1.5) => blob(pts, '#fff', w) + blob(pts, f, w);
  // Head (front) with the mouth and the salivary glands below the ears.
  b += blob([[180, 10], [212, 18], [226, 52], [220, 90], [200, 112], [180, 118], [160, 112], [140, 90], [134, 52], [148, 18]], '#fff', 1.5);
  b += path('M166,92 Q180,100 194,92', { width: 1.6 }) + path('M168,92 Q180,96 192,92', { width: 0.8 });
  for (const s of [-1, 1]) b += ellipse(180 + s * 40, 92, 9, 13, { fill: sand, width: 1.2, rot: s * 10 });
  // Oesophagus down the neck and chest, behind the liver, into the stomach.
  b += tube([[180, 104], [182, 160], [188, 220], [204, 252]], 11);
  // Large intestine: caecum, ascending, transverse, descending colon, then the rectum and anus.
  b += tube([[124, 500], [114, 450], [110, 400], [118, 378], [170, 372], [230, 370], [262, 378], [266, 420], [262, 470], [240, 506], [204, 516], [190, 536], [190, 570]], 24);
  b += tube([[118, 506], [124, 522], [134, 532]], 7);                                       // appendix
  b += path('M182,572 L198,572', { width: 2.2 });                                           // anus
  // Small intestine (ileum): coiled in the middle, opening into the caecum.
  b += tube([[212, 366], [238, 392], [206, 402], [150, 398], [140, 420], [216, 424], [240, 442], [190, 452], [146, 446], [140, 466], [182, 478], [228, 472], [214, 492], [160, 494], [134, 490]], 11);
  // Duodenum: a C-shaped loop from the stomach, round the head of the pancreas.
  b += tube([[222, 318], [204, 322], [186, 330], [178, 346], [188, 362], [212, 360]], 12);
  // Pancreas in the loop of the duodenum, stretching across under the stomach.
  b += solid([[188, 338], [210, 332], [244, 330], [272, 324], [278, 334], [250, 342], [214, 348], [194, 350]], dots, 1.3);
  // Stomach: a J-shaped bag on the body's left.
  b += blob([[200, 250], [226, 234], [264, 242], [282, 274], [272, 304], [244, 320], [220, 322], [214, 306], [234, 294], [240, 274], [220, 262]], '#fff', 1.5);
  // Liver: the largest organ, on the body's right, over the top of the stomach; the gall bladder beneath it.
  b += solid([[92, 236], [130, 212], [188, 208], [236, 220], [250, 240], [222, 254], [182, 264], [140, 280], [104, 276], [88, 256]], sand, 1.5);
  b += blob([[146, 272], [160, 268], [168, 282], [160, 298], [146, 296], [142, 284]], '#fff', 1.2);
  b += curve([[158, 298], [168, 314], [184, 328]], 2.2);                                    // bile duct into the duodenum
  return { w: 360, h: 580, body: b, edge: true, anchors: {
    mouth: { x: 194, y: 93, side: 'r' }, 'salivary-gland': { x: 140, y: 92, side: 'l' }, oesophagus: { x: 183, y: 170, side: 'l' }, liver: { x: 118, y: 248, side: 'l' },
    'gall-bladder': { x: 152, y: 286, side: 'l' }, 'bile-duct': { x: 166, y: 311, side: 'l' }, duodenum: { x: 180, y: 346, side: 'l' }, 'large-intestine': { x: 112, y: 430, side: 'l' },
    appendix: { x: 128, y: 526, side: 'l' }, stomach: { x: 260, y: 270, side: 'r' }, pancreas: { x: 262, y: 332, side: 'r' }, 'small-intestine': { x: 214, y: 424, side: 'r' },
    rectum: { x: 190, y: 552, side: 'r' }, anus: { x: 198, y: 572, side: 'r' },
  } };
};


// ── Tooth (longitudinal section of a molar) ──
export const tooth: Drawer = ({ id, variant }): Drawn => {
  let b = `<rect x="30" y="200" width="240" height="185" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1"/>`;
  const gum = (s: number) => blob([[150 + s * 110, 150], [150 + s * 52, 158], [150 + s * 46, 176], [150 + s * 44, 205], [150 + s * 110, 205]].map(([x, y]) => [x, y] as Pt), fill(id, 'sand'), 1.2);
  b += gum(-1) + gum(1);
  if (variant === 'incisor') {
    const T: Pt[] = [[125, 40], [150, 30], [175, 40], [185, 120], [180, 180], [172, 260], [160, 335], [150, 350], [140, 335], [128, 260], [120, 180], [115, 120]];
    b += blob(T, fill(id, 'dots'), 1.5);
    b += blob([[126, 38], [150, 28], [174, 38], [184, 120], [181, 165], [168, 165], [170, 120], [162, 52], [138, 52], [130, 120], [132, 165], [119, 165], [116, 120]], '#fff', 1.2);
    b += blob([[144, 80], [156, 80], [160, 170], [156, 260], [150, 330], [144, 260], [140, 170]], '#fff', 1.2);
    b += path('M150,95 L150,335', { width: 0.8, dash: '3 2' });
    return { w: 300, h: 390, body: b, edge: true, anchors: {
      enamel: { x: 178, y: 80, side: 'r' }, dentine: { x: 128, y: 120, side: 'l' }, 'pulp-cavity': { x: 150, y: 140, side: 'r' }, gum: { x: 70, y: 175, side: 'l' },
      cement: { x: 174, y: 250, side: 'r' }, 'jaw-bone': { x: 60, y: 300, side: 'l' }, 'nerves-blood-vessels': { x: 150, y: 300, side: 'r' },
    } };
  }
  const T: Pt[] = [[95, 125], [100, 80], [118, 62], [140, 80], [160, 82], [182, 62], [200, 80], [205, 125], [198, 175], [190, 215], [195, 260], [188, 320], [180, 345], [168, 330], [162, 275], [150, 245], [138, 275], [132, 330], [120, 345], [108, 320], [105, 260], [110, 215], [102, 175]];
  // Cement: a thick outer layer on the roots only (clipped below the gum line)
  b += `<defs><clipPath id="${id}-roots"><rect x="0" y="178" width="300" height="220"/></clipPath></defs><path d="${curvePath(T)}" fill="none" stroke="${INK}" stroke-width="5" clip-path="url(#${id}-roots)"/>`;
  b += blob(T, fill(id, 'dots'), 1.4);
  b += blob([[95, 125], [100, 80], [118, 62], [140, 80], [160, 82], [182, 62], [200, 80], [205, 125], [201, 168], [188, 162], [190, 122], [186, 94], [180, 80], [162, 98], [138, 98], [120, 80], [114, 94], [110, 122], [112, 162], [99, 168]], '#fff', 1.3);
  b += blob([[132, 120], [150, 112], [168, 120], [172, 175], [170, 215], [176, 270], [178, 325], [172, 330], [164, 275], [156, 240], [150, 232], [144, 240], [136, 275], [128, 330], [122, 325], [124, 270], [130, 215], [128, 175]], '#fff', 1.2);
  for (const s of [-1, 1]) b += curve([[150 + s * 6, 140], [150 + s * 10, 210], [150 + s * 22, 280], [150 + s * 26, 335], [150 + s * 28, 360]], 0.9, { dash: '3 2' });
  return { w: 300, h: 390, body: b, edge: true, anchors: {
    enamel: { x: 200, y: 100, side: 'r' }, dentine: { x: 120, y: 140, side: 'l' }, 'pulp-cavity': { x: 158, y: 150, side: 'r' }, gum: { x: 70, y: 175, side: 'l' },
    cement: { x: 194, y: 290, side: 'r' }, 'jaw-bone': { x: 60, y: 300, side: 'l' }, 'nerves-blood-vessels': { x: 171, y: 300, side: 'r' },
    crown: { x: 150, y: 70, side: 'l' }, root: { x: 120, y: 330, side: 'l' },
  } };
};
const curvePath = (pts: Pt[]) => { let s = ''; pts.forEach(([x, y], i) => { s += `${i ? 'L' : 'M'}${n(x)},${n(y)} `; }); return s + 'Z'; };

// ── Respiratory system ──
export const respiratorySystem: Drawer = ({ id }): Drawn => {
  let b = '';
  // Chest wall with ribs (in section) and intercostal muscles
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) { const y = 110 + k * 38; b += ellipse(210 + s * 168, y, 7, 11, { fill: fill(id, 'hatch'), width: 1.1 }); if (k < 6) b += path(`M${210 + s * 168},${y + 11} L${210 + s * 168},${y + 27}`, { width: 3, color: INK, dash: '2 2' }); }
  }
  // Lungs with pleural membranes
  const R: Pt[] = [[100, 115], [165, 92], [192, 140], [195, 320], [150, 352], [78, 365], [60, 300], [64, 180]];
  const L: Pt[] = R.map(([x, y]) => [420 - x, y] as Pt);
  L[3] = [222, 250]; L[4] = [255, 300];
  for (const lung of [R, L]) { b += blob(lung.map(([x, y]) => [210 + (x - 210) * 1.03, 230 + (y - 230) * 1.03] as Pt), '#fff', 0.9); b += blob(lung, fill(id, 'sand'), 1.3); }
  b += curve([[66, 210], [130, 220], [190, 180]], 1) + curve([[64, 290], [140, 270], [195, 300]], 1) + curve([[355, 230], [290, 240], [230, 200]], 1);
  // Trachea with cartilage rings, larynx, bronchi and bronchioles
  b += tube([[210, 20], [210, 170]], 26);
  for (let y = 40; y < 168; y += 10) b += path(`M199,${y} Q210,${y + 3} 221,${y}`, { width: 2 });
  b += roundRect(193, 8, 34, 28, 6, { width: 1.5 });
  b += tube([[210, 168], [178, 186], [150, 215]], 16) + tube([[210, 168], [242, 186], [270, 215]], 16);
  const branch = (x: number, y: number, dx: number, depth: number, len: number): string => {
    if (!depth) return '';
    const x1 = x + dx * len * 0.7, y1 = y + len;
    return path(`M${n(x)},${n(y)} L${n(x1)},${n(y1)}`, { width: depth * 1.1 }) + branch(x1, y1, dx * 1.3, depth - 1, len * 0.7) + branch(x1, y1, -dx * 0.4, depth - 1, len * 0.7);
  };
  b += branch(150, 215, -0.6, 4, 50) + branch(270, 215, 0.6, 4, 50);
  b += `<path d="M40,395 C100,345 165,352 210,372 C255,352 320,345 380,395" fill="none" stroke="${INK}" stroke-width="3"/>`;
  return { w: 420, h: 405, body: b, edge: true, anchors: {
    larynx: { x: 227, y: 22, side: 'r' }, trachea: { x: 221, y: 100, side: 'r' }, 'cartilage-ring': { x: 199, y: 80, side: 'l' },
    bronchus: { x: 244, y: 190, side: 'r' }, bronchiole: { x: 310, y: 300, side: 'r' }, lung: { x: 100, y: 250, side: 'l' }, 'pleural-membrane': { x: 64, y: 165, side: 'l' },
    rib: { x: 35, y: 224, side: 'l' }, 'intercostal-muscle': { x: 42, y: 243, side: 'l' }, diaphragm: { x: 120, y: 357, side: 'l' },
  } };
};

// ── Alveolus and capillary (gaseous exchange) ──
export const alveolus: Drawer = ({ id }): Drawn => {
  let b = circle(170, 140, 100, { width: 2 }) + circle(170, 140, 94, { width: 0.8, dash: '3 3', fill: 'none' });
  b += tube([[40, 260], [160, 252], [262, 210], [300, 120], [280, 40]], 26, { fill: '#fff' });
  for (const [x, y] of [[90, 257], [150, 254], [215, 238], [262, 190], [292, 130], [290, 70]] as const) b += ellipse(x, y, 8, 5, { fill: fill(id, 'sand'), width: 1 });
  b += words(150, 120, 'air', { size: 13, italic: true });
  b += path('M150,165 L190,210', { width: 1.4, arrow: ar(id) }) + words(150, 183, 'O₂', { size: 12, bold: true, anchor: 'end' });
  b += path('M250,175 L215,150', { width: 1.4, arrow: ar(id) }) + words(250, 150, 'CO₂', { size: 12, bold: true });
  b += path('M60,275 L40,275', { width: 1.2, arrow: ar(id) });
  return { w: 330, h: 290, body: b, edge: true, anchors: {
    alveolus: { x: 120, y: 90, side: 'l' }, 'alveolar-wall': { x: 72, y: 130, side: 'l' }, 'moisture-film': { x: 80, y: 170, side: 'l' },
    capillary: { x: 300, y: 120, side: 'r' }, 'red-blood-cell': { x: 292, y: 130, side: 'r' }, oxygen: { x: 170, y: 188, side: 'l' }, 'carbon-dioxide': { x: 232, y: 162, side: 'r' },
  } };
};

// ── Kidney ──
function kidneyShape(cx: number, cy: number, s: number, flip = false): Pt[] {
  const k: Pt[] = [[0, -150], [70, -135], [100, -90], [90, -40], [62, -10], [90, 35], [100, 85], [65, 140], [0, 160], [-70, 130], [-100, 70], [-105, 0], [-95, -70], [-60, -125]];
  return k.map(([x, y]) => [cx + (flip ? -x : x) * s, cy + y * s] as Pt);
}
export const kidney: Drawer = ({ id, variant }): Drawn => {
  if (variant === 'urinary-system') {
    let b = tube([[195, 20], [195, 330]], 20) + tube([[228, 20], [228, 330]], 22);
    b += tube([[195, 118], [140, 118]], 9) + tube([[195, 118], [290, 118]], 9) + tube([[228, 152], [140, 152]], 10) + tube([[228, 152], [290, 152]], 10);
    b += blob(kidneyShape(95, 140, 0.55, true), fill(id, 'sand'), 1.5) + blob(kidneyShape(330, 140, 0.55), fill(id, 'sand'), 1.5);
    b += tube([[122, 160], [150, 230], [190, 330]], 7) + tube([[302, 160], [270, 230], [232, 330]], 7);
    b += blob([[160, 330], [212, 312], [262, 330], [262, 372], [212, 392], [160, 372]], '#fff', 1.6);
    b += tube([[212, 390], [212, 425]], 8);
    return { w: 420, h: 430, body: b, edge: true, anchors: {
      kidney: { x: 60, y: 140, side: 'l' }, ureter: { x: 150, y: 232, side: 'l' }, bladder: { x: 175, y: 360, side: 'l' }, urethra: { x: 212, y: 412, side: 'l' },
      aorta: { x: 195, y: 60, side: 'l' }, 'vena-cava': { x: 228, y: 60, side: 'r' }, 'renal-artery': { x: 270, y: 118, side: 'r' }, 'renal-vein': { x: 270, y: 152, side: 'r' },
    } };
  }
  const cx = 190, cy = 185;
  let b = tube([[255, 158], [330, 146], [420, 140]], 14) + tube([[258, 178], [330, 176], [420, 178]], 16) + tube([[262, 198], [300, 240], [312, 330], [318, 380]], 12);
  b += blob(kidneyShape(cx, cy, 1), fill(id, 'dots'), 1.8);
  // Medulla: pyramids pointing to the pelvis
  for (const deg of [-125, -90, -55, 125, 90, 55, 180, 155, -155]) {
    const a = (deg * Math.PI) / 180, bx = cx - 10 + 70 * Math.cos(a) * 1.05, by = cy + 100 * Math.sin(a) * 0.95;
    const tipx = cx + 18 + 30 * Math.cos(a) * 0.6, tipy = cy + 40 * Math.sin(a) * 0.6;
    const px = -Math.sin(a) * 18, py = Math.cos(a) * 18;
    b += `<path d="M${n(bx + px)},${n(by + py)} L${n(tipx)},${n(tipy)} L${n(bx - px)},${n(by - py)} Q${n(bx + Math.cos(a) * 6)},${n(by + Math.sin(a) * 6)} ${n(bx + px)},${n(by + py)} Z" fill="${fill(id, 'vlines')}" stroke="${INK}" stroke-width="1"/>`;
  }
  b += blob([[cx + 5, cy - 50], [cx + 45, cy - 30], [cx + 72, cy - 8], [cx + 74, cy + 12], [cx + 45, cy + 30], [cx + 5, cy + 50], [cx + 22, cy]], '#fff', 1.3);
  return { w: 420, h: 390, body: b, edge: true, anchors: {
    cortex: { x: cx - 92, y: cy + 10, side: 'l' }, medulla: { x: cx - 50, y: cy - 60, side: 'l' }, pyramid: { x: cx - 45, y: cy + 70, side: 'l' }, pelvis: { x: cx + 40, y: cy, side: 'l' },
    'renal-artery': { x: 360, y: 143, side: 'r' }, 'renal-vein': { x: 360, y: 177, side: 'r' }, ureter: { x: 310, y: 300, side: 'r' }, capsule: { x: cx + 70, y: cy - 135, side: 'r' },
  } };
};

// ── Nephron ──
export const nephron: Drawer = ({ id }): Drawn => {
  let b = `<line x1="10" y1="190" x2="430" y2="190" stroke="${INK}" stroke-width="0.8" stroke-dasharray="6 4"/>`;
  b += words(20, 182, 'cortex', { size: 10, italic: true, anchor: 'start' }) + words(20, 206, 'medulla', { size: 10, italic: true, anchor: 'start' });
  b += tube([[360, 20], [360, 410]], 14); // collecting duct
  // Proximal convoluted tubule → loop of Henle → distal convoluted tubule → collecting duct
  b += tube([[110, 112], [150, 120], [160, 90], [190, 110], [175, 140], [210, 150], [215, 175], [210, 260], [210, 360], [225, 385], [245, 360], [245, 250], [250, 170], [270, 140], [300, 150], [290, 110], [320, 95], [355, 100]], 9);
  // Bowman's capsule round the glomerulus
  b += `<path d="M110,112 C110,70 40,60 40,100 C40,140 100,150 110,128" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M110,112 C110,70 40,60 40,100 C40,140 100,150 110,128" fill="#fff" stroke="#fff" stroke-width="2.4"/>`;
  b += curve([[60, 90], [75, 80], [85, 95], [70, 108], [62, 98], [80, 110], [92, 98], [80, 88]], 2.4);
  b += tube([[20, 40], [55, 72], [68, 86]], 8) + tube([[88, 96], [110, 60], [150, 40]], 5);
  for (let t = 0; t < 6; t++) b += curve([[150 + t * 6, 40 + t * 25], [205 + t * 3, 120 + t * 28], [240 - t * 2, 180 + t * 30]], 0.7, { dash: '3 3' });
  b += path('M360,385 L360,405', { width: 1.2, arrow: ar(id) });
  return { w: 440, h: 420, body: b, edge: true, anchors: {
    'afferent-arteriole': { x: 35, y: 55, side: 'l' }, glomerulus: { x: 75, y: 95, side: 'l' }, 'bowmans-capsule': { x: 45, y: 125, side: 'l' },
    'efferent-arteriole': { x: 125, y: 50, side: 'r' }, 'proximal-tubule': { x: 178, y: 128, side: 'r' }, 'loop-of-henle': { x: 228, y: 384, side: 'r' },
    'distal-tubule': { x: 300, y: 140, side: 'r' }, 'collecting-duct': { x: 367, y: 260, side: 'r' }, capillary: { x: 205, y: 120, side: 'l' },
  } };
};


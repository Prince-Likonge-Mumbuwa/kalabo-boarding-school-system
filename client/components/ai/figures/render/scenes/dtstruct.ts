// @/components/ai/figures/render/scenes/dtstruct.ts — Design and Technology
// structures and systems: frame structures (a roof truss, a bridge truss,
// a wall bracket with its tie and strut, a braced tank stand), a car's
// hydraulic brake, the windlass, and workshop safety signs with the
// recycling symbol.
import { INK, n } from '../svg';
import { GREY, area, arrow, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, roundRect } from './biokit';

const member = (x1: number, y1: number, x2: number, y2: number, w = 7) => path(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, { width: w }) + path(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, { width: w - 3, color: '#fff' });
const joint = (x: number, y: number) => circle(x, y, 4, { fill: '#fff', width: 1.3 });
/** A pinned support (triangle on hatched ground) or a roller. */
function support(id: string, x: number, y: number, roller = false) {
  let s = path(`M${x},${y} L${x - 14},${y + 22} L${x + 14},${y + 22} Z`, { width: 1.4, fill: '#fff' });
  if (roller) s += circle(x - 7, y + 27, 4, { fill: '#fff', width: 1.2 }) + circle(x + 7, y + 27, 4, { fill: '#fff', width: 1.2 });
  const g = roller ? y + 31 : y + 22;
  return s + area(`M${x - 24},${g} L${x + 24},${g} L${x + 24},${g + 8} L${x - 24},${g + 8} Z`, fill(id, 'hatch'), { stroke: false }) + path(`M${x - 24},${g} L${x + 24},${g}`, { width: 1.4 });
}

// ── Frame structures ──
export const structure: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  if (variant === 'bridge-truss') {
    // Warren truss: top chord in compression, bottom chord in tension, diagonals alternate.
    const xs = [40, 120, 200, 280, 360, 440], yT = 80, yB = 180;
    b += member(80, yT, 400, yT) + member(40, yB, 440, yB);
    for (let i = 0; i < 5; i++) b += member(xs[i], yB, xs[i] + 40, yT) + member(xs[i] + 40, yT, xs[i + 1], yB);
    for (const x of xs) b += joint(x, yB);
    for (let x = 80; x <= 400; x += 80) b += joint(x, yT);
    b += support(id, 40, yB + 4) + support(id, 440, yB + 4, true);
    b += arrow(id, 240, 20, 240, yT - 6, { width: 2.4 }) + words(252, 34, 'load', { size: 11, anchor: 'start' });
    const anchors: Drawn['anchors'] = { 'top-member': { x: 160, y: yT, side: 't' }, 'bottom-member': { x: 320, y: yB, side: 'b' }, diagonal: { x: 140, y: 130, side: 'l' }, 'fixed-support': { x: 40, y: yB + 20, side: 'l' }, 'roller-support': { x: 440, y: yB + 24, side: 'r' }, load: { x: 240, y: 50, side: 'r' } };
    return { w: 480, h: 240, body: b, anchors };
  }
  if (variant === 'wall-bracket') {
    // A shelf bracket: the top member (tie) is pulled, the sloping member (strut) is pushed.
    b += area('M30,20 L60,20 L60,280 L30,280 Z', fill(id, 'bricks'), { width: 1.4 });
    b += member(60, 80, 300, 80) + member(60, 240, 300, 80) + joint(60, 80) + joint(60, 240) + joint(300, 80);
    b += arrow(id, 300, 100, 300, 170, { width: 2.4 }) + words(310, 150, 'load', { size: 11, anchor: 'start' });
    const anchors: Drawn['anchors'] = { tie: { x: 190, y: 80, side: 't' }, strut: { x: 180, y: 160, side: 'b' }, wall: { x: 34, y: 260, side: 'l' }, load: { x: 300, y: 140, side: 'r' }, joint: { x: 300, y: 80, side: 'r' } };
    return { w: 360, h: 300, body: b, anchors };
  }
  if (variant === 'tank-stand') {
    // A water tank on a steel stand; diagonal braces make triangles so the frame cannot sway.
    b += roundRect(70, 20, 220, 90, 10, { fill: '#fff', width: 1.6 }) + path('M80,46 L280,46', { width: 0.7, dash: '4 3' }) + words(180, 80, 'water tank', { size: 11, italic: true });
    b += member(60, 116, 300, 116, 9);
    b += member(80, 120, 80, 330) + member(280, 120, 280, 330) + member(80, 220, 280, 220);
    b += member(80, 120, 280, 220, 5) + member(280, 120, 80, 220, 5) + member(80, 220, 280, 330, 5) + member(280, 220, 80, 330, 5);
    b += area('M50,330 L110,330 L110,350 L50,350 Z', GREY, { width: 1.3 }) + area('M250,330 L310,330 L310,350 L250,350 Z', GREY, { width: 1.3 });
    const anchors: Drawn['anchors'] = { tank: { x: 288, y: 60, side: 'r' }, platform: { x: 300, y: 116, side: 'r' }, leg: { x: 80, y: 280, side: 'l' }, brace: { x: 230, y: 195, side: 'r' }, rail: { x: 280, y: 220, side: 'r' }, footing: { x: 52, y: 342, side: 'l' } };
    return { w: 360, h: 370, body: b, anchors };
  }
  // King-post roof truss on two walls.
  const L = 40, R = 440, yB = 220, yT = 70, mx = (L + R) / 2;
  b += member(L, yB, mx, yT) + member(mx, yT, R, yB) + member(L, yB, R, yB) + member(mx, yT, mx, yB);
  b += member(mx, yB, (L + mx) / 2 + 10, (yB + yT) / 2 + 6, 6) + member(mx, yB, (R + mx) / 2 - 10, (yB + yT) / 2 + 6, 6);
  for (const [x, y] of [[L, yB], [R, yB], [mx, yT], [mx, yB]]) b += area(`M${x - 10},${y - 10} L${x + 10},${y - 10} L${x + 10},${y + 10} L${x - 10},${y + 10} Z`, GREY, { width: 0.9 });   // gusset plates
  b += area(`M${L - 20},${yB + 6} L${L + 30},${yB + 6} L${L + 30},${yB + 80} L${L - 20},${yB + 80} Z`, fill(id, 'bricks'), { width: 1.3 }) + area(`M${R - 30},${yB + 6} L${R + 20},${yB + 6} L${R + 20},${yB + 80} L${R - 30},${yB + 80} Z`, fill(id, 'bricks'), { width: 1.3 });
  const anchors: Drawn['anchors'] = { rafter: { x: 130, y: 145, side: 'l' }, 'tie-beam': { x: 330, y: yB, side: 'b' }, 'king-post': { x: mx, y: 140, side: 'r' }, strut: { x: 300, y: 172, side: 'r' }, gusset: { x: mx, y: yT - 10, side: 't' }, wall: { x: R + 20, y: yB + 50, side: 'r' } };
  return { w: 480, h: 310, body: b, anchors };
};

// ── Car hydraulic (drum) brake ──
export const carBrake: Drawer = ({ id }): Drawn => {
  let b = '';
  // Pedal: a lever pivoted at the top pushes the master cylinder piston.
  b += circle(60, 60, 5, { fill: '#fff', width: 1.4 }) + path('M60,60 L80,200', { width: 6 }) + path('M60,60 L80,200', { width: 3, color: '#fff' }) + roundRect(62, 196, 40, 12, 3, { fill: GREY, width: 1.3 });
  b += path('M66,100 L120,100', { width: 3 });                                                                              // push rod
  b += area('M120,84 L240,84 L240,116 L120,116 Z', '#fff', { width: 1.6 }) + area('M124,88 L144,88 L144,112 L124,112 Z', GREY, { width: 1.2 }) + area('M144,88 L236,88 L236,112 L144,112 Z', fill(id, 'water'), { stroke: false });
  // Pipe to the wheel cylinder inside the drum.
  b += path('M240,100 L300,100 L300,40 L420,40 L420,124', { width: 4 }) + path('M240,100 L300,100 L300,40 L420,40 L420,124', { width: 1.6, color: '#fff' });
  // Drum, shoes, wheel cylinder with two pistons, return spring.
  b += circle(420, 200, 92, { fill: '#fff', width: 2 }) + circle(420, 200, 82, { width: 1 });
  b += area('M392,138 L448,138 L448,156 L392,156 Z', '#fff', { width: 1.4 }) + area('M398,140 L410,140 L410,154 L398,154 Z', GREY, { stroke: false }) + area('M430,140 L442,140 L442,154 L430,154 Z', GREY, { stroke: false });
  b += path('M392,150 A72,72 0 0,0 404,268', { width: 9 }) + path('M448,150 A72,72 0 0,1 436,268', { width: 9 });
  b += path('M388,150 A76,76 0 0,0 400,272', { width: 3, color: GREY }) + path('M452,150 A76,76 0 0,1 440,272', { width: 3, color: GREY });   // linings
  b += path('M404,262 q4,-8 8,0 q4,8 8,0 q4,-8 8,0 q4,8 8,0', { width: 1.4 }) + circle(420, 200, 10, { fill: '#fff', width: 1.3 });
  const anchors: Drawn['anchors'] = {
    pedal: { x: 82, y: 202, side: 'l' }, pivot: { x: 60, y: 58, side: 'l' }, 'master-cylinder': { x: 180, y: 84, side: 't' }, 'brake-fluid': { x: 200, y: 108, side: 'b' }, pipe: { x: 360, y: 40, side: 't' },
    'wheel-cylinder': { x: 448, y: 146, side: 'r' }, 'brake-shoe': { x: 446, y: 210, side: 'r' }, lining: { x: 396, y: 220, side: 'l' }, drum: { x: 500, y: 240, side: 'r' }, 'return-spring': { x: 420, y: 262, side: 'b' },
  };
  return { w: 540, h: 310, body: b, anchors };
};

// ── Windlass (wheel and axle) ──
export const windlass: Drawer = ({ id }): Drawn => {
  let b = '';
  b += area('M40,100 L60,100 L60,300 L40,300 Z', '#fff', { width: 1.5 }) + area('M300,100 L320,100 L320,300 L300,300 Z', '#fff', { width: 1.5 });   // supports
  b += area('M60,96 L300,96 L300,144 L60,144 Z', '#fff', { width: 1.6 });                                                                        // drum (axle)
  for (let x = 70; x < 200; x += 9) b += path(`M${x},96 L${x + 6},144`, { width: 0.9 });                                                        // rope wound on
  b += path('M320,120 L350,120', { width: 4 }) + path('M350,120 L350,40', { width: 5 }) + path('M350,40 L380,40', { width: 6 });             // crank and handle
  b += path('M200,144 L200,250', { width: 1.6 });                                                                                               // rope down
  b += area('M176,250 L224,250 L218,300 L182,300 Z', '#fff', { width: 1.5 }) + path('M176,250 Q200,230 224,250', { width: 1.2 });           // bucket (load)
  b += area('M20,300 L340,300 L340,312 L20,312 Z', fill(id, 'hatch'), { stroke: false }) + path('M20,300 L340,300', { width: 1.4 });
  const anchors: Drawn['anchors'] = { handle: { x: 380, y: 40, side: 'r' }, crank: { x: 350, y: 80, side: 'r' }, drum: { x: 250, y: 120, side: 't' }, rope: { x: 200, y: 200, side: 'r' }, load: { x: 220, y: 280, side: 'r' }, support: { x: 40, y: 220, side: 'l' } };
  return { w: 400, h: 330, body: b, anchors };
};

// ── Safety signs and the recycling symbol (drawn in black and white; the shape tells the kind of sign) ──
const goggles = (x: number, y: number) => path(`M${x - 18},${y} Q${x - 18},${y - 10} ${x - 6},${y - 8} Q${x},${y - 6} ${x + 6},${y - 8} Q${x + 18},${y - 10} ${x + 18},${y} Q${x + 18},${y + 9} ${x + 6},${y + 6} Q${x},${y + 2} ${x - 6},${y + 6} Q${x - 18},${y + 9} ${x - 18},${y} Z`, { width: 2.2, color: '#fff' });
export const SIGNS: Record<string, { name: string; draw: (x: number, y: number) => string }> = {
  'eye-protection': { name: 'eye protection must be worn (mandatory: blue circle)', draw: (x, y) => circle(x, y, 30, { fill: INK, width: 0 }) + goggles(x, y) },
  'ear-protection': { name: 'ear protection must be worn (mandatory)', draw: (x, y) => circle(x, y, 30, { fill: INK, width: 0 }) + path(`M${x - 16},${y + 8} L${x - 16},${y - 4} Q${x - 16},${y - 20} ${x},${y - 20} Q${x + 16},${y - 20} ${x + 16},${y - 4} L${x + 16},${y + 8}`, { width: 2.4, color: '#fff' }) + `<rect x="${x - 22}" y="${y}" width="10" height="16" rx="3" fill="#fff"/><rect x="${x + 12}" y="${y}" width="10" height="16" rx="3" fill="#fff"/>` },
  'no-smoking': { name: 'no smoking (prohibition: red circle with a bar)', draw: (x, y) => circle(x, y, 28, { width: 6 }) + `<rect x="${x - 20}" y="${y - 3}" width="34" height="8" fill="#fff" stroke="${INK}" stroke-width="1.4"/>` + path(`M${x + 16},${y - 4} q4,-8 0,-14`, { width: 1.4 }) + path(`M${x - 20},${y - 20} L${x + 20},${y + 20}`, { width: 6 }) },
  'electric-shock': { name: 'danger of electric shock (warning: yellow triangle)', draw: (x, y) => path(`M${x},${y - 30} L${x + 33},${y + 26} L${x - 33},${y + 26} Z`, { width: 4 }) + path(`M${x + 4},${y - 14} L${x - 6},${y + 4} L${x + 4},${y + 2} L${x - 4},${y + 20}`, { width: 3 }) + path(`M${x - 4},${y + 20} l-1,-7 M${x - 4},${y + 20} l6,-4`, { width: 2 }) },
  flammable: { name: 'flammable material (warning)', draw: (x, y) => path(`M${x},${y - 30} L${x + 33},${y + 26} L${x - 33},${y + 26} Z`, { width: 4 }) + path(`M${x},${y + 18} Q${x - 14},${y + 14} ${x - 8},${y} Q${x - 4},${y - 8} ${x},${y - 14} Q${x + 2},${y - 2} ${x + 8},${y} Q${x + 14},${y + 14} ${x},${y + 18} Z`, { width: 1.5, fill: INK }) },
  'first-aid': { name: 'first aid (safe condition: green square)', draw: (x, y) => `<rect x="${x - 28}" y="${y - 28}" width="56" height="56" fill="${INK}"/>` + path(`M${x},${y - 16} L${x},${y + 16} M${x - 16},${y} L${x + 16},${y}`, { width: 9, color: '#fff' }) },
  'fire-extinguisher': { name: 'fire extinguisher (fire equipment: red square)', draw: (x, y) => `<rect x="${x - 28}" y="${y - 28}" width="56" height="56" fill="#fff" stroke="${INK}" stroke-width="4"/>` + roundRect(x - 7, y - 10, 14, 30, 5, { fill: INK, width: 0 }) + path(`M${x},${y - 10} L${x},${y - 16} L${x + 12},${y - 16} L${x + 14},${y - 4}`, { width: 2 }) },
  recycling: { name: 'recycling symbol (the material can be recycled)', draw: (x, y) => {
    const arm = (a: number) => { const r = (d: number) => (d * Math.PI) / 180; const p = (d: number, R: number) => `${n(x + R * Math.cos(r(d)))},${n(y + R * Math.sin(r(d)))}`; return path(`M${p(a + 8, 22)} A22,22 0 0,1 ${p(a + 100, 22)}`, { width: 6 }) + path(`M${p(a + 112, 22)} L${p(a + 94, 31)} L${p(a + 94, 13)} Z`, { width: 1, fill: INK }); };
    return arm(-90) + arm(30) + arm(150);
  } },
};
export const safetySigns: Drawer = ({ items, labels }): Drawn => {
  const keys = (items.length ? items.filter((k) => SIGNS[k]) : Object.keys(SIGNS)).slice(0, 8);
  const cols = Math.min(4, keys.length);
  let b = '';
  const anchors: Drawn['anchors'] = {};
  keys.forEach((k, i) => {
    const x = 70 + (i % cols) * 130, y = 50 + Math.floor(i / cols) * 120;
    b += SIGNS[k].draw(x, y);
    anchors[k] = { x, y: y + 32, side: 'b' };
    const s = labels[k]?.trim();
    if (s) { const letter = /^([A-Za-z]{1,2}\d{0,2}|\d{1,2}|[ivx]{1,4})$/.test(s); b += words(x, y + 52, s, letter ? { size: 15, bold: true } : { size: s.length > 18 ? 9.5 : 11 }); }
  });
  return { w: cols * 130 + 10, h: Math.ceil(keys.length / cols) * 120 + 10, body: b, anchors, inline: Object.keys(anchors) };
};

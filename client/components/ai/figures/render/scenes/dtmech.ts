// @/components/ai/figures/render/scenes/dtmech.ts — Design and Technology
// mechanisms as ECZ papers draw them: gears (a pair, with an idler, rack and
// pinion, worm and wheel), cams and followers, the crank and slider, belts
// and pulleys, chains and sprockets, and linkages. Line drawings with arrows
// for the motion; fixed pivots shown hatched underneath, as in textbooks.
import { INK, n } from '../svg';
import { GREY, area, arrow, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, roundRect } from './biokit';

/** A spur gear: `teeth` teeth round a pitch circle of radius r, with a shaft hole. */
function gear(cx: number, cy: number, r: number, teeth: number, phase = 0) {
  const depth = Math.min(8, r * 0.16), pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = ((i + phase) / teeth) * 2 * Math.PI;
    const step = (2 * Math.PI) / teeth;
    const ring = [[a0, r - depth / 2], [a0 + step * 0.12, r + depth / 2], [a0 + step * 0.38, r + depth / 2], [a0 + step * 0.5, r - depth / 2]] as const;
    for (const [a, rr] of ring) pts.push(`${n(cx + rr * Math.cos(a))},${n(cy + rr * Math.sin(a))}`);
    pts.push(`${n(cx + (r - depth / 2) * Math.cos(a0 + step))},${n(cy + (r - depth / 2) * Math.sin(a0 + step))}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="#fff" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>` + circle(cx, cy, Math.max(5, r * 0.14), { fill: '#fff', width: 1.3 }) + circle(cx, cy, 2, { fill: INK, width: 0 });
}

/** A curved arrow round a centre, showing a wheel's direction (cw true: clockwise). */
function turn(id: string, cx: number, cy: number, r: number, cw: boolean, from = -120, span = 70) {
  const a0 = (from * Math.PI) / 180, a1 = ((from + (cw ? span : -span)) * Math.PI) / 180;
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return path(`M${n(p0[0])},${n(p0[1])} A${r},${r} 0 0,${cw ? 1 : 0} ${n(p1[0])},${n(p1[1])}`, { width: 1.3, arrow: `${id}-arr` });
}

/** A fixed pivot: a small triangle on a hatched ground. */
function fixed(id: string, x: number, y: number) {
  return area(`M${n(x)},${n(y)} L${n(x - 10)},${n(y + 16)} L${n(x + 10)},${n(y + 16)} Z`, '#fff', { width: 1.3 })
    + `<rect x="${n(x - 16)}" y="${n(y + 16)}" width="32" height="7" fill="${fill(id, 'hatch')}" stroke="none"/>` + path(`M${n(x - 16)},${n(y + 16)} L${n(x + 16)},${n(y + 16)}`, { width: 1.3 })
    + circle(x, y, 3.2, { fill: '#fff', width: 1.3 });
}
const pin = (x: number, y: number) => circle(x, y, 3.2, { fill: '#fff', width: 1.3 });
const bar = (x1: number, y1: number, x2: number, y2: number) => path(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, { width: 5 }) + path(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, { width: 2.6, color: '#fff' });

// ── Gears ──
export const gears: Drawer = ({ id, variant, values }): Drawn => {
  let b = '';
  const anchors: Drawn['anchors'] = {};
  if (variant === 'rack-and-pinion') {
    b += gear(180, 90, 48, 14);
    let rack = 'M60,150', x = 60;
    for (; x + 21.5 <= 320; x += 21.5) rack += ` L${n(x + 4)},150 L${n(x + 8)},142 L${n(x + 14)},142 L${n(x + 18)},150 L${n(x + 21.5)},150`;
    b += path(`${rack} L${n(x)},170 L60,170 Z`, { fill: '#fff', width: 1.4 });
    b += turn(id, 180, 90, 66, true) + arrow(id, 230, 186, 300, 186);
    Object.assign(anchors, { pinion: { x: 150, y: 60, side: 'l' }, rack: { x: 100, y: 162, side: 'l' }, shaft: { x: 180, y: 90, side: 't' }, teeth: { x: 250, y: 146, side: 'r' } });
    return { w: 360, h: 210, body: b, anchors };
  }
  if (variant === 'worm-and-wheel') {
    b += gear(200, 160, 70, 24);
    b += roundRect(70, 70, 260, 26, 6, { fill: '#fff', width: 1.4 });
    for (let x = 110; x < 300; x += 14) b += path(`M${n(x)},70 L${n(x + 10)},96`, { width: 1.1 });
    b += path('M40,83 L70,83 M330,83 L360,83', { width: 3 });
    b += turn(id, 200, 160, 90, false, 40, 60);
    Object.assign(anchors, { worm: { x: 150, y: 76, side: 't' }, 'worm-wheel': { x: 160, y: 210, side: 'l' }, shaft: { x: 50, y: 83, side: 'l' } });
    return { w: 390, h: 260, body: b, anchors };
  }
  // A pair of spur gears (driver and driven); with "idler", a third gear between them.
  const idler = variant === 'idler';
  // The question can give the teeth: "values": {"driver":"16 teeth","driven":"40 teeth"}. The wheels are then drawn with
  // that many teeth and in proportion, so the picture always agrees with the question.
  const teeth = (k: string) => { const t = Number(/(\d+)\s*teeth/i.exec(values?.[k] ?? '')?.[1]); return t >= 6 && t <= 120 ? t : null; };
  const given = teeth('driver') && teeth('driven') ? { a: teeth('driver')!, b: teeth('driven')!, i: teeth('idler') ?? 12 } : null;
  const a = given?.a ?? 20, bt = given?.b ?? (idler ? 20 : 12), it = given ? given.i : 11;
  const unit = given ? Math.min(74 / Math.max(a, bt), 110 / (a + bt)) : 3.2;
  const ra = given ? Math.max(18, a * unit) : 64, rb = given ? Math.max(18, bt * unit) : idler ? 64 : 40, ri = given ? Math.max(18, it * unit) : 36;
  const A = { x: 24 + Math.max(ra, 40) + 6, y: 130, r: ra, t: a }, I = { x: 24 + Math.max(ra, 40) + 6 + ra + ri, y: 130 };
  const Bg = { x: idler ? I.x + ri + rb : A.x + ra + rb, y: 130, r: rb, t: bt };
  b += gear(A.x, A.y, A.r, A.t);
  if (idler) { b += gear(I.x, I.y, ri, it, 0.5); b += turn(id, I.x, I.y, ri + 14, false, -60, 80); anchors.idler = { x: I.x, y: I.y - ri + 4, side: 't' }; }
  b += gear(Bg.x, Bg.y, Bg.r, Bg.t, 0.5);
  b += turn(id, A.x, A.y, A.r + 16, true) + turn(id, Bg.x, Bg.y, Bg.r + 16, idler, -60, 80);
  // The names go under the wheels only when the question gave the teeth; then the letters still have their usual places.
  const under = (x: number, y: number, who: string, t: number) => words(x, y, given ? `${who}: ${t} teeth` : `${t} teeth`, { anchor: 'middle', size: 12 });
  b += under(A.x, A.y + A.r + 34, 'driver', A.t) + under(Bg.x, Bg.y + Bg.r + (given && Math.abs(A.r - Bg.r) < 18 && !idler ? 50 : 34), 'driven', Bg.t);
  if (given && idler) b += under(I.x, I.y + ri + 34 + (Math.abs(ri - A.r) < 18 || Math.abs(ri - Bg.r) < 18 ? 16 : 0), 'idler', it);
  Object.assign(anchors, { driver: { x: A.x - A.r * 0.6, y: A.y - A.r * 0.6, side: 'l' }, driven: { x: Bg.x + Bg.r * 0.6, y: Bg.y - Bg.r * 0.6, side: 'r' }, shaft: { x: A.x, y: A.y, side: 'l' }, teeth: { x: A.x + A.r, y: A.y + 20, side: 'b' } });
  return { w: given ? Math.round(Bg.x + Math.max(Bg.r, 40) + 30) : idler ? 420 : 300, h: 240, body: b, anchors, ...(given ? { usedValues: ['driver', 'driven', 'idler'] } : {}) };
};

// ── Cam and follower ──
export const camFollower: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  const cx = 150, cy = 200;
  // The cam profiles, each with the camshaft at (cx, cy).
  const shapes: Record<string, string> = {
    pear: `M${cx - 38},${cy - 12} A40,40 0 1,0 ${cx + 38},${cy - 12} L${cx + 8},${cy - 86} Q${cx},${cy - 100} ${cx - 8},${cy - 86} Z`,
    eccentric: `M${cx},${cy - 75} A55,55 0 1,1 ${cx - 0.01},${cy - 75} Z`,
    heart: `M${cx},${cy + 44} C${cx - 70},${cy + 20} ${cx - 64},${cy - 70} ${cx},${cy - 88} C${cx + 64},${cy - 70} ${cx + 70},${cy + 20} ${cx},${cy + 44} Z`,
    snail: `M${cx},${cy - 90} A90,90 0 0,1 ${cx + 52},${cy + 40} Q${cx},${cy + 62} ${cx - 40},${cy + 20} Q${cx - 50},${cy - 40} ${cx - 2},${cy - 46} Z`,
  };
  const shape = shapes[variant] ?? shapes.pear;
  b += path(shape, { fill: '#fff', width: 1.6 });
  b += circle(cx, cy, 7, { fill: '#fff', width: 1.4 }) + circle(cx, cy, 2.2, { fill: INK, width: 0 });
  const top = variant === 'eccentric' ? cy - 75 : variant === 'snail' ? cy - 90 : variant === 'heart' ? cy - 88 : cy - 93;
  // Knife-edge follower in a guide, pressed down onto the cam.
  b += area(`M${cx - 8},40 L${cx + 8},40 L${cx + 8},${top - 10} L${cx},${top} L${cx - 8},${top - 10} Z`, '#fff', { width: 1.5 });
  b += `<rect x="${cx - 36}" y="70" width="20" height="40" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1.2"/><rect x="${cx + 16}" y="70" width="20" height="40" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1.2"/>`;
  b += arrow(id, cx + 50, 60, cx + 50, 26) + arrow(id, cx + 50, 26, cx + 50, 60);
  b += turn(id, cx, cy, 24, true, -150, 100);
  const anchors: Drawn['anchors'] = { follower: { x: cx - 8, y: 50, side: 'l' }, guide: { x: cx + 36, y: 90, side: 'r' }, cam: { x: cx + 40, y: cy + 10, side: 'r' }, camshaft: { x: cx - 7, y: cy, side: 'l' }, 'knife-edge': { x: cx, y: top - 2, side: 'l' } };
  return { w: 320, h: 300, body: b, anchors };
};

// ── Crank and slider ──
export const crankSlider: Drawer = ({ id }): Drawn => {
  let b = '';
  const O = { x: 90, y: 140 }, P = { x: 90 + 55 * Math.cos(-0.9), y: 140 + 55 * Math.sin(-0.9) }, S = { x: 300, y: 140 };
  b += circle(O.x, O.y, 66, { fill: 'none', width: 0.8, dash: '4 3' });
  b += bar(O.x, O.y, P.x, P.y) + bar(P.x, P.y, S.x, S.y) + fixed(id, O.x, O.y) + pin(P.x, P.y);
  b += roundRect(S.x - 24, S.y - 18, 48, 36, 3, { fill: '#fff', width: 1.5 }) + pin(S.x, S.y);
  b += `<rect x="230" y="112" width="140" height="8" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1.1"/><rect x="230" y="160" width="140" height="8" fill="${fill(id, 'hatch')}" stroke="${INK}" stroke-width="1.1"/>`;
  b += turn(id, O.x, O.y, 78, false, -40, 80) + arrow(id, 286, 196, 340, 196) + arrow(id, 340, 196, 286, 196);
  const anchors: Drawn['anchors'] = { crank: { x: (O.x + P.x) / 2 - 4, y: (O.y + P.y) / 2, side: 'l' }, 'connecting-rod': { x: 200, y: (P.y + S.y) / 2 + 6, side: 't' }, slider: { x: S.x + 24, y: S.y, side: 'r' }, guide: { x: 360, y: 116, side: 'r' }, crankshaft: { x: O.x, y: O.y, side: 'l' } };
  return { w: 400, h: 230, body: b, anchors };
};

// ── Belt and pulleys ──
export const beltPulley: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  const A = { x: 100, y: 130, r: 60 }, B = { x: 300, y: 130, r: 34 };
  b += circle(A.x, A.y, A.r, { fill: '#fff', width: 1.6 }) + circle(A.x, A.y, A.r - 8, { fill: 'none', width: 0.8 }) + circle(A.x, A.y, 6, { fill: GREY, width: 1.2 });
  b += circle(B.x, B.y, B.r, { fill: '#fff', width: 1.6 }) + circle(B.x, B.y, B.r - 7, { fill: 'none', width: 0.8 }) + circle(B.x, B.y, 6, { fill: GREY, width: 1.2 });
  if (variant === 'crossed') {
    b += path(`M${A.x},${A.y - A.r} L${B.x},${B.y + B.r} M${A.x},${A.y + A.r} L${B.x},${B.y - B.r}`, { width: 2.4 });
  } else {
    b += path(`M${A.x},${A.y - A.r} L${B.x},${B.y - B.r} M${A.x},${A.y + A.r} L${B.x},${B.y + B.r}`, { width: 2.4 });
  }
  b += turn(id, A.x, A.y, A.r + 14, true) + turn(id, B.x, B.y, B.r + 14, variant !== 'crossed', -100, 70);
  b += words(A.x, A.y + A.r + 30, 'Ø 120', { anchor: 'middle', size: 12 }) + words(B.x, B.y + B.r + 30, 'Ø 68', { anchor: 'middle', size: 12 });
  const anchors: Drawn['anchors'] = { 'driver-pulley': { x: A.x - 42, y: A.y - 42, side: 'l' }, 'driven-pulley': { x: B.x + 24, y: B.y - 24, side: 'r' }, belt: { x: 200, y: variant === 'crossed' ? 130 : A.y - A.r + 13, side: 't' }, shaft: { x: B.x, y: B.y, side: 'r' } };
  return { w: 380, h: 240, body: b, anchors };
};

// ── Chain and sprockets ──
export const chainSprocket: Drawer = ({ id }): Drawn => {
  let b = '';
  const A = { x: 110, y: 130, r: 60 }, B = { x: 310, y: 130, r: 28 };
  b += gear(A.x, A.y, A.r, 28) + gear(B.x, B.y, B.r, 13, 0.3);
  // Chain: links along the top and bottom runs.
  for (const [y0, y1] of [[A.y - A.r - 4, B.y - B.r - 4], [A.y + A.r + 4, B.y + B.r + 4]] as const) {
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 0.8) / steps;
      const x0 = A.x + (B.x - A.x) * t0, x1 = A.x + (B.x - A.x) * t1, ya = y0 + (y1 - y0) * t0, yb = y0 + (y1 - y0) * t1;
      b += path(`M${n(x0)},${n(ya)} L${n(x1)},${n(yb)}`, { width: 5, cap: 'round' }) + path(`M${n(x0)},${n(ya)} L${n(x1)},${n(yb)}`, { width: 2.4, color: '#fff', cap: 'round' });
    }
  }
  b += turn(id, A.x, A.y, A.r + 22, true) + turn(id, B.x, B.y, B.r + 22, true, -100, 70);
  const anchors: Drawn['anchors'] = { 'driver-sprocket': { x: A.x - 42, y: A.y + 42, side: 'l' }, 'driven-sprocket': { x: B.x + 20, y: B.y + 20, side: 'r' }, chain: { x: 210, y: 92, side: 't' } };
  return { w: 390, h: 250, body: b, anchors };
};

// ── Linkages ──
export const linkage: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  const anchors: Drawn['anchors'] = {};
  if (variant === 'bell-crank') {
    // An L-shaped lever on a fixed pivot turns a push into a pull at 90°.
    const P = { x: 170, y: 150 };
    b += bar(P.x, P.y, P.x, 50) + bar(P.x, P.y, 290, P.y) + bar(40, 50, P.x, 50) + bar(290, P.y, 290, 240) + fixed(id, P.x, P.y) + pin(P.x, 50) + pin(290, P.y);
    b += arrow(id, 50, 36, 110, 36) + arrow(id, 306, 180, 306, 230);
    Object.assign(anchors, { 'bell-crank': { x: 230, y: P.y, side: 't' }, pivot: { x: P.x, y: P.y + 8, side: 'b' }, input: { x: 70, y: 50, side: 'l' }, output: { x: 290, y: 210, side: 'r' } });
    return { w: 340, h: 270, body: b, anchors };
  }
  if (variant === 'parallel-motion') {
    // Two parallel links of equal length keep the output parallel to the input (lazy-tongs principle in a toolbox tray).
    b += bar(60, 180, 260, 180) + bar(60, 180, 120, 80) + bar(260, 180, 320, 80) + bar(120, 80, 320, 80) + fixed(id, 60, 180) + fixed(id, 260, 180) + pin(120, 80) + pin(320, 80);
    b += arrow(id, 140, 60, 200, 60) + arrow(id, 200, 60, 140, 60);
    Object.assign(anchors, { 'fixed-pivot': { x: 60, y: 196, side: 'l' }, link: { x: 90, y: 130, side: 'l' }, 'moving-pivot': { x: 320, y: 80, side: 'r' }, output: { x: 220, y: 80, side: 't' } });
    return { w: 370, h: 230, body: b, anchors };
  }
  // Reverse motion: a lever on a fixed centre pivot; pushing one end moves the other the opposite way.
  b += bar(60, 70, 180, 70) + bar(180, 70, 180, 210) + bar(60, 210, 180, 210) + fixed(id, 180, 140) + pin(180, 70) + pin(180, 210);
  b += arrow(id, 60, 52, 110, 52) + arrow(id, 110, 228, 60, 228);
  Object.assign(anchors, { input: { x: 80, y: 70, side: 'l' }, output: { x: 80, y: 210, side: 'l' }, 'fixed-pivot': { x: 180, y: 148, side: 'r' }, 'moving-pivot': { x: 180, y: 70, side: 'r' } });
  return { w: 300, h: 260, body: b, anchors };
};

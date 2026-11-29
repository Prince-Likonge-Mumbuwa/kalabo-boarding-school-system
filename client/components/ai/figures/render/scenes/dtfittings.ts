// @/components/ai/figures/render/scenes/dtfittings.ts — Design and
// Technology fittings and fixings: hinges (butt, piano, tee), rivets
// (snap-head, countersunk, pop rivet with its gun-pulled mandrel) and
// nuts and bolts (bolt with washer and nut, coach bolt, an exploded
// bolted joint).
import { INK, n } from '../svg';
import { GREY, area, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, roundRect } from './biokit';

/** Countersunk screw holes on a leaf. */
const holes = (pts: [number, number][]) => pts.map(([x, y]) => circle(x, y, 6, { fill: '#fff', width: 1.2 }) + circle(x, y, 2.5, { width: 0.8 })).join('');
/** The knuckle of a hinge: a row of rolled segments with the pin line. */
function knuckle(x: number, y0: number, y1: number, parts: number) {
  let s = '';
  const h = (y1 - y0) / parts;
  for (let i = 0; i < parts; i++) s += roundRect(x - 9, y0 + i * h, 18, h, 4, { fill: i % 2 ? GREY : '#fff', width: 1.3 });
  return s + path(`M${x},${y0 - 4} L${x},${y1 + 4}`, { width: 0.8, dash: '3 2' });
}

// ── Hinges ──
export const hinge: Drawer = ({ variant }): Drawn => {
  let b = '';
  if (variant === 'piano') {
    b += area('M40,60 L400,60 L400,110 L40,110 Z', '#fff', { width: 1.5 }) + area('M40,128 L400,128 L400,178 L40,178 Z', '#fff', { width: 1.5 });
    for (let x = 40; x < 400; x += 20) b += roundRect(x, 110, 20, 18, 4, { fill: (x / 20) % 2 ? GREY : '#fff', width: 1 });
    b += holes([[70, 85], [150, 85], [230, 85], [310, 85], [380, 85], [110, 153], [190, 153], [270, 153], [350, 153]]);
    b += words(220, 210, 'continuous hinge: runs the full length of a lid or fall-flap', { size: 10, italic: true });
    const anchors: Drawn['anchors'] = { leaf: { x: 400, y: 85, side: 'r' }, knuckle: { x: 400, y: 119, side: 'r' }, 'screw-hole': { x: 150, y: 85, side: 't' } };
    return { w: 440, h: 225, body: b, anchors };
  }
  if (variant === 'tee') {
    b += area('M60,70 L150,70 L150,150 L60,150 Z', '#fff', { width: 1.5 });                                  // short leaf (on the frame)
    b += knuckle(160, 70, 150, 3);
    b += area('M170,90 L400,100 L400,120 L170,130 Z', '#fff', { width: 1.5 });                               // long tapering strap (on the door or gate)
    b += holes([[90, 92], [90, 128], [125, 110], [230, 110], [300, 110], [370, 110]]);
    b += words(230, 190, 'tee hinge: for gates, shed doors and box lids', { size: 10, italic: true });
    const anchors: Drawn['anchors'] = { leaf: { x: 62, y: 110, side: 'l' }, strap: { x: 400, y: 110, side: 'r' }, knuckle: { x: 160, y: 70, side: 't' }, pin: { x: 160, y: 154, side: 'b' }, 'screw-hole': { x: 300, y: 110, side: 't' } };
    return { w: 440, h: 210, body: b, anchors };
  }
  // Butt hinge, open flat: two leaves and the knuckle with its pin.
  b += area('M60,50 L172,50 L172,210 L60,210 Z', '#fff', { width: 1.5 }) + area('M208,50 L320,50 L320,210 L208,210 Z', '#fff', { width: 1.5 });
  b += knuckle(190, 50, 210, 5) + path('M172,50 L181,50 M172,210 L181,210 M199,50 L208,50 M199,210 L208,210', { width: 1.5 });
  b += holes([[116, 80], [116, 130], [116, 180], [264, 80], [264, 130], [264, 180]]);
  b += words(190, 240, 'butt hinge (open): one leaf is recessed into the door, the other into the frame', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = { leaf: { x: 64, y: 150, side: 'l' }, knuckle: { x: 190, y: 92, side: 'r' }, pin: { x: 190, y: 46, side: 't' }, 'screw-hole': { x: 264, y: 130, side: 'r' } };
  return { w: 380, h: 255, body: b, anchors };
};

// ── Rivets: snap-head, countersunk, pop rivet ──
export const rivet: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  // Two metal sheets in section, drilled.
  const sheets = (x0: number, x1: number, y: number, gap: [number, number]) =>
    area(`M${x0},${y} L${gap[0]},${y} L${gap[0]},${y + 16} L${x0},${y + 16} Z`, fill(id, 'hatch'), { width: 1.3 }) + area(`M${gap[1]},${y} L${x1},${y} L${x1},${y + 16} L${gap[1]},${y + 16} Z`, fill(id, 'hatch'), { width: 1.3 })
    + area(`M${x0},${y + 16} L${gap[0]},${y + 16} L${gap[0]},${y + 32} L${x0},${y + 32} Z`, fill(id, 'hatch'), { width: 1.3 }) + area(`M${gap[1]},${y + 16} L${x1},${y + 16} L${x1},${y + 32} L${gap[1]},${y + 32} Z`, fill(id, 'hatch'), { width: 1.3 });
  if (variant === 'pop') {
    // Before: a hollow rivet with the mandrel through it, pushed in from one side. After: the mandrel pulled, the tail spread, the stem snapped off.
    b += sheets(30, 190, 100, [102, 118]) + sheets(240, 400, 100, [312, 328]);
    b += area('M96,92 L124,92 L124,100 L118,100 L118,140 L102,140 L102,100 L96,100 Z', '#fff', { width: 1.4 });
    b += path('M110,30 L110,146', { width: 2.4 }) + circle(110, 148, 3.5, { fill: INK, width: 0 });
    b += area('M306,92 L334,92 L334,100 L328,100 L328,132 Q336,140 334,146 L306,146 Q304,140 312,132 L312,100 L306,100 Z', '#fff', { width: 1.4 });
    b += path('M320,98 L320,124', { width: 2.4 });
    b += words(110, 185, 'before (mandrel through the rivet)', { size: 10, italic: true }) + words(320, 185, 'after: tail spread, mandrel snapped off', { size: 10, italic: true });
    const anchors: Drawn['anchors'] = { mandrel: { x: 110, y: 50, side: 'r' }, head: { x: 96, y: 96, side: 'l' }, body: { x: 102, y: 120, side: 'l' }, tail: { x: 334, y: 142, side: 'r' }, sheet: { x: 380, y: 108, side: 'r' } };
    return { w: 430, h: 200, body: b, anchors };
  }
  // Snap-head or countersunk rivet closing two sheets: the head, the shank and the set (closed) tail.
  const cs = variant === 'countersunk';
  b += sheets(40, 360, 90, [cs ? 182 : 188, cs ? 218 : 212]);
  if (cs) {
    b += area('M180,90 L220,90 L212,98 L212,114 L212,122 L220,122 L220,124 L180,124 L180,122 L188,122 L188,98 Z', '#fff', { stroke: false });
    b += area('M178,90 L222,90 L212,100 L212,112 L222,122 L178,122 L188,112 L188,100 Z', '#fff', { width: 1.5 });
  } else {
    b += area('M176,90 Q176,66 200,66 Q224,66 224,90 Z', '#fff', { width: 1.5 }) + area('M188,90 L212,90 L212,122 L188,122 Z', '#fff', { width: 1.4 });
    b += area('M176,122 L224,122 Q224,146 200,146 Q176,146 176,122 Z', '#fff', { width: 1.5 });
  }
  b += words(200, 180, cs ? 'countersunk rivet: finishes flush with the surface' : 'snap-head rivet: domed head and a snap (domed) tail formed with a set and snap', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = cs
    ? { head: { x: 180, y: 94, side: 'l' }, body: { x: 212, y: 106, side: 'r' }, tail: { x: 220, y: 120, side: 'r' }, sheet: { x: 330, y: 98, side: 'r' } }
    : { head: { x: 200, y: 70, side: 't' }, body: { x: 212, y: 106, side: 'r' }, tail: { x: 200, y: 144, side: 'b' }, sheet: { x: 330, y: 98, side: 'r' } };
  return { w: 400, h: 195, body: b, anchors };
};

// ── Nuts and bolts ──
/** A hexagon nut or bolt head seen from the side (three faces showing). */
const hexSide = (x: number, y: number, w: number, h: number) => area(`M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h} Z`, '#fff', { width: 1.5 }) + path(`M${x},${n(y + h * 0.28)} L${x + w},${n(y + h * 0.28)} M${x},${n(y + h * 0.72)} L${x + w},${n(y + h * 0.72)}`, { width: 0.9 });
const thread = (x0: number, x1: number, y: number, r: number) => Array.from({ length: Math.floor((x1 - x0) / 7) }, (_, i) => path(`M${x0 + i * 7},${y - r} L${x0 + i * 7 + 4},${y + r}`, { width: 0.8 })).join('');
export const nutBolt: Drawer = ({ id, variant }): Drawn => {
  let b = '';
  if (variant === 'coach-bolt') {
    // Domed head with a square neck that bites into the wood, so the bolt cannot turn while the nut is tightened.
    b += area('M40,60 Q20,100 40,140 L58,140 L58,60 Z', '#fff', { width: 1.6 }) + area('M58,82 L84,82 L84,118 L58,118 Z', GREY, { width: 1.4 });
    b += area('M84,88 L390,88 L390,112 L84,112 Z', '#fff', { width: 1.4 }) + thread(230, 390, 100, 12);
    b += area('M326,84 L334,84 L334,116 L326,116 Z', '#fff', { width: 1.3 }) + hexSide(334, 76, 28, 48);
    const anchors: Drawn['anchors'] = { head: { x: 34, y: 100, side: 'l' }, 'square-neck': { x: 71, y: 82, side: 't' }, shank: { x: 150, y: 112, side: 'b' }, thread: { x: 270, y: 88, side: 't' }, washer: { x: 330, y: 116, side: 'b' }, nut: { x: 348, y: 76, side: 't' } };
    return { w: 420, h: 180, body: b, anchors };
  }
  if (variant === 'exploded') {
    // An exploded view: bolt, two drilled members, washer and nut spaced out along one centre line.
    b += path('M20,110 L560,110', { width: 0.8, dash: '12 3 3 3' });
    b += hexSide(40, 80, 26, 60) + area('M66,98 L250,98 L250,122 L66,122 Z', '#fff', { width: 1.4 }) + thread(180, 250, 110, 12);
    b += area('M290,40 L322,40 L322,180 L290,180 Z', fill(id, 'hatch'), { width: 1.4 }) + area('M290,96 L322,96 L322,124 L290,124 Z', '#fff', { width: 0.8 });
    b += area('M360,40 L392,40 L392,180 L360,180 Z', fill(id, 'hatch'), { width: 1.4 }) + area('M360,96 L392,96 L392,124 L360,124 Z', '#fff', { width: 0.8 });
    b += area('M440,78 L448,78 L448,142 L440,142 Z', '#fff', { width: 1.3 }) + hexSide(490, 80, 28, 60);
    const anchors: Drawn['anchors'] = { bolt: { x: 150, y: 98, side: 't' }, head: { x: 53, y: 80, side: 't' }, 'member-a': { x: 306, y: 50, side: 't' }, 'member-b': { x: 376, y: 170, side: 'b' }, washer: { x: 444, y: 80, side: 't' }, nut: { x: 504, y: 140, side: 'b' }, 'centre-line': { x: 548, y: 110, side: 'r' } };
    return { w: 580, h: 210, body: b, anchors };
  }
  // Hexagon-head bolt through two plates, with a washer and nut.
  b += hexSide(40, 70, 28, 64) + area('M68,90 L330,90 L330,114 L68,114 Z', '#fff', { width: 1.4 }) + thread(200, 330, 102, 12);
  b += area('M150,50 L180,50 L180,154 L150,154 Z', fill(id, 'hatch'), { width: 1.3 }) + area('M180,50 L210,50 L210,154 L180,154 Z', fill(id, 'hatch'), { width: 1.3 });
  b += area('M150,90 L210,90 L210,114 L150,114 Z', '#fff', { stroke: false }) + path('M150,90 L210,90 M150,114 L210,114', { width: 1.4 });
  b += area('M210,74 L220,74 L220,130 L210,130 Z', '#fff', { width: 1.3 }) + hexSide(220, 70, 30, 64);
  const anchors: Drawn['anchors'] = { head: { x: 54, y: 70, side: 't' }, shank: { x: 110, y: 114, side: 'b' }, thread: { x: 290, y: 90, side: 't' }, washer: { x: 215, y: 130, side: 'b' }, nut: { x: 235, y: 70, side: 't' }, plates: { x: 165, y: 150, side: 'b' } };
  return { w: 360, h: 190, body: b, anchors };
};

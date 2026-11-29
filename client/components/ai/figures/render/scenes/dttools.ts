// @/components/ai/figures/render/scenes/dttools.ts — Design and Technology
// workshop tools and hardware, drawn as ECZ papers draw them: a clean side
// view in black lines, with the parts a question names (the claw of a
// hammer, the stock of a try square, the tang of a file).
//
// Handles are hatched with a light wood grain, metal is plain white, and a
// sharpened edge is shown by its bevel line.
import { INK, n } from '../svg';
import { GREY, area, fill, path, words, type Drawer, type Drawn } from './kit';
import { circle, ellipse, roundRect } from './biokit';

/** Light wood grain for handles: a few long, gently curved lines inside a shape. */
function grain(x0: number, y0: number, x1: number, y1: number, rows = 3, along: 'x' | 'y' = 'x') {
  let s = '';
  for (let i = 1; i <= rows; i++) {
    const t = i / (rows + 1);
    if (along === 'x') { const y = y0 + (y1 - y0) * t; s += path(`M${n(x0 + 6)},${n(y)} Q${n((x0 + x1) / 2)},${n(y + (i % 2 ? 2 : -2))} ${n(x1 - 6)},${n(y)}`, { width: 0.6 }); }
    else { const x = x0 + (x1 - x0) * t; s += path(`M${n(x)},${n(y0 + 6)} Q${n(x + (i % 2 ? 2 : -2))},${n((y0 + y1) / 2)} ${n(x)},${n(y1 - 6)}`, { width: 0.6 }); }
  }
  return s;
}

// ── Claw hammer ──
export const clawHammer: Drawer = (): Drawn => {
  let b = '';
  // Handle (shaft), from the head down to the grip end.
  b += area('M150,96 L172,96 L176,330 Q176,346 161,346 Q146,346 146,330 Z', '#fff', { width: 1.5 }) + grain(146, 110, 176, 336, 2, 'y');
  // Head: the face (striking end) on the left, the claw curving down on the right; the eye holds the handle.
  b += area('M40,60 L52,56 L52,52 L144,52 L178,52 Q210,50 236,62 Q262,76 272,104 L262,108 Q250,88 230,82 L214,84 L178,90 L144,94 L52,94 L52,90 L40,86 Z', '#fff', { width: 1.6 });
  b += path('M40,60 L40,86', { width: 3 });                         // the striking face
  b += path('M244,72 L232,96', { width: 1 });                       // split of the claw (the V that grips a nail)
  b += roundRect(150, 52, 22, 42, 2, { fill: GREY, width: 1.2 });   // eye with the handle's end and wedge
  b += path('M161,54 L161,92', { width: 1.2 });                     // wedge
  const anchors: Drawn['anchors'] = {
    face: { x: 41, y: 74, side: 'l' }, head: { x: 96, y: 60, side: 't' }, eye: { x: 161, y: 72, side: 't' },
    claw: { x: 258, y: 92, side: 'r' }, handle: { x: 162, y: 240, side: 'r' },
  };
  return { w: 300, h: 360, body: b, anchors };
};

// ── Try square ──
export const trySquare: Drawer = (): Drawn => {
  let b = '';
  // Stock (wooden, with a brass face strip) and the steel blade at 90°.
  b += area('M40,60 L80,60 L80,250 L40,250 Z', '#fff', { width: 1.6 }) + grain(40, 60, 80, 250, 2, 'y');
  b += area('M76,60 L82,60 L82,250 L76,250 Z', GREY, { width: 1.1 });        // brass face (wear) strip
  b += area('M80,72 L300,72 L300,104 L80,104 Z', '#fff', { width: 1.6 });     // blade
  for (const x of [56, 64]) b += circle(x, 88, 2.6, { fill: INK, width: 0 });  // rivets
  b += path('M100,72 L100,78 M120,72 L120,76 M140,72 L140,78 M160,72 L160,76 M180,72 L180,78 M200,72 L200,76 M220,72 L220,78 M240,72 L240,76 M260,72 L260,78 M280,72 L280,76', { width: 0.8 });
  const anchors: Drawn['anchors'] = { stock: { x: 50, y: 180, side: 'l' }, blade: { x: 220, y: 94, side: 'r' }, rivet: { x: 64, y: 88, side: 'l' }, 'face-strip': { x: 79, y: 220, side: 'r' } };
  return { w: 330, h: 280, body: b, anchors };
};

// ── Marking gauge ──
export const markingGauge: Drawer = (): Drawn => {
  let b = '';
  // Stem (beam) passing through the stock; the spur (pin) near the end of the stem scratches the line.
  b += area('M40,110 L320,110 L320,134 L40,134 Z', '#fff', { width: 1.6 }) + grain(40, 110, 320, 134, 1);
  b += area('M150,60 L200,60 L200,190 L150,190 Z', '#fff', { width: 1.7 }) + grain(150, 60, 200, 190, 2, 'y');  // stock
  b += path('M150,110 L200,110 M150,134 L200,134', { width: 0.8, dash: '3 2' });                                // stem inside the stock
  b += roundRect(166, 40, 18, 20, 3, { fill: '#fff', width: 1.4 }) + path('M175,40 L175,60', { width: 1 });        // thumbscrew locking the stock
  b += path('M58,134 L58,148', { width: 2 }) + path('M54,148 L58,156 L62,148', { width: 1.2 });                    // spur (pin)
  const anchors: Drawn['anchors'] = { stem: { x: 260, y: 122, side: 'r' }, stock: { x: 175, y: 160, side: 'r' }, thumbscrew: { x: 175, y: 46, side: 't' }, spur: { x: 58, y: 152, side: 'l' } };
  return { w: 360, h: 220, body: b, anchors };
};

// ── Tenon (back) saw ──
export const tenonSaw: Drawer = (): Drawn => {
  let b = '';
  // Blade with its teeth along the bottom; a folded steel or brass back stiffens the top.
  b += area('M40,70 L270,70 L270,150 L40,150 Z', '#fff', { width: 1.4 });
  let teeth = 'M40,150';
  for (let x = 40; x < 270; x += 8) teeth += ` L${n(x + 4)},${n(157)} L${n(x + 8)},150`;
  b += path(teeth, { width: 1 });
  b += area('M36,60 L276,60 L276,76 L36,76 Z', GREY, { width: 1.5 });         // back
  // Closed handle (wood) fixed by screws at the heel.
  b += area('M270,62 Q300,52 330,70 L346,150 Q350,170 330,174 L300,174 Q284,166 282,150 L270,150 Z', '#fff', { width: 1.6 });
  b += area('M298,92 Q318,88 324,104 L330,140 Q314,150 302,138 Z', '#fff', { width: 1.2 });   // hand hole
  b += circle(280, 96, 2.8, { fill: INK, width: 0 }) + circle(280, 128, 2.8, { fill: INK, width: 0 });
  const anchors: Drawn['anchors'] = {
    back: { x: 100, y: 66, side: 't' }, blade: { x: 200, y: 112, side: 't' }, teeth: { x: 100, y: 154, side: 'b' }, handle: { x: 336, y: 160, side: 'r' },
    toe: { x: 42, y: 110, side: 'l' }, heel: { x: 268, y: 140, side: 'b' }, screw: { x: 280, y: 96, side: 't' },
  };
  return { w: 380, h: 200, body: b, anchors };
};

// ── Firmer (wood) chisel ──
export const woodChisel: Drawer = (): Drawn => {
  let b = '';
  // Handle, ferrule (metal ring), bolster and the tang inside the handle (dashed), the blade and its cutting bevel.
  b += area('M40,88 Q36,70 60,68 L150,72 L150,108 L60,112 Q36,110 40,88 Z', '#fff', { width: 1.6 }) + grain(44, 70, 150, 110, 2);
  b += path('M100,90 L160,90', { width: 1, dash: '4 3' });                                  // tang (hidden in the handle)
  b += area('M150,72 L164,72 L164,108 L150,108 Z', GREY, { width: 1.3 });                  // ferrule
  b += area('M164,76 L176,80 L176,100 L164,104 Z', '#fff', { width: 1.3 });                // bolster (shoulder)
  b += area('M176,80 L320,80 L338,90 L338,92 L176,100 Z', '#fff', { width: 1.5 });         // blade
  b += path('M320,80 L338,92', { width: 1 }) + path('M312,96 L338,92', { width: 0.8 });     // bevel
  const anchors: Drawn['anchors'] = {
    handle: { x: 90, y: 74, side: 't' }, ferrule: { x: 157, y: 74, side: 't' }, tang: { x: 128, y: 90, side: 'b' }, shoulder: { x: 170, y: 102, side: 'b' },
    blade: { x: 250, y: 84, side: 't' }, bevel: { x: 328, y: 88, side: 'r' }, 'cutting-edge': { x: 338, y: 91, side: 'r' },
  };
  return { w: 380, h: 170, body: b, anchors };
};

// ── Hacksaw ──
export const hacksaw: Drawer = (): Drawn => {
  let b = '';
  // Frame (adjustable), blade held between two pins and tensioned by the wing nut; pistol-grip handle.
  b += path('M60,140 L60,60 L310,60 L310,140', { width: 5, cap: 'square' }) + path('M60,140 L60,60 L310,60 L310,140', { width: 3, color: '#fff', cap: 'square' });
  b += path('M180,56 L180,64', { width: 1 }) + path('M188,56 L188,64', { width: 1 });                       // adjustable joint in the frame
  b += area('M60,136 L310,136 L310,148 L60,148 Z', '#fff', { width: 1.3 });                                // blade
  let teeth = 'M64,148';
  for (let x = 64; x < 306; x += 5) teeth += ` L${n(x + 2.5)},152 L${n(x + 5)},148`;
  b += path(teeth, { width: 0.7 });
  b += circle(66, 142, 2.5, { fill: INK, width: 0 }) + circle(304, 142, 2.5, { fill: INK, width: 0 });     // pins
  b += path('M40,142 L60,142', { width: 2.4 }) + ellipse(32, 142, 6, 12, { fill: '#fff', width: 1.4 }) + path('M32,130 L32,154', { width: 1 });  // wing nut and screw
  b += area('M310,120 Q330,116 340,134 L352,196 Q350,210 336,208 L320,206 Q310,200 312,186 L314,150 L310,150 Z', '#fff', { width: 1.6 }) + grain(316, 140, 346, 204, 2, 'y');
  const anchors: Drawn['anchors'] = {
    frame: { x: 140, y: 60, side: 't' }, blade: { x: 200, y: 142, side: 'b' }, 'wing-nut': { x: 28, y: 142, side: 'l' }, pin: { x: 66, y: 142, side: 'l' },
    handle: { x: 340, y: 180, side: 'r' }, teeth: { x: 250, y: 151, side: 'b' },
  };
  return { w: 380, h: 230, body: b, anchors };
};

// ── File (hand file) ──
export const file: Drawer = (): Drawn => {
  let b = '';
  // Tang (fits into a handle), heel (shoulder), the cutting face with its teeth, the edge, and the point (tip).
  b += area('M40,98 L96,94 L96,106 L40,102 Z', '#fff', { width: 1.4 });                                   // tang
  b += area('M96,84 L110,80 L110,120 L96,116 Z', '#fff', { width: 1.4 });                                  // heel
  b += area('M110,80 L300,84 L330,92 L330,108 L300,116 L110,120 Z', '#fff', { width: 1.6 });               // body
  for (let x = 118; x < 320; x += 7) b += path(`M${n(x)},${n(83)} L${n(x + 9)},${n(117)}`, { width: 0.5 });  // cut (teeth)
  b += path('M110,120 L300,116 L330,108', { width: 2.6 });                                                  // edge
  const anchors: Drawn['anchors'] = { tang: { x: 60, y: 100, side: 'l' }, heel: { x: 103, y: 84, side: 't' }, face: { x: 200, y: 96, side: 't' }, edge: { x: 220, y: 118, side: 'b' }, point: { x: 330, y: 100, side: 'r' } };
  return { w: 370, h: 170, body: b, anchors };
};

// ── Engineer's bench vice ──
export const benchVice: Drawer = (): Drawn => {
  let b = '';
  // Body bolted to the bench; fixed jaw (back) and moving jaw (front) with hardened jaw plates; the screw is turned by the tommy bar.
  b += area('M40,220 L320,220 L320,236 L40,236 Z', fill('v', 'hatch') === '' ? '#fff' : '#fff', { width: 1.4 });   // bench top
  b += area('M70,200 L250,200 L250,220 L70,220 Z', '#fff', { width: 1.5 });                                        // base
  b += area('M210,90 L250,90 L250,200 L190,200 L190,150 L210,150 Z', '#fff', { width: 1.6 });                      // fixed jaw and body
  b += area('M120,90 L160,90 L160,150 L178,150 L178,170 L100,170 L100,150 L120,150 Z', '#fff', { width: 1.6 });    // moving jaw
  b += area('M160,90 L168,90 L168,140 L160,140 Z', GREY, { width: 1.1 }) + area('M202,90 L210,90 L210,140 L202,140 Z', GREY, { width: 1.1 });  // jaw plates
  for (let y = 94; y < 140; y += 5) b += path(`M161,${y} L167,${y + 3} M203,${y} L209,${y + 3}`, { width: 0.5 });
  b += area('M60,154 L100,154 L100,166 L60,166 Z', '#fff', { width: 1.3 });                                         // screw boss
  b += path('M40,160 L60,160', { width: 3 }) + path('M44,128 L44,192', { width: 3.4 }) + circle(44, 126, 4, { fill: '#fff', width: 1.2 }) + circle(44, 194, 4, { fill: '#fff', width: 1.2 }); // tommy bar
  b += path('M100,160 L240,160', { width: 1.2, dash: '5 3' });                                                      // the screw (hidden)
  const anchors: Drawn['anchors'] = {
    'fixed-jaw': { x: 236, y: 110, side: 'r' }, 'moving-jaw': { x: 134, y: 110, side: 'l' }, 'jaw-plate': { x: 164, y: 100, side: 't' }, screw: { x: 200, y: 160, side: 'r' },
    handle: { x: 44, y: 140, side: 'l' }, body: { x: 230, y: 180, side: 'r' }, base: { x: 120, y: 210, side: 'l' },
  };
  return { w: 350, h: 260, body: b, anchors };
};

// ── Odd-leg (jenny) calipers ──
export const oddLegCalipers: Drawer = (): Drawn => {
  let b = '';
  // Two legs on a rivet: one ends in a scriber point, the other has a stepped (hooked) end that runs along an edge.
  b += circle(160, 50, 12, { fill: '#fff', width: 1.6 }) + circle(160, 50, 3, { fill: INK, width: 0 });
  b += area('M150,58 L100,230 L108,232 L158,62 Z', '#fff', { width: 1.5 }) + path('M100,230 L104,248 L108,232', { width: 1.3 });    // scriber leg and point
  b += area('M162,62 L206,214 L222,214 L224,226 L198,226 L196,216 L154,62 Z', '#fff', { width: 1.5 });                              // stepped leg
  const anchors: Drawn['anchors'] = { rivet: { x: 160, y: 50, side: 't' }, 'scriber-leg': { x: 124, y: 150, side: 'l' }, point: { x: 104, y: 246, side: 'l' }, 'stepped-leg': { x: 196, y: 150, side: 'r' }, heel: { x: 210, y: 224, side: 'r' } };
  return { w: 300, h: 270, body: b, anchors };
};

// ── Wood screws ──
const SCREW_VARIANTS = ['countersunk', 'round-head', 'raised-head', 'cross-head'] as const;
export const SCREWS = SCREW_VARIANTS as readonly string[];
export const screw: Drawer = ({ variant }): Drawn => {
  let b = '';
  const head = variant === 'round-head'
    ? 'M70,70 Q70,40 110,40 Q150,40 150,70 Z'
    : variant === 'raised-head'
      ? 'M70,64 Q110,50 150,64 L126,90 L94,90 Z'
      : 'M70,64 L150,64 L126,90 L94,90 Z';
  b += area(head, '#fff', { width: 1.6 });
  // Shank (plain) then the thread, tapering to the gimlet point.
  const top = variant === 'round-head' ? 70 : 90;
  b += area(`M96,${top} L124,${top} L124,180 L110,280 L96,180 Z`, '#fff', { width: 1.5 });
  for (let y = 186; y < 270; y += 11) { const k = (y - 180) / 100; b += path(`M${n(96 + 14 * k - 6)},${n(y)} L${n(124 - 14 * k + 6)},${n(y - 6)}`, { width: 1.1 }); }
  b += path('M96,180 L124,180', { width: 0.8, dash: '3 2' });
  // The slot (or cross recess) seen on the head, and the head seen from above.
  const cross = variant === 'cross-head';
  b += cross ? path('M104,64 L110,74 L116,64', { width: 1.6 }) : path(variant === 'round-head' ? 'M110,40 L110,52' : variant === 'raised-head' ? 'M110,57 L110,67' : 'M110,64 L110,74', { width: 3 });
  b += circle(200, 60, 22, { fill: '#fff', width: 1.5 }) + (cross ? path('M200,48 L200,72 M188,60 L212,60', { width: 3.4 }) : path('M182,60 L218,60', { width: 3.4 }));
  b += words(200, 96, 'head from above', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = { head: { x: 140, y: variant === 'round-head' ? 56 : 70, side: 'r' }, slot: { x: 110, y: variant === 'round-head' ? 46 : variant === 'raised-head' ? 61 : 68, side: 'l' }, shank: { x: 98, y: 140, side: 'l' }, thread: { x: 120, y: 220, side: 'r' }, point: { x: 110, y: 276, side: 'l' } };
  return { w: 240, h: 300, body: b, anchors: cross ? { ...anchors, slot: { x: 206, y: 54, side: 'r' } } : anchors };
};

// ── Three-pin plug (BS 1363, used in Zambia), cover removed ──
export const threePinPlug: Drawer = (): Drawn => {
  let b = '';
  b += roundRect(60, 40, 200, 240, 24, { fill: '#fff', width: 1.8 });
  // Pins: earth at the top (longest), live bottom right with the fuse, neutral bottom left.
  b += roundRect(146, 64, 28, 54, 3, { fill: GREY, width: 1.4 });     // earth pin
  b += roundRect(196, 150, 24, 40, 3, { fill: GREY, width: 1.4 });    // live pin
  b += roundRect(100, 150, 24, 40, 3, { fill: GREY, width: 1.4 });    // neutral pin
  b += roundRect(194, 70, 26, 64, 6, { fill: '#fff', width: 1.4 }) + path('M200,70 L200,134 M214,70 L214,134', { width: 0.7 });   // cartridge fuse in its clips
  // Cable and the cord grip clamping its outer sheath.
  b += area('M136,280 L184,280 L184,320 L136,320 Z', '#fff', { width: 1.5 });
  b += roundRect(118, 236, 84, 14, 3, { fill: GREY, width: 1.4 }) + circle(126, 243, 3, { fill: INK, width: 0 }) + circle(194, 243, 3, { fill: INK, width: 0 });
  // The three wires: green-and-yellow to earth, brown to live (via the fuse), blue to neutral.
  b += path('M160,280 Q160,200 160,118', { width: 2.6 }) + path('M172,280 Q200,220 207,190', { width: 2.6 }) + path('M148,280 Q118,220 112,190', { width: 2.6 });
  b += path('M207,150 L207,134', { width: 2.6 });
  const anchors: Drawn['anchors'] = {
    'earth-pin': { x: 160, y: 80, side: 't' }, 'live-pin': { x: 208, y: 176, side: 'r' }, 'neutral-pin': { x: 112, y: 176, side: 'l' }, fuse: { x: 214, y: 96, side: 'r' },
    'cord-grip': { x: 196, y: 243, side: 'r' }, cable: { x: 160, y: 306, side: 'b' },
    'earth-wire': { x: 160, y: 200, side: 'l' }, 'live-wire': { x: 190, y: 228, side: 'r' }, 'neutral-wire': { x: 130, y: 226, side: 'l' },
  };
  return { w: 320, h: 340, body: b, anchors };
};

// @/components/ai/figures/render/scenes/dttools2.ts — more Design and
// Technology hand tools, as ECZ papers ask about them: screwdrivers,
// hammers, chisels (bevel-edge, mortise, cold), the marking knife, the
// combination square, saws (coping, rip and cross-cut), tin snips,
// pincers, the countersink bit and the machine vice.
import { INK, n } from '../svg';
import { GREY, area, path, words, type Drawer, type Drawn } from './kit';
import { circle, ellipse, roundRect } from './biokit';

/** A few long grain lines inside a box (wooden handles). */
const grain = (x0: number, y0: number, x1: number, y1: number, rows = 2) =>
  Array.from({ length: rows }, (_, i) => { const y = y0 + ((y1 - y0) * (i + 1)) / (rows + 1); return path(`M${x0 + 6},${n(y)} Q${(x0 + x1) / 2},${n(y + (i % 2 ? 2 : -2))} ${x1 - 6},${n(y)}`, { width: 0.6 }); }).join('');

// ── Screwdrivers: flat (slotted) and cross-head (Phillips) ──
export const screwdriver: Drawer = ({ variant }): Drawn => {
  const cross = variant === 'cross';
  let b = roundRect(20, 70, 120, 44, 18, { fill: '#fff', width: 1.6 });
  for (const y of [80, 92, 104]) b += path(`M34,${y} L126,${y}`, { width: 0.7 });            // flutes for grip
  b += area('M140,82 L156,84 L156,100 L140,102 Z', GREY, { width: 1.3 });                     // ferrule
  b += area('M156,87 L330,87 L330,97 L156,97 Z', '#fff', { width: 1.4 });                     // shank (blade)
  b += cross ? area('M330,86 L352,90 L356,92 L352,94 L330,98 Z', '#fff', { width: 1.3 }) + path('M334,92 L352,92', { width: 0.8 })
    : area('M330,87 L350,84 L354,84 L354,100 L350,100 L330,97 Z', '#fff', { width: 1.3 });
  // The tip seen end on.
  b += circle(400, 92, 22, { fill: '#fff', width: 1.4 }) + (cross ? path('M400,78 L400,106 M386,92 L414,92', { width: 4 }) : path('M384,92 L416,92', { width: 4 }));
  b += words(400, 130, 'tip, end view', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = { handle: { x: 80, y: 70, side: 't' }, ferrule: { x: 148, y: 82, side: 't' }, shank: { x: 240, y: 97, side: 'b' }, tip: { x: 352, y: 92, side: 'r' } };
  return { w: 440, h: 150, body: b, anchors };
};

// ── Hammers: ball-pein, cross-pein and the mallet ──
export const hammer: Drawer = ({ variant }): Drawn => {
  let b = '';
  if (variant === 'mallet') {
    b += area('M60,40 L250,40 L240,120 L70,120 Z', '#fff', { width: 1.7 }) + grain(66, 44, 244, 116, 3);    // beech head, faces sloped
    b += area('M146,120 L166,120 L172,340 L140,340 Z', '#fff', { width: 1.5 }) + grain(142, 130, 170, 336, 1);
    const anchors: Drawn['anchors'] = { head: { x: 156, y: 60, side: 't' }, face: { x: 66, y: 80, side: 'l' }, handle: { x: 160, y: 260, side: 'r' } };
    return { w: 310, h: 360, body: b, anchors };
  }
  const ball = variant !== 'cross-pein';
  b += area('M150,96 L172,96 L176,330 Q176,346 161,346 Q146,346 146,330 Z', '#fff', { width: 1.5 }) + grain(146, 110, 176, 336, 1);
  b += area('M40,58 L52,54 L52,50 L250,50 L250,96 L52,96 L52,92 L40,88 Z', '#fff', { width: 1.6 }) + path('M40,58 L40,88', { width: 3 });   // head with the face on the left
  b += ball ? circle(272, 73, 24, { fill: '#fff', width: 1.6 }) + area('M250,62 L256,62 L256,84 L250,84 Z', '#fff', { width: 1 })
    : area('M250,50 L292,64 L298,73 L292,82 L250,96 Z', '#fff', { width: 1.6 });
  b += roundRect(150, 50, 22, 46, 2, { fill: GREY, width: 1.2 }) + path('M161,52 L161,94', { width: 1.2 });
  const anchors: Drawn['anchors'] = { face: { x: 41, y: 73, side: 'l' }, head: { x: 100, y: 52, side: 't' }, eye: { x: 161, y: 72, side: 't' }, pein: { x: ball ? 288 : 296, y: 73, side: 'r' }, handle: { x: 162, y: 240, side: 'r' }, wedge: { x: 161, y: 90, side: 'r' } };
  return { w: 320, h: 360, body: b, anchors };
};

// ── Chisels: bevel-edge, mortise and cold chisel, each with its cross-section ──
export const chisel: Drawer = ({ variant }): Drawn => {
  let b = '';
  if (variant === 'cold') {
    // A hexagonal (octagonal) steel bar: head (struck), body, and a 60° cutting edge.
    b += area('M40,82 L70,72 L300,72 L340,86 L340,98 L300,112 L70,112 L40,102 Z', '#fff', { width: 1.6 });
    b += path('M70,82 L300,82 M70,102 L300,102', { width: 0.8 }) + path('M300,72 L300,112', { width: 0.8 });
    b += path('M40,82 L36,78 M40,102 L36,106', { width: 1 });                                 // chamfered head
    // section
    b += path('M410,72 L430,80 L430,104 L410,112 L390,104 L390,80 Z', { width: 1.5 });
    const anchors: Drawn['anchors'] = { head: { x: 44, y: 92, side: 'l' }, body: { x: 180, y: 112, side: 'b' }, 'cutting-edge': { x: 338, y: 92, side: 'r' }, section: { x: 430, y: 92, side: 'r' } };
    return { w: 460, h: 150, body: b, anchors };
  }
  const mortise = variant === 'mortise';
  const bt = mortise ? 24 : 12;                         // blade thickness seen from the side
  b += roundRect(20, 92 - (mortise ? 24 : 20), 120, mortise ? 48 : 40, 16, { fill: '#fff', width: 1.6 }) + grain(24, 72, 136, 112, 2);
  b += area(`M140,${92 - 14} L156,${92 - 12} L156,${92 + 12} L140,${92 + 14} Z`, GREY, { width: 1.3 });   // ferrule
  b += area(`M156,${92 - 6} L170,${92 - bt / 2 - 2} L170,${92 + bt / 2 + 2} L156,${92 + 6} Z`, '#fff', { width: 1.2 });   // shoulder (bolster)
  b += area(`M170,${92 - bt / 2} L330,${92 - bt / 2} L356,${92 + bt / 2} L170,${92 + bt / 2} Z`, '#fff', { width: 1.5 });
  b += path(`M330,${92 - bt / 2} L330,${92 + bt / 2}`, { width: 0.6, dash: '2 2' });
  // section across the blade
  const sx = 420;
  b += mortise ? area(`M${sx - 10},74 L${sx + 10},74 L${sx + 10},110 L${sx - 10},110 Z`, '#fff', { width: 1.5 })
    : area(`M${sx - 22},86 L${sx + 22},86 L${sx + 16},98 L${sx - 16},98 Z`, '#fff', { width: 1.5 });
  const anchors: Drawn['anchors'] = {
    handle: { x: 80, y: 92 - (mortise ? 24 : 20), side: 't' }, ferrule: { x: 148, y: 80, side: 't' }, shoulder: { x: 163, y: 92 + bt / 2, side: 'b' },
    blade: { x: 250, y: 92 - bt / 2, side: 't' }, bevel: { x: 344, y: 92, side: 'r' }, 'cutting-edge': { x: 356, y: 92 + bt / 2, side: 'r' },
    section: { x: sx + (mortise ? 10 : 20), y: 92, side: 'r' },
  };
  return { w: 470, h: 150, body: b, anchors };
};

// ── Marking knife ──
export const markingKnife: Drawer = (): Drawn => {
  let b = roundRect(30, 74, 150, 36, 8, { fill: '#fff', width: 1.6 }) + grain(30, 74, 180, 110, 2);
  b += area('M180,80 L330,80 L380,92 L330,104 L180,104 Z', '#fff', { width: 1.5 });
  b += path('M300,80 L340,92 L300,104', { width: 0.9 });                                  // bevel ground on one side only
  const anchors: Drawn['anchors'] = { handle: { x: 100, y: 74, side: 't' }, blade: { x: 240, y: 104, side: 'b' }, bevel: { x: 318, y: 92, side: 't' }, point: { x: 378, y: 92, side: 'r' } };
  return { w: 410, h: 150, body: b, anchors };
};

// ── Combination square ──
export const combinationSquare: Drawer = (): Drawn => {
  let b = area('M40,100 L380,100 L380,126 L40,126 Z', '#fff', { width: 1.5 });              // steel rule (blade)
  for (let x = 50; x < 380; x += 10) b += path(`M${x},100 L${x},${(x - 50) % 50 ? 106 : 112}`, { width: 0.7 });
  // Stock (head) sliding on the rule: a 90° face below and a 45° face.
  b += area('M120,100 L120,60 L200,60 L240,100 Z', '#fff', { width: 1.6 }) + area('M120,126 L200,126 L200,200 L120,200 Z', '#fff', { width: 1.6 });
  b += path('M120,60 L200,60 L240,100', { width: 2.4 });
  b += roundRect(138, 150, 44, 14, 7, { fill: GREY, width: 1.1 }) + circle(160, 157, 4, { fill: '#fff', width: 0.8 });   // spirit level
  b += area('M206,126 L214,126 L214,138 L206,138 Z', GREY, { width: 1 }) + circle(210, 145, 7, { fill: '#fff', width: 1.2 });   // locking nut
  b += area('M128,186 L134,186 L134,222 L131,232 L128,222 Z', '#fff', { width: 1 });         // scriber
  const anchors: Drawn['anchors'] = { rule: { x: 320, y: 113, side: 'r' }, stock: { x: 124, y: 180, side: 'l' }, 'face-45': { x: 222, y: 82, side: 'r' }, 'spirit-level': { x: 160, y: 157, side: 'b' }, 'locking-nut': { x: 214, y: 145, side: 'r' }, scriber: { x: 131, y: 226, side: 'l' } };
  return { w: 410, h: 250, body: b, anchors };
};

// ── Saws: coping saw, rip saw and cross-cut saw ──
export const saw: Drawer = ({ variant }): Drawn => {
  let b = '';
  if (variant === 'coping') {
    b += path('M60,90 L60,40 Q60,26 74,26 L300,26 Q314,26 314,40 L314,90', { width: 3.2 });   // U-shaped spring steel frame
    b += path('M60,90 L314,90', { width: 1.6 });                                               // thin blade between the pins
    for (let x = 66; x < 310; x += 6) b += path(`M${x},90 L${x + 3},95 L${x + 6},90`, { width: 0.6 });
    b += circle(60, 90, 4, { fill: INK, width: 0 }) + circle(314, 90, 4, { fill: INK, width: 0 });
    b += area('M308,90 L320,90 L322,110 L306,110 Z', GREY, { width: 1 }) + roundRect(300, 110, 28, 90, 12, { fill: '#fff', width: 1.5 });
    const anchors: Drawn['anchors'] = { frame: { x: 186, y: 26, side: 't' }, blade: { x: 186, y: 92, side: 'b' }, pin: { x: 60, y: 90, side: 'l' }, handle: { x: 328, y: 160, side: 'r' } };
    return { w: 380, h: 220, body: b, anchors };
  }
  const rip = variant !== 'cross-cut';
  // Hand saw: tapered blade, closed handle; a magnified view of the teeth below.
  b += area('M30,60 L300,40 L300,120 L30,110 Z', '#fff', { width: 1.5 });
  for (let x = 34; x < 298; x += 7) b += path(`M${x},${110 + (x - 30) * 0.037} l3.5,5 l3.5,-5`, { width: 0.6 });
  b += area('M300,36 L360,28 Q392,40 392,80 Q392,124 360,132 L300,124 Z', '#fff', { width: 1.6 }) + roundRect(330, 62, 34, 46, 14, { fill: '#fff', width: 1.2 });
  b += circle(312, 60, 3, { fill: INK, width: 0 }) + circle(312, 104, 3, { fill: INK, width: 0 });
  // Teeth, enlarged: rip teeth are chisel-like (filed square across); cross-cut teeth are knife points (filed at an angle).
  const y = 200;
  for (let i = 0; i < 6; i++) {
    const x = 80 + i * 36;
    b += rip ? path(`M${x},${y} L${x + 30},${y - 28} L${x + 34},${y} `, { width: 1.5 }) : path(`M${x},${y} L${x + 18},${y - 28} L${x + 36},${y}`, { width: 1.5 });
    if (!rip) b += path(`M${x + 12},${y - 10} L${x + 18},${y - 28}`, { width: 0.7 });
  }
  b += words(188, y + 22, rip ? 'teeth enlarged: chisel-shaped, for cutting along the grain' : 'teeth enlarged: knife points, for cutting across the grain', { size: 10, italic: true });
  const anchors: Drawn['anchors'] = { blade: { x: 160, y: 60, side: 't' }, teeth: { x: 200, y: 117, side: 'b' }, handle: { x: 388, y: 90, side: 'r' }, toe: { x: 32, y: 84, side: 'l' }, heel: { x: 298, y: 116, side: 'r' }, 'teeth-enlarged': { x: 116, y: y - 14, side: 'l' } };
  return { w: 420, h: 240, body: b, anchors };
};

// ── Tin snips (straight) ──
export const tinSnips: Drawer = (): Drawn => {
  let b = area('M40,86 L160,80 L180,90 L160,96 Z', '#fff', { width: 1.5 }) + area('M40,96 L160,100 L180,90 L160,84 Z', '#fff', { width: 1.5 });   // jaws (blades)
  b += circle(178, 90, 8, { fill: '#fff', width: 1.5 }) + circle(178, 90, 2.5, { fill: INK, width: 0 });                                            // pivot
  b += path('M184,84 Q240,58 300,56 M184,96 Q240,122 300,124', { width: 5 });
  b += path('M300,56 L380,52 M300,124 L380,128', { width: 12 }) + path('M302,56 L378,52 M302,124 L378,128', { width: 8.5, color: GREY });   // plastic grips
  const anchors: Drawn['anchors'] = { blade: { x: 100, y: 83, side: 't' }, 'cutting-edge': { x: 110, y: 91, side: 'l' }, pivot: { x: 178, y: 90, side: 'b' }, handle: { x: 340, y: 128, side: 'r' } };
  return { w: 410, h: 170, body: b, anchors };
};

// ── Pincers ──
export const pincers: Drawer = (): Drawn => {
  // Two arms crossing at the pivot: rounded jaws that meet at the front, handles behind; one handle ends in a tack lifter.
  const arm = (d: string) => path(d, { width: 7 }) + path(d, { width: 3.6, color: '#fff' });
  let b = arm('M150,110 Q104,52 58,104 M150,110 L380,90') + arm('M150,110 Q104,168 58,116 M150,110 L380,130');
  b += circle(150, 110, 8, { fill: '#fff', width: 1.5 }) + circle(150, 110, 2.2, { fill: INK, width: 0 });
  b += path('M380,90 L398,82 M380,90 L398,96', { width: 3 }) + circle(386, 131, 6, { fill: '#fff', width: 2 });
  const anchors: Drawn['anchors'] = { jaws: { x: 60, y: 110, side: 'l' }, pivot: { x: 150, y: 118, side: 'b' }, handle: { x: 280, y: 97, side: 't' }, 'tack-lifter': { x: 398, y: 88, side: 'r' } };
  return { w: 420, h: 200, body: b, anchors };
};

// ── Countersink bit ──
export const countersinkBit: Drawer = (): Drawn => {
  let b = area('M40,82 L250,82 L250,102 L40,102 Z', '#fff', { width: 1.5 }) + path('M40,82 L40,102', { width: 2 });      // shank (into the chuck)
  b += area('M250,70 L270,70 L320,92 L270,114 L250,114 Z', '#fff', { width: 1.6 });                                      // 90° cone
  b += path('M262,72 L304,92 M262,112 L304,92 M258,92 L314,92', { width: 1 });                                         // cutting edges (flutes)
  b += path('M270,70 Q300,62 300,92', { width: 0.01 }) + words(300, 140, '90°', { size: 11, bold: true });
  const anchors: Drawn['anchors'] = { shank: { x: 140, y: 102, side: 'b' }, head: { x: 260, y: 70, side: 't' }, 'cutting-edge': { x: 296, y: 86, side: 'r' } };
  return { w: 360, h: 160, body: b, anchors };
};

// ── Machine (drill) vice ──
export const machineVice: Drawer = (): Drawn => {
  let b = area('M40,180 L380,180 L380,210 L40,210 Z', '#fff', { width: 1.7 });                                            // base
  for (const x of [70, 350]) b += roundRect(x - 12, 186, 24, 12, 6, { fill: GREY, width: 1 });                             // bolting slots
  b += area('M300,100 L360,100 L360,180 L300,180 Z', '#fff', { width: 1.6 });                                              // fixed jaw
  b += area('M140,110 L200,110 L200,180 L140,180 Z', '#fff', { width: 1.6 });                                              // moving jaw
  b += area('M294,104 L300,104 L300,150 L294,150 Z', GREY, { width: 0.8 }) + area('M200,114 L206,114 L206,150 L200,150 Z', GREY, { width: 0.8 });   // hardened jaw plates
  b += area('M206,130 L294,130 L294,150 L206,150 Z', '#fff', { width: 1, }) ;                                              // work held
  b += path('M40,160 L140,160', { width: 6 });                 // screw
  for (let x = 50; x < 140; x += 8) b += path(`M${x},156 L${x + 4},164`, { width: 0.8 });
  b += path('M40,130 L40,190', { width: 4 }) + circle(40, 128, 4, { fill: INK, width: 0 }) + circle(40, 192, 4, { fill: INK, width: 0 });   // handle (tommy bar)
  const anchors: Drawn['anchors'] = { base: { x: 210, y: 210, side: 'b' }, slot: { x: 350, y: 192, side: 'r' }, 'fixed-jaw': { x: 358, y: 130, side: 'r' }, 'moving-jaw': { x: 170, y: 110, side: 't' }, 'jaw-plate': { x: 297, y: 110, side: 't' }, screw: { x: 90, y: 160, side: 'b' }, handle: { x: 40, y: 140, side: 'l' }, work: { x: 250, y: 140, side: 't' } };
  return { w: 410, h: 240, body: b, anchors };
};

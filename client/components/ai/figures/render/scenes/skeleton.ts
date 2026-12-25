// @/components/ai/figures/render/scenes/skeleton.ts — vertebrae, the vertebral
// column, the synovial joint, and the fish gill, drawn the way Biology
// textbooks draw them (redrawn in round 3 from the ECZ papers):
//   vertebra        cervical | thoracic | lumbar (back view) and column (section through three vertebrae)
//   synovial-joint  section through a joint: bone, cartilage, fluid, membrane, capsule, ligaments
//   fish-gill       one gill: arch, filaments (outer side), rakers (inner side), blood vessels
//   spinal-cord     cross-section: grey matter (butterfly), white matter, central canal, roots and nerve
// Each type keeps the feature examiners ask about (vertebrarterial canal = cervical,
// rib facets = thoracic, big centrum and long processes = lumbar).
import { INK, n } from '../svg';
import { GREY, fill, path, type Anchor, type Drawer, type Drawn } from './kit';
import { blob, circle, ellipse, limb, type Pt } from './biokit';

// ── Vertebrae ──
interface VertShape {
  /** Right half of the outline of the arch (x from the midline), from the centrum up round to the top of the spine. */
  half: Pt[];
  /** The neural canal (whole outline). */
  canal: Pt[];
  centrum: { cy: number; rx: number; ry: number };
  facet: Pt; tp: Pt; spine: Pt;
}
const SHAPES: Record<string, VertShape> = {
  cervical: {
    half: [[32, 200], [34, 176], [50, 168], [74, 166], [84, 150], [78, 132], [54, 128], [38, 116], [20, 106], [16, 88], [18, 74], [9, 72], [0, 82]],
    canal: [[0, 122], [22, 132], [30, 152], [26, 172], [0, 176], [-26, 172], [-30, 152], [-22, 132]],
    centrum: { cy: 208, rx: 44, ry: 22 }, facet: [30, 112], tp: [78, 138], spine: [12, 80],
  },
  thoracic: {
    half: [[38, 204], [40, 176], [54, 156], [92, 142], [102, 130], [96, 118], [58, 120], [40, 106], [22, 94], [13, 58], [10, 24], [0, 16]],
    canal: [[0, 124], [22, 132], [28, 150], [22, 168], [0, 174], [-22, 168], [-28, 150], [-22, 132]],
    centrum: { cy: 218, rx: 54, ry: 34 }, facet: [32, 104], tp: [80, 132], spine: [10, 50],
  },
  lumbar: {
    half: [[44, 210], [46, 182], [60, 168], [114, 176], [122, 166], [116, 154], [60, 150], [46, 128], [26, 112], [28, 90], [32, 60], [26, 48], [0, 46]],
    canal: [[0, 126], [24, 140], [30, 160], [24, 174], [0, 178], [-24, 174], [-30, 160], [-24, 140]],
    centrum: { cy: 232, rx: 68, ry: 40 }, facet: [36, 120], tp: [100, 164], spine: [24, 70],
  },
};

function vertebraFront(id: string, variant: string): Drawn {
  const v = SHAPES[variant] ?? SHAPES.thoracic, cx = 190;
  const right = v.half.map(([x, y]): Pt => [cx + x, y]);
  const left = [...v.half].reverse().slice(1).map(([x, y]): Pt => [cx - x, y]);
  let b = blob([...right, ...left], '#fff', 1.7);
  b += blob(v.canal.map(([x, y]): Pt => [cx + x, y]), '#fff', 1.5);
  if (variant === 'cervical') {
    b += path(`M${cx},${82} L${cx},${96}`, { width: 1.2 });                     // the forked (bifid) spine
    for (const s of [-1, 1]) b += circle(cx + s * 62, 148, 8, { width: 1.4 }); // vertebrarterial canals
  }
  if (variant === 'thoracic') for (const s of [-1, 1]) b += ellipse(cx + s * 94, 126, 6, 9, { rot: s * 20, fill: fill(id, 'sand'), width: 1.1 });
  for (const s of [-1, 1]) b += ellipse(cx + s * v.facet[0], v.facet[1], 11, 5, { rot: -s * 25, fill: fill(id, 'sand'), width: 1.1 });
  const { cy, rx, ry } = v.centrum;
  b += ellipse(cx, cy, rx, ry, { fill: '#fff', width: 1.9 });
  b += ellipse(cx, cy, rx - 8, ry - 6, { width: 0.8, dash: '3 3' });            // the rim of the centrum's face
  const anchors: Record<string, Anchor> = {
    centrum: { x: cx - rx + 14, y: cy + 4, side: 'l' }, 'neural-canal': { x: cx - 8, y: 152, side: 'l' }, 'neural-spine': { x: cx + v.spine[0] - 4, y: v.spine[1], side: 'r' },
    'transverse-process': { x: cx + v.tp[0], y: v.tp[1], side: 'r' }, facet: { x: cx - v.facet[0], y: v.facet[1], side: 'l' },
  };
  if (variant === 'cervical') anchors['vertebrarterial-canal'] = { x: cx + 62, y: 148, side: 'r' };
  if (variant === 'thoracic') anchors['rib-facet'] = { x: cx - 94, y: 126, side: 'l' };
  return { w: 380, h: cy + ry + 24, body: b, anchors, edge: true };
}

// Section through three vertebrae (front of the body on the left): centra with discs
// of cartilage between them, the spinal cord in the neural canal, the neural arches and spines.
function vertebralColumn(id: string): Drawn {
  let b = '';
  const top = 30, gap = 26, hC = 88, x0 = 70, x1 = 152;
  const cord = [168, 196];
  // Spinal cord, in the canal between the centra and the arches.
  b += `<rect x="${cord[0]}" y="${top - 18}" width="${cord[1] - cord[0]}" height="${3 * (hC + gap) + 10}" fill="${GREY}" stroke="${INK}" stroke-width="1.3"/>`;
  b += path(`M${(cord[0] + cord[1]) / 2},${top - 18} V${top + 3 * (hC + gap) - 8}`, { width: 0.8, dash: '4 3' });
  for (let i = 0; i < 3; i++) {
    const y = top + i * (hC + gap);
    // Centrum: front and back faces slightly hollow, as in section.
    b += `<path d="M${x0},${y} Q${(x0 + x1) / 2},${y + 6} ${x1},${y} Q${x1 - 6},${y + hC / 2} ${x1},${y + hC} Q${(x0 + x1) / 2},${y + hC - 6} ${x0},${y + hC} Q${x0 + 8},${y + hC / 2} ${x0},${y} Z" fill="${fill(id, 'sand')}" stroke="${INK}" stroke-width="1.6"/>`;
    // Disc below it.
    if (i < 2) b += `<path d="M${x0 + 2},${y + hC + 1} Q${(x0 + x1) / 2},${y + hC - 5} ${x1 - 2},${y + hC + 1} L${x1 - 2},${y + hC + gap - 1} Q${(x0 + x1) / 2},${y + hC + gap + 5} ${x0 + 2},${y + hC + gap - 1} Z" fill="${fill(id, 'strata')}" stroke="${INK}" stroke-width="1.1"/>`;
    // Neural arch and spine, sloping down and back.
    const a = cord[1] + 10;
    b += blob([[a, y + 4], [a + 30, y + 2], [a + 52, y + 26], [a + 120, y + 78], [a + 126, y + 92], [a + 112, y + 96], [a + 44, y + 64], [a, y + 54]], fill(id, 'sand'), 1.6);
  }
  const mid = top + (hC + gap);
  return { w: 360, h: top + 3 * (hC + gap) + 10, body: b, edge: true, anchors: {
    centrum: { x: 96, y: mid + 40, side: 'l' }, disc: { x: 100, y: mid + hC + gap / 2, side: 'l' }, 'spinal-cord': { x: 182, y: mid + 70, side: 'r' },
    'neural-canal': { x: 161, y: mid + 30, side: 'l' }, 'neural-spine': { x: cord[1] + 120, y: mid + 86, side: 'r' },
  } };
}

export const vertebra: Drawer = ({ id, variant }): Drawn => (variant === 'column' ? vertebralColumn(id) : vertebraFront(id, variant || 'thoracic'));

// ── Synovial joint (section): two bones, each end capped with cartilage; the cavity of
// synovial fluid is lined by the synovial membrane inside the fibrous capsule; ligaments
// outside run from bone to bone. ──
export const synovialJoint: Drawer = ({ id }): Drawn => {
  const bone = fill(id, 'sand');
  let b = '';
  // Synovial fluid fills the cavity (drawn first; bones and cartilage go over it).
  b += `<path d="M106,205 Q180,262 254,205 C270,200 282,212 282,222 C282,236 272,240 262,236 Q180,266 98,236 C88,240 78,236 78,222 C78,212 90,200 106,205 Z" fill="${GREY}" stroke="none"/>`;
  // Ligaments: bands outside the capsule from one bone to the other.
  for (const s of [1, -1]) {
    const X = (x: number) => (s > 0 ? x : 360 - x);
    b += `<path d="M${X(140)},112 C${X(90)},130 ${X(44)},180 ${X(44)},222 C${X(44)},264 ${X(90)},316 ${X(140)},334 L${X(140)},318 C${X(100)},302 ${X(56)},262 ${X(56)},222 C${X(56)},184 ${X(100)},140 ${X(140)},128 Z" fill="${fill(id, 'vlines')}" stroke="${INK}" stroke-width="1.2"/>`;
  }
  // Upper bone with a rounded end; lower bone with a hollow end.
  b += `<path d="M140,6 L140,140 C140,162 106,180 106,205 Q180,262 254,205 C254,180 220,162 220,140 L220,6" fill="${bone}" stroke="${INK}" stroke-width="1.7"/>`;
  b += `<path d="M140,414 L140,300 C140,282 98,266 98,236 Q180,266 262,236 C262,266 220,282 220,300 L220,414" fill="${bone}" stroke="${INK}" stroke-width="1.7"/>`;
  for (const x of [156, 204]) b += path(`M${x},6 L${x},128 M${x},414 L${x},310`, { width: 0.9 }); // marrow cavity
  // Cartilage caps, even in thickness.
  b += `<path d="M106,205 Q180,262 254,205 L249,197 Q180,250 111,197 Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
  b += `<path d="M98,236 Q180,266 262,236 L257,245 Q180,277 103,245 Z" fill="#fff" stroke="${INK}" stroke-width="1.2"/>`;
  // Synovial membrane (thin) lining the cavity, and the fibrous capsule outside it.
  b += path('M106,205 C90,200 78,212 78,222 C78,236 88,240 98,236 M254,205 C270,200 282,212 282,222 C282,236 272,240 262,236', { width: 1, dash: '4 2' });
  b += path('M138,150 C100,160 66,190 66,222 C66,256 100,284 138,296 M222,150 C260,160 294,190 294,222 C294,256 260,284 222,296', { width: 4.2 });
  return { w: 360, h: 420, body: b, edge: true, anchors: {
    bone: { x: 148, y: 64, side: 'l' }, cartilage: { x: 120, y: 206, side: 'l' }, ligament: { x: 50, y: 222, side: 'l' },
    capsule: { x: 291, y: 196, side: 'r' }, 'synovial-membrane': { x: 281, y: 228, side: 'r' }, 'synovial-fluid': { x: 214, y: 240, side: 'r' },
  } };
};

// ── Fish gill: the bony arch, feathery filaments on the outer side (gas exchange),
// comb-like rakers on the inner side (strain food from the water). ──
export const fishGill: Drawer = ({ id }): Drawn => {
  const C: Pt = [400, 210], R0 = 150, R1 = 172;
  const at = (r: number, deg: number): Pt => [C[0] + r * Math.cos((deg * Math.PI) / 180), C[1] + r * Math.sin((deg * Math.PI) / 180)];
  let b = '';
  // Filaments: tapering blades with lamellae across them.
  for (let d = 138; d <= 222; d += 3.5) {
    const len = 92 - 34 * Math.abs(d - 180) / 42;
    const [bx0, by0] = at(R1 - 2, d - 1.2), [bx1, by1] = at(R1 - 2, d + 1.2), [tx, ty] = at(R1 + len, d);
    b += `<path d="M${n(bx0)},${n(by0)} L${n(tx)},${n(ty)} L${n(bx1)},${n(by1)}" fill="#fff" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>`;
    for (let k = 0.15; k < 0.9; k += 0.12) {
      const [px, py] = at(R1 + len * k, d), w = 3.4 * (1 - k);
      const ux = Math.sin((d * Math.PI) / 180), uy = -Math.cos((d * Math.PI) / 180);
      b += `<line x1="${n(px - ux * w)}" y1="${n(py - uy * w)}" x2="${n(px + ux * w)}" y2="${n(py + uy * w)}" stroke="${INK}" stroke-width="0.5"/>`;
    }
  }
  // Rakers: short stubby teeth on the inner side.
  for (let d = 142; d <= 218; d += 6) {
    const [ax, ay] = at(R0 + 1, d - 2), [cx2, cy2] = at(R0 + 1, d + 2), [tx, ty] = at(R0 - 26, d);
    b += `<path d="M${n(ax)},${n(ay)} Q${n(tx)},${n(ty - 1)} ${n(tx)},${n(ty)} Q${n(tx)},${n(ty + 1)} ${n(cx2)},${n(cy2)}" fill="#fff" stroke="${INK}" stroke-width="1.1"/>`;
  }
  // The arch, with its two blood vessels running along it.
  const [o0x, o0y] = at(R1, 132), [o1x, o1y] = at(R1, 228), [i1x, i1y] = at(R0, 228), [i0x, i0y] = at(R0, 132);
  b += `<path d="M${n(o0x)},${n(o0y)} A${R1},${R1} 0 0 1 ${n(o1x)},${n(o1y)} L${n(i1x)},${n(i1y)} A${R0},${R0} 0 0 0 ${n(i0x)},${n(i0y)} Z" fill="${fill(id, 'sand')}" stroke="${INK}" stroke-width="1.7"/>`;
  for (const r of [R0 + 7, R1 - 7]) { const [p0x, p0y] = at(r, 133), [p1x, p1y] = at(r, 227); b += `<path d="M${n(p0x)},${n(p0y)} A${r},${r} 0 0 1 ${n(p1x)},${n(p1y)}" fill="none" stroke="${INK}" stroke-width="2.2"/>`; }
  const fil = at(R1 + 70, 186), rak = at(R0 - 14, 177), arch = at((R0 + R1) / 2, 206), vessel = at(R1 - 7, 160);
  return { w: 420, h: 420, body: b, edge: true, anchors: {
    'gill-filaments': { x: fil[0], y: fil[1], side: 'l' }, 'gill-rakers': { x: rak[0], y: rak[1], side: 'r' },
    'gill-arch': { x: arch[0], y: arch[1], side: 'r' }, 'blood-vessels': { x: vessel[0], y: vessel[1], side: 'r' },
  } };
};

// ── Spinal cord in cross-section: the grey matter is a butterfly round the central canal,
// white matter outside it; on each side the dorsal root (with its ganglion of sensory cell
// bodies) and the ventral root join to make the spinal nerve. ──
export const spinalCord: Drawer = ({ id }): Drawn => {
  const cx = 210, cy = 160;
  let b = ellipse(cx, cy, 120, 96, { fill: '#fff', width: 1.8 });                       // white matter (the cord)
  b += path(`M${cx},${cy - 96} v14 M${cx - 8},${cy + 96} q8,-16 16,0`, { width: 1.2 }); // dorsal groove, ventral fissure
  // Grey matter: the butterfly (H) shape, dorsal horns up, ventral horns down and wider.
  const half: Pt[] = [[0, -18], [22, -30], [40, -66], [52, -70], [50, -46], [34, -14], [44, 14], [70, 42], [66, 62], [40, 52], [18, 22], [0, 18]];
  const butterfly = [...half.map(([x, y]): Pt => [cx + x, cy + y]), ...[...half].reverse().slice(1, -1).map(([x, y]): Pt => [cx - x, cy + y])];
  b += blob(butterfly, fill(id, 'dots'), 1.5);
  b += circle(cx, cy, 5, { fill: '#fff', width: 1.3 });                                   // central canal
  const rim = (deg: number): Pt => [cx + 120 * Math.cos((deg * Math.PI) / 180), cy + 96 * Math.sin((deg * Math.PI) / 180)];
  for (const s of [-1, 1]) {
    // Each root leaves the surface of the cord (its fibres run in from the horn), the dorsal root
    // through its ganglion; the two join into the spinal nerve outside the cord.
    const X = (x: number) => cx + s * x, mirror = (p: Pt): Pt => (s > 0 ? p : [2 * cx - p[0], p[1]]);
    const d0 = mirror(rim(-40)), v0 = mirror(rim(34)), join: Pt = [X(150), cy + 2];
    b += path(`M${X(46)},${cy - 64} L${d0[0]},${d0[1]} M${X(64)},${cy + 48} L${v0[0]},${v0[1]}`, { width: 0.8, dash: '3 2' });
    b += limb([d0, [X(124), cy - 50], [X(142), cy - 18], join], 10);
    b += limb([v0, [X(126), cy + 44], [X(144), cy + 20], join], 10);
    b += limb([join, [X(178), cy + 2], [X(204), cy + 2]], [18, 14]);
    b += ellipse(X(128), cy - 44, 12, 16, { rot: s * -30, fill: fill(id, 'sand'), width: 1.4 });
  }
  return { w: 420, h: 300, body: b, edge: true, anchors: {
    'grey-matter': { x: cx + 44, y: cy + 30, side: 'r' }, 'white-matter': { x: cx - 92, y: cy + 30, side: 'l' }, 'central-canal': { x: cx, y: cy, side: 'r' },
    'dorsal-root': { x: cx + 141, y: cy - 22, side: 'r' }, 'dorsal-root-ganglion': { x: cx - 128, y: cy - 44, side: 'l' }, 'ventral-root': { x: cx + 132, y: cy + 38, side: 'r' },
    'spinal-nerve': { x: cx - 196, y: cy + 2, side: 'l' },
  } };
};

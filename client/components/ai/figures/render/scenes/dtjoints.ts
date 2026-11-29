// @/components/ai/figures/render/scenes/dtjoints.ts — Design and Technology
// wood joints drawn in isometric, the way ECZ papers and textbooks show them:
// the two pieces pulled apart (an exploded view) so the shapes that fit
// together can be seen. Black lines on white; end grain lightly hatched.
//
// Each piece is a flat outline (its profile) pushed out to a thickness, so a
// halving, a tenon or a row of dovetails is one solid with clean edges. The
// small isometric engine below projects those solids, keeps the faces that
// look towards the viewer and paints them back to front.
import { INK, n } from '../svg';
import { fill, type Drawer, type Drawn } from './kit';

type V3 = [number, number, number];
type P2 = [number, number];

/** Isometric projection: x runs right-down, y left-down, z up; one unit is about a millimetre. */
const SCALE = 1.9;
const C30 = Math.cos(Math.PI / 6);
const iso = ([x, y, z]: V3): P2 => [(x - y) * C30 * SCALE, ((x + y) * 0.5 - z) * SCALE];
/** The viewer looks from (+x, +y, +z). */
const VIEW: V3 = [1, 1, 1];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

interface Face { pts: V3[]; normal: V3; end?: boolean; hole?: boolean }

const AXES = { xy: [0, 1, 2], xz: [0, 2, 1], yz: [1, 2, 0] } as const;

/**
 * A prism: a 2D outline drawn in a plane ("xz": a side profile, x across and
 * z up), pushed out along the remaining axis by `depth`, then moved to `at`.
 * `grain` is the axis the wood's grain runs along: faces square to it are end grain.
 */
function prism(outline: P2[], plane: keyof typeof AXES, depth: number, at: V3 = [0, 0, 0], grain: 0 | 1 | 2 = 0): Face[] {
  const [ua, va, wa] = AXES[plane];
  const put = ([u, v]: P2, w: number): V3 => { const p: V3 = [0, 0, 0]; p[ua] = u; p[va] = v; p[wa] = w; return [p[0] + at[0], p[1] + at[1], p[2] + at[2]]; };
  // which way the outline turns (positive area: anticlockwise)
  const area = outline.reduce((s, [x1, y1], i) => { const [x2, y2] = outline[(i + 1) % outline.length]; return s + x1 * y2 - x2 * y1; }, 0);
  const turn = area > 0 ? 1 : -1;
  const axisVec = (axis: number, sign: number): V3 => { const v: V3 = [0, 0, 0]; v[axis] = sign; return v; };
  const faces: Face[] = [
    { pts: outline.map((p) => put(p, 0)), normal: axisVec(wa, -1), end: wa === grain },
    { pts: outline.map((p) => put(p, depth)), normal: axisVec(wa, 1), end: wa === grain },
  ];
  outline.forEach(([u1, v1], i) => {
    const [u2, v2] = outline[(i + 1) % outline.length];
    // outward normal of an edge of an anticlockwise outline is (dv, -du)
    const nu = (v2 - v1) * turn, nv = -(u2 - u1) * turn;
    const normal: V3 = [0, 0, 0]; normal[ua] = nu; normal[va] = nv;
    const axis = Math.abs(nu) >= Math.abs(nv) ? ua : va;
    faces.push({ pts: [put([u1, v1], 0), put([u2, v2], 0), put([u2, v2], depth), put([u1, v1], depth)], normal, end: Math.abs(nu) > 1e-9 && Math.abs(nv) > 1e-9 ? false : axis === grain });
  });
  return faces;
}

/** A box from its size and corner. */
const box = (lx: number, ly: number, lz: number, at: V3 = [0, 0, 0], grain: 0 | 1 | 2 = 0) => prism([[0, 0], [lx, 0], [lx, lz], [0, lz]], 'xz', ly, at, grain);

/** A dark opening drawn on a face (a mortise): a rectangle in the plane x = const, seen from +x. */
const slotX = (x: number, y0: number, y1: number, z0: number, z1: number): Face => ({ pts: [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], normal: [1, 0, 0], hole: true });

interface Joint { solids: Face[][]; anchors: Record<string, [V3, 'l' | 'r' | 't' | 'b']> }

/** Board sizes: width W, thickness T. */
const W = 44, T = 20;

const JOINTS: Record<string, () => Joint> = {
  // Two boards meeting square, the end of one on the face of the other (nailed or glued).
  butt: () => ({
    solids: [box(130, W, T, [0, 0, 0]), box(T, W, 80, [0, 0, T + 26], 2)],
    anchors: { 'piece-a': [[100, W, T / 2], 'r'], 'piece-b': [[T, W / 2, T + 80], 'r'] },
  }),
  // Corner halving: half the thickness removed from the end of each piece.
  'corner-halving': () => ({
    solids: [
      prism([[0, 0], [130, 0], [130, T], [W, T], [W, T / 2], [0, T / 2]], 'xz', W, [0, 0, 0]),
      // the other piece, turned across and lifted: its halving is cut from the underside
      prism([[-130 + W, 0], [0, 0], [0, T / 2], [W, T / 2], [W, T], [-130 + W, T]], 'yz', W, [0, 0, 40], 1),
    ],
    anchors: { shoulder: [[W, W / 2, T * 0.75], 'r'], cheek: [[W / 2, W / 2, T / 2], 'r'], 'piece-a': [[110, W, T / 2], 'r'], 'piece-b': [[0, -60, 40 + T * 0.75], 'l'] },
  }),
  // Cross halving: each piece has a notch half its thickness deep where they cross.
  'cross-halving': () => ({
    solids: [
      prism([[0, 0], [150, 0], [150, T], [53 + W, T], [53 + W, T / 2], [53, T / 2], [53, T], [0, T]], 'xz', W, [0, 0, 0]),
      prism([[-53, 0], [0, 0], [0, T / 2], [W, T / 2], [W, 0], [150 - 53, 0], [150 - 53, T], [-53, T]], 'yz', W, [53, 0, 46], 1),
    ],
    anchors: { housing: [[53 + W / 2, W / 2, T / 2], 'b'], 'piece-a': [[130, W, T / 2], 'r'], 'piece-b': [[53, -40, 46 + T / 2], 'l'] },
  }),
  // Tee halving: the end of one piece, halved, drops into a half-depth trench across the middle of the other.
  't-halving': () => ({
    solids: [
      prism([[0, 0], [150, 0], [150, T], [53 + W, T], [53 + W, T / 2], [53, T / 2], [53, T], [0, T]], 'xz', W, [0, 0, 0]),
      prism([[-110 + W, 0], [0, 0], [0, T / 2], [W, T / 2], [W, T], [-110 + W, T]], 'yz', W, [53, 0, 46], 1),
    ],
    anchors: { housing: [[53 + W / 2, W / 2, T / 2], 'b'], shoulder: [[53 + W / 2, 0, 46 + T * 0.75], 'r'], 'piece-a': [[130, W, T / 2], 'r'], 'piece-b': [[53, -50, 46 + T / 2], 'l'] },
  }),
  // Lap (rebate) joint: a box corner; a rebate as deep as the other board is thick is cut in the end of one piece.
  lap: () => ({
    solids: [
      prism([[0, 0], [130, 0], [130, T], [T, T], [T, T * 0.35], [0, T * 0.35]], 'xz', W, [0, 0, 0]),
      box(T, W, 80, [0, 0, T * 0.35 + 34], 2),
    ],
    anchors: { rebate: [[T / 2, W / 2, T * 0.35], 'l'], 'piece-a': [[110, W, T / 2], 'r'], 'piece-b': [[T, W / 2, T + 100], 'r'] },
  }),
  // Mortise and tenon: a tenon a third of the rail's thickness fits a mortise cut in the leg.
  'mortise-tenon': () => {
    // A frame joint (as in a door): the stile stands up, the rail lies flat with its
    // tenon (a third of the rail's thickness, shouldered on all four sides) pointing at the mortise.
    const legT = 36, legW = 80, railT = 21, tt = railT / 3, ten = 32, gap = 70;
    const z0 = 60, x0 = legT + gap + ten;
    const rail = box(120, 60, railT, [x0, 10, z0]);
    const tenon = box(ten, 44, tt, [x0 - ten, 18, z0 + tt]);
    const leg = box(legT, legW, 160, [0, 0, 0], 2);
    leg.push(slotX(legT, 18, 62, z0 + tt, z0 + 2 * tt));
    return {
      solids: [leg, tenon, rail],
      anchors: { tenon: [[x0 - ten / 2, 40, z0 + 2 * tt], 't'], shoulder: [[x0, 70, z0 + railT / 2], 'l'], mortise: [[legT, 22, z0 + 1.5 * tt], 'l'], rail: [[x0 + 100, 70, z0 + railT / 2], 'r'], stile: [[legT / 2, legW, 30], 'l'] },
    };
  },
  // Through dovetail: tails cut on one board fit the sockets between the pins of the other.
  dovetail: () => {
    const L = T, H = 90, wide = 13, narrow = 8, centres = [22, 58], gap = 64;
    // Tail board: lies flat above, its tails (wider at the end) pointing down the x axis to the pin board.
    const tail: P2[] = [[L + 110, 0], [L + 110, 80], [L, 80]];
    for (const c of [...centres].reverse()) tail.push([L, c + narrow], [0, c + wide], [0, c - wide], [L, c - narrow]);
    tail.push([L, 0]);
    const tailBoard = prism(tail, 'xy', T, [0, 0, H + gap]);
    // Pin board: stands up; its top layer is the pins (narrow at the outside face x = 0).
    const lower = box(L, 80, H - T, [0, 0, 0], 2);
    const bounds = [0, ...centres.flatMap((c) => [c, c]), 80];
    const pins: Face[][] = [];
    for (let i = 0; i < bounds.length; i += 2) {
      const a = bounds[i], b = bounds[i + 1];
      const outA = i === 0 ? 0 : a + wide, outB = i + 2 >= bounds.length ? 80 : b - wide;
      const inA = i === 0 ? 0 : a + narrow, inB = i + 2 >= bounds.length ? 80 : b - narrow;
      pins.push(prism([[0, outA], [0, outB], [L, inB], [L, inA]], 'xy', T, [0, 0, H - T], 2));
    }
    return {
      solids: [lower, ...pins, tailBoard],
      anchors: { tail: [[L / 2, centres[0], H + gap + T], 't'], pin: [[L / 2, 40, H], 'l'], 'tail-board': [[L + 90, 80, H + gap + T / 2], 'r'], 'pin-board': [[L / 2, 80, 30], 'l'] },
    };
  },
  // Through housing: the end of a shelf fits a groove cut across the side.
  housing: () => ({
    solids: [
      prism([[0, 0], [150, 0], [150, T], [70 + T, T], [70 + T, T * 0.55], [70, T * 0.55], [70, T], [0, T]], 'xz', 70, [0, 0, 0]),
      box(T, 70, 70, [70, 0, T + 34], 2),
    ],
    anchors: { housing: [[70 + T / 2, 70, T * 0.75], 'b'], shelf: [[70 + T, 50, T + 80], 'r'], side: [[140, 70, T / 2], 'r'] },
  }),
  // Mitre: the ends of two pieces cut at 45° to meet at a corner (picture frames).
  mitre: () => ({
    solids: [
      prism([[0, 0], [110, 0], [110 - W, W], [0, W]], 'xy', T, [0, 0, 0]),
      prism([[110, 0], [110, 110], [110 - W, 110], [110 - W, W]], 'xy', T, [14, 14, 0], 1),
    ],
    anchors: { mitre: [[110 - W / 2 + 7, W / 2 + 7, T], 't'], 'piece-a': [[40, W, T / 2], 'l'], 'piece-b': [[124, 110, T / 2], 'r'] },
  }),
  // Comb (finger) joint: square fingers that interlock.
  comb: () => {
    const L = T, H = 90, f = 16, gap = 64;
    const a: P2[] = [[L + 110, 0], [L + 110, 80], [L, 80]];
    for (let i = 4; i >= 0; i--) { const y1 = (i + 1) * f, y0 = i * f; if (i % 2 === 0) a.push([L, y1], [0, y1], [0, y0], [L, y0]); }
    const boardA = prism(a, 'xy', T, [0, 0, H + gap]);
    const lower = box(L, 80, H - T, [0, 0, 0], 2);
    const fingers = [1, 3].map((i) => prism([[0, i * f], [0, (i + 1) * f], [L, (i + 1) * f], [L, i * f]], 'xy', T, [0, 0, H - T], 2));
    return {
      solids: [lower, ...fingers, boardA],
      anchors: { finger: [[L / 2, f / 2, H + gap + T], 't'], 'piece-a': [[L + 90, 80, H + gap + T / 2], 'r'], 'piece-b': [[L / 2, 80, 30], 'l'] },
    };
  },
};

/** Paints solids: faces looking towards the viewer, back to front; end grain hatched; openings dark. */
function paint(id: string, solids: Face[][], at: (p: V3) => P2): string {
  const faces: { d: string; depth: number; f: Face }[] = [];
  const centre = (f: Face) => f.pts.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]] as V3, [0, 0, 0] as V3).map((v) => v / f.pts.length) as V3;
  for (const solid of solids)
    for (const f of solid) {
      if (dot3(f.normal, VIEW) <= 1e-9) continue;
      // an opening is painted just after the face it is cut in (same solid, same plane)
      const host = f.hole ? solid.find((g) => !g.hole && dot3(g.normal, f.normal) > 0 && Math.abs(dot3(g.normal, g.pts[0]) - dot3(g.normal, f.pts[0])) < 1e-6) : undefined;
      const d = 'M' + f.pts.map((p) => { const [x, y] = at(p); return `${n(x)},${n(y)}`; }).join(' L') + ' Z';
      faces.push({ d, depth: dot3(centre(host ?? f), VIEW) + (f.hole ? 1e-3 : 0), f });
    }
  faces.sort((a, b) => a.depth - b.depth);
  return faces.map(({ d, f }) => f.hole
    ? `<path d="${d}" fill="${INK}" fill-opacity="0.75" stroke="${INK}" stroke-width="1"/>`
    : `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` + (f.end ? `<path d="${d}" fill="${fill(id, 'hatch')}" fill-opacity="0.45" stroke="none"/>` : '')).join('');
}

/** Draws a list of solids fitted into its own box (no side longer than FIT, so the labels stay readable), with label points. */
const FIT = 440;
export function isoDrawing(id: string, j: Joint): Drawn {
  const all = j.solids.flatMap((s) => s.flatMap((f) => f.pts.map(iso)));
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const m = 24;
  const k = Math.min(1, FIT / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
  const at = (p: V3): P2 => { const [x, y] = iso(p); return [m + (x - Math.min(...xs)) * k, m + (y - Math.min(...ys)) * k]; };
  const anchors: Drawn['anchors'] = {};
  for (const [key, [p, side]] of Object.entries(j.anchors)) { const [x, y] = at(p); anchors[key] = { x, y, side }; }
  return { w: (Math.max(...xs) - Math.min(...xs)) * k + 2 * m, h: (Math.max(...ys) - Math.min(...ys)) * k + 2 * m, body: paint(id, j.solids, at), anchors };
}

/** The joint names ECZ uses, for the catalogue's variants. */
export const JOINT_VARIANTS = Object.keys(JOINTS);

export const woodJoint: Drawer = ({ id, variant }): Drawn => isoDrawing(id, (JOINTS[variant] ?? JOINTS['mortise-tenon'])());

// @/components/ai/figures/render/scenes/dtortho.ts — Design and Technology
// Part III drawings: a solid shown in first-angle orthographic projection
// (front elevation with the plan below it, and an end elevation where the
// solid needs one), with centre lines and dimension lines, as ECZ prints
// them for "draw the development of …" and "project the … view" questions.
//
// The sizes come from the labels: {"base-diameter":"Ø300","height":"360"}
// draws a 300 by 360 frustum TO SCALE and prints those dimensions. A label
// that is not a number (a letter) is printed on its dimension line, so the
// question can ask for that size.
import { INK, n } from '../svg';
import { path, words, type Drawer, type Drawn } from './kit';

const CHAIN = '14 3 3 3';
const centre = (x1: number, y1: number, x2: number, y2: number) => path(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, { width: 0.7, dash: CHAIN });
const outline = (d: string) => path(d, { width: 1.8 });
const head = (x: number, y: number, ang: number) => {
  const a = (ang * Math.PI) / 180, l = 8, w = 0.32;
  return `<path d="M${n(x)},${n(y)} L${n(x - l * Math.cos(a - w))},${n(y - l * Math.sin(a - w))} L${n(x - l * Math.cos(a + w))},${n(y - l * Math.sin(a + w))} Z" fill="${INK}"/>`;
};
/** Horizontal dimension between x1 and x2, drawn at height y, with extension lines from yFrom. */
function dimH(x1: number, x2: number, y: number, yFrom: number, text: string) {
  if (!text) return '';
  const ext = path(`M${n(x1)},${n(yFrom)} L${n(x1)},${n(y + (y > yFrom ? 5 : -5))} M${n(x2)},${n(yFrom)} L${n(x2)},${n(y + (y > yFrom ? 5 : -5))}`, { width: 0.6 });
  return ext + path(`M${n(x1)},${n(y)} L${n(x2)},${n(y)}`, { width: 0.8 }) + head(x2, y, 0) + head(x1, y, 180) + words((x1 + x2) / 2, y - 4, text, { size: 12 });
}
/** Vertical dimension between y1 and y2, drawn at x, with extension lines from xFrom. */
function dimV(y1: number, y2: number, x: number, xFrom: number, text: string) {
  if (!text) return '';
  const ext = path(`M${n(xFrom)},${n(y1)} L${n(x + (x > xFrom ? 5 : -5))},${n(y1)} M${n(xFrom)},${n(y2)} L${n(x + (x > xFrom ? 5 : -5))},${n(y2)}`, { width: 0.6 });
  return ext + path(`M${n(x)},${n(y1)} L${n(x)},${n(y2)}`, { width: 0.8 }) + head(x, y2, 90) + head(x, y1, -90)
    + `<g transform="rotate(-90 ${n(x - 5)} ${n((y1 + y2) / 2)})">${words(x - 5, (y1 + y2) / 2, text, { size: 12 })}</g>`;
}
const caption = (x: number, y: number, s: string) => words(x, y, s, { size: 10, bold: true });

/** What each kind of solid is dimensioned by, with a default size (mm) for each. */
export const ORTHO_DIMS: Record<string, Record<string, number>> = {
  frustum: { 'base-diameter': 300, 'top-diameter': 200, height: 360 },
  cone: { 'base-diameter': 240, height: 300 },
  cylinder: { diameter: 200, height: 300 },
  'square-pyramid': { base: 240, height: 300 },
  'pyramid-frustum': { base: 240, top: 120, height: 200 },
  'hexagonal-prism': { 'across-flats': 160, height: 240 },
  'truncated-cylinder': { diameter: 200, height: 300, 'short-height': 180 },
  'intersecting-cylinders': { 'main-diameter': 160, 'main-length': 400, 'branch-diameter': 120, 'branch-height': 200 },
};
export const ORTHO_VARIANTS = Object.keys(ORTHO_DIMS);

export const orthographic: Drawer = ({ variant, labels }): Drawn => {
  const v = ORTHO_DIMS[variant] ? variant : 'frustum';
  const base = ORTHO_DIMS[v];
  // Sizes: a number in the label wins; otherwise the default. Text: the label as given (or the number).
  const size: Record<string, number> = {}, text: Record<string, string> = {};
  for (const [k, d] of Object.entries(base)) {
    // A plain name (the fully labelled default, "Base diameter") is not a size: use the default.
    const raw = labels[k]?.trim() ?? '';
    const lab = /\d/.test(raw) || /^[A-Za-z]{1,2}\d{0,2}$/.test(raw) ? raw : '';
    const num = Number((lab.match(/\d+(\.\d+)?/) ?? [])[0]);
    size[k] = num > 0 ? num : d;
    text[k] = lab || (k.includes('diameter') ? `Ø${d}` : String(d));
  }
  const widest = Math.max(...Object.values(size));
  const k = 220 / widest;                                   // drawing scale: the largest size is 220 units
  const s = (key: string) => size[key] * k;
  let b = '';
  const X = 150, FEbase = 300, gap = 70;                    // centre line of the views; floor of the front elevation
  const anchors: Drawn['anchors'] = {};
  const mark = (key: string, x: number, y: number) => { anchors[key] = { x, y, side: 'r' }; };
  let planY = 0, h = 0;

  if (v === 'frustum' || v === 'cone' || v === 'cylinder' || v === 'truncated-cylinder') {
    const R = (v === 'cylinder' || v === 'truncated-cylinder' ? s('diameter') : s('base-diameter')) / 2;
    const r = v === 'frustum' ? s('top-diameter') / 2 : v === 'cone' ? 0 : R;
    h = s('height');
    const top = FEbase - h;
    const hs = v === 'truncated-cylinder' ? FEbase - s('short-height') : top;
    b += outline(`M${n(X - R)},${FEbase} L${n(X + R)},${FEbase} L${n(X + r)},${n(hs)} L${n(X - r)},${n(top)} Z`);
    b += centre(X, top - 16, X, FEbase + 12);
    planY = FEbase + gap + R;
    b += `<circle cx="${n(X)}" cy="${n(planY)}" r="${n(R)}" fill="none" stroke="${INK}" stroke-width="1.8"/>`;
    if (r > 0 && r < R) b += `<circle cx="${n(X)}" cy="${n(planY)}" r="${n(r)}" fill="none" stroke="${INK}" stroke-width="1.8"/>`;
    b += centre(X - R - 14, planY, X + R + 14, planY) + centre(X, planY - R - 14, X, planY + R + 14);
    // projectors (thin, from the elevation down to the plan)
    b += path(`M${n(X - R)},${FEbase + 4} L${n(X - R)},${n(planY - 4)} M${n(X + R)},${FEbase + 4} L${n(X + R)},${n(planY - 4)}`, { width: 0.35, dash: '2 3' });
    const dKey = v === 'cylinder' || v === 'truncated-cylinder' ? 'diameter' : 'base-diameter';
    b += dimH(X - R, X + R, FEbase + 24, FEbase + 2, text[dKey]); mark(dKey, X, FEbase + 24);
    b += dimV(top, FEbase, X - R - 26, X - Math.max(r, 0) - 2, text.height); mark('height', X - R - 26, (top + FEbase) / 2);
    if (v === 'frustum') { b += dimH(X - r, X + r, top - 18, top - 2, text['top-diameter']); mark('top-diameter', X, top - 18); }
    if (v === 'truncated-cylinder') { b += dimV(hs, FEbase, X + R + 26, X + R + 2, text['short-height']); mark('short-height', X + R + 26, (hs + FEbase) / 2); }
  } else if (v === 'square-pyramid' || v === 'pyramid-frustum') {
    const B = s('base') / 2, T = v === 'pyramid-frustum' ? s('top') / 2 : 0;
    h = s('height');
    const top = FEbase - h;
    b += outline(`M${n(X - B)},${FEbase} L${n(X + B)},${FEbase} L${n(X + T)},${n(top)} L${n(X - T)},${n(top)} Z`) + centre(X, top - 16, X, FEbase + 12);
    planY = FEbase + gap + B;
    b += outline(`M${n(X - B)},${n(planY - B)} L${n(X + B)},${n(planY - B)} L${n(X + B)},${n(planY + B)} L${n(X - B)},${n(planY + B)} Z`);
    if (T > 0) b += outline(`M${n(X - T)},${n(planY - T)} L${n(X + T)},${n(planY - T)} L${n(X + T)},${n(planY + T)} L${n(X - T)},${n(planY + T)} Z`);
    b += path(`M${n(X - B)},${n(planY - B)} L${n(X - T)},${n(planY - T)} M${n(X + B)},${n(planY - B)} L${n(X + T)},${n(planY - T)} M${n(X + B)},${n(planY + B)} L${n(X + T)},${n(planY + T)} M${n(X - B)},${n(planY + B)} L${n(X - T)},${n(planY + T)}`, { width: 1.4 });
    b += dimH(X - B, X + B, FEbase + 24, FEbase + 2, text.base); mark('base', X, FEbase + 24);
    b += dimV(top, FEbase, X - B - 26, X - T - 2, text.height); mark('height', X - B - 26, (top + FEbase) / 2);
    if (T > 0) { b += dimH(X - T, X + T, top - 18, top - 2, text.top); mark('top', X, top - 18); }
  } else if (v === 'hexagonal-prism') {
    const AF = s('across-flats'), AC = AF / Math.cos(Math.PI / 6);
    h = s('height');
    const top = FEbase - h;
    // Standing on its end, corners to the left and right: the front elevation shows three faces.
    b += outline(`M${n(X - AC / 2)},${FEbase} L${n(X + AC / 2)},${FEbase} L${n(X + AC / 2)},${n(top)} L${n(X - AC / 2)},${n(top)} Z`);
    b += path(`M${n(X - AC / 4)},${FEbase} L${n(X - AC / 4)},${n(top)} M${n(X + AC / 4)},${FEbase} L${n(X + AC / 4)},${n(top)}`, { width: 1.4 }) + centre(X, top - 16, X, FEbase + 12);
    planY = FEbase + gap + AF / 2;
    const hex = Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return `${n(X + (AC / 2) * Math.cos(a))},${n(planY + (AC / 2) * Math.sin(a))}`; });
    b += outline(`M${hex.join(' L')} Z`) + centre(X - AC / 2 - 14, planY, X + AC / 2 + 14, planY) + centre(X, planY - AF / 2 - 14, X, planY + AF / 2 + 14);
    b += dimV(planY - AF / 2, planY + AF / 2, X + AC / 2 + 30, X + AC / 4 + 2, text['across-flats']); mark('across-flats', X + AC / 2 + 30, planY);
    b += dimV(top, FEbase, X - AC / 2 - 26, X - AC / 2 - 2, text.height); mark('height', X - AC / 2 - 26, (top + FEbase) / 2);
  } else {
    // Intersecting cylinders: a horizontal main pipe with a vertical branch on its centre (a T-piece).
    const R = s('main-diameter') / 2, L = s('main-length'), r = Math.min(s('branch-diameter') / 2, R), H = s('branch-height');
    const cx = X + 40, axis = FEbase - R;
    h = H + R;
    b += outline(`M${n(cx - r)},${n(axis - R)} L${n(cx - L / 2)},${n(axis - R)} L${n(cx - L / 2)},${n(axis + R)} L${n(cx + L / 2)},${n(axis + R)} L${n(cx + L / 2)},${n(axis - R)} L${n(cx + r)},${n(axis - R)}`);
    // branch, and the curve where it meets the main pipe (seen in the front elevation)
    b += outline(`M${n(cx - r)},${n(axis - H)} L${n(cx + r)},${n(axis - H)} M${n(cx - r)},${n(axis - H)} L${n(cx - r)},${n(axis - R)} M${n(cx + r)},${n(axis - H)} L${n(cx + r)},${n(axis - R)}`);
    const curve = Array.from({ length: 21 }, (_, i) => { const x = -r + (2 * r * i) / 20; return `${n(cx + x)},${n(axis - Math.sqrt(Math.max(0, R * R - (r * r - x * x))))}`; });
    b += path(`M${curve.join(' L')}`, { width: 1.8 });
    b += centre(cx - L / 2 - 14, axis, cx + L / 2 + 14, axis) + centre(cx, axis - H - 14, cx, axis + R + 10);
    // plan: the main pipe as a rectangle, the branch as a circle
    planY = FEbase + gap + R;
    b += outline(`M${n(cx - L / 2)},${n(planY - R)} L${n(cx + L / 2)},${n(planY - R)} L${n(cx + L / 2)},${n(planY + R)} L${n(cx - L / 2)},${n(planY + R)} Z`);
    b += `<circle cx="${n(cx)}" cy="${n(planY)}" r="${n(r)}" fill="none" stroke="${INK}" stroke-width="1.8"/>` + centre(cx - L / 2 - 14, planY, cx + L / 2 + 14, planY) + centre(cx, planY - R - 12, cx, planY + R + 12);
    // end elevation (to the right, first angle): main pipe as a circle, branch rising from it
    const ex = cx + L / 2 + 40 + R;
    b += `<circle cx="${n(ex)}" cy="${n(axis)}" r="${n(R)}" fill="none" stroke="${INK}" stroke-width="1.8"/>`;
    b += outline(`M${n(ex - r)},${n(axis - Math.sqrt(R * R - r * r))} L${n(ex - r)},${n(axis - H)} L${n(ex + r)},${n(axis - H)} L${n(ex + r)},${n(axis - Math.sqrt(R * R - r * r))}`);
    b += centre(ex - R - 12, axis, ex + R + 12, axis) + centre(ex, axis - H - 12, ex, axis + R + 12) + caption(ex, FEbase + 44, 'END ELEVATION');
    b += dimH(cx - L / 2, cx + L / 2, FEbase + 24, axis + R + 2, text['main-length']); mark('main-length', cx, FEbase + 24);
    b += dimV(axis - R, axis + R, cx - L / 2 - 26, cx - L / 2 - 2, text['main-diameter']); mark('main-diameter', cx - L / 2 - 26, axis);
    b += dimH(cx - r, cx + r, axis - H - 18, axis - H - 2, text['branch-diameter']); mark('branch-diameter', cx, axis - H - 18);
    b += dimV(axis - H, axis, cx + r + 26, cx + r + 2, text['branch-height']); mark('branch-height', cx + r + 26, axis - H / 2);
    const w = ex + R + 40;
    b += caption(cx, FEbase + 44, 'FRONT ELEVATION') + caption(cx, planY + R + 30, 'PLAN') + words(w - 10, planY + R + 52, 'First-angle projection. Dimensions in mm.', { size: 10, italic: true, anchor: 'end' });
    return shift(b, anchors, FEbase - h - 50, w, planY + R + 62);
  }
  const planBottom = planY + (planY - FEbase - gap);
  b += caption(X, FEbase + 44, 'FRONT ELEVATION') + caption(X, planBottom + 30, 'PLAN');
  b += words(X + 150, planBottom + 52, 'First-angle projection. Dimensions in mm.', { size: 10, italic: true, anchor: 'end' });
  return shift(b, anchors, FEbase - h - 50, 330, planBottom + 62);
};

/** Moves the drawing up so the top of the tallest view sits near the top edge. */
function shift(body: string, anchors: Drawn['anchors'], top: number, w: number, bottom: number): Drawn {
  const dy = -Math.min(top, 300);
  const moved = Object.fromEntries(Object.entries(anchors).map(([k, a]) => [k, { ...a, y: a.y + dy }]));
  return { w, h: bottom + dy, body: `<g transform="translate(0,${n(dy)})">${body}</g>`, anchors: moved, inline: Object.keys(moved) };
}

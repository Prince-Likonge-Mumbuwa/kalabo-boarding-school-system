// @/components/ai/figures/render/rays.ts — ray diagrams for light:
//   lens        a converging or diverging lens, the object, F and 2F, the
//               principal rays and the image (worked out with 1/f = 1/u + 1/v);
//   mirror      a plane mirror: one ray reflected, or an object and its image;
//   block       a ray through a rectangular glass block (Snell's law);
//   semicircle  a ray into a semicircular block, refracted or totally
//               internally reflected at the flat face (critical angle);
//   prism       white light split into a spectrum by a 60° prism, one ray through
//               it, or a right-angled prism turning a ray through 90° or 180°.
// The numbers come from physicsMath.ts, the same file the AI server uses for
// the marking key.
import type { RaysSpec } from '../spec';
import { SPECTRUM_COLOURS, criticalAngle, fmtPhys, lensImage, reflectDir, refract, refractDir, type Vec } from '../physicsMath';
import { INK, n, svg, text, uid } from './svg';

const RAD = Math.PI / 180;
interface P { x: number; y: number }
const L = (a: P, b: P, o: { dashed?: boolean; w?: number; dot?: boolean } = {}) =>
  `<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${INK}" stroke-width="${o.w ?? 1.4}"${o.dashed ? ' stroke-dasharray="6 4"' : o.dot ? ' stroke-dasharray="2 3"' : ''} stroke-linecap="round"/>`;

/** An arrowhead in the middle of a ray from a to b (showing the light's direction). */
function midArrow(a: P, b: P, t = 0.5) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  const s = 7, a1 = ang + 2.7, a2 = ang - 2.7;
  return `<path d="M${n(m.x + 3 * Math.cos(ang))},${n(m.y + 3 * Math.sin(ang))} L${n(m.x + s * Math.cos(a1))},${n(m.y + s * Math.sin(a1))} L${n(m.x + s * Math.cos(a2))},${n(m.y + s * Math.sin(a2))} Z" fill="${INK}"/>`;
}
const ray = (a: P, b: P, arrow = true) => L(a, b) + (arrow ? midArrow(a, b) : '');

/** An upright (or upside-down) arrow standing on the axis: the object or image. */
function arrowObj(x: number, y0: number, y1: number, dashed: boolean) {
  const up = y1 < y0 ? -1 : 1;
  return L({ x, y: y0 }, { x, y: y1 }, { dashed, w: 2.2 }) + `<path d="M${n(x)},${n(y1)} L${n(x - 6)},${n(y1 - 11 * up)} L${n(x + 6)},${n(y1 - 11 * up)} Z" fill="${dashed ? '#fff' : INK}" stroke="${INK}" stroke-width="1.2"/>`;
}

/** An angle arc at v from direction a1 to a2 (radians, screen), with a label. */
function arc(v: P, a1: number, a2: number, label: string, r = 26) {
  let d = a2 - a1;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  const s = { x: v.x + r * Math.cos(a1), y: v.y + r * Math.sin(a1) }, e = { x: v.x + r * Math.cos(a1 + d), y: v.y + r * Math.sin(a1 + d) };
  const mid = a1 + d / 2, lr = r + 12;
  return `<path d="M${n(s.x)},${n(s.y)} A${r},${r} 0 0 ${d > 0 ? 1 : 0} ${n(e.x)},${n(e.y)}" fill="none" stroke="${INK}" stroke-width="1"/>`
    + (label ? text(v.x + lr * Math.cos(mid), v.y + lr * Math.sin(mid) + 4, label, { size: 13, anchor: 'middle', halo: true, italic: /^[a-z]$/.test(label) }) : '');
}

/** A mirror or block face drawn with short hatch lines on its back. */
function hatchedLine(a: P, b: P, side: 1 | -1) {
  const len = Math.hypot(b.x - a.x, b.y - a.y), u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  const nrm = { x: -u.y * side, y: u.x * side };
  let out = L(a, b, { w: 2.4 });
  for (let t = 6; t < len; t += 9) {
    const p = { x: a.x + u.x * t, y: a.y + u.y * t };
    out += L(p, { x: p.x + nrm.x * 8 - u.x * 6, y: p.y + nrm.y * 8 - u.y * 6 }, { w: 1 });
  }
  return out;
}

const lbl = (spec: RaysSpec, key: string, fallback: string) => (spec.labels && key in spec.labels ? spec.labels[key] : fallback);

function lens(spec: RaysSpec, problems: string[]) {
  const f = Math.abs(spec.focal ?? 10);
  const conv = (spec.lens ?? 'converging') === 'converging';
  const u = spec.object?.distance ?? 2.5 * f;
  const h = spec.object?.height ?? f * 0.4;
  const img = lensImage(conv ? f : -f, u, h);
  const showImg = spec.showImage !== false, showRays = spec.showRays !== false;
  // World extent (cm): left of the lens to the object or 2F, right to the image or 2F.
  const leftW = Math.max(u, 2 * f, showImg && !img.real && Number.isFinite(img.v) ? -img.v : 0) * 1.15 + 2;
  const rightW = Math.max(2 * f, showImg && img.real && Number.isFinite(img.v) ? Math.min(img.v, 6 * f) : 0) * 1.15 + 2;
  const W = 600, sx = (W - 60) / (leftW + rightW);
  const hMax = Math.max(Math.abs(h), showImg && Number.isFinite(img.height) ? Math.min(Math.abs(img.height), 4 * Math.abs(h)) : 0);
  const sy = Math.min(sx, 110 / (hMax || 1));
  const ox = 30 + leftW * sx;           // the lens on screen
  const up = 30 + hMax * sy + 26;       // the principal axis on screen
  const H = up + hMax * sy + 50;
  const X = (x: number) => ox + x * sx, Y = (y: number) => up - y * sy;
  const out: string[] = [];
  out.push(L({ x: 10, y: up }, { x: W - 10, y: up }, { w: 1 }));
  // The lens: a thin line with arrowheads (out for converging, in for diverging).
  const lh = Math.max(hMax * sy, 60) + 26, lt = up - lh, lb = up + lh;
  out.push(L({ x: ox, y: lt }, { x: ox, y: lb }, { w: 2 }));
  const head = (y: number, dir: 1 | -1) => (conv
    ? `<path d="M${n(ox)},${n(y)} L${n(ox - 7)},${n(y + 11 * dir)} M${n(ox)},${n(y)} L${n(ox + 7)},${n(y + 11 * dir)}" stroke="${INK}" stroke-width="2" fill="none"/>`
    : `<path d="M${n(ox)},${n(y + 11 * dir)} L${n(ox - 7)},${n(y)} M${n(ox)},${n(y + 11 * dir)} L${n(ox + 7)},${n(y)}" stroke="${INK}" stroke-width="2" fill="none"/>`);
  out.push(head(lt, 1), head(lb, -1));
  // F and 2F on both sides.
  for (const [x, s] of [[-f, 'F'], [f, 'F'], [-2 * f, '2F'], [2 * f, '2F']] as [number, string][]) {
    out.push(L({ x: X(x), y: up - 4 }, { x: X(x), y: up + 4 }, { w: 1.3 }));
    out.push(text(X(x), up + 18, s, { size: 13, anchor: 'middle', halo: true }));
  }
  // The object.
  const O = { x: X(-u), y: Y(h) }, foot = { x: X(-u), y: up };
  out.push(arrowObj(foot.x, foot.y, O.y, false));
  out.push(text(O.x, O.y - 8, lbl(spec, 'object', 'O'), { size: 14, anchor: 'middle', weight: 'bold', halo: true }));
  const C = { x: ox, y: up };
  const end = W - 10;
  /** Point on the line through a and b at screen x. */
  const at = (a: P, b: P, x: number): P => ({ x, y: a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1e-9) });
  if (showRays) {
    // Ray 1: parallel to the axis, then through F (converging) or as if from F on the object's side (diverging).
    const hit1 = { x: ox, y: O.y };
    out.push(ray(O, hit1));
    const F2 = conv ? { x: X(f), y: up } : { x: X(-f), y: up };
    const out1 = conv ? at(hit1, F2, end) : at(F2, hit1, end);
    out.push(ray(hit1, out1));
    if (!conv || !img.real) out.push(L(hit1, conv ? at(hit1, F2, X(Math.min(img.v, -0.1) * 1.05 - 1)) : F2, { dashed: true, w: 1 }));
    // Ray 2: straight through the optical centre.
    const out2 = at(O, C, end);
    out.push(ray(O, C), ray(C, out2, false));
    if (conv && !img.real && Number.isFinite(img.v)) out.push(L(O, at(O, C, X(img.v) - 8), { dashed: true, w: 1 }));
    // Ray 3 (converging, object beyond F): through F, then parallel.
    if (conv && u > f + 1e-9) {
      const F1 = { x: X(-f), y: up };
      const hit3 = at(O, F1, ox);
      if (Math.abs(hit3.y - up) < lh) out.push(ray(O, hit3), ray(hit3, { x: end, y: hit3.y }));
    }
  }
  if (showImg && Number.isFinite(img.v) && Math.abs(img.height) < 8 * Math.abs(h) && (img.real ? img.v < rightW : -img.v < leftW)) {
    const ix = X(img.v);
    out.push(arrowObj(ix, up, Y(img.height), !img.real));
    out.push(text(ix, Y(img.height) + (img.height < 0 ? 22 : -8), lbl(spec, 'image', 'I'), { size: 14, anchor: 'middle', weight: 'bold', halo: true }));
  } else if (showImg && !Number.isFinite(img.v)) problems.push('The object is at F: the image is at infinity, so none is drawn.');
  else if (showImg && Math.abs(img.height) >= 8 * Math.abs(h)) problems.push(`The image is ${fmtPhys(img.magnification)} times the object's size; move the object further from F to draw it.`);
  return svg(W, H, out.join(''), spec.title);
}

function mirror(spec: RaysSpec) {
  const out: string[] = [];
  const W = 460, H = 300, mx = spec.object ? W / 2 : 300;
  out.push(hatchedLine({ x: mx, y: 30 }, { x: mx, y: H - 30 }, -1));
  if (spec.object) {
    // An object point and its image the same distance behind the mirror.
    const d = spec.object.distance, sc = Math.min(180 / d, 30);
    const O = { x: mx - d * sc, y: H / 2 + 20 }, I = { x: mx + d * sc, y: O.y };
    out.push(`<circle cx="${n(O.x)}" cy="${n(O.y)}" r="3" fill="${INK}"/>`, text(O.x - 6, O.y + 18, lbl(spec, 'object', 'O'), { size: 14, weight: 'bold', anchor: 'middle' }));
    if (spec.showImage !== false) out.push(`<circle cx="${n(I.x)}" cy="${n(I.y)}" r="3" fill="none" stroke="${INK}"/>`, text(I.x + 8, I.y + 18, lbl(spec, 'image', 'I'), { size: 14, weight: 'bold', anchor: 'middle' }));
    if (spec.showRays !== false)
      for (const hy of [O.y - 50, O.y - 110]) {
        const hit = { x: mx, y: hy };
        // Reflected ray: away from the image, through the hit point.
        const dir = { x: hit.x - I.x, y: hit.y - I.y }, k = Math.min(140, (hit.x - 20) / Math.max(1e-9, -dir.x) * Math.hypot(dir.x, dir.y), (hit.y - 8) / Math.max(1e-9, -dir.y) * Math.hypot(dir.x, dir.y)) / Math.hypot(dir.x, dir.y);
        out.push(ray(O, hit), ray(hit, { x: hit.x + dir.x * k, y: hit.y + dir.y * k }));
        if (spec.showImage !== false) out.push(L(hit, I, { dashed: true, w: 1 }));
      }
    return svg(W, H, out.join(''), spec.title);
  }
  // One ray at angle i to the normal.
  const i = spec.incidence ?? 40;
  const hit = { x: mx, y: H / 2 };
  out.push(L({ x: mx - 170, y: hit.y }, { x: mx + 0, y: hit.y }, { dashed: true, w: 1 }));
  out.push(text(mx - 176, hit.y + 4, lbl(spec, 'normal', 'normal'), { size: 12, anchor: 'end' }));
  const len = 150;
  const src = { x: hit.x + len * Math.cos(Math.PI + i * RAD), y: hit.y - len * Math.sin(i * RAD) };
  const dst = { x: hit.x - len * Math.cos(i * RAD), y: hit.y + len * Math.sin(i * RAD) };
  out.push(ray(src, hit), ray(hit, dst));
  out.push(arc(hit, Math.PI, Math.atan2(src.y - hit.y, src.x - hit.x), lbl(spec, 'i', `${i}°`), 34));
  out.push(arc(hit, Math.PI, Math.atan2(dst.y - hit.y, dst.x - hit.x), lbl(spec, 'r', 'r'), 44));
  return svg(W, H, out.join(''), spec.title);
}

function block(spec: RaysSpec, problems: string[]) {
  const nIdx = spec.index ?? 1.5, i = spec.incidence ?? 40;
  const r = refract(i, 1, nIdx)!;
  const t = spec.thickness ?? 5, w = spec.width ?? 9;
  const sc = 34, W = Math.max(w * sc + 200, 460);
  const bx = (W - w * sc) / 2, by = 90, bw = w * sc, bh = t * sc;
  const H = by + bh + 110;
  const out: string[] = [];
  const id = uid('blk');
  out.push(`<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#999" stroke-width="0.6"/></pattern></defs>`);
  out.push(`<rect x="${n(bx)}" y="${n(by)}" width="${n(bw)}" height="${n(bh)}" fill="url(#${id})" stroke="${INK}" stroke-width="1.8"/>`);
  // Entry point on the top face, a third of the way in.
  const P1 = { x: bx + bw * 0.32, y: by };
  const P2 = { x: P1.x + bh * Math.tan(r * RAD), y: by + bh };
  if (P2.x > bx + bw) problems.push('The ray leaves through the side of the block; make the block wider or the angle smaller.');
  const inLen = 90;
  const src = { x: P1.x - inLen * Math.sin(i * RAD), y: P1.y - inLen * Math.cos(i * RAD) };
  const exit = { x: P2.x + inLen * Math.sin(i * RAD), y: P2.y + inLen * Math.cos(i * RAD) };
  out.push(ray(src, P1), ray(P1, P2), ray(P2, exit));
  // Normals at both faces.
  out.push(L({ x: P1.x, y: P1.y - 70 }, { x: P1.x, y: P1.y + 60 }, { dashed: true, w: 1 }), L({ x: P2.x, y: P2.y - 60 }, { x: P2.x, y: P2.y + 70 }, { dashed: true, w: 1 }));
  // The incident ray continued straight on (dotted), to show the shift.
  if (spec.labels && 'shift' in spec.labels) {
    const far = { x: P1.x + (bh + 60) * Math.tan(i * RAD), y: by + bh + 60 };
    out.push(L(P1, far, { dot: true, w: 1 }));
  }
  out.push(arc(P1, -Math.PI / 2, Math.atan2(src.y - P1.y, src.x - P1.x), lbl(spec, 'i', `${i}°`), 30));
  out.push(arc(P1, Math.PI / 2, Math.atan2(P2.y - P1.y, P2.x - P1.x), lbl(spec, 'r', 'r'), 34));
  out.push(arc(P2, Math.PI / 2, Math.atan2(exit.y - P2.y, exit.x - P2.x), lbl(spec, 'e', ''), 30));
  out.push(text(bx + bw - 8, by + bh - 10, lbl(spec, 'block', 'glass'), { size: 13, anchor: 'end', halo: true }));
  out.push(text(bx + 8, by - 8, lbl(spec, 'outside', 'air'), { size: 13 }));
  return svg(W, H, out.join(''), spec.title);
}

function semicircle(spec: RaysSpec) {
  const nIdx = spec.index ?? 1.5, i = spec.incidence ?? 30;
  const c = criticalAngle(nIdx);
  const R = 120, W = 480, H = 330;
  const O = { x: W / 2, y: 175 };
  const out: string[] = [];
  // Flat face on top (the ray meets it from inside), curved face below.
  out.push(`<path d="M${n(O.x - R)},${n(O.y)} A${R},${R} 0 0 0 ${n(O.x + R)},${n(O.y)} Z" fill="#f4f4f4" stroke="${INK}" stroke-width="1.8"/>`);
  out.push(L({ x: O.x, y: O.y - 120 }, { x: O.x, y: O.y + R + 25 }, { dashed: true, w: 1 }));
  // The ray enters the curved face aimed at the centre (no bending there) at angle i to the normal.
  const inDir = { x: Math.sin(i * RAD), y: -Math.cos(i * RAD) }; // travelling up and right
  const entry = { x: O.x - R * inDir.x, y: O.y - R * inDir.y };
  const src = { x: entry.x - 60 * inDir.x, y: entry.y - 60 * inDir.y };
  out.push(ray(src, entry), ray(entry, O));
  out.push(arc(O, Math.PI / 2, Math.atan2(entry.y - O.y, entry.x - O.x), lbl(spec, 'i', `${i}°`), 34));
  const e = refract(i, nIdx, 1);
  const refl = { x: O.x + 150 * Math.sin(i * RAD), y: O.y + 150 * Math.cos(i * RAD) };
  if (e === null || Math.abs(i - c) < 0.05) {
    if (Math.abs(i - c) < 0.05) {
      out.push(ray(O, { x: O.x + 190, y: O.y }));
      out.push(L(O, { x: O.x + R * Math.sin(i * RAD), y: O.y + R * Math.cos(i * RAD) }, { dashed: true, w: 1 }));
    } else out.push(ray(O, { x: O.x + R * Math.sin(i * RAD), y: O.y + R * Math.cos(i * RAD) }), ray({ x: O.x + R * Math.sin(i * RAD), y: O.y + R * Math.cos(i * RAD) }, refl, false));
  } else {
    const outEnd = { x: O.x + 150 * Math.sin(e * RAD), y: O.y - 150 * Math.cos(e * RAD) };
    out.push(ray(O, outEnd));
    out.push(arc(O, -Math.PI / 2, Math.atan2(outEnd.y - O.y, outEnd.x - O.x), lbl(spec, 'r', 'r'), 38));
    // A weak reflected ray.
    out.push(L(O, { x: O.x + R * Math.sin(i * RAD), y: O.y + R * Math.cos(i * RAD) }, { dot: true, w: 1 }));
  }
  out.push(text(O.x - R + 14, O.y + 30, lbl(spec, 'block', 'glass'), { size: 13 }));
  out.push(text(O.x - R, O.y - 10, lbl(spec, 'outside', 'air'), { size: 13 }));
  return svg(W, H, out.join(''), spec.title);
}

/** Outward unit normal of edge a→b of a convex polygon with centre c. */
function outward(a: P, b: P, c: P): Vec {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  let nx = (b.y - a.y) / len, ny = -(b.x - a.x) / len;
  const mx = (a.x + b.x) / 2 - c.x, my = (a.y + b.y) / 2 - c.y;
  if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
  return { x: nx, y: ny };
}

/** Follows a ray into a glass polygon and out again (Snell's law, total internal reflection). */
function trace(poly: P[], start: P, dir: Vec, n: number) {
  const c = { x: poly.reduce((a, p) => a + p.x, 0) / poly.length, y: poly.reduce((a, p) => a + p.y, 0) / poly.length };
  const pts: P[] = [start];
  let p = start, d = dir, inside = false, tir = 0;
  for (let hop = 0; hop < 6; hop++) {
    let best = Infinity, edge = -1;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length];
      const ex = b.x - a.x, ey = b.y - a.y, den = d.x * ey - d.y * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den, s = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / den;
      if (t > 1e-6 && s >= -1e-9 && s <= 1 + 1e-9 && t < best) { best = t; edge = k; }
    }
    if (edge < 0) break;
    p = { x: p.x + d.x * best, y: p.y + d.y * best };
    pts.push(p);
    const nOut = outward(poly[edge], poly[(edge + 1) % poly.length], c);
    if (!inside) { d = refractDir(d, nOut, 1, n)!; inside = true; continue; }
    const out = refractDir(d, { x: -nOut.x, y: -nOut.y }, n, 1);
    if (out) { d = out; inside = false; break; }
    d = reflectDir(d, nOut); tir++;
  }
  return { pts, dir: d, tir };
}

function prism(spec: RaysSpec, problems: string[]) {
  const out: string[] = [];
  const kind = spec.prism ?? 'dispersion';
  const W = 560, H = 360;
  const glass = (poly: P[]) => `<path d="M${poly.map((p) => `${n(p.x)},${n(p.y)}`).join(' L')} Z" fill="#eef3f8" stroke="${INK}" stroke-width="1.8"/>`;
  if (kind === 'turn90' || kind === 'turn180') {
    const nIdx = spec.index ?? 1.5;
    if (45 < criticalAngle(nIdx)) problems.push(`With refractive index ${nIdx} the critical angle is ${fmtPhys(criticalAngle(nIdx), 1)}°, above 45°: the light would not be totally internally reflected.`);
    let poly: P[], start: P, dir: Vec;
    if (kind === 'turn90') {
      const x0 = 200, y0 = 80, h = 180;
      poly = [{ x: x0, y: y0 }, { x: x0, y: y0 + h }, { x: x0 + h, y: y0 + h }];
      start = { x: x0 + 0.4 * h, y: y0 + h + 80 }; dir = { x: 0, y: -1 };
    } else {
      const x0 = 130, y0 = 90, h = 150;
      poly = [{ x: x0, y: y0 }, { x: x0 + 2 * h, y: y0 }, { x: x0 + h, y: y0 + h }];
      start = { x: x0 + 1.45 * h, y: y0 - 70 }; dir = { x: 0, y: 1 };
    }
    out.push(glass(poly));
    const t = trace(poly, start, dir, nIdx);
    const end = { x: t.pts[t.pts.length - 1].x + t.dir.x * 110, y: t.pts[t.pts.length - 1].y + t.dir.y * 110 };
    const path = [...t.pts, end];
    for (let k = 0; k < path.length - 1; k++) out.push(ray(path[k], path[k + 1], k !== 1 || path.length < 4));
    out.push(text(poly[0].x + 8, poly[0].y + (kind === 'turn90' ? 40 : 20), lbl(spec, 'block', 'glass'), { size: 13, halo: true }));
    return svg(W, H, out.join(''), spec.title);
  }
  // Equilateral 60° prism, apex up.
  const cx = 250, base = 290, side = 220, hgt = side * Math.sqrt(3) / 2;
  const A = { x: cx, y: base - hgt }, B = { x: cx - side / 2, y: base }, C = { x: cx + side / 2, y: base };
  const poly = [A, B, C];
  out.push(glass(poly));
  const i = spec.incidence ?? 40;
  // Entry on the left face; incident ray at i to the normal, from below left.
  const entry = { x: B.x + (A.x - B.x) * 0.5, y: B.y + (A.y - B.y) * 0.5 };
  const nIn = { x: Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6) }; // inward normal of the left face
  const ang = Math.atan2(nIn.y, nIn.x) - i * RAD;
  const d0 = { x: Math.cos(ang), y: Math.sin(ang) };
  const src = { x: entry.x - d0.x * 150, y: entry.y - d0.y * 150 };
  out.push(L({ x: entry.x - nIn.x * 60, y: entry.y - nIn.y * 60 }, { x: entry.x + nIn.x * 45, y: entry.y + nIn.y * 45 }, { dashed: true, w: 1 }));
  out.push(arc(entry, Math.atan2(-nIn.y, -nIn.x), Math.atan2(-d0.y, -d0.x), lbl(spec, 'i', `${i}°`), 30));
  if (spec.light === 'monochromatic') {
    const t = trace(poly, src, d0, spec.index ?? 1.5);
    const last = t.pts[t.pts.length - 1];
    out.push(ray(src, t.pts[1]));
    for (let k = 1; k < t.pts.length - 1; k++) out.push(ray(t.pts[k], t.pts[k + 1]));
    out.push(ray(last, { x: last.x + t.dir.x * 170, y: last.y + t.dir.y * 170 }));
    return svg(W, H + 20, out.join(''), spec.title);
  }
  // White light: the colours bend by slightly different amounts (exaggerated so they show).
  out.push(ray(src, entry));
  out.push(text(src.x - 4, src.y - 8, lbl(spec, 'light', 'white light'), { size: 13, anchor: 'start', halo: true }));
  const traces = SPECTRUM_COLOURS.map((_, k) => trace(poly, src, d0, 1.5 + k * 0.012));
  const red = traces[0], violet = traces[traces.length - 1];
  out.push(`<path d="M${n(entry.x)},${n(entry.y)} L${n(red.pts[2].x)},${n(red.pts[2].y)} L${n(violet.pts[2].x)},${n(violet.pts[2].y)} Z" fill="#cfcfcf" stroke="none" opacity="0.8"/>`);
  const colour = ['#d22', '#f80', '#cb0', '#2a2', '#24d', '#509', '#90c'];
  traces.forEach((t, k) => {
    const last = t.pts[t.pts.length - 1], far = { x: last.x + t.dir.x * 190, y: last.y + t.dir.y * 190 };
    out.push(`<line x1="${n(last.x)}" y1="${n(last.y)}" x2="${n(far.x)}" y2="${n(far.y)}" stroke="${colour[k]}" stroke-width="1.6"/>`);
    if (k === 0 || k === traces.length - 1) out.push(text(far.x + 6, far.y + 4, lbl(spec, SPECTRUM_COLOURS[k], SPECTRUM_COLOURS[k]), { size: 13, halo: true, weight: /^[A-Z]$/.test(lbl(spec, SPECTRUM_COLOURS[k], '')) ? 'bold' : undefined }));
  });
  return svg(W + 40, H + 20, out.join(''), spec.title);
}

export function renderRays(spec: RaysSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const s = spec.setup === 'prism' ? prism(spec, problems) : spec.setup === 'mirror' ? mirror(spec) : spec.setup === 'block' ? block(spec, problems) : spec.setup === 'semicircle' ? semicircle(spec) : lens(spec, problems);
  return { svg: s, problems };
}

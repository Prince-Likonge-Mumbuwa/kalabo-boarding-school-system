// @/components/ai/figures/render/machine.ts — forces, machines and pressure:
//   lever      a beam on a pivot with forces (weights) at marked distances (principle of moments)
//   pulley     a block-and-tackle pulley system with the load and the effort
//   hydraulic  a hydraulic press / jack: a small piston and a large piston
//   manometer  a U-tube manometer joined to a gas supply
// The numbers are worked out in physicsMath.ts for the marking key.
import type { MachineSpec } from '../spec';
import { INK, n, svg, text, uid } from './svg';

const L = (x1: number, y1: number, x2: number, y2: number, o: { w?: number; dash?: boolean } = {}) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${o.w ?? 1.4}"${o.dash ? ' stroke-dasharray="4 3"' : ''}/>`;
const defs = (id: string) => `<defs><marker id="${id}-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${INK}"/></marker>`
  + `<pattern id="${id}-h" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#777" stroke-width="0.8"/></pattern></defs>`;
const arrow = (id: string, x1: number, y1: number, x2: number, y2: number, w = 1.8) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${w}" marker-end="url(#${id}-a)"/>`;
const dim = (id: string, x1: number, y1: number, x2: number, y2: number) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="1" marker-start="url(#${id}-a)" marker-end="url(#${id}-a)"/>`;
const lbl = (spec: MachineSpec, key: string, fallback: string) => (spec.labels && key in spec.labels ? spec.labels[key] : fallback);
const num = (v: number) => String(Math.round(v * 1000) / 1000);

function lever(spec: MachineSpec) {
  const id = uid('lv');
  const len = spec.length ?? 100, unit = spec.unit ?? 'cm', pivot = spec.pivot ?? len / 2;
  const x0 = 60, x1 = 600, by = 150, bh = 12;
  const X = (v: number) => x0 + (v / len) * (x1 - x0);
  const out: string[] = [defs(id)];
  out.push(`<rect x="${x0}" y="${by - bh / 2}" width="${x1 - x0}" height="${bh}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  // Pivot (a wedge under the beam).
  const px = X(pivot);
  out.push(`<path d="M${n(px)},${by + bh / 2} L${n(px - 16)},${by + bh / 2 + 28} L${n(px + 16)},${by + bh / 2 + 28} Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`, L(px - 30, by + bh / 2 + 28, px + 30, by + bh / 2 + 28, { w: 2 }));
  const forces = [...(spec.forces ?? []), ...(spec.beamWeight ? [{ at: spec.beamWeight.at, size: spec.beamWeight.size, label: lbl(spec, 'beam', `${num(spec.beamWeight.size)} N`), beam: true }] : [])] as { at: number; size?: number; up?: boolean; label?: string; beam?: boolean }[];
  forces.forEach((f) => {
    const x = X(f.at), name = f.label ?? (f.size !== undefined ? `${num(f.size)} N` : 'F');
    if (f.up) {
      out.push(arrow(id, x, by + bh / 2 + 60, x, by + bh / 2 + 2));
      out.push(text(x, by + bh / 2 + 76, name, { size: 14, anchor: 'middle', halo: true }));
    } else {
      out.push(arrow(id, x, by - bh / 2 - 60, x, by - bh / 2 - 2, f.beam ? 1.3 : 1.8));
      out.push(text(x, by - bh / 2 - 66, name, { size: 14, anchor: 'middle', halo: true }));
    }
  });
  // Distances from the pivot, on dimension lines under the beam (or the left end when "fromEnd").
  if (spec.distances !== false) {
    let row = 0;
    const lines = forces.filter((f) => !f.up && Math.abs(f.at - pivot) > 1e-9).sort((a, b) => Math.abs(a.at - pivot) - Math.abs(b.at - pivot));
    for (const f of lines) {
      const y = by + bh / 2 + 48 + row * 24;
      row++;
      out.push(L(X(f.at), by + bh / 2, X(f.at), y + 4, { w: 0.7, dash: true }), L(px, by + bh / 2 + 28, px, y + 4, { w: 0.7, dash: true }));
      out.push(dim(id, Math.min(px, X(f.at)), y, Math.max(px, X(f.at)), y));
      const d = Math.abs(f.at - pivot);
      out.push(text((px + X(f.at)) / 2, y - 4, spec.labels?.[`d${forces.indexOf(f)}`] ?? `${num(d)} ${unit}`, { size: 12, anchor: 'middle', halo: true }));
    }
  }
  return svg(x1 + 50, by + 160, out.join(''), spec.title);
}

function pulley(spec: MachineSpec) {
  const id = uid('pl');
  const k = Math.max(1, Math.min(6, Math.round(spec.strands ?? 2)));
  const gap = 26, x0 = 230, topY = 70, botY = 230; // x0 leaves room on the left for the effort label
  const sx = (i: number) => x0 + i * gap; // strand i (0 … k−1) holds the load; strand −1 is the effort rope
  const out: string[] = [defs(id)];
  // Ceiling.
  out.push(`<rect x="${sx(-2) - 10}" y="18" width="${sx(k) - sx(-2) + 30}" height="12" fill="url(#${id}-h)" stroke="none"/>`, L(sx(-2) - 10, 30, sx(k) + 20, 30, { w: 2 }));
  // Upper pulleys join strands (−1,0), (1,2) …; lower pulleys join (0,1), (2,3) ….
  const pulleyAt = (a: number, y: number, up: boolean) => {
    const cx = (sx(a) + sx(a + 1)) / 2, r = gap / 2;
    return `<circle cx="${n(cx)}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="${n(cx)}" cy="${y}" r="2.5" fill="${INK}"/>`
      + `<path d="M${n(sx(a))},${y} A${r},${r} 0 0 ${up ? 1 : 0} ${n(sx(a + 1))},${y}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  };
  const uppers: number[] = [], lowers: number[] = [];
  for (let a = -1; a < k - 1; a += 2) uppers.push(a);
  for (let a = 0; a < k - 1; a += 2) lowers.push(a);
  // Strands between the blocks.
  for (let i = 0; i < k; i++) out.push(L(sx(i), topY, sx(i), botY));
  // The rope's end is tied to whichever block has no pulley for the last strand.
  const last = k - 1;
  const endOnUpper = !uppers.includes(last) && !uppers.includes(last - 1);
  if (endOnUpper) out.push(L(sx(last), topY, sx(last), 30, { w: 1.2 }));
  else out.push(`<circle cx="${sx(last)}" cy="${botY + 2}" r="3" fill="${INK}"/>`);
  // Blocks (frames) holding the pulleys.
  const upCx = uppers.map((a) => (sx(a) + sx(a + 1)) / 2);
  out.push(L((sx(-1) + sx(0)) / 2, 30, (sx(-1) + sx(0)) / 2, topY, { w: 2 }));
  if (upCx.length > 1) out.push(L(upCx[0], topY, upCx[upCx.length - 1], topY, { w: 3 }), L(upCx[upCx.length - 1], 30, upCx[upCx.length - 1], topY, { w: 2 }));
  uppers.forEach((a) => out.push(pulleyAt(a, topY, true)));
  lowers.forEach((a) => out.push(pulleyAt(a, botY, false)));
  const lowCx = lowers.length ? lowers.map((a) => (sx(a) + sx(a + 1)) / 2) : [sx(0)];
  const mid = (lowCx[0] + lowCx[lowCx.length - 1]) / 2;
  if (lowCx.length > 1) out.push(L(lowCx[0], botY, lowCx[lowCx.length - 1], botY, { w: 3 }));
  out.push(L(mid, botY, mid, botY + 40, { w: 2 }));
  // Load.
  out.push(`<rect x="${n(mid - 40)}" y="${botY + 40}" width="80" height="46" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`);
  out.push(text(mid, botY + 69, lbl(spec, 'load', spec.load !== undefined ? `${num(spec.load)} N` : 'load'), { size: 14, anchor: 'middle' }));
  // Effort rope coming down on the left; its arrow ends above the load, the label to its left, clear of the box.
  out.push(L(sx(-1), topY, sx(-1), botY - 10));
  out.push(arrow(id, sx(-1), botY - 10, sx(-1), botY + 30));
  out.push(text(Math.min(sx(-1), mid - 40) - 8, botY + 26, lbl(spec, 'effort', spec.effort !== undefined ? `effort ${num(spec.effort)} N` : 'effort'), { size: 14, anchor: 'end' }));
  return svg(Math.max(sx(k) + 80, 360), botY + 110, out.join(''), spec.title);
}

function hydraulicFig(spec: MachineSpec) {
  const id = uid('hy');
  const out: string[] = [defs(id)];
  const base = 250, liquidTop = 140;
  const sx0 = 110, sw = 40, lx0 = 330, lw = 160;
  // Liquid in both cylinders and the pipe between them.
  out.push(`<path d="M${sx0},${liquidTop} H${sx0 + sw} V${base - 40} H${lx0} V${liquidTop} H${lx0 + lw} V${base} H${sx0} Z" fill="url(#${id}-h)" stroke="none"/>`);
  out.push(`<path d="M${sx0},70 V${base} H${lx0 + lw} V70 M${sx0 + sw},70 V${base - 40} H${lx0} V70" fill="none" stroke="${INK}" stroke-width="2"/>`);
  // Pistons.
  out.push(`<rect x="${sx0 + 2}" y="${liquidTop - 14}" width="${sw - 4}" height="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  out.push(`<rect x="${lx0 + 2}" y="${liquidTop - 14}" width="${lw - 4}" height="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  out.push(arrow(id, sx0 + sw / 2, liquidTop - 74, sx0 + sw / 2, liquidTop - 16));
  out.push(text(sx0 + sw / 2, liquidTop - 82, lbl(spec, 'effort', spec.effort !== undefined ? `${num(spec.effort)} N` : 'effort'), { size: 14, anchor: 'middle' }));
  out.push(`<rect x="${lx0 + lw / 2 - 45}" y="${liquidTop - 64}" width="90" height="50" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  out.push(text(lx0 + lw / 2, liquidTop - 34, lbl(spec, 'load', spec.load !== undefined ? `${num(spec.load)} N` : 'load'), { size: 14, anchor: 'middle' }));
  const au = spec.areaUnit ?? 'cm²';
  out.push(text(sx0 - 8, base - 40, lbl(spec, 'smallArea', spec.smallArea !== undefined ? `area ${num(spec.smallArea)} ${au}` : 'small piston'), { size: 13, anchor: 'end' }));
  out.push(text(lx0 + lw + 10, base - 40, lbl(spec, 'largeArea', spec.largeArea !== undefined ? `area ${num(spec.largeArea)} ${au}` : 'large piston'), { size: 13 }));
  out.push(text((sx0 + lx0 + lw) / 2, base + 24, lbl(spec, 'liquid', 'oil'), { size: 13, anchor: 'middle' }));
  return svg(lx0 + lw + 130, base + 40, out.join(''), spec.title);
}

function manometer(spec: MachineSpec) {
  const id = uid('mn');
  const out: string[] = [defs(id)];
  const hPx = Math.min(140, Math.max(30, (spec.height ?? 10) * 6));
  const lx = 200, rx = 300, w = 24, bot = 330, mid = 210;
  // Gas side (left) pushes its liquid down when the gas pressure is above atmospheric.
  const gasHigher = spec.gasHigher !== false;
  const leftY = mid + (gasHigher ? hPx / 2 : -hPx / 2), rightY = mid - (gasHigher ? hPx / 2 : -hPx / 2);
  out.push(`<path d="M${lx},${leftY} V${bot - w} A${(rx - lx + w) / 2},${(rx - lx + w) / 2} 0 0 0 ${rx + w},${bot - w} V${rightY} H${rx} V${bot - w} A${(rx - lx - w) / 2},${(rx - lx - w) / 2} 0 0 1 ${lx + w},${bot - w} V${leftY} Z" fill="url(#${id}-h)" stroke="none"/>`);
  const ro = (rx + w - lx) / 2, ri = (rx - lx - w) / 2;
  // Outer wall (below the gas pipe), the U bend, up the open arm; inner wall the same way.
  out.push(`<path d="M${lx},80 V${bot - w} A${ro},${ro} 0 0 0 ${rx + w},${bot - w} V40 M${lx + w},60 V${bot - w} A${ri},${ri} 0 0 0 ${rx},${bot - w} V40" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
  // Gas pipe joined to the top of the left arm.
  out.push(`<path d="M80,60 H${lx + w} M80,80 H${lx}" stroke="${INK}" stroke-width="1.8" fill="none"/>`);
  out.push(text(70, 74, lbl(spec, 'gas', 'gas supply'), { size: 13, anchor: 'end' }));
  out.push(text(rx + w / 2, 30, lbl(spec, 'open', 'open to the air'), { size: 13, anchor: 'middle' }));
  // Level difference h.
  const dx = rx + w + 40;
  out.push(L(lx + w, leftY, dx + 6, leftY, { w: 0.8, dash: true }), L(rx + w, rightY, dx + 6, rightY, { w: 0.8, dash: true }));
  out.push(dim(id, dx, Math.min(leftY, rightY), dx, Math.max(leftY, rightY)));
  out.push(text(dx + 8, mid + 5, lbl(spec, 'h', spec.height !== undefined ? `${num(spec.height)} cm` : 'h'), { size: 14 }));
  const low = bot - w + (rx + w - lx) / 2;
  out.push(text(rx + w + 14, low - 6, lbl(spec, 'liquid', spec.liquid ?? 'water'), { size: 13 }));
  return svg(dx + 90, low + 14, out.join(''), spec.title);
}

export function renderMachine(spec: MachineSpec): { svg: string; problems: string[] } {
  const s = spec.setup === 'pulley' ? pulley(spec) : spec.setup === 'hydraulic' ? hydraulicFig(spec) : spec.setup === 'manometer' ? manometer(spec) : lever(spec);
  return { svg: s, problems: [] };
}

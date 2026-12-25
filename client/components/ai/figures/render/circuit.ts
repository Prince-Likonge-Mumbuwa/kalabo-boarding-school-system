// @/components/ai/figures/render/circuit.ts — circuit diagrams with the
// British/ECZ symbols: cells and batteries, resistors, lamps, meters,
// switches, fuses, diodes, LEDs, LDRs, thermistors, motors.
//
// Layout: the main loop is a rectangle. "loop" parts go along the top wire,
// "bottom" parts (by default the cells and the switch) along the bottom wire.
// A parallel block is drawn as branches stacked under each other between two
// junction dots. Voltmeters are drawn on wires that bridge the part they
// measure (above parts on the top wire, below parts lower down).
import type { CircuitSpec } from '../spec';
import { isParallel, type CircuitItem, type CircuitPart } from '../physicsMath';
import { FONT, INK, esc, n, svg, text } from './svg';

const GAP = 14;      // wire between neighbouring parts
const ROW = 62;      // drop from one parallel branch to the next
const STUB = 18;     // wire from a junction to the branch's parts
const LIFT = 44;     // how far a voltmeter's wires rise above (or drop below) its part

const partWidth = (p: CircuitPart) =>
  ({ cell: 34, battery: 58, ammeter: 40, voltmeter: 40, galvanometer: 40, motor: 40, lamp: 40, switch: 46, ldr: 50, capacitor: 30, diode: 40, led: 46 } as Record<string, number>)[p.part] ?? 50;

interface Size { w: number; h: number }
function sizeOf(it: CircuitItem): Size {
  if (!isParallel(it)) return { w: partWidth(it), h: 0 };
  const bs = it.parallel.map(sizeOfList);
  const w = Math.max(...bs.map((b) => b.w)) + 2 * STUB + 8;
  const h = bs.reduce((a, b, i) => a + b.h + (i ? ROW : 0), 0);
  return { w, h };
}
function sizeOfList(list: CircuitItem[]): Size {
  if (!list.length) return { w: 30, h: 0 };
  const ss = list.map(sizeOf);
  return { w: ss.reduce((a, s) => a + s.w, 0) + GAP * (list.length - 1), h: Math.max(...ss.map((s) => s.h)) };
}

/** Where each named part ended up, for the voltmeters. */
interface Placed { x0: number; x1: number; y: number; row: 'top' | 'lower' | 'bottom' }

const valueText = (p: CircuitPart) =>
  p.label !== undefined ? p.label : p.volts !== undefined ? `${p.volts} V` : p.ohms !== undefined && !['cell', 'battery', 'ammeter', 'voltmeter', 'galvanometer'].includes(p.part) ? `${p.ohms} Ω` : '';

const line = (x1: number, y1: number, x2: number, y2: number, w = 1.6) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
const ring = (cx: number, cy: number, r: number) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
const arrowHead = (x: number, y: number, ang: number, s = 5) => {
  const a1 = ang + 2.6, a2 = ang - 2.6;
  return `<path d="M${n(x)},${n(y)} L${n(x + s * Math.cos(a1))},${n(y + s * Math.sin(a1))} L${n(x + s * Math.cos(a2))},${n(y + s * Math.sin(a2))} Z" fill="${INK}"/>`;
};
const letter = (cx: number, cy: number, s: string) =>
  `<text x="${n(cx)}" y="${n(cy + 5)}" font-family="${FONT}" font-size="15" font-weight="bold" text-anchor="middle" fill="${INK}">${esc(s)}</text>`;

/** One component, centred at (cx, y), with wires to x0 and x1. Returns the SVG and how far its drawing reaches above the wire. */
function symbol(p: CircuitPart, x0: number, x1: number, y: number): { svg: string; top: number } {
  const cx = (x0 + x1) / 2;
  const leads = (hw: number) => line(x0, y, cx - hw, y) + line(cx + hw, y, x1, y);
  switch (p.part) {
    case 'cell': {
      // Long thin plate = positive terminal; a turned-round cell swaps them.
      const [l, s] = p.reverse ? [cx + 3, cx - 3] : [cx - 3, cx + 3];
      return { svg: leads(3) + line(l, y - 13, l, y + 13, 1.6) + line(s, y - 7, s, y + 7, 3.4), top: 13 };
    }
    case 'battery': {
      const xs = p.reverse ? [cx + 13, cx + 7, cx - 7, cx - 13] : [cx - 13, cx - 7, cx + 7, cx + 13];
      return {
        svg: line(x0, y, cx - 13, y) + line(cx + 13, y, x1, y)
          + line(xs[0], y - 13, xs[0], y + 13) + line(xs[1], y - 7, xs[1], y + 7, 3.4)
          + `<line x1="${n(cx - 6)}" y1="${n(y)}" x2="${n(cx + 6)}" y2="${n(y)}" stroke="${INK}" stroke-width="1.4" stroke-dasharray="2 2"/>`
          + line(xs[2], y - 13, xs[2], y + 13) + line(xs[3], y - 7, xs[3], y + 7, 3.4),
        top: 13,
      };
    }
    case 'resistor': case 'heater':
      return { svg: leads(17) + `<rect x="${n(cx - 17)}" y="${n(y - 7)}" width="34" height="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`, top: 7 };
    case 'variable-resistor':
      return { svg: leads(17) + `<rect x="${n(cx - 17)}" y="${n(y - 7)}" width="34" height="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + line(cx - 15, y + 13, cx + 14, y - 13, 1.3) + arrowHead(cx + 15, y - 14, Math.atan2(-26, 29), 7), top: 15 };
    case 'thermistor':
      return { svg: leads(17) + `<rect x="${n(cx - 17)}" y="${n(y - 7)}" width="34" height="14" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + line(cx - 20, y + 13, cx - 13, y + 13, 1.3) + line(cx - 13, y + 13, cx + 15, y - 13, 1.3), top: 13 };
    case 'fuse':
      return { svg: leads(15) + `<rect x="${n(cx - 15)}" y="${n(y - 5)}" width="30" height="10" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + line(cx - 15, y, cx + 15, y, 1.2), top: 5 };
    case 'lamp': {
      const d = 10 * Math.SQRT1_2;
      return { svg: leads(10) + ring(cx, y, 10) + line(cx - d, y - d, cx + d, y + d, 1.3) + line(cx - d, y + d, cx + d, y - d, 1.3), top: 10 };
    }
    case 'ammeter': case 'voltmeter': case 'galvanometer': case 'motor':
      return { svg: leads(12) + ring(cx, y, 12) + letter(cx, y, ({ ammeter: 'A', voltmeter: 'V', galvanometer: 'G', motor: 'M' } as Record<string, string>)[p.part]), top: 12 };
    case 'switch': {
      const a = cx - 13, b = cx + 13;
      const blade = p.open ? line(a + 2, y - 2, b - 1, y - 15, 1.6) : line(a + 2, y - 1, b - 2, y - 1, 1.6);
      return { svg: line(x0, y, a - 2.5, y) + line(b + 2.5, y, x1, y) + `<circle cx="${n(a)}" cy="${n(y)}" r="2.5" fill="#fff" stroke="${INK}" stroke-width="1.3"/><circle cx="${n(b)}" cy="${n(y)}" r="2.5" fill="#fff" stroke="${INK}" stroke-width="1.3"/>` + blade, top: 15 };
    }
    case 'capacitor':
      return { svg: line(x0, y, cx - 3, y) + line(cx + 3, y, x1, y) + line(cx - 3, y - 11, cx - 3, y + 11, 2) + line(cx + 3, y - 11, cx + 3, y + 11, 2), top: 11 };
    case 'diode': case 'led': {
      // Triangle points the way current can pass; the bar is the cathode.
      const s = p.reverse ? -1 : 1;
      let out = leads(9) + `<path d="M${n(cx - 9 * s)},${n(y - 9)} L${n(cx - 9 * s)},${n(y + 9)} L${n(cx + 7 * s)},${n(y)} Z" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + line(cx + 8 * s, y - 9, cx + 8 * s, y + 9, 1.8);
      if (p.part === 'led') for (const dx of [0, 7]) { const x = cx + dx - 2, yy = y - 12; out += line(x, yy, x + 8, yy - 9, 1.1) + arrowHead(x + 9, yy - 10, Math.atan2(-9, 8), 5); }
      return { svg: out, top: p.part === 'led' ? 22 : 9 };
    }
    case 'ldr': {
      let out = leads(14) + ring(cx, y, 15) + `<rect x="${n(cx - 11)}" y="${n(y - 5)}" width="22" height="10" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`;
      // Light falling on it: two arrows pointing in.
      for (const dx of [-14, -5]) { const x = cx + dx, yy = y - 28; out += line(x, yy, x + 7, yy + 9, 1.1) + arrowHead(x + 8, yy + 10, Math.atan2(9, 7), 5); }
      return { svg: out, top: 28 };
    }
  }
  return { svg: line(x0, y, x1, y), top: 0 };
}

interface Ctx { out: string[]; placed: Record<string, Placed>; byItem: Map<CircuitItem, Placed>; showIds: boolean; labelsAbove: { x: number; y: number; s: string }[] }

function drawList(list: CircuitItem[], x: number, y: number, width: number, row: Placed['row'], ctx: Ctx) {
  const sz = sizeOfList(list);
  // Spread the parts along the space given (extra space goes into the wires).
  if (!list.length) { ctx.out.push(line(x, y, x + width, y)); return; }
  const together = row === 'bottom';
  const extra = together ? 0 : (width - sz.w) / (list.length + 1);
  let cur = x;
  list.forEach((it, i) => {
    const w = sizeOf(it).w;
    const gapBefore = (i ? GAP : 0) + (together ? (i ? 0 : (width - sz.w) / 2) : extra);
    ctx.out.push(line(cur, y, cur + gapBefore, y));
    cur += gapBefore;
    drawItem(it, cur, y, w, row, ctx);
    cur += w;
  });
  ctx.out.push(line(cur, y, x + width, y));
}

function drawItem(it: CircuitItem, x: number, y: number, w: number, row: Placed['row'], ctx: Ctx) {
  if (isParallel(it)) {
    const jl = x + 4, jr = x + w - 4;
    let off = 0;
    const offs: number[] = [];
    it.parallel.forEach((b, k) => { if (k) off += ROW; offs.push(off); off += sizeOfList(b).h; });
    ctx.out.push(line(x, y, jl, y), line(jr, y, x + w, y));
    const last = offs[offs.length - 1];
    ctx.out.push(line(jl, y, jl, y + last), line(jr, y, jr, y + last));
    it.parallel.forEach((b, k) => {
      const yy = y + offs[k];
      ctx.out.push(line(jl, yy, jl + STUB, yy), line(jr - STUB, yy, jr, yy));
      drawList(b, jl + STUB, yy, jr - jl - 2 * STUB, k === 0 ? row : 'lower', ctx);
      ctx.out.push(`<circle cx="${n(jl)}" cy="${n(yy)}" r="3" fill="${INK}"/><circle cx="${n(jr)}" cy="${n(yy)}" r="3" fill="${INK}"/>`);
    });
    if (it.id) ctx.placed[it.id] = { x0: x, x1: x + w, y, row };
    return;
  }
  const s = symbol(it, x, x + w, y);
  ctx.out.push(s.svg);
  const words = [ctx.showIds || ['ammeter', 'voltmeter', 'galvanometer'].includes(it.part) ? (it.id && !/^[AVG]$/.test(it.id) ? it.id : '') : '', valueText(it)]
    .filter(Boolean).join(' ');
  // Meters show their id; other parts their value (or label). Below the wire on the bottom row, above elsewhere.
  if (words) ctx.labelsAbove.push({ x: x + w / 2, y: y - s.top - 7, s: words });
  const at: Placed = { x0: x, x1: x + w, y, row };
  ctx.byItem.set(it, at);
  if (it.id) ctx.placed[it.id] = at;
}

export function renderCircuit(spec: CircuitSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  // Default: cells, batteries and the switch on the bottom wire, unless that leaves the top empty.
  let top = spec.loop ?? [], bottom = spec.bottom;
  if (!bottom) {
    const down = top.filter((it) => !isParallel(it) && ['cell', 'battery', 'switch'].includes(it.part));
    if (down.length && down.length < top.length) { bottom = down; top = top.filter((it) => !down.includes(it)); }
    else bottom = [];
  }
  const ts = sizeOfList(top), bs = sizeOfList(bottom);
  const vms = spec.voltmeters ?? [];
  const inner = Math.max(ts.w, bs.w, 200) + 40;
  const left = 40, right = left + inner;
  const T = 60;
  // Room under the top wire for its branches, then the bottom wire.
  const anyLowVm = vms.length > 0;
  const B = T + ts.h + (anyLowVm ? 100 : 80);

  const ctx: Ctx = { out: [], placed: {}, byItem: new Map(), showIds: !!spec.showIds, labelsAbove: [] };
  drawList(top, left, T, inner, 'top', ctx);
  drawList(bottom, left, B, inner, 'bottom', ctx);
  ctx.out.push(line(left, T, left, B), line(right, T, right, B));

  // Voltmeters bridging the parts they measure.
  let maxY = B + bs.h, minY = T;
  vms.forEach((vm, k) => {
    let a: Placed | undefined, b: Placed | undefined;
    if (vm.across === 'supply') {
      // Across the cells: from the first to the last cell on the wire they sit on.
      const cells = [...(bottom ?? []), ...top].filter((it) => !isParallel(it) && (it.part === 'cell' || it.part === 'battery'));
      const spots = cells.map((c) => ctx.byItem.get(c)).filter((p): p is Placed => !!p && p.y === ctx.byItem.get(cells[0])?.y);
      if (spots.length) { a = spots.reduce((m, p) => (p.x0 < m.x0 ? p : m)); b = spots.reduce((m, p) => (p.x1 > m.x1 ? p : m)); }
    } else {
      const [ia, ib] = Array.isArray(vm.across) ? vm.across : [vm.across, vm.across];
      a = ctx.placed[ia]; b = ctx.placed[ib];
    }
    if (!a || !b || a.y !== b.y) { problems.push(`Voltmeter ${vm.id ?? k + 1}: cannot find "${Array.isArray(vm.across) ? vm.across.join('" to "') : vm.across}" on one wire of the circuit.`); return; }
    const x0 = Math.min(a.x0, b.x0) + 3, x1 = Math.max(a.x1, b.x1) - 3;
    const down = a.row !== 'top';
    const yy = a.y + (down ? LIFT + 6 * k : -(LIFT + 8 * k));
    const cx = (x0 + x1) / 2;
    ctx.out.push(line(x0, a.y, x0, yy, 1.4), line(x1, a.y, x1, yy, 1.4), line(x0, yy, cx - 12, yy, 1.4), line(cx + 12, yy, x1, yy, 1.4));
    ctx.out.push(`<circle cx="${n(x0)}" cy="${n(a.y)}" r="3" fill="${INK}"/><circle cx="${n(x1)}" cy="${n(a.y)}" r="3" fill="${INK}"/>`);
    ctx.out.push(ring(cx, yy, 12) + letter(cx, yy, 'V'));
    const name = vm.label ?? (vm.id && !/^V$/.test(vm.id) ? vm.id : '');
    // The name goes under the meter (over it when the voltmeter is drawn above the circuit), clear of its wires.
    if (name) ctx.out.push(text(cx, down ? yy + 30 : yy - 18, name, { size: 13, anchor: 'middle', halo: true }));
    maxY = Math.max(maxY, yy + (name && down ? 36 : 14));
    minY = Math.min(minY, yy - (name && !down ? 34 : 16));
  });

  for (const l of ctx.labelsAbove) {
    ctx.out.push(text(l.x, l.y, l.s, { size: 13, anchor: 'middle', halo: true }));
    minY = Math.min(minY, l.y - 14);
    maxY = Math.max(maxY, l.y + 4);
  }
  const y0 = Math.min(minY - 12, T - 40), y1 = maxY + 20;
  const W = right + 40, H = y1 - y0;
  const body = `<g transform="translate(0 ${n(-y0)})">${ctx.out.join('')}</g>`;
  return { svg: svg(W, H, body, spec.title), problems };
}

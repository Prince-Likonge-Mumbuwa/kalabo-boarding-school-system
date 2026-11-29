// @/components/ai/figures/render/logic.ts — logic gate circuits (AND, OR,
// NOT, NAND, NOR, XOR) with the usual gate shapes, drawn in columns from the
// inputs on the left to the output on the right, and an optional truth table
// with blank cells for learners to complete. The truth table is worked out
// with physicsMath.ts, as in the marking key.
import type { LogicSpec } from '../spec';
import { logicDepth, logicOrder, truthTable, type Gate } from '../physicsMath';
import { FONT, INK, esc, n, svg, text } from './svg';

const COL = 140, GATE_W = 56, ROW = 78;
const P = (d: string) => `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="1.7"/>`;
const W = (x1: number, y1: number, x2: number, y2: number) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="1.4"/>`;

/** The gate's outline with its left edge at x and its middle at y; returns where its output is. */
function gateShape(g: Gate['gate'], x: number, y: number): { svg: string; outX: number; inX: number } {
  const bubble = (cx: number) => `<circle cx="${n(cx)}" cy="${n(y)}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
  const andBody = P(`M${x},${y - 20} L${x + 28},${y - 20} A20,20 0 0 1 ${x + 28},${y + 20} L${x},${y + 20} Z`);
  const orBody = (dx: number) => P(`M${x + dx},${y - 20} Q${x + dx + 34},${y - 20} ${x + dx + 52},${y} Q${x + dx + 34},${y + 20} ${x + dx},${y + 20} Q${x + dx + 12},${y} ${x + dx},${y - 20} Z`);
  switch (g) {
    case 'AND': return { svg: andBody, outX: x + 48, inX: x };
    case 'NAND': return { svg: andBody + bubble(x + 52.5), outX: x + 57, inX: x };
    case 'OR': return { svg: orBody(0), outX: x + 52, inX: x + 6 };
    case 'NOR': return { svg: orBody(0) + bubble(x + 56.5), outX: x + 61, inX: x + 6 };
    case 'XOR': return { svg: orBody(4) + `<path d="M${x - 3},${y - 20} Q${x + 9},${y} ${x - 3},${y + 20}" fill="none" stroke="${INK}" stroke-width="1.7"/>`, outX: x + 56, inX: x + 4 };
    case 'NOT': return { svg: P(`M${x + 8},${y - 16} L${x + 40},${y} L${x + 8},${y + 16} Z`) + bubble(x + 44.5), outX: x + 49, inX: x + 8 };
  }
}

export function renderLogic(spec: LogicSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const order = logicOrder(spec);
  if (!order) return { svg: '', problems: ['The logic circuit has a loop or an unknown input.'] };
  const depth = logicDepth(spec);
  const maxD = Math.max(1, ...order.map((g) => depth[g.id]));
  // Where each signal comes from (inputs and gate outputs) and where each gate sits.
  const src: Record<string, { x: number; y: number }> = {};
  const nIn = spec.inputs.length;
  const top = 50;
  spec.inputs.forEach((name, i) => { src[name] = { x: 50, y: top + i * ROW * (order.length > nIn ? 1 : 0.8) }; });
  const place: Record<string, { x: number; y: number }> = {};
  for (let d = 1; d <= maxD; d++) {
    const col = order.filter((g) => depth[g.id] === d);
    // Each gate near the middle of what feeds it, kept apart from its neighbours.
    const want = col.map((g) => ({ g, y: g.in.reduce((a, x) => a + (src[x]?.y ?? top), 0) / g.in.length })).sort((a, b) => a.y - b.y);
    let last = -Infinity;
    for (const w of want) {
      const y = Math.max(w.y, last + ROW);
      last = y;
      const x = 50 + 60 + (d - 1) * COL;
      place[w.g.id] = { x, y };
    }
    for (const w of want) {
      const shape = gateShape(w.g.gate, place[w.g.id].x, place[w.g.id].y);
      src[w.g.id] = { x: shape.outX, y: place[w.g.id].y };
    }
  }
  const out: string[] = [];
  const outName = spec.output ?? order[order.length - 1].id;
  const rightEdge = 50 + 60 + (maxD - 1) * COL + GATE_W + 60;
  // Count how many wires leave each signal, to put junction dots where they split.
  const uses: Record<string, number> = {};
  order.forEach((g) => g.in.forEach((x) => { uses[x] = (uses[x] ?? 0) + 1; }));
  const branchX: Record<string, number> = {};
  for (const g of order) {
    const at = place[g.id];
    const shape = gateShape(g.gate, at.x, at.y);
    const k = g.in.length;
    g.in.forEach((x, j) => {
      const s = src[x];
      if (!s) { problems.push(`Gate ${g.id} takes "${x}", which is not drawn.`); return; }
      const yIn = k === 1 ? at.y : at.y - 12 + (24 * j) / (k - 1);
      // Bend halfway between the source and the gate; a split gets one bend point and a dot.
      // Signals that split each get their own bend line, so two splits never share a wire.
      if (uses[x] > 1 && branchX[x] === undefined) {
        const taken = Object.entries(branchX).filter(([k]) => Math.abs(src[k].x - s.x) < 1).length;
        branchX[x] = s.x + 16 + 14 * taken;
      }
      const bx = branchX[x] ?? Math.max(s.x + 14, at.x - 24 - j * 7);
      out.push(W(s.x, s.y, bx, s.y), W(bx, s.y, bx, yIn), W(bx, yIn, shape.inX + (g.gate === 'OR' || g.gate === 'NOR' ? 2 : 0), yIn));
      if (uses[x] > 1 && Math.abs(yIn - s.y) > 0.5) out.push(`<circle cx="${n(bx)}" cy="${n(s.y)}" r="3" fill="${INK}"/>`);
    });
    out.push(shape.svg);
    // Intermediate letters (P, Q …) on the gate's output wire; the output's name at the end.
    if (g.id !== outName && spec.showNames !== false) out.push(text(shape.outX + 8, at.y - 6, g.id, { size: 14, weight: 'bold', halo: true }));
  }
  const o = src[outName];
  if (o) {
    out.push(W(o.x, o.y, rightEdge - 24, o.y));
    out.push(text(rightEdge - 20, o.y + 5, outName, { size: 15, weight: 'bold' }));
  }
  spec.inputs.forEach((name) => out.push(text(src[name].x - 8, src[name].y + 5, name, { size: 15, weight: 'bold', anchor: 'end' })));
  let H = Math.max(...Object.values(src).map((s) => s.y)) + 40;
  let tableW = 0;
  // The truth table under the circuit.
  if (spec.table) {
    const rows = truthTable(spec)!;
    const cols = spec.columns ?? [...spec.inputs, ...order.map((g) => g.id)];
    const hide = new Set(spec.hide ?? []);
    const cw = 46, rh = 26, tx = 50, ty = H + 10;
    cols.forEach((c, i) => {
      out.push(`<rect x="${tx + i * cw}" y="${ty}" width="${cw}" height="${rh}" fill="#fff" stroke="${INK}"/>`);
      out.push(text(tx + i * cw + cw / 2, ty + 18, c, { size: 14, weight: 'bold', anchor: 'middle' }));
      rows.forEach((r, k) => {
        const y = ty + rh * (k + 1);
        out.push(`<rect x="${tx + i * cw}" y="${y}" width="${cw}" height="${rh}" fill="#fff" stroke="${INK}"/>`);
        if (!hide.has(c) && r.values[c] !== undefined) out.push(`<text x="${n(tx + i * cw + cw / 2)}" y="${n(y + 18)}" font-family="${FONT}" font-size="14" text-anchor="middle" fill="${INK}">${esc(r.values[c])}</text>`);
      });
    });
    H = ty + rh * (rows.length + 1) + 16;
    tableW = tx + cw * cols.length + 20;
  }
  return { svg: svg(Math.max(rightEdge, tableW), H, out.join(''), spec.title), problems };
}

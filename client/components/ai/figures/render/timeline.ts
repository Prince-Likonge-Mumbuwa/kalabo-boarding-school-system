// @/components/ai/figures/render/timeline.ts — timelines, horizontal or
// vertical (the WWII timeline in ECZ History 2024 is vertical, with events on
// both sides). An event with `blank` shows its letter instead of its label.
import type { TimelineSpec } from '../spec';
import { INK, esc, multiline, n, patterns, svg, text, uid, wrap } from './svg';

export function renderTimeline(spec: TimelineSpec): string {
  const id = uid('t');
  const ev = spec.events;
  const shown = (e: TimelineSpec['events'][number]) => (e.blank ? e.blank : e.label);
  if ((spec.orientation ?? (ev.length > 7 ? 'vertical' : 'horizontal')) === 'vertical') {
    const W = 560, rowH = 46, T = 24;
    const H = T * 2 + rowH * ev.length;
    const cx = W / 2;
    const parts = [patterns(id), `<rect x="${cx - 7}" y="${T - 10}" width="14" height="${H - 2 * T + 20}" fill="#fff" stroke="${INK}" stroke-width="1.3"/>`];
    ev.forEach((e, i) => {
      const y = T + rowH * i + rowH / 2;
      const right = e.side ? e.side === 'right' : i % 2 === 1;
      parts.push(`<line x1="${cx + (right ? 7 : -7)}" y1="${n(y)}" x2="${cx + (right ? 26 : -26)}" y2="${n(y)}" stroke="${INK}"/>`);
      const lines = wrap(shown(e), 38);
      const x = cx + (right ? 32 : -32);
      parts.push(text(x, y - (lines.length > 1 ? 8 : -1), e.date, { size: 12.5, weight: 'bold', anchor: right ? 'start' : 'end' }));
      parts.push(multiline(x, y + (lines.length > 1 ? 7 : 15), lines, { size: 12, anchor: right ? 'start' : 'end', weight: e.blank ? 'bold' : undefined }));
    });
    return svg(W, H, parts.join(''), esc(spec.title ?? 'Timeline'));
  }
  // Whole labels are shown: the drawing grows for the longest one, and the ends have room for half a label.
  const wide = Math.max(14, Math.min(22, Math.floor(1320 / (6.2 * Math.max(3, ev.length)))));
  const rows = ev.map((e) => wrap(shown(e), wide));
  const tall = (odd: number) => Math.max(1, ...rows.filter((_, i) => i % 2 === odd).map((l) => l.length));
  const W = Math.max(520, Math.min(760, ev.length * 120)), L = 66, R = 66, y = 53 + 13 * tall(0), H = y + 46 + 13 * tall(1);
  const step = (W - L - R) / Math.max(1, ev.length - 1);
  const parts = [patterns(id), `<line x1="${L - 20}" y1="${y}" x2="${W - R + 26}" y2="${y}" stroke="${INK}" stroke-width="1.6" marker-end="url(#${id}-arrow)"/>`];
  ev.forEach((e, i) => {
    const x = ev.length === 1 ? W / 2 : L + step * i;
    const up = i % 2 === 0;
    parts.push(`<line x1="${n(x)}" y1="${y - 7}" x2="${n(x)}" y2="${y + 7}" stroke="${INK}" stroke-width="1.6"/>`);
    parts.push(text(x, up ? y - 14 : y + 26, e.date, { size: 12.5, weight: 'bold', anchor: 'middle' }));
    const lines = rows[i];
    parts.push(multiline(x, up ? y - 30 - (lines.length - 1) * 13 : y + 42, lines, { size: 11.5, anchor: 'middle', lineHeight: 13, weight: e.blank ? 'bold' : undefined }));
  });
  return svg(W, H, parts.join(''), esc(spec.title ?? 'Timeline'));
}

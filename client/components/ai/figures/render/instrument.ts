// @/components/ai/figures/render/instrument.ts — measuring instruments set
// to a reading, as ECZ Physics Question 1 shows them:
//   vernier      vernier calliper scales (main scale in cm, 10-division vernier, reads to 0.01 cm)
//   micrometer   micrometer screw gauge sleeve and thimble (reads to 0.01 mm)
//   meter        an analogue ammeter / voltmeter dial with its pointer
//   cylinder     a measuring cylinder with the liquid's meniscus
//   thermometer  a liquid-in-glass thermometer
//   cro          a cathode-ray oscilloscope screen (10 × 8 divisions) with a trace,
//                and the Y-gain and time-base settings
// The readings are worked out with physicsMath.ts, as in the marking key.
import type { InstrumentSpec } from '../spec';
import { micrometerParts, vernierParts } from '../physicsMath';
import { INK, n, niceStep, svg, text, uid } from './svg';

const L = (x1: number, y1: number, x2: number, y2: number, w = 1.2) =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${INK}" stroke-width="${w}" stroke-linecap="butt"/>`;
const num = (v: number) => String(Math.round(v * 1000) / 1000);

function vernier(spec: InstrumentSpec) {
  const { reading } = vernierParts(spec.reading ?? 0);
  const mm = 13; // pixels per mm
  const startCm = Math.max(0, Math.floor(reading) - 1), endCm = startCm + 4;
  const x0 = 40, X = (cm: number) => x0 + (cm - startCm) * 10 * mm;
  const W = X(endCm) + 56, out: string[] = [];
  const top = 40, mid = 92, bot = 136;
  // Main scale (fixed): ticks hang from the line where the two scales meet.
  out.push(`<rect x="${n(x0 - 14)}" y="${top}" width="${n(X(endCm) - x0 + 28)}" height="${mid - top}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
  for (let k = startCm * 10; k <= endCm * 10; k++) {
    const len = k % 10 === 0 ? 22 : k % 5 === 0 ? 15 : 10;
    out.push(L(X(k / 10), mid, X(k / 10), mid - len));
    if (k % 10 === 0) out.push(text(X(k / 10), mid - 28, String(k / 10), { size: 14, anchor: 'middle' }));
  }
  out.push(text(X(endCm) + 18, top + 16, spec.unit ?? 'cm', { size: 13 }));
  // Vernier (sliding): 10 divisions over 9 mm, its zero at the reading.
  const vx = X(reading);
  out.push(`<rect x="${n(vx - 16)}" y="${mid}" width="${n(9 * mm + 32)}" height="${bot - mid}" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
  for (let d = 0; d <= 10; d++) {
    const x = vx + d * 0.9 * mm, len = d % 5 === 0 ? 18 : 11;
    out.push(L(x, mid, x, mid + len));
    if (d % 5 === 0) out.push(text(x, mid + 32, String(d), { size: 13, anchor: 'middle' }));
  }
  if (spec.label) out.push(text(x0 - 14, bot + 22, spec.label, { size: 13 }));
  return svg(W, bot + (spec.label ? 34 : 14), out.join(''), spec.title);
}

function micrometer(spec: InstrumentSpec) {
  const { sleeve, thimble } = micrometerParts(spec.reading ?? 0);
  const mm = 26, datum = 120;
  const firstMm = Math.max(0, Math.floor(sleeve) - 5);
  const x0 = 40, X = (v: number) => x0 + 20 + (v - firstMm) * mm;
  const edge = X(spec.reading ?? 0) + 2;
  const out: string[] = [];
  // Sleeve with the datum line, whole millimetres above it and half millimetres below.
  out.push(`<rect x="${x0}" y="${datum - 38}" width="${n(edge - x0)}" height="76" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
  out.push(L(x0, datum, edge, datum, 1.4));
  for (let k = firstMm * 2; k / 2 <= (spec.reading ?? 0) + 1e-9; k++) {
    const x = X(k / 2);
    if (x > edge - 1) break;
    if (k % 2 === 0) {
      out.push(L(x, datum, x, datum - 16));
      if ((k / 2) % 5 === 0) out.push(text(x, datum - 22, String(k / 2), { size: 14, anchor: 'middle' }));
    } else out.push(L(x, datum, x, datum + 12));
  }
  // Thimble: its scale of 50 divisions, the division at the datum line being the reading.
  const tw = 110, th = 200, ty = datum - th / 2, step = 13;
  out.push(`<path d="M${n(edge)},${n(ty)} L${n(edge + tw)},${n(ty)} L${n(edge + tw)},${n(ty + th)} L${n(edge)},${n(ty + th)} Z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  for (let d = -7; d <= 7; d++) {
    const y = datum - d * step;
    if (y < ty + 6 || y > ty + th - 6) continue;
    const v = (((thimble + d) % 50) + 50) % 50;
    const len = v % 5 === 0 ? 20 : 12;
    out.push(L(edge, y, edge + len, y));
    if (v % 5 === 0) out.push(text(edge + len + 6, y + 5, String(v), { size: 13 }));
  }
  out.push(text(x0 + 4, datum + 32, spec.unit ?? 'mm', { size: 12 }));
  const W = edge + tw + 30, H = ty + th + 20;
  return svg(W, H, out.join(''), spec.title);
}

function meter(spec: InstrumentSpec) {
  const min = spec.min ?? 0, max = spec.max ?? 5;
  const step = spec.step ?? niceStep(max - min, 5);
  const minor = Math.max(1, Math.round(spec.minor ?? (step / niceStep(step, 5) || 5)));
  const W = 360, H = 250, cx = W / 2, cy = 210, R = 160;
  const span = 100 * (Math.PI / 180); // the scale covers 100°
  const ang = (v: number) => -Math.PI / 2 - span / 2 + ((v - min) / (max - min)) * span;
  const out: string[] = [];
  out.push(`<rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="10" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  const a0 = ang(min), a1 = ang(max);
  out.push(`<path d="M${n(cx + R * Math.cos(a0))},${n(cy + R * Math.sin(a0))} A${R},${R} 0 0 1 ${n(cx + R * Math.cos(a1))},${n(cy + R * Math.sin(a1))}" fill="none" stroke="${INK}" stroke-width="1.4"/>`);
  const small = step / minor;
  for (let k = 0; min + k * small <= max + 1e-9; k++) {
    const v = min + k * small, a = ang(v), major = k % minor === 0, len = major ? 14 : 7;
    out.push(L(cx + R * Math.cos(a), cy + R * Math.sin(a), cx + (R - len) * Math.cos(a), cy + (R - len) * Math.sin(a), major ? 1.4 : 1));
    if (major) out.push(text(cx + (R + 14) * Math.cos(a), cy + (R + 14) * Math.sin(a) + 4, num(v), { size: 13, anchor: 'middle' }));
  }
  const pa = ang(Math.min(max, Math.max(min, spec.reading ?? 0)));
  out.push(L(cx, cy, cx + (R - 4) * Math.cos(pa), cy + (R - 4) * Math.sin(pa), 2));
  out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="6" fill="${INK}"/>`);
  out.push(text(cx, cy - 46, spec.unit ?? 'A', { size: 26, anchor: 'middle', weight: 'bold' }));
  return svg(W, H, out.join(''), spec.title);
}

function cylinder(spec: InstrumentSpec) {
  const min = spec.min ?? 0, max = spec.max ?? 100;
  const step = spec.step ?? niceStep(max - min, 5);
  const minor = spec.minor ?? 5;
  const top = 40, bot = 340, x0 = 90, w = 70;
  const Y = (v: number) => bot - ((v - min) / (max - min)) * (bot - top);
  const out: string[] = [];
  const id = uid('liq');
  out.push(`<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#888" stroke-width="0.7"/></pattern></defs>`);
  // The liquid with a concave meniscus: its bottom is at the reading.
  const ly = Y(spec.reading ?? 0);
  out.push(`<path d="M${x0},${n(ly - 6)} Q${x0 + w / 2},${n(ly + 6)} ${x0 + w},${n(ly - 6)} L${x0 + w},${bot + 12} L${x0},${bot + 12} Z" fill="url(#${id})" stroke="${INK}" stroke-width="1.2"/>`);
  out.push(`<path d="M${x0},${top - 20} L${x0},${bot + 12} M${x0 + w},${top - 20} L${x0 + w},${bot + 12}" stroke="${INK}" stroke-width="1.8" fill="none"/>`);
  out.push(`<path d="M${x0 - 30},${bot + 12} L${x0 + w + 30},${bot + 12} L${x0 + w + 30},${bot + 22} L${x0 - 30},${bot + 22} Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`);
  const small = step / minor;
  for (let k = 0; min + k * small <= max + 1e-9; k++) {
    const v = min + k * small, y = Y(v), major = k % minor === 0;
    out.push(L(x0, y, x0 + (major ? 26 : 14), y));
    if (major) out.push(text(x0 - 8, y + 4, num(v), { size: 13, anchor: 'end' }));
  }
  out.push(text(x0 + w + 8, top, spec.unit ?? 'cm³', { size: 13 }));
  return svg(260, bot + 34, out.join(''), spec.title);
}

function thermometer(spec: InstrumentSpec) {
  const min = spec.min ?? -10, max = spec.max ?? 110;
  const step = spec.step ?? niceStep(max - min, 6);
  const minor = spec.minor ?? 5;
  const W = 520, cy = 70, x0 = 70, x1 = 460;
  const X = (v: number) => x0 + ((v - min) / (max - min)) * (x1 - x0);
  const out: string[] = [];
  // A horizontal glass tube, the bulb on the left, the liquid up to the reading.
  out.push(`<rect x="${x0 - 20}" y="${cy - 9}" width="${n(x1 - x0 + 40)}" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
  out.push(`<circle cx="${x0 - 30}" cy="${cy}" r="16" fill="${INK}"/>`);
  out.push(`<rect x="${x0 - 20}" y="${cy - 3}" width="${n(X(spec.reading ?? 0) - x0 + 20)}" height="6" fill="${INK}"/>`);
  const small = step / minor;
  for (let k = 0; min + k * small <= max + 1e-9; k++) {
    const v = min + k * small, x = X(v), major = k % minor === 0;
    out.push(L(x, cy + 9, x, cy + 9 + (major ? 14 : 7)));
    if (major) out.push(text(x, cy + 40, num(v), { size: 13, anchor: 'middle' }));
  }
  out.push(text(x1 + 26, cy + 40, spec.unit ?? '°C', { size: 13 }));
  return svg(W, 130, out.join(''), spec.title);
}

function cro(spec: InstrumentSpec) {
  const div = 40, cols = 10, rows = 8, x0 = 30, y0 = 20;
  const W = x0 * 2 + cols * div, sh = rows * div;
  const cx = x0 + (cols * div) / 2, cy = y0 + sh / 2;
  const out: string[] = [];
  out.push(`<rect x="${x0 - 8}" y="${y0 - 8}" width="${cols * div + 16}" height="${sh + 16}" rx="12" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
  // Grid, with the centre lines marked in fifths of a division.
  for (let i = 0; i <= cols; i++) out.push(L(x0 + i * div, y0, x0 + i * div, y0 + sh, 0.5));
  for (let j = 0; j <= rows; j++) out.push(L(x0, y0 + j * div, x0 + cols * div, y0 + j * div, 0.5));
  for (let i = 0; i <= cols * 5; i++) out.push(L(x0 + (i * div) / 5, cy - 3, x0 + (i * div) / 5, cy + 3, 0.8));
  for (let j = 0; j <= rows * 5; j++) out.push(L(cx - 3, y0 + (j * div) / 5, cx + 3, y0 + (j * div) / 5, 0.8));
  const peak = spec.peak ?? 2, period = spec.period ?? 4, wave = spec.waveform ?? 'sine';
  const pts: string[] = [];
  const clampY = (y: number) => Math.max(y0, Math.min(y0 + sh, y));
  if (spec.timebaseOff) {
    // Time-base off: the spot only moves up and down, a vertical line 2 × peak long.
    out.push(L(cx, clampY(cy - peak * div), cx, clampY(cy + peak * div), 2.4));
  } else if (wave === 'dc') {
    out.push(L(x0, clampY(cy - peak * div), x0 + cols * div, clampY(cy - peak * div), 2.4));
  } else {
    for (let i = 0; i <= 600; i++) {
      const xd = (cols * i) / 600, ph = (((xd / period) % 1) + 1) % 1;
      const v = wave === 'square' ? (ph < 0.5 ? 1 : -1) : wave === 'triangle' ? (ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4) : Math.sin(2 * Math.PI * ph);
      pts.push(`${n(x0 + xd * div)},${n(clampY(cy - v * peak * div))}`);
    }
    out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${INK}" stroke-width="2.2"/>`);
  }
  let H = y0 + sh + 20;
  if (spec.showSettings !== false && (spec.yGain !== undefined || spec.timebase !== undefined)) {
    const parts = [spec.yGain !== undefined ? `Y-gain: ${num(spec.yGain)} V/div` : '', spec.timebaseOff ? 'time-base: off' : spec.timebase !== undefined ? `time-base: ${num(spec.timebase)} ms/div` : ''].filter(Boolean);
    out.push(text(W / 2, H + 10, parts.join('      '), { size: 14, anchor: 'middle' }));
    H += 24;
  }
  out.push(text(x0 + cols * div, H + 6, '1 division = 1 cm', { size: 11, anchor: 'end' }));
  return svg(W, H + 14, out.join(''), spec.title);
}

export function renderInstrument(spec: InstrumentSpec): { svg: string; problems: string[] } {
  const problems: string[] = [];
  const draw = { vernier, micrometer, meter, cylinder, thermometer, cro }[spec.kind];
  if (!draw) return { svg: '', problems: [`Unknown instrument "${spec.kind}".`] };
  return { svg: draw(spec), problems };
}

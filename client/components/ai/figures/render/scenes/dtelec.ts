// @/components/ai/figures/render/scenes/dtelec.ts — Design and Technology
// electronics: a chart of circuit symbols (to name or match) and transistor
// switching circuits (a light sensor, a heat alarm, a relay that runs a
// motor, as in an automatic gate).
import { INK, n } from '../svg';
import { path, words, type Drawer, type Drawn } from './kit';
import { circle } from './biokit';

// Each symbol is drawn across (x-30 … x+30) at height y, with leads to both ends.
const lead = (x: number, y: number, a: number, b: number) => path(`M${x - 30},${y} L${x - a},${y} M${x + b},${y} L${x + 30},${y}`, { width: 1.5 });
const box = (x: number, y: number) => `<rect x="${x - 15}" y="${y - 6}" width="30" height="12" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`;
const arrowsIn = (x: number, y: number) => path(`M${x - 14},${y - 26} L${x - 4},${y - 12} M${x - 4},${y - 26} L${x + 6},${y - 12}`, { width: 1.1 }) + path(`M${x - 4},${y - 12} l-1,-6 M${x - 4},${y - 12} l-6,-3 M${x + 6},${y - 12} l-1,-6 M${x + 6},${y - 12} l-6,-3`, { width: 1.1 });
const arrowsOut = (x: number, y: number) => path(`M${x + 2},${y - 12} L${x + 12},${y - 26} M${x + 10},${y - 12} L${x + 20},${y - 26}`, { width: 1.1 }) + path(`M${x + 12},${y - 26} l-6,2 M${x + 12},${y - 26} l0,6 M${x + 20},${y - 26} l-6,2 M${x + 20},${y - 26} l0,6`, { width: 1.1 });
const diodeShape = (x: number, y: number) => path(`M${x - 8},${y - 9} L${x - 8},${y + 9} L${x + 8},${y} Z`, { width: 1.5, fill: INK }) + path(`M${x + 8},${y - 9} L${x + 8},${y + 9}`, { width: 2 });
const meter = (x: number, y: number, s: string) => lead(x, y, 13, 13) + circle(x, y, 13, { fill: '#fff', width: 1.5 }) + words(x, y + 4, s, { size: 12, bold: true });

export const SYMBOL_DRAW: Record<string, (x: number, y: number) => string> = {
  cell: (x, y) => lead(x, y, 4, 4) + path(`M${x - 4},${y - 14} L${x - 4},${y + 14}`, { width: 1.6 }) + path(`M${x + 4},${y - 7} L${x + 4},${y + 7}`, { width: 3.4 }),
  battery: (x, y) => lead(x, y, 14, 14) + path(`M${x - 14},${y - 14} L${x - 14},${y + 14} M${x + 2},${y - 14} L${x + 2},${y + 14}`, { width: 1.6 }) + path(`M${x - 6},${y - 7} L${x - 6},${y + 7} M${x + 10},${y - 7} L${x + 10},${y + 7}`, { width: 3.4 }) + path(`M${x - 6},${y} L${x + 2},${y}`, { width: 1, dash: '2 2' }),
  lamp: (x, y) => lead(x, y, 12, 12) + circle(x, y, 12, { fill: '#fff', width: 1.5 }) + path(`M${x - 8},${y - 8} L${x + 8},${y + 8} M${x + 8},${y - 8} L${x - 8},${y + 8}`, { width: 1.3 }),
  switch: (x, y) => lead(x, y, 14, 14) + circle(x - 14, y, 2.5, { fill: '#fff', width: 1.3 }) + circle(x + 14, y, 2.5, { fill: '#fff', width: 1.3 }) + path(`M${x - 12},${y - 1} L${x + 12},${y - 14}`, { width: 1.6 }),
  'push-switch': (x, y) => lead(x, y, 14, 14) + circle(x - 14, y, 2.5, { fill: '#fff', width: 1.3 }) + circle(x + 14, y, 2.5, { fill: '#fff', width: 1.3 }) + path(`M${x - 14},${y - 9} L${x + 14},${y - 9} M${x},${y - 9} L${x},${y - 20}`, { width: 1.6 }),
  resistor: (x, y) => lead(x, y, 15, 15) + box(x, y),
  'variable-resistor': (x, y) => lead(x, y, 15, 15) + box(x, y) + path(`M${x - 18},${y + 14} L${x + 18},${y - 14}`, { width: 1.3 }) + path(`M${x + 18},${y - 14} l-7,1 M${x + 18},${y - 14} l-2,7`, { width: 1.3 }),
  ldr: (x, y) => lead(x, y, 15, 15) + circle(x, y, 19, { fill: '#fff', width: 1.3 }) + box(x, y) + arrowsIn(x, y - 2),
  thermistor: (x, y) => lead(x, y, 15, 15) + box(x, y) + path(`M${x - 20},${y + 14} L${x + 12},${y - 14} L${x + 20},${y - 14}`, { width: 1.3 }),
  diode: (x, y) => lead(x, y, 8, 8) + diodeShape(x, y),
  led: (x, y) => lead(x, y, 8, 8) + circle(x, y, 14, { fill: '#fff', width: 1.2 }) + diodeShape(x, y) + arrowsOut(x, y + 2),
  fuse: (x, y) => lead(x, y, 15, 15) + box(x, y) + path(`M${x - 15},${y} L${x + 15},${y}`, { width: 1.3 }),
  motor: (x, y) => meter(x, y, 'M'),
  buzzer: (x, y) => path(`M${x - 30},${y} L${x - 10},${y} L${x - 10},${y - 8} M${x + 30},${y} L${x + 10},${y} L${x + 10},${y - 8}`, { width: 1.5 }) + path(`M${x - 16},${y - 8} L${x + 16},${y - 8} L${x + 16},${y - 4} Q${x + 16},${y - 26} ${x},${y - 26} Q${x - 16},${y - 26} ${x - 16},${y - 4} Z`, { width: 1.5, fill: '#fff' }),
  capacitor: (x, y) => lead(x, y, 4, 4) + path(`M${x - 4},${y - 13} L${x - 4},${y + 13} M${x + 4},${y - 13} L${x + 4},${y + 13}`, { width: 2 }),
  transistor: (x, y) => circle(x, y, 18, { fill: '#fff', width: 1.3 }) + path(`M${x - 30},${y} L${x - 6},${y} M${x - 6},${y - 12} L${x - 6},${y + 12} M${x - 6},${y - 5} L${x + 10},${y - 16} L${x + 10},${y - 26} M${x - 6},${y + 5} L${x + 10},${y + 16} L${x + 10},${y + 26}`, { width: 1.5 }) + path(`M${x + 10},${y + 16} l-7,-1 M${x + 10},${y + 16} l-3,-6`, { width: 1.5 }),
  relay: (x, y) => path(`M${x - 30},${y + 10} L${x - 26},${y + 10} M${x - 6},${y + 10} L${x - 2},${y + 10}`, { width: 1.5 }) + `<rect x="${x - 26}" y="${y + 4}" width="20" height="12" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + path(`M${x - 16},${y + 4} L${x - 16},${y - 10} L${x + 4},${y - 10}`, { width: 1, dash: '3 2' }) + circle(x + 6, y - 2, 2.2, { fill: '#fff', width: 1.2 }) + circle(x + 26, y - 2, 2.2, { fill: '#fff', width: 1.2 }) + path(`M${x + 8},${y - 3} L${x + 26},${y - 14} M${x + 26},${y - 2} L${x + 30},${y - 2}`, { width: 1.5 }),
  voltmeter: (x, y) => meter(x, y, 'V'),
  ammeter: (x, y) => meter(x, y, 'A'),
};

/** The words shown under each symbol (also the answer for a lettered one). */
export const SYMBOL_NAMES: Record<string, string> = {
  cell: 'cell', battery: 'battery', lamp: 'lamp', switch: 'switch (open)', 'push-switch': 'push switch', resistor: 'resistor', 'variable-resistor': 'variable resistor',
  ldr: 'light-dependent resistor (LDR)', thermistor: 'thermistor', diode: 'diode', led: 'light-emitting diode (LED)', fuse: 'fuse', motor: 'motor', buzzer: 'buzzer',
  capacitor: 'capacitor', transistor: 'transistor (NPN)', relay: 'relay', voltmeter: 'voltmeter', ammeter: 'ammeter',
};

// ── A chart of symbols: all of them, or those named in "items" ──
export const circuitSymbols: Drawer = ({ items, labels }): Drawn => {
  const keys = (items.length ? items.filter((k) => SYMBOL_DRAW[k]) : Object.keys(SYMBOL_DRAW)).slice(0, 20);
  const cols = Math.min(5, keys.length), rows = Math.ceil(keys.length / cols);
  let b = '';
  const anchors: Drawn['anchors'] = {};
  keys.forEach((k, i) => {
    const x = 70 + (i % cols) * 120, y = 50 + Math.floor(i / cols) * 100;
    b += SYMBOL_DRAW[k](x, y);
    anchors[k] = { x, y: y + 22, side: 'b' };
    const s = labels[k]?.trim();
    if (s) {
      const letter = /^([A-Za-z]{1,2}\d{0,2}|\d{1,2}|[ivx]{1,4})$/.test(s);
      b += words(x, y + 44, s, letter ? { size: 15, bold: true } : { size: s.length > 16 ? 9.5 : 11 });
    }
  });
  return { w: cols * 120 + 20, h: rows * 100 + 10, body: b, anchors, inline: Object.keys(anchors) };
};

// ── Transistor switching circuits ──
// Supply rails: +V at the top (y = 40), 0 V at the bottom (y = 300). A potential divider (sensor and
// resistor) sets the base voltage; the transistor switches the load in its collector.
/** Draws a symbol vertically, centred on (x, y), with its "start" at the top. */
const vert = (k: string, x: number, y: number) => k === 'motor'
  ? path(`M${x},${y - 30} L${x},${y - 13} M${x},${y + 13} L${x},${y + 30}`, { width: 1.5 }) + circle(x, y, 13, { fill: '#fff', width: 1.5 }) + words(x, y + 4, 'M', { size: 12, bold: true })
  : `<g transform="rotate(90 ${x} ${y})">${SYMBOL_DRAW[k](x, y)}</g>`;
export const transistorCircuit: Drawer = ({ variant }): Drawn => {
  const T = 40, B = 300, xBat = 50, xDiv = 160, xT = 300;
  let b = path(`M${xBat},${T} L${variant === 'relay-motor' ? 360 : 360},${T} M${xBat},${B} L360,${B}`, { width: 1.6 });
  b += vert('battery', xBat, 170) + path(`M${xBat},${T} L${xBat},140 M${xBat},200 L${xBat},${B}`, { width: 1.5 });
  b += words(xBat - 4, T - 8, '+V', { size: 11, bold: true }) + words(xBat - 4, B + 18, '0 V', { size: 11, bold: true });
  // Divider: upper and lower parts meet at the base node.
  const upper = variant === 'heat-sensor' ? 'thermistor' : 'variable-resistor';
  const lower = variant === 'heat-sensor' ? 'variable-resistor' : 'ldr';
  b += vert(upper, xDiv, 110) + vert(lower, xDiv, 230) + path(`M${xDiv},${T} L${xDiv},80 M${xDiv},140 L${xDiv},200 M${xDiv},260 L${xDiv},${B}`, { width: 1.5 });
  b += circle(xDiv, 170, 2.6, { fill: INK, width: 0 }) + path(`M${xDiv},170 L${xT - 60},170`, { width: 1.5 });
  b += SYMBOL_DRAW.resistor(xT - 60, 170);           // base resistor
  b += SYMBOL_DRAW.transistor(xT, 170);
  b += path(`M${xT + 10},${170 + 26} L${xT + 10},${B}`, { width: 1.5 });                                       // emitter to 0 V
  // Load in the collector.
  const top = 170 - 26;
  if (variant === 'relay-motor') {
    b += `<rect x="${xT}" y="${80}" width="20" height="40" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + path(`M${xT + 10},${T} L${xT + 10},80 M${xT + 10},120 L${xT + 10},${top}`, { width: 1.5 });
    b += vert('diode', xT - 30, 100).replace(/rotate\(90/, 'rotate(-90') + path(`M${xT - 30},70 L${xT - 30},62 L${xT + 10},62 M${xT - 30},130 L${xT - 30},136 L${xT + 10},136`, { width: 1.2 });
    // Relay contacts (linked by the dashed line) switch the motor on its own supply.
    b += path(`M${xT + 20},100 L${xT + 70},100`, { width: 1, dash: '3 2' });
    const cx = 420;
    b += circle(cx - 10, 100, 2.4, { fill: '#fff', width: 1.2 }) + circle(cx + 14, 100, 2.4, { fill: '#fff', width: 1.2 }) + path(`M${cx - 8},99 L${cx + 14},86`, { width: 1.6 });
    b += path(`M${cx - 12},100 L${cx - 40},100 L${cx - 40},230 M${cx + 16},100 L${cx + 50},100 L${cx + 50},140`, { width: 1.5 }) + vert('motor', cx + 50, 170) + path(`M${cx + 50},200 L${cx + 50},230 L${cx + 30},230`, { width: 1.5 });
    b += SYMBOL_DRAW.battery(cx, 230);
    const anchors: Drawn['anchors'] = { battery: { x: xBat - 14, y: 170, side: 'l' }, ldr: { x: xDiv - 18, y: 230, side: 'l' }, 'variable-resistor': { x: xDiv - 14, y: 110, side: 'l' }, 'base-resistor': { x: xT - 60, y: 160, side: 't' },
      transistor: { x: xT + 18, y: 176, side: 'r' }, 'relay-coil': { x: xT + 20, y: 112, side: 'r' }, diode: { x: xT - 40, y: 100, side: 'l' }, 'relay-contacts': { x: cx + 4, y: 92, side: 't' }, motor: { x: cx + 64, y: 170, side: 'r' }, 'motor-supply': { x: cx, y: 244, side: 'b' } };
    return { w: 500, h: 330, body: b, anchors };
  }
  const load = variant === 'heat-sensor' ? 'buzzer' : 'led';
  if (load === 'led') b += vert('resistor', xT + 10, 70) + vert('led', xT + 10, 116) + path(`M${xT + 10},${T} L${xT + 10},40 M${xT + 10},146 L${xT + 10},${top}`, { width: 1.5 });
  else b += path(`M${xT + 10},${T} L${xT + 10},80 M${xT + 10},120 L${xT + 10},${top}`, { width: 1.5 }) + vert('buzzer', xT + 10, 100);
  const anchors: Drawn['anchors'] = {
    battery: { x: xBat - 14, y: 170, side: 'l' }, [upper]: { x: xDiv - 14, y: 110, side: 'l' }, [lower]: { x: xDiv - 18, y: 230, side: 'l' }, 'base-resistor': { x: xT - 60, y: 160, side: 't' },
    transistor: { x: xT + 18, y: 176, side: 'r' }, [load]: { x: xT + 24, y: load === 'led' ? 116 : 96, side: 'r' },
  };
  if (load === 'led') anchors['led-resistor'] = { x: xT + 18, y: 70, side: 'r' };
  return { w: 400, h: 330, body: b, anchors };
};

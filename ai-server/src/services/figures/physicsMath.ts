// physicsMath.ts — the physics behind the Physics figures (circuits, ray
// diagrams, measuring instruments). The SAME file is in the school app
// (client/components/ai/figures/physicsMath.ts, which draws the figures) and
// in the AI server (ai-server/src/services/figures/physicsMath.ts, which
// checks them and writes the answers into the marking key), so the drawing
// and the key always agree. Keep the two copies identical; no imports.

// ───────────────────────────── Circuits ─────────────────────────────

export type PartKind =
  | 'cell' | 'battery' | 'resistor' | 'variable-resistor' | 'lamp' | 'ammeter' | 'voltmeter' | 'galvanometer'
  | 'switch' | 'fuse' | 'diode' | 'led' | 'ldr' | 'thermistor' | 'motor' | 'heater' | 'capacitor';
export const PART_KINDS: readonly PartKind[] = ['cell', 'battery', 'resistor', 'variable-resistor', 'lamp', 'ammeter', 'voltmeter', 'galvanometer', 'switch', 'fuse', 'diode', 'led', 'ldr', 'thermistor', 'motor', 'heater', 'capacitor'];

/** One component in a circuit. */
export interface CircuitPart {
  part: PartKind;
  /** A name the question and the key use: "R1", "L2", "A1", "V". */
  id?: string;
  /** Resistance in ohms (resistors, lamps, heaters, LDRs, thermistors, motors; a cell's internal resistance). */
  ohms?: number;
  /** E.m.f. of a cell or battery, in volts. */
  volts?: number;
  /** Text printed beside it instead of its value ("R", "6 Ω", "" for nothing). */
  label?: string;
  /** A switch that is open (off). */
  open?: boolean;
  /** A diode or LED pointing against the current (reverse-biased), or a cell turned round. */
  reverse?: boolean;
}
/** Branches side by side between two junctions; each branch is a list of parts in series. */
export interface ParallelBlock { id?: string; parallel: CircuitItem[][] }
export type CircuitItem = CircuitPart | ParallelBlock;
/** A voltmeter connected across one part (by id), across a run of parts in series [first, last], or across "supply". */
export interface VoltmeterLink { id?: string; across: string | [string, string]; label?: string }

export interface CircuitCore {
  /** The parts in series round the loop (the top wire when drawn). */
  loop: CircuitItem[];
  /** Parts drawn on the bottom wire (still in series with the loop). By default the cells and the switch go there. */
  bottom?: CircuitItem[];
  voltmeters?: VoltmeterLink[];
}

export const isParallel = (it: CircuitItem): it is ParallelBlock => Array.isArray((it as ParallelBlock).parallel);

/** Resistance of one part (Infinity = no current can pass). */
export function partOhms(p: CircuitPart): number {
  switch (p.part) {
    case 'ammeter': case 'galvanometer': case 'fuse': return 0;
    case 'switch': return p.open ? Infinity : 0;
    case 'voltmeter': case 'capacitor': return Infinity;
    case 'diode': case 'led': return p.reverse ? Infinity : p.ohms ?? 0;
    case 'cell': case 'battery': return p.ohms ?? 0;
    default: return p.ohms ?? Number.NaN; // a lamp or resistor without a value: unknown
  }
}

const seriesSum = (rs: number[]) => rs.reduce((a, b) => a + b, 0);
function parallelOf(rs: number[]): number {
  if (rs.some((r) => Number.isNaN(r))) return Number.NaN;
  if (rs.some((r) => r === 0)) return 0;
  const g = rs.reduce((a, r) => a + (r === Infinity ? 0 : 1 / r), 0);
  return g === 0 ? Infinity : 1 / g;
}
export function itemOhms(it: CircuitItem): number {
  return isParallel(it) ? parallelOf(it.parallel.map((b) => seriesSum(b.map(itemOhms)))) : partOhms(it);
}

/** Current through and p.d. across every named part and parallel block. */
export interface CircuitResult {
  ok: boolean;
  /** Why it could not be worked out. */
  reason?: string;
  emf: number;
  internal: number;
  /** Resistance of everything outside the cells. */
  external: number;
  current: number;
  terminal: number;
  byId: Record<string, { current: number; pd: number; ohms: number; kind: PartKind | 'parallel' }>;
  voltmeters: Record<string, number>;
  shortCircuit: boolean;
  problems: string[];
}

const isCell = (it: CircuitItem): boolean => !isParallel(it) && (it.part === 'cell' || it.part === 'battery');
const cellsIn = (list: CircuitItem[]) => list.filter(isCell) as CircuitPart[];

/** Every part in the circuit, with the series list it sits in. */
export function allParts(c: CircuitCore): CircuitPart[] {
  const out: CircuitPart[] = [];
  const walk = (list: CircuitItem[]) => list.forEach((it) => (isParallel(it) ? it.parallel.forEach(walk) : out.push(it)));
  walk(c.loop);
  walk(c.bottom ?? []);
  return out;
}

export function solveCircuit(c: CircuitCore): CircuitResult {
  const problems: string[] = [];
  const main = [...c.loop, ...(c.bottom ?? [])];
  const byId: CircuitResult['byId'] = {};
  // Cells in parallel branches are beyond this solver.
  const nested = (list: CircuitItem[]): boolean => list.some((it) => isParallel(it) && it.parallel.some((b) => b.some((x) => isCell(x) || (isParallel(x) && nested([x])))));
  if (nested(main)) problems.push('Cells inside parallel branches cannot be worked out; put the cells in the main loop.');
  const cells = cellsIn(main);
  if (!cells.length) problems.push('The circuit has no cell or battery.');
  const emf = cells.reduce((a, p) => a + (p.reverse ? -1 : 1) * (p.volts ?? Number.NaN), 0);
  const internal = cells.reduce((a, p) => a + (p.ohms ?? 0), 0);
  const external = seriesSum(main.filter((it) => !isCell(it)).map(itemOhms));
  const result: CircuitResult = { ok: false, emf, internal, external, current: 0, terminal: emf, byId, voltmeters: {}, shortCircuit: false, problems };
  if (problems.length) return result;
  if (Number.isNaN(emf)) { result.reason = 'a cell has no e.m.f. ("volts")'; return result; }
  if (Number.isNaN(external)) { result.reason = 'a lamp or resistor has no resistance ("ohms")'; return result; }
  const total = external + internal;
  if (total === 0) { result.shortCircuit = true; result.reason = 'the cell is short-circuited (no resistance in the circuit)'; return result; }
  const I = total === Infinity ? 0 : emf / total;
  result.current = I;
  result.terminal = emf - I * internal;

  // Share out the current and the p.d. through a series list that carries current i with p.d. v across it.
  const share = (list: CircuitItem[], i: number, v: number) => {
    const rs = list.map((it) => (isCell(it) ? 0 : itemOhms(it)));
    const open = rs.filter((r) => r === Infinity).length;
    list.forEach((it, k) => {
      if (isCell(it)) { const c = it as CircuitPart; if (c.id) byId[c.id] = { current: i, pd: (c.reverse ? -1 : 1) * (c.volts ?? 0) - i * (c.ohms ?? 0), ohms: c.ohms ?? 0, kind: c.part }; return; }
      const r = rs[k];
      // No current: an open part takes the whole p.d. (shared if several are open).
      const pd = i === 0 ? (r === Infinity ? v / open : 0) : r * i;
      if (isParallel(it)) {
        if (it.id) byId[it.id] = { current: i, pd, ohms: r, kind: 'parallel' };
        const brs = it.parallel.map((b) => seriesSum(b.map(itemOhms)));
        const zero = brs.filter((x) => x === 0).length;
        it.parallel.forEach((b, j) => {
          const bi = zero ? (brs[j] === 0 ? i / zero : 0) : brs[j] === Infinity ? 0 : pd / brs[j];
          share(b, bi, pd);
        });
      } else if (it.id) byId[it.id] = { current: i, pd, ohms: r, kind: it.part };
    });
  };
  // The cells' terminal p.d. is shared by everything else in the loop.
  share(main.filter((it) => !isCell(it)), I, result.terminal);
  cellsIn(main).forEach((p) => { if (p.id) byId[p.id] = { current: I, pd: (p.reverse ? -1 : 1) * (p.volts ?? 0) - I * (p.ohms ?? 0), ohms: p.ohms ?? 0, kind: p.part }; });

  // Voltmeter readings.
  (c.voltmeters ?? []).forEach((vm, k) => {
    const name = vm.id ?? (c.voltmeters!.length > 1 ? `V${k + 1}` : 'V');
    const read = voltmeterReading(c, vm, result);
    if (read === null) problems.push(`Voltmeter ${name} is across "${Array.isArray(vm.across) ? vm.across.join('" to "') : vm.across}", which is not a part (or a run of parts in one series line) of the circuit.`);
    else result.voltmeters[name] = read;
  });
  result.ok = true;
  return result;
}

/** Finds the series list that holds both ids and returns the slice between them (inclusive). */
export function spanOf(c: CircuitCore, a: string, b: string): CircuitItem[] | null {
  const lists: CircuitItem[][] = [];
  const walk = (list: CircuitItem[]) => { lists.push(list); list.forEach((it) => isParallel(it) && it.parallel.forEach(walk)); };
  walk(c.loop);
  if (c.bottom) walk(c.bottom);
  for (const list of lists) {
    const i = list.findIndex((it) => it.id === a), j = list.findIndex((it) => it.id === b);
    if (i >= 0 && j >= 0) return list.slice(Math.min(i, j), Math.max(i, j) + 1);
  }
  return null;
}

function voltmeterReading(c: CircuitCore, vm: VoltmeterLink, r: CircuitResult): number | null {
  if (vm.across === 'supply') return r.terminal;
  const [a, b] = Array.isArray(vm.across) ? vm.across : [vm.across, vm.across];
  const span = spanOf(c, a, b);
  if (!span) return null;
  let sum = 0;
  for (const it of span) {
    if (!it.id || !r.byId[it.id]) {
      // An unnamed part: work its p.d. out from the current of its line.
      const any = span.find((x) => x.id && r.byId[x.id]);
      const i = any ? r.byId[any.id!].current : r.current;
      const ohm = isCell(it) ? 0 : itemOhms(it);
      const c = it as CircuitPart;
      sum += isCell(it) ? (c.reverse ? -1 : 1) * (c.volts ?? 0) - i * (c.ohms ?? 0) : ohm === Infinity ? 0 : ohm * i;
    } else sum += r.byId[it.id].pd;
  }
  return sum;
}

// ───────────────────────────── Ray optics ─────────────────────────────

const RAD = Math.PI / 180;
export const deg = (r: number) => r / RAD;

export interface LensImage {
  /** Image distance from the lens (cm); positive = real (other side), negative = virtual (same side). Infinity: no image. */
  v: number;
  magnification: number;
  height: number;
  real: boolean;
  upright: boolean;
  nature: string;
}

/** Thin lens, "real is positive": 1/f = 1/u + 1/v. f > 0 converging, f < 0 diverging; u > 0. */
export function lensImage(f: number, u: number, h = 1): LensImage {
  if (Math.abs(u - f) < 1e-9) return { v: Infinity, magnification: Infinity, height: Infinity, real: true, upright: false, nature: 'no image: the rays leave the lens parallel (image at infinity)' };
  const v = 1 / (1 / f - 1 / u);
  const m = v / u;
  const real = v > 0;
  const size = Math.abs(m) > 1 + 1e-9 ? 'magnified' : Math.abs(m) < 1 - 1e-9 ? 'diminished' : 'the same size';
  return { v, magnification: Math.abs(m), height: -m * h, real, upright: !real, nature: `${real ? 'real' : 'virtual'}, ${real ? 'inverted' : 'upright'}, ${size}` };
}

/** Snell's law: angle of refraction (degrees) going from n1 into n2, or null for total internal reflection. */
export function refract(iDeg: number, n1: number, n2: number): number | null {
  const s = (n1 * Math.sin(iDeg * RAD)) / n2;
  return Math.abs(s) > 1 ? null : deg(Math.asin(s));
}
export const criticalAngle = (n: number) => deg(Math.asin(1 / n));

/** Sideways shift of a ray through a parallel-sided block of thickness t. */
export const lateralShift = (t: number, iDeg: number, rDeg: number) => (t * Math.sin((iDeg - rDeg) * RAD)) / Math.cos(rDeg * RAD);

// ───────────────────────────── Instruments ─────────────────────────────

/** A vernier calliper reading (cm, to 0.01 cm): main scale part and the vernier division that lines up. */
export function vernierParts(readingCm: number) {
  const hundredths = Math.round(readingCm * 100);
  return { main: Math.floor(hundredths / 10) / 10, division: hundredths % 10, reading: hundredths / 100 };
}

/** A micrometer screw gauge reading (mm, to 0.01 mm): sleeve part (whole and half mm) and thimble division (0–49). */
export function micrometerParts(readingMm: number) {
  const hundredths = Math.round(readingMm * 100);
  const sleeve = Math.floor(hundredths / 50) * 50;
  return { sleeve: sleeve / 100, thimble: hundredths - sleeve, reading: hundredths / 100 };
}

/** Rounds to the precision a scale is read to (half the smallest division is not used: ECZ reads to the nearest division). */
export const roundTo = (v: number, step: number) => Math.round(v / step) * step;

/** A number as ECZ prints it: up to 3 significant figures after rounding, no trailing zeros. */
export function fmtPhys(v: number, dp = 2): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  const r = Math.abs(v) >= 100 ? Math.round(v * 10) / 10 : Number(v.toFixed(dp));
  return String(Math.abs(r) < 1e-12 ? 0 : r);
}

// ───────────────────────────── Logic gates ─────────────────────────────

export type GateKind = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';
export const GATE_KINDS: readonly GateKind[] = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'];
export interface Gate { id: string; gate: GateKind; in: string[] }
export interface LogicCore { inputs: string[]; gates: Gate[]; output?: string }

export function gateValue(g: GateKind, xs: number[]): number {
  const and = xs.every((x) => x === 1) ? 1 : 0, or = xs.some((x) => x === 1) ? 1 : 0;
  switch (g) {
    case 'AND': return and;
    case 'OR': return or;
    case 'NOT': return xs[0] ? 0 : 1;
    case 'NAND': return 1 - and;
    case 'NOR': return 1 - or;
    case 'XOR': return xs.reduce((a, b) => a ^ b, 0);
  }
}

/** Problems with the network (unknown names, loops, wrong number of inputs). */
export function logicProblems(c: LogicCore): string[] {
  const out: string[] = [];
  const known = new Set(c.inputs);
  const ids = c.gates.map((g) => g.id);
  ids.forEach((id, i) => { if (ids.indexOf(id) !== i || known.has(id)) out.push(`The name ${id} is used twice.`); });
  for (const g of c.gates) {
    if (g.gate === 'NOT' && g.in.length !== 1) out.push(`NOT gate ${g.id} must have exactly one input.`);
    if (g.gate !== 'NOT' && g.in.length < 2) out.push(`${g.gate} gate ${g.id} needs at least two inputs.`);
    for (const x of g.in) if (!known.has(x) && !ids.includes(x)) out.push(`Gate ${g.id} takes "${x}", which is not an input or a gate.`);
  }
  if (!out.length && logicOrder(c) === null) out.push('The gates feed back into each other (a loop); a logic circuit here must flow from the inputs to the output.');
  if (c.output && !ids.includes(c.output)) out.push(`The output "${c.output}" is not a gate.`);
  return out;
}

/** Gates in an order where every gate comes after the gates feeding it (null if there is a loop). */
export function logicOrder(c: LogicCore): Gate[] | null {
  const done = new Set(c.inputs), order: Gate[] = [];
  let left = [...c.gates];
  while (left.length) {
    const ready = left.filter((g) => g.in.every((x) => done.has(x)));
    if (!ready.length) return null;
    ready.forEach((g) => { order.push(g); done.add(g.id); });
    left = left.filter((g) => !ready.includes(g));
  }
  return order;
}

/** The truth table: one row per combination of inputs (00, 01, 10, 11 …), every gate's value. */
export function truthTable(c: LogicCore): { inputs: number[]; values: Record<string, number> }[] | null {
  const order = logicOrder(c);
  if (!order) return null;
  const n = c.inputs.length, rows: { inputs: number[]; values: Record<string, number> }[] = [];
  for (let k = 0; k < 2 ** n; k++) {
    const bits = c.inputs.map((_, i) => (k >> (n - 1 - i)) & 1);
    const v: Record<string, number> = {};
    c.inputs.forEach((x, i) => { v[x] = bits[i]; });
    for (const g of order) v[g.id] = gateValue(g.gate, g.in.map((x) => v[x]));
    rows.push({ inputs: bits, values: v });
  }
  return rows;
}

/** Depth of each gate (inputs are 0), for drawing the gates in columns. */
export function logicDepth(c: LogicCore): Record<string, number> {
  const d: Record<string, number> = {};
  c.inputs.forEach((x) => { d[x] = 0; });
  for (const g of logicOrder(c) ?? c.gates) d[g.id] = 1 + Math.max(0, ...g.in.map((x) => d[x] ?? 0));
  return d;
}

// ───────────────────────────── Waves ─────────────────────────────

export interface WaveNumbers { wavelength?: number; frequency?: number; period?: number; speed?: number }
/** Fills in what follows from v = fλ and T = 1/f. */
export function waveNumbers(w: WaveNumbers): WaveNumbers {
  let { wavelength: l, frequency: f, period: T, speed: v } = w;
  if (f === undefined && T) f = 1 / T;
  if (T === undefined && f) T = 1 / f;
  for (let k = 0; k < 2; k++) {
    if (v === undefined && f !== undefined && l !== undefined) v = f * l;
    if (f === undefined && v !== undefined && l) { f = v / l; T = 1 / f; }
    if (l === undefined && v !== undefined && f) l = v / f;
  }
  return { wavelength: l, frequency: f, period: T, speed: v };
}

/** The electromagnetic spectrum, longest wavelength first (as ECZ lists it). */
export const EM_SPECTRUM = ['radio waves', 'microwaves', 'infrared', 'visible light', 'ultraviolet', 'X-rays', 'gamma rays'] as const;
export const EM_USES: Record<string, string> = {
  'radio waves': 'radio and TV broadcasting, communication',
  microwaves: 'cooking, mobile phones, satellite communication, radar',
  infrared: 'remote controls, thermal imaging, heaters, night vision',
  'visible light': 'seeing, photography, optical fibres',
  ultraviolet: 'sterilising, detecting forged notes, sun tanning (causes skin cancer)',
  'X-rays': 'medical imaging of bones, airport security',
  'gamma rays': 'killing cancer cells (radiotherapy), sterilising medical equipment',
};

// ───────────────────────────── Magnetism ─────────────────────────────

/** Solenoid drawn left to right: current going UP the front of the turns makes the LEFT end a north pole (right-hand grip rule). */
export const solenoidNorth = (current: 'up' | 'down'): 'left' | 'right' => (current === 'up' ? 'left' : 'right');

/** Ideal transformer: Vs/Vp = Ns/Np, Ip·Vp = Is·Vs. */
export function transformer(np: number, ns: number, vp?: number, is?: number) {
  const vs = vp !== undefined ? (vp * ns) / np : undefined;
  const ip = is !== undefined && vp ? (is * (vs ?? 0)) / vp : undefined;
  return { vs, ip, kind: ns > np ? 'step-up' : ns < np ? 'step-down' : 'neither (equal turns)', ratio: ns / np };
}

// ───────────────────────────── Machines and pressure ─────────────────────────────

/** A force on a beam: at a distance from the left end, downwards (a weight) or upwards. Size undefined = the unknown. */
export interface BeamForce { at: number; size?: number; up?: boolean; label?: string }

/**
 * Principle of moments about the pivot. With one force of unknown size it is
 * worked out for balance; with an unknown position ("at" < 0 is not allowed)
 * use `solveDistance`. Returns the moments and the pivot's reaction.
 */
export function leverBalance(pivot: number, forces: BeamForce[], beamWeight?: { size: number; at: number }) {
  const all = [...forces, ...(beamWeight ? [{ at: beamWeight.at, size: beamWeight.size, label: 'weight of the beam' }] : [])];
  const unknown = all.filter((f) => f.size === undefined);
  // Moment about the pivot: clockwise positive (a downward force to the right of the pivot).
  const moment = (f: BeamForce, size: number) => (f.up ? -1 : 1) * size * (f.at - pivot);
  let solved: number | undefined;
  if (unknown.length === 1) {
    const known = all.filter((f) => f.size !== undefined).reduce((a, f) => a + moment(f, f.size!), 0);
    const per = moment(unknown[0], 1);
    solved = per === 0 ? undefined : -known / per;
  }
  const sized = all.map((f) => ({ ...f, size: f.size ?? solved }));
  let cw = 0, acw = 0;
  for (const f of sized) if (f.size !== undefined) { const m = moment(f, f.size); if (m > 0) cw += m; else acw -= m; }
  const reaction = sized.every((f) => f.size !== undefined) ? sized.reduce((a, f) => a + (f.up ? -1 : 1) * f.size!, 0) : undefined;
  return { solved, unknown: unknown.length, clockwise: cw, anticlockwise: acw, balanced: Math.abs(cw - acw) < 1e-6 * Math.max(1, cw), reaction };
}

/** Pulley system: velocity ratio = number of rope sections holding the load. */
export function pulleyNumbers(strands: number, load?: number, effort?: number) {
  const ma = load !== undefined && effort ? load / effort : undefined;
  return { vr: strands, ma, efficiency: ma !== undefined ? (ma / strands) * 100 : undefined };
}

/** Hydraulic press: the same pressure on both pistons. Areas in cm² or m² (same unit), forces in N. */
export function hydraulic(smallArea: number, largeArea: number, effort?: number, load?: number) {
  const p = effort !== undefined ? effort / smallArea : load !== undefined ? load / largeArea : undefined;
  return { pressure: p, effort: effort ?? (p !== undefined ? p * smallArea : undefined), load: load ?? (p !== undefined ? p * largeArea : undefined) };
}

/** Manometer: gas pressure = atmospheric pressure ± hρg (h in m, ρ in kg/m³, g in N/kg). */
export const manometerExcess = (hM: number, density: number, g = 10) => hM * density * g;

// ───────────────────────────── Prisms and wavefronts ─────────────────────────────

export interface Vec { x: number; y: number }
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y;
/**
 * Refraction of a ray direction d (unit) at a surface with unit normal nrm
 * (pointing back towards the side the ray comes from), from index n1 into n2.
 * Returns the new direction, or null for total internal reflection.
 */
export function refractDir(d: Vec, nrm: Vec, n1: number, n2: number): Vec | null {
  const cosI = -dot(d, nrm), eta = n1 / n2, k = 1 - eta * eta * (1 - cosI * cosI);
  if (k < 0) return null;
  const c = eta * cosI - Math.sqrt(k);
  return { x: eta * d.x + c * nrm.x, y: eta * d.y + c * nrm.y };
}
export const reflectDir = (d: Vec, nrm: Vec): Vec => { const k = 2 * dot(d, nrm); return { x: d.x - k * nrm.x, y: d.y - k * nrm.y }; };

/**
 * A ray through an equilateral (60°) prism: angle of incidence i on the first
 * face. Returns the angle of refraction inside, the angle of incidence on the
 * second face, the angle of emergence (null if totally internally reflected)
 * and the deviation, all in degrees.
 */
export function prismRay(iDeg: number, n: number, apex = 60) {
  const r1 = deg(Math.asin(Math.sin(iDeg * RAD) / n));
  const i2 = apex - r1;
  const s = n * Math.sin(i2 * RAD);
  const e = Math.abs(s) > 1 ? null : deg(Math.asin(s));
  return { r1, i2, e, deviation: e === null ? null : iDeg + e - apex };
}

/** The colours of white light in order of increasing deviation (and frequency). */
export const SPECTRUM_COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'] as const;

// ───────────────────────────── Cathode-ray oscilloscope ─────────────────────────────

/** Reading a CRO trace: heights and lengths in divisions, Y-gain in V/div, time-base in ms/div. */
export function croNumbers(peakDiv: number, periodDiv: number | undefined, yGain: number, timebase: number | undefined) {
  const peak = peakDiv * yGain;
  const periodMs = periodDiv !== undefined && timebase !== undefined ? periodDiv * timebase : undefined;
  return { peak, peakToPeak: 2 * peak, periodMs, frequency: periodMs ? 1000 / periodMs : undefined };
}

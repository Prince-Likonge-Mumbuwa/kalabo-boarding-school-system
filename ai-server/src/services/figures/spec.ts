/**
 * The figure descriptions the AI writes inside an assessment, one per
 * ```figure block (JSON). Same shapes as the school app's
 * client/components/ai/figures/spec.ts, which draws them. Checked here with
 * zod before the document is saved; `_check` is added by the server only.
 */
import { z } from "zod";

const label = z.string().trim().min(1).max(40);
const num = z.number().finite();
const base = {
  title: z.string().trim().max(200).optional(),
  size: z.enum(["small", "medium", "large"]).optional(),
};

export const graphSchema = z.object({
  ...base,
  type: z.literal("graph"),
  x: z.object({ min: num, max: num, label: z.string().max(60).optional(), step: num.positive().optional() }),
  y: z.object({ min: num, max: num, label: z.string().max(60).optional(), step: num.positive().optional() }),
  functions: z.array(z.object({ expr: z.string().trim().min(1).max(200), label: z.string().max(60).optional(), from: num.optional(), to: num.optional(), dashed: z.boolean().optional() })).max(6).default([]),
  points: z.array(z.object({ x: num, y: num, label: z.string().max(20).optional() })).max(20).optional(),
  shade: z.object({ top: z.number().int().nullable(), bottom: z.number().int().nullable(), from: num, to: num }).optional(),
  region: z.object({ points: z.array(z.object({ x: num, y: num })).min(3).max(12) }).optional(),
  lines: z.array(z.object({ x: num.optional(), y: num.optional(), label: z.string().max(30).optional(), dashed: z.boolean().optional() })).max(8).optional(),
  grid: z.boolean().optional(),
  table: z.object({ x: z.array(num).min(2).max(14), blanks: z.record(z.string(), z.string().max(3)).optional(), decimals: z.number().int().min(0).max(3).optional() }).optional(),
  hideCurves: z.boolean().optional(),
  inequalities: z.array(z.string().trim().min(3).max(60)).max(8).optional(),
  shadeStyle: z.enum(["band", "full"]).optional(),
  regionLabel: z.string().max(4).optional(),
  labelLines: z.boolean().optional(),
  corners: z.array(z.string().max(3)).max(8).optional(),
  objective: z.object({ expr: z.string().trim().min(1).max(60), goal: z.enum(["max", "min"]) }).optional(),
  /** A solid of revolution: function `fn` turned through 360° about the x-axis (or the y-axis) between from and to. */
  revolve: z.object({ fn: z.number().int().min(0), from: num, to: num, axis: z.enum(["x", "y"]).optional() }).optional(),
});

export const chartSchema = z.object({
  ...base,
  type: z.literal("chart"),
  kind: z.enum(["bar", "line", "histogram"]),
  x: z.object({ label: z.string().max(60).optional() }).optional(),
  y: z.object({ label: z.string().max(60).optional(), min: num.optional(), max: num.optional(), step: num.positive().optional() }).optional(),
  categories: z.array(z.string().max(40)).min(1).max(24),
  series: z.array(z.object({ name: z.string().max(40).optional(), values: z.array(num) })).min(1).max(4),
  showValues: z.boolean().optional(),
});

export const diagramSchema = z.object({
  ...base,
  type: z.literal("diagram"),
  mermaid: z.string().trim().min(5).max(4000),
  blanks: z.record(label, z.string().max(120)).optional(),
});

export const timelineSchema = z.object({
  ...base,
  type: z.literal("timeline"),
  orientation: z.enum(["horizontal", "vertical"]).optional(),
  events: z.array(z.object({ date: z.string().trim().min(1).max(30), label: z.string().max(120), side: z.enum(["left", "right"]).optional(), blank: label.optional() })).min(2).max(16),
});

export const treeSchema = z.object({
  ...base,
  type: z.literal("tree"),
  people: z.boolean().optional(),
  nodes: z.array(z.object({ id: z.string().trim().min(1).max(40), label: z.string().max(80), parent: z.string().max(40).optional(), partner: z.string().max(40).optional(), blank: label.optional(), note: z.string().max(80).optional() })).min(1).max(30),
});

export const MAP_FEATURE_KINDS = ["place", "country", "province", "district", "lake", "river", "sea", "region", "kingdom", "route", "railway", "road"] as const;
export const mapSchema = z.object({
  ...base,
  type: z.literal("map"),
  region: z.union([z.string().trim().min(2).max(40), z.tuple([num, num, num, num])]),
  layers: z.object({
    provinces: z.boolean().optional(),
    districts: z.boolean().optional(),
    rivers: z.union([z.enum(["none", "major"]), z.array(z.string().max(60))]).optional(),
    lakes: z.union([z.enum(["none", "major"]), z.array(z.string().max(60))]).optional(),
    countryNames: z.boolean().optional(),
    agroRegions: z.boolean().optional(),
    agroLabels: z.object({ I: label.optional(), IIa: label.optional(), IIb: label.optional(), III: label.optional() }).optional(),
  }).optional(),
  style: z.enum(["sketch", "clean"]).optional(),
  features: z.array(z.object({
    kind: z.enum(MAP_FEATURE_KINDS),
    name: z.string().trim().max(80).optional(),
    label: label.optional(),
    text: z.string().max(60).optional(),
    shade: z.enum(["hatch", "dots", "grey", "none"]).optional(),
    from: z.string().max(80).optional(),
    to: z.string().max(80).optional(),
    via: z.array(z.string().max(80)).max(6).optional(),
    radiusKm: num.positive().max(1500).optional(),
  })).max(30),
  key: z.boolean().optional(),
  scale: z.boolean().optional(),
  north: z.boolean().optional(),
});

export const moleculeSchema = z.object({
  ...base,
  type: z.literal("molecule"),
  name: z.string().trim().max(120).optional(),
  smiles: z.string().trim().max(400).optional(),
  label: label.optional(),
}).refine((m) => m.name || m.smiles, "A molecule needs a name or a SMILES structure.");

export const imageSchema = z.object({
  ...base,
  type: z.literal("image"),
  id: z.string().trim().min(1).max(60),
  showLabels: z.array(label).max(26).optional(),
});

// ── Exact maths figures (the maths is in figureMath.ts, shared with the app) ──

const pid = z.string().trim().min(1).max(6); // a point's letter: A, T', A1
const lineRef = z.union([z.string().trim().max(20), z.tuple([pid, pid])]);
const angleMark = z.object({ at: pid, arms: z.tuple([z.string().trim().max(6), z.string().trim().max(6)]), label: z.string().max(20).optional(), right: z.boolean().optional() });
const latLong = z.union([num, z.string().trim().max(12)]);
const coord = z.tuple([num, num]);

export const circleSchema = z.object({
  ...base,
  type: z.literal("circle"),
  centre: z.union([pid, z.literal(false)]).optional(),
  points: z.array(z.object({ id: pid, at: num.optional(), x: num.optional(), y: num.optional(), meet: z.tuple([lineRef, lineRef]).optional(), along: lineRef.optional(), distance: num.optional() })).min(1).max(16),
  lines: z.array(z.tuple([pid, pid])).max(30).optional(),
  diameters: z.array(z.tuple([pid, pid])).max(4).optional(),
  tangents: z.array(pid).max(4).optional(),
  angles: z.array(angleMark).max(12).optional(),
  equal: z.array(z.tuple([pid, pid])).max(8).optional(),
  lengths: z.array(z.object({ from: pid, to: pid, label: z.string().max(20) })).max(8).optional(),
  sector: z.object({ from: pid, to: pid, label: z.string().max(20).optional() }).optional(),
  find: z.array(z.string().trim().max(14)).max(10).optional(),
});

export const globeSchema = z.object({
  ...base,
  type: z.literal("globe"),
  parallels: z.array(latLong).max(6).optional(),
  meridians: z.array(latLong).max(6).optional(),
  points: z.array(z.object({ id: pid, lat: latLong, long: latLong })).min(1).max(8),
  find: z.array(z.tuple([pid, pid])).max(8).optional(),
});

const setId = z.string().regex(/^[A-Za-z]$/, "Set letters are single letters");
export const vennSchema = z.object({
  ...base,
  type: z.literal("venn"),
  sets: z.array(z.union([setId, z.object({ id: setId, label: z.string().trim().max(30).optional() })])).min(2).max(3),
  universal: z.string().max(3).optional(),
  counts: z.record(z.string().max(12), z.union([num, z.string().max(12)])).optional(),
  shade: z.union([z.string().max(80), z.array(z.string().max(12))]).optional(),
  totals: z.record(z.string().max(12), num).optional(),
});

export const transformSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("translate"), vector: coord }),
  z.object({ type: z.literal("reflect"), line: z.string().trim().min(1).max(30) }),
  z.object({ type: z.literal("rotate"), angle: num, centre: coord.optional() }),
  z.object({ type: z.literal("enlarge"), factor: num, centre: coord.optional() }),
  z.object({ type: z.literal("stretch"), factor: num, invariant: z.enum(["x-axis", "y-axis"]) }),
  z.object({ type: z.literal("shear"), factor: num, invariant: z.enum(["x-axis", "y-axis"]) }),
  z.object({ type: z.literal("matrix"), matrix: z.tuple([coord, coord]) }),
]);
const pointRef = z.union([pid, coord]);
export const planeSchema = z.object({
  ...base,
  type: z.literal("plane"),
  x: z.object({ min: num, max: num, label: z.string().max(60).optional(), step: num.positive().optional() }),
  y: z.object({ min: num, max: num, label: z.string().max(60).optional(), step: num.positive().optional() }),
  grid: z.enum(["paper", "none"]).optional(),
  points: z.array(z.object({ id: pid.optional(), x: num, y: num, label: z.string().max(20).optional(), coords: z.boolean().optional() })).max(20).optional(),
  segments: z.array(z.object({ from: pointRef, to: pointRef, dashed: z.boolean().optional() })).max(20).optional(),
  lines: z.array(z.object({ through: z.tuple([pointRef, pointRef]).optional(), equation: z.string().max(40).optional(), label: z.string().max(30).optional(), dashed: z.boolean().optional() })).max(8).optional(),
  shapes: z.array(z.object({ name: z.string().trim().min(1).max(20), vertices: z.array(coord).min(1).max(12), shade: z.enum(["hatch", "dots", "grey", "none"]).optional() })).max(8).optional(),
  images: z.array(z.object({ of: z.string().trim().max(20), name: z.string().trim().min(1).max(20), transform: transformSchema, hidden: z.boolean().optional() })).max(8).optional(),
  describe: z.array(z.tuple([z.string().max(20), z.string().max(20)])).max(6).optional(),
});

export const geometrySchema = z.object({
  ...base,
  type: z.literal("geometry"),
  points: z.array(z.object({ id: pid, x: num.optional(), y: num.optional(), from: pid.optional(), bearing: num.optional(), angle: num.optional(), distance: num.positive().optional() })).min(2).max(12),
  sides: z.array(z.object({ from: pid, to: pid, label: z.string().max(20).optional(), dashed: z.boolean().optional(), arrow: z.boolean().optional() })).max(20).optional(),
  angles: z.array(angleMark).max(12).optional(),
  north: z.array(pid).max(6).optional(),
  equal: z.array(z.tuple([pid, pid])).max(8).optional(),
  find: z.array(z.string().trim().max(60)).max(10).optional(),
});

const len = num.positive().optional();
export const solidSchema = z.object({
  ...base,
  type: z.literal("solid"),
  shape: z.enum(["cuboid", "cube", "cylinder", "cone", "frustum", "pyramid", "pyramid-frustum", "prism", "sphere", "hemisphere"]),
  dims: z.object({ length: len, width: len, height: len, radius: len, topRadius: len, topLength: len, topWidth: len, base: len, triangleHeight: len }),
  labels: z.record(z.string().max(20), z.string().max(30)).optional(),
  showCut: z.boolean().optional(),
  letters: z.array(z.string().max(4)).max(10).optional(),
  pi: num.positive().optional(),
});

/** A textbook diagram from sceneCatalog.ts (landforms, cycles, settlements, irrigation…). */
export const sceneSchema = z.object({
  ...base,
  type: z.literal("scene"),
  scene: z.string().trim().min(2).max(40),
  variant: z.string().trim().max(30).optional(),
  labels: z.record(z.string().max(30), z.string().max(40)).optional(),
  items: z.array(z.string().trim().min(1).max(30)).max(6).optional(),
  /** The question's own values written beside parts: part key -> "30 m", "78 °C", "250 cm³". */
  values: z.record(z.string().max(30), z.string().trim().max(24)).optional(),
  /** How this copy is drawn (mirror image, label positions); picked by the server, shared by a question and its key. */
  view: z.object({ flip: z.boolean().optional(), seed: z.number().int().min(0).max(100000).optional() }).optional(),
});

/** A 1:50 000 topographical map extract built from a seed (topoMath.ts). */
export const topoSchema = z.object({
  ...base,
  type: z.literal("topo"),
  seed: z.number().int().min(1).max(2147483647),
  section: z.boolean().optional(),
  view: z.enum(["map", "section"]).optional(),
});

/** Climate graph: 12 monthly rainfall bars (mm) and temperatures (°C). */
export const climateSchema = z.object({
  ...base,
  type: z.literal("climate"),
  station: z.string().trim().max(60).optional(),
  rainfall: z.array(num.min(0).max(2000)).length(12),
  temperature: z.array(num.min(-60).max(50)).length(12).optional(),
  months: z.array(z.string().max(4)).length(12).optional(),
});

/** Population pyramid. */
export const populationSchema = z.object({
  ...base,
  type: z.literal("population"),
  place: z.string().trim().max(60).optional(),
  year: z.number().int().min(1800).max(2200).optional(),
  groups: z.array(z.string().trim().min(1).max(10)).min(3).max(21).optional(),
  male: z.array(num.min(0)).min(3).max(21),
  female: z.array(num.min(0)).min(3).max(21),
  unit: z.enum(["percent", "thousands", "millions"]).optional(),
});

const pair = z.tuple([num, num]);
/** Smooth experimental curves (enzymes, population growth, body temperature). */
export const curveSchema = z.object({
  ...base,
  type: z.literal("curve"),
  x: z.object({ label: z.string().max(60).optional(), min: num.optional(), max: num.optional(), step: num.positive().optional() }).optional(),
  y: z.object({ label: z.string().max(60).optional(), min: num.optional(), max: num.optional(), step: num.positive().optional() }).optional(),
  series: z.array(z.object({ name: z.string().max(30).optional(), points: z.array(pair).min(2).max(40), dashed: z.boolean().optional() })).min(1).max(4),
  marks: z.array(z.object({ x: num.optional(), y: num.optional(), label: label })).max(6).optional(),
  smooth: z.boolean().optional(),
  grid: z.boolean().optional(),
});

/** Food web: [food, eater] links. */
export const foodWebSchema = z.object({
  ...base,
  type: z.literal("food-web"),
  links: z.array(z.tuple([z.string().trim().min(1).max(30), z.string().trim().min(1).max(30)])).min(2).max(30),
  labels: z.record(z.string().max(30), label).optional(),
});

/** Monohybrid cross. */
export const geneticCrossSchema = z.object({
  ...base,
  type: z.literal("genetic-cross"),
  parents: z.tuple([z.string().trim().min(2).max(20), z.string().trim().min(2).max(20)]),
  traits: z.record(z.string().max(4), z.string().max(30)).optional(),
  style: z.enum(["diagram", "punnett"]).optional(),
  hide: z.array(z.enum(["gametes", "offspring", "phenotypes", "ratio"])).max(4).optional(),
});

const vertex = z.string().trim().min(1).max(4);
export const constructionSchema = z.object({
  ...base,
  type: z.literal("construction"),
  triangle: z.object({
    name: z.string().trim().min(3).max(8),
    sides: z.record(z.string().max(8), num.positive().max(30)).optional(),
    angles: z.record(z.string().max(12), num.positive().max(179)).optional(),
  }),
  loci: z.array(z.object({
    kind: z.enum(["circle", "parallel", "angle-bisector", "perpendicular-bisector", "perpendicular"]),
    centre: vertex.optional(), radius: num.positive().max(30).optional(), to: z.string().max(8).optional(), distance: num.positive().max(30).optional(),
    side: vertex.optional(), at: vertex.optional(), of: z.string().max(8).optional(), from: vertex.optional(), label: z.string().max(40).optional(),
  })).max(5).optional(),
  region: z.array(z.object({ locus: z.number().int().min(0).max(4), keep: z.string().trim().min(1).max(10) })).max(5).optional(),
  regionLabel: z.string().max(3).optional(),
  showConstruction: z.boolean().optional(),
  labelSides: z.boolean().optional(),
});

// ── Physics figures (the physics is in physicsMath.ts, shared with the app) ──

const partKinds = ["cell", "battery", "resistor", "variable-resistor", "lamp", "ammeter", "voltmeter", "galvanometer", "switch", "fuse", "diode", "led", "ldr", "thermistor", "motor", "heater", "capacitor"] as const;
const circuitPart = z.object({
  part: z.enum(partKinds),
  id: z.string().trim().min(1).max(6).optional(),
  ohms: num.min(0).max(1e7).optional(),
  volts: num.min(0).max(10000).optional(),
  label: z.string().max(20).optional(),
  open: z.boolean().optional(),
  reverse: z.boolean().optional(),
});
type CircuitItemIn = z.infer<typeof circuitPart> | { id?: string; parallel: CircuitItemIn[][] };
const circuitItem: z.ZodType<CircuitItemIn> = z.lazy(() => z.union([
  circuitPart,
  z.object({ id: z.string().trim().min(1).max(6).optional(), parallel: z.array(z.array(circuitItem).min(1).max(6)).min(2).max(4) }),
]));
/** Circuit diagram: parts in series round the loop, parallel blocks, voltmeters across parts. */
export const circuitSchema = z.object({
  ...base,
  type: z.literal("circuit"),
  loop: z.array(circuitItem).min(1).max(10),
  bottom: z.array(circuitItem).max(6).optional(),
  voltmeters: z.array(z.object({ id: z.string().trim().min(1).max(6).optional(), across: z.union([z.string().trim().min(1).max(10), z.tuple([z.string().max(6), z.string().max(6)])]), label: z.string().max(20).optional() })).max(3).optional(),
  showIds: z.boolean().optional(),
});

/** Ray diagrams: lens, plane mirror, glass block, semicircular block. */
export const raysSchema = z.object({
  ...base,
  type: z.literal("rays"),
  setup: z.enum(["lens", "mirror", "block", "semicircle", "prism"]),
  prism: z.enum(["dispersion", "turn90", "turn180"]).optional(),
  light: z.enum(["white", "monochromatic"]).optional(),
  lens: z.enum(["converging", "diverging"]).optional(),
  focal: num.positive().max(500).optional(),
  object: z.object({ distance: num.positive().max(1000), height: num.positive().max(100).optional() }).optional(),
  incidence: num.min(0).max(89.9).optional(),
  index: num.min(1).max(3).optional(),
  thickness: num.positive().max(30).optional(),
  width: num.positive().max(40).optional(),
  showImage: z.boolean().optional(),
  showRays: z.boolean().optional(),
  labels: z.record(z.string().max(12), z.string().max(20)).optional(),
});

/** Measuring instruments set to a reading. */
export const instrumentSchema = z.object({
  ...base,
  type: z.literal("instrument"),
  kind: z.enum(["vernier", "micrometer", "meter", "cylinder", "thermometer", "cro"]),
  reading: num.optional(),
  waveform: z.enum(["sine", "square", "triangle", "dc"]).optional(),
  peak: num.min(0).max(4).optional(),
  period: num.positive().max(10).optional(),
  yGain: num.positive().optional(),
  timebase: num.positive().optional(),
  timebaseOff: z.boolean().optional(),
  showSettings: z.boolean().optional(),
  unit: z.string().max(10).optional(),
  min: num.optional(),
  max: num.optional(),
  step: num.positive().optional(),
  minor: z.number().int().min(1).max(10).optional(),
  zeroError: num.optional(),
  label: z.string().max(40).optional(),
});

const signal = z.string().trim().min(1).max(4);
/** Logic gate circuits with an optional truth table. */
export const logicSchema = z.object({
  ...base,
  type: z.literal("logic"),
  inputs: z.array(signal).min(1).max(4),
  gates: z.array(z.object({ id: signal, gate: z.enum(["AND", "OR", "NOT", "NAND", "NOR", "XOR"]), in: z.array(signal).min(1).max(4) })).min(1).max(8),
  output: signal.optional(),
  table: z.boolean().optional(),
  columns: z.array(signal).max(12).optional(),
  hide: z.array(signal).max(12).optional(),
  showNames: z.boolean().optional(),
});

/** Waves: transverse graph, longitudinal wave, electromagnetic spectrum. */
export const waveSchema = z.object({
  ...base,
  type: z.literal("wave"),
  kind: z.enum(["transverse", "longitudinal", "spectrum", "ripple"]),
  effect: z.enum(["diffraction", "refraction", "reflection"]).optional(),
  gap: num.positive().optional(),
  shallowWavelength: num.positive().optional(),
  angle: num.min(0).max(80).optional(),
  axis: z.enum(["distance", "time"]).optional(),
  wavelength: num.positive().optional(),
  period: num.positive().optional(),
  amplitude: num.positive().optional(),
  frequency: num.positive().optional(),
  speed: num.positive().optional(),
  cycles: num.min(1).max(6).optional(),
  unit: z.string().max(10).optional(),
  timeUnit: z.string().max(10).optional(),
  numbers: z.boolean().optional(),
  grid: z.boolean().optional(),
  marks: z.object({ wavelength: z.string().max(20).optional(), amplitude: z.string().max(20).optional(), crest: z.string().max(20).optional(), trough: z.string().max(20).optional(), compression: z.string().max(20).optional(), rarefaction: z.string().max(20).optional() }).optional(),
  medium: z.enum(["particles", "spring"]).optional(),
  labels: z.record(z.string().max(20), z.string().max(20)).optional(),
  direction: z.enum(["frequency", "wavelength"]).optional(),
});

/** Magnetic fields, electromagnets, transformers, induction. */
export const magnetSchema = z.object({
  ...base,
  type: z.literal("magnet"),
  setup: z.enum(["bar", "two-bars", "wire", "solenoid", "transformer", "induction", "motor", "generator"]),
  output: z.enum(["ac", "dc"]).optional(),
  meter: z.enum(["lamp", "galvanometer"]).optional(),
  facing: z.enum(["N-S", "N-N", "S-S", "S-N"]).optional(),
  current: z.enum(["in", "out", "up", "down"]).optional(),
  showField: z.boolean().optional(),
  showPoles: z.boolean().optional(),
  showCurrent: z.boolean().optional(),
  turns: z.number().int().min(3).max(16).optional(),
  primaryTurns: num.positive().max(1e6).optional(),
  secondaryTurns: num.positive().max(1e6).optional(),
  primaryVolts: num.positive().max(1e6).optional(),
  secondaryCurrent: num.positive().max(1e4).optional(),
  motion: z.enum(["in", "out"]).optional(),
  labels: z.record(z.string().max(20), z.string().max(40)).optional(),
});

/** Levers, pulleys, hydraulic presses, manometers. */
export const machineSchema = z.object({
  ...base,
  type: z.literal("machine"),
  setup: z.enum(["lever", "pulley", "hydraulic", "manometer"]),
  length: num.positive().optional(),
  pivot: num.min(0).optional(),
  unit: z.string().max(6).optional(),
  forces: z.array(z.object({ at: num.min(0), size: num.positive().optional(), up: z.boolean().optional(), label: z.string().max(20).optional() })).max(6).optional(),
  beamWeight: z.object({ size: num.positive(), at: num.min(0) }).optional(),
  distances: z.boolean().optional(),
  strands: z.number().int().min(1).max(6).optional(),
  load: num.positive().optional(),
  effort: num.positive().optional(),
  smallArea: num.positive().optional(),
  largeArea: num.positive().optional(),
  areaUnit: z.string().max(6).optional(),
  height: num.positive().optional(),
  liquid: z.string().max(20).optional(),
  density: num.positive().optional(),
  gasHigher: z.boolean().optional(),
  labels: z.record(z.string().max(20), z.string().max(30)).optional(),
});

// ── Chemistry figures (the chemistry is in chemMath.ts, shared with the app) ──

const sym = z.string().trim().min(1).max(14);
/** Periodic Table grid with letters for elements. */
export const periodicSchema = z.object({
  ...base,
  type: z.literal("periodic"),
  range: z.enum(["first-20", "to-krypton", "full"]).optional(),
  letters: z.record(z.string().trim().min(1).max(3), sym).optional(),
  showSymbols: z.array(sym).max(40).optional(),
  allSymbols: z.boolean().optional(),
  groupNumbers: z.boolean().optional(),
  periodNumbers: z.boolean().optional(),
  pairs: z.array(z.tuple([z.string().max(3), z.string().max(3)])).max(6).optional(),
});
/** Atoms as a nucleus and shells. */
export const atomSchema = z.object({
  ...base,
  type: z.literal("atom"),
  atoms: z.array(z.object({ element: sym, label: z.string().max(4).optional(), mass: z.number().int().positive().max(300).optional(), charge: z.number().int().min(-3).max(3).optional(), nucleus: z.boolean().optional() })).min(1).max(4),
  shells: z.enum(["all", "outer"]).optional(),
  key: z.boolean().optional(),
});
/** Dot-and-cross diagram. */
export const bondingSchema = z.object({
  ...base,
  type: z.literal("bonding"),
  compound: z.string().trim().min(2).max(20),
  outerOnly: z.boolean().optional(),
  labels: z.record(z.string().max(3), z.string().max(3)).optional(),
});
/** Energy profile / energy level diagram. */
export const energyProfileSchema = z.object({
  ...base,
  type: z.literal("energy-profile"),
  reactants: z.string().max(40).optional(),
  products: z.string().max(40).optional(),
  dH: num.optional(),
  ea: num.positive().optional(),
  eaCatalysed: num.positive().optional(),
  levels: z.object({ reactants: num, products: num, peak: num, catalysedPeak: num.optional() }).optional(),
  catalysed: z.boolean().optional(),
  style: z.enum(["profile", "level"]).optional(),
  labels: z.object({ dH: z.string().max(20).optional(), ea: z.string().max(20).optional(), eaCatalysed: z.string().max(20).optional() }).optional(),
  showValues: z.boolean().optional(),
  unit: z.string().max(10).optional(),
});
/** Paper chromatogram. */
export const chromatogramSchema = z.object({
  ...base,
  type: z.literal("chromatogram"),
  samples: z.array(z.object({ name: z.string().trim().min(1).max(12), spots: z.array(num.min(0)).max(6) })).min(1).max(8),
  front: num.positive().max(30).optional(),
  showFront: z.boolean().optional(),
  showScale: z.boolean().optional(),
});
/** Particle diagrams. */
export const particlesSchema = z.object({
  ...base,
  type: z.literal("particles"),
  boxes: z.array(z.object({ kind: z.enum(["solid", "liquid", "gas", "element-atoms", "element-molecules", "compound", "mixture-elements", "mixture", "alloy", "metal"]), label: z.string().max(30).optional() })).min(1).max(6),
});

/** Displayed formulae, addition polymers and box-drawn condensation polymers. */
const smiles = z.string().trim().min(1).max(120);
export const structureSchema = z.object({
  ...base,
  type: z.literal("structure"),
  molecules: z.array(z.object({ smiles: smiles.optional(), name: z.string().trim().min(2).max(60).optional(), label: z.string().max(4).optional(), then: z.enum(["+", "→", "and", ","]).optional() })).max(6).optional(),
  polymer: z.object({ monomer: smiles, units: z.number().int().min(1).max(4).optional(), repeat: z.boolean().optional(), label: z.string().max(4).optional(), showMonomer: z.boolean().optional(), monomerLabel: z.string().max(4).optional() }).optional(),
  blocks: z.array(z.object({ polymer: z.enum(["nylon", "terylene", "protein", "starch", "soap"]), show: z.enum(["polymer", "monomers"]).optional(), units: z.number().int().min(1).max(3).optional(), repeat: z.boolean().optional(), label: z.string().max(4).optional() })).max(4).optional(),
});
/** Giant structures. */
export const latticeSchema = z.object({
  ...base,
  type: z.literal("lattice"),
  kind: z.enum(["ionic", "metallic", "diamond", "graphite"]),
  compound: z.string().trim().min(2).max(12).optional(),
  metal: sym.optional(),
  symbols: z.boolean().optional(),
  /** Parts: positive-ion, negative-ion, metal-ion, electrons, carbon-atom, covalent-bond, layer, weak-forces (an unknown part is reported by the check). */
  labels: z.record(z.string().max(20), z.string().max(30)).optional(),
});
/** The change-of-state triangle. */
const state = z.enum(["solid", "liquid", "gas"]);
export const statesSchema = z.object({
  ...base,
  type: z.literal("states"),
  arrows: z.array(z.object({ from: state, to: state, label: z.string().max(20).optional() })).min(1).max(6),
  top: state.optional(),
  names: z.object({ solid: z.string().max(20).optional(), liquid: z.string().max(20).optional(), gas: z.string().max(20).optional() }).optional(),
  particles: z.boolean().optional(),
});

export const figureSchema = z.union([graphSchema, chartSchema, diagramSchema, timelineSchema, treeSchema, mapSchema, moleculeSchema, imageSchema, circleSchema, globeSchema, vennSchema, planeSchema, geometrySchema, solidSchema, sceneSchema, topoSchema, climateSchema, populationSchema, curveSchema, foodWebSchema, geneticCrossSchema, constructionSchema, circuitSchema, raysSchema, instrumentSchema, logicSchema, waveSchema, magnetSchema, machineSchema,
  periodicSchema, atomSchema, bondingSchema, energyProfileSchema, chromatogramSchema, particlesSchema, structureSchema, latticeSchema, statesSchema]);
export type FigureSpec = z.infer<typeof figureSchema>;
export type CircleSpec = z.infer<typeof circleSchema>;
export type GlobeSpec = z.infer<typeof globeSchema>;
export type VennSpec = z.infer<typeof vennSchema>;
export type PlaneSpec = z.infer<typeof planeSchema>;
export type GeometrySpec = z.infer<typeof geometrySchema>;
export type ConstructionSpec = z.infer<typeof constructionSchema>;
export type SolidSpec = z.infer<typeof solidSchema>;
export type MapSpec = z.infer<typeof mapSchema>;
export type GraphSpec = z.infer<typeof graphSchema>;
export type SceneSpec = z.infer<typeof sceneSchema>;
export type TopoSpec = z.infer<typeof topoSchema>;
export type ClimateSpec = z.infer<typeof climateSchema>;
export type PopulationSpec = z.infer<typeof populationSchema>;
export type CurveSpec = z.infer<typeof curveSchema>;
export type FoodWebSpec = z.infer<typeof foodWebSchema>;
export type GeneticCrossSpec = z.infer<typeof geneticCrossSchema>;
export type CircuitSpec = z.infer<typeof circuitSchema>;
export type RaysSpec = z.infer<typeof raysSchema>;
export type InstrumentSpec = z.infer<typeof instrumentSchema>;
export type LogicSpec = z.infer<typeof logicSchema>;
export type WaveSpec = z.infer<typeof waveSchema>;
export type MagnetSpec = z.infer<typeof magnetSchema>;
export type MachineSpec = z.infer<typeof machineSchema>;
export type PeriodicSpec = z.infer<typeof periodicSchema>;
export type AtomSpec = z.infer<typeof atomSchema>;
export type BondingSpec = z.infer<typeof bondingSchema>;
export type EnergyProfileSpec = z.infer<typeof energyProfileSchema>;
export type ChromatogramSpec = z.infer<typeof chromatogramSchema>;
export type ParticlesSpec = z.infer<typeof particlesSchema>;
export type StructureSpec = z.infer<typeof structureSchema>;
export type LatticeSpec = z.infer<typeof latticeSchema>;
export type StatesSpec = z.infer<typeof statesSchema>;

export interface FigureCheck {
  problems?: string[];
  answers?: Record<string, string>;
}

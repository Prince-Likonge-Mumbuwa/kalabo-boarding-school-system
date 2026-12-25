/**
 * Fresh Physics and Chemistry figures that replace the ONE fixed example of each figure
 * type in the guidance (FIXED_EXAMPLES in figures.ts), so the AI never sees, and copies,
 * the same circuit, lens, CO2 or energy profile on every school's paper. The kits the AI
 * builds questions on come from the figure bank (figureBank/physics.ts, chemistry.ts);
 * freshFigures uses only the `examples` these functions return.
 *
 * Each example is built from random numbers and run through the server's own checker
 * (checkPhysics.ts / checkChemistry.ts); it is kept only when the checker finds no
 * problem, and it is always the same kind as the example it replaces (a block for the
 * block, a vernier for the vernier, an ionic lattice for the ionic lattice).
 */
import { figureSchema, type FigureSpec } from "../figures/spec.js";
import { checkCircuit, checkInstrument, checkLogic, checkMachine, checkMagnet, checkRays, checkWave } from "../figures/checkPhysics.js";
import { checkAtom, checkBonding, checkChromatogram, checkEnergyProfile, checkLattice, checkParticles, checkPeriodic, checkStates, checkStructure } from "../figures/checkChemistry.js";

export type Rng = () => number;
const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const shuffle = <T>(r: Rng, xs: readonly T[]): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fence = (f: unknown) => "```figure\n" + JSON.stringify(f) + "\n```";
const json = (f: unknown) => JSON.stringify(f);

interface Out { problems: string[]; answers: Record<string, string> }
/** Runs the figure through its checker. Returns the answers, or null when the checker finds a problem. */
export function checked(fig: Record<string, unknown>): Record<string, string> | null {
  const p = figureSchema.safeParse(fig);
  if (!p.success) return null;
  const s = p.data as FigureSpec, out: Out = { problems: [], answers: {} };
  switch (s.type) {
    case "circuit": checkCircuit(s, out); break;
    case "rays": checkRays(s, undefined, out); break;
    case "instrument": checkInstrument(s, out); break;
    case "logic": checkLogic(s, out); break;
    case "wave": checkWave(s, out); break;
    case "magnet": checkMagnet(s, out); break;
    case "machine": checkMachine(s, out); break;
    case "periodic": checkPeriodic(s, out); break;
    case "atom": checkAtom(s, out); break;
    case "bonding": checkBonding(s, out); break;
    case "energy-profile": checkEnergyProfile(s, undefined, out); break;
    case "chromatogram": checkChromatogram(s, out); break;
    case "particles": checkParticles(s, out); break;
    case "structure": checkStructure(s, out); break;
    case "lattice": checkLattice(s, out); break;
    case "states": checkStates(s, out); break;
    default: break;
  }
  return out.problems.length ? null : out.answers;
}
/** Tries a maker until the checker accepts its figure. */
function make(r: Rng, maker: (r: Rng) => Record<string, unknown> | null, ok: (a: Record<string, string>) => boolean = () => true) {
  for (let t = 0; t < 60; t++) { const f = maker(r); if (!f) continue; const a = checked(f); if (a && ok(a)) return { figure: f, answers: a }; }
  return null;
}
const answersText = (a: Record<string, string>, max = 8) => Object.entries(a).slice(0, max).map(([k, v]) => `${k} = ${v}`).join("; ");
/** Readings a learner can work out without a calculator: at most two decimal places. */
const nice = (a: Record<string, string>, keys: RegExp) => Object.entries(a).filter(([k]) => keys.test(k)).every(([, v]) => !/\d\.\d{3,}/.test(v));

// ─────────────────────────── Physics ───────────────────────────
const OHMS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30];
function circuitMaker(r: Rng) {
  const volts = pick(r, [3, 4.5, 6, 9, 12]);
  const kind = pick(r, ["series-parallel", "two-branches", "series"] as const);
  const R = () => pick(r, OHMS);
  if (kind === "series") {
    return { type: "circuit", title: "", loop: [{ part: "battery", volts }, { part: "switch" }, { part: "ammeter", id: "A" }, { part: "resistor", id: "R1", ohms: R() }, { part: "resistor", id: "R2", ohms: R() }, { part: pick(r, ["lamp", "resistor"]), id: "R3", ohms: R() }], voltmeters: [{ id: "V", across: pick(r, ["R1", "R2"]) }] };
  }
  if (kind === "two-branches") {
    const lamp = r() < 0.5;
    return { type: "circuit", title: "", loop: [{ part: "battery", volts }, { part: "switch" }, { part: "ammeter", id: "A1" }, { parallel: [[{ part: "resistor", id: "R1", ohms: R() }, { part: "ammeter", id: "A2" }], [{ part: lamp ? "lamp" : "resistor", id: lamp ? "L" : "R2", ohms: R() }]] }], voltmeters: [{ id: "V1", across: "supply" }] };
  }
  return { type: "circuit", title: "", loop: [{ part: "battery", volts }, { part: "switch" }, { part: "ammeter", id: "A1" }, { part: "resistor", id: "R1", ohms: R() }, { parallel: [[{ part: "resistor", id: "R2", ohms: R() }], [{ part: pick(r, ["lamp", "resistor"]), id: "R3", ohms: R() }, { part: "ammeter", id: "A2" }]] }], voltmeters: [{ id: "V1", across: "R1" }] };
}
function lensMaker(r: Rng) {
  const f = pick(r, [5, 6, 8, 10, 12, 15]);
  const diverging = false; // the checker locates the image for converging lenses, which is what ECZ asks
  const u = diverging ? int(r, Math.ceil(1.2 * f), 3 * f) : pick(r, [int(r, Math.ceil(2.2 * f), 3 * f), int(r, Math.ceil(1.3 * f), Math.floor(1.8 * f)), int(r, Math.ceil(0.4 * f), Math.floor(0.75 * f))]);
  if (!diverging && Math.abs(u - f) < 0.25 * f) return null;
  return { type: "rays", setup: "lens", lens: diverging ? "diverging" : "converging", focal: f, object: { distance: u, height: int(r, 2, 5) } };
}
function glassMaker(r: Rng) {
  const index = pick(r, [1.33, 1.5, 1.52, 1.6]);
  if (r() < 0.55) return { type: "rays", setup: "block", incidence: pick(r, [30, 35, 40, 45, 50, 55, 60]), index, thickness: int(r, 4, 6), width: int(r, 8, 10) };
  const crit = (Math.asin(1 / index) * 180) / Math.PI;
  return { type: "rays", setup: "semicircle", incidence: Math.round(crit + pick(r, [-12, -8, 6, 10, 15])), index };
}
function instrumentMaker(r: Rng) {
  const kind = pick(r, ["vernier", "micrometer", "cro", "cro"] as const);
  if (kind === "vernier") return { type: "instrument", kind, reading: int(r, 120, 980) / 100, ...(r() < 0.3 ? { zeroError: pick(r, [0.02, -0.03, 0.04, -0.01]) } : {}) };
  if (kind === "micrometer") return { type: "instrument", kind, reading: int(r, 200, 2490) / 100, ...(r() < 0.3 ? { zeroError: pick(r, [0.02, -0.03, 0.01]) } : {}) };
  return { type: "instrument", kind: "cro", waveform: pick(r, ["sine", "sine", "square", "triangle"]), peak: int(r, 1, 4), period: pick(r, [2, 4, 5, 8]), yGain: pick(r, [0.5, 1, 2, 5]), timebase: pick(r, [1, 2, 5, 10]) };
}
const waveMaker = (r: Rng) => ({ type: "wave", kind: "transverse", wavelength: pick(r, [2, 3, 4, 5, 6, 8]), amplitude: pick(r, [1, 1.5, 2, 2.5, 3]), unit: "cm", [r() < 0.5 ? "frequency" : "speed"]: r() < 0.5 ? pick(r, [2, 4, 5, 10, 20, 25]) : pick(r, [10, 20, 30, 40, 60]), marks: shuffle(r, [["wavelength", "P"], ["amplitude", "Q"]]).reduce((o, [k, v]) => ({ ...o, [k]: v }), {}) });
function leverMaker(r: Rng) {
  const length = 100, pivot = pick(r, [30, 40, 50, 60]), a = pick(r, [0, 10, 20].filter((x) => x < pivot - 5)), S1 = pick(r, [10, 12, 15, 20, 24, 30, 40]);
  const b = pick(r, [70, 80, 90, 100].filter((x) => x > pivot + 5));
  const bw = r() < 0.35 && pivot !== 50 ? pick(r, [2, 4, 5]) : 0;
  // Moments about the pivot, with the beam's weight at its centre (50 cm) when it has one.
  const W = (S1 * (pivot - a) - bw * (50 - pivot)) / (b - pivot);
  if (Math.abs(W * 2 - Math.round(W * 2)) > 1e-9 || W <= 0) return null;
  const extra = bw ? { beamWeight: { size: bw, at: 50 } } : {};
  return { type: "machine", setup: "lever", length, pivot, unit: "cm", forces: [{ at: a, size: S1 }, { at: b, label: "W" }], ...extra };
}
function transformerMaker(r: Rng) {
  const up = r() < 0.5, np = pick(r, [100, 200, 250, 400, 500, 1000, 1200]), k = pick(r, [2, 4, 5, 10, 20]);
  const ns = up ? np * k : np / k;
  if (!Number.isInteger(ns) || ns < 20) return null;
  return { type: "magnet", setup: "transformer", primaryTurns: np, secondaryTurns: ns, primaryVolts: up ? pick(r, [6, 12, 24]) : pick(r, [240, 230, 120, 48]), ...(r() < 0.4 ? { secondaryCurrent: pick(r, [0.5, 1, 2, 3]) } : {}) };
}
function logicMaker(r: Rng) {
  const three = r() < 0.5, G = ["AND", "OR", "NAND", "NOR"];
  if (!three) {
    const g1 = pick(r, G), out = pick(r, ["NOT", ...G]);
    return out === "NOT"
      ? { type: "logic", inputs: ["A", "B"], gates: [{ id: "P", gate: g1, in: ["A", "B"] }, { id: "X", gate: "NOT", in: ["P"] }], table: true, hide: ["P", "X"] }
      : { type: "logic", inputs: ["A", "B"], gates: [{ id: "P", gate: "NOT", in: ["A"] }, { id: "X", gate: out, in: ["P", "B"] }], table: true, hide: ["P", "X"] };
  }
  const g1 = pick(r, G), g3 = pick(r, G), notOn = pick(r, ["C", "A"]);
  return { type: "logic", inputs: ["A", "B", "C"], gates: [{ id: "P", gate: g1, in: ["A", "B"] }, { id: "Q", gate: "NOT", in: [notOn] }, { id: "X", gate: g3, in: ["P", "Q"] }], table: true, hide: shuffle(r, ["P", "Q", "X"]).slice(0, 2).concat("X").filter((x, i, a) => a.indexOf(x) === i) };
}
function decayKit(r: Rng) {
  const c0 = pick(r, [640, 800, 960, 1200, 1600]), h = pick(r, [2, 3, 4, 5, 6, 8]), step = h / 2, n = 9;
  const pts = Array.from({ length: n }, (_, k) => [k * step, Math.round(c0 * Math.pow(0.5, (k * step) / h))]);
  return { figure: { type: "curve", x: { label: "time / min" }, y: { label: "count rate / counts per minute" }, series: [{ points: pts }] }, answers: { "Half-life": `${h} min (the count rate halves from ${c0} to ${c0 / 2} counts per minute in ${h} min)`, [`Count rate after ${2 * h} min`]: `${c0 / 4} counts per minute`, [`Time to fall to ${c0 / 8}`]: `${3 * h} min (three half-lives)` } };
}

export function physicsKits(r: Rng): { parts: string[]; examples: Record<string, string> } {
  const parts: string[] = [], examples: Record<string, string> = {};
  const add = (name: string, key: string | null, k: { figure: Record<string, unknown>; answers: Record<string, string> } | null, note = "") => {
    if (!k) return;
    // The guidance's example is swapped only for a figure of the same kind (a block for the block, a vernier for the vernier).
    const f = k.figure as { setup?: string; kind?: string };
    const slot = key === "phys-block" ? (f.setup === "block" ? key : null) : key === "phys-instrument" ? `phys-${f.kind}` : key;
    if (slot) examples[slot] = json(k.figure);
    parts.push(`${name}${note ? ` (${note})` : ""}: ${fence(k.figure)}\nThe key gets (from the checker): ${answersText(k.answers)}.`);
  };
  add("CIRCUIT KIT", "phys-circuit", make(r, circuitMaker, (a) => nice(a, /ammeter|voltmeter|Current|resistance/)), "ask for the effective resistance, the readings, a p.d. or a power, then what happens when the switch is opened or a resistor changed");
  add("CIRCUIT KIT 2", null, make(r, circuitMaker, (a) => nice(a, /ammeter|voltmeter|Current|resistance/)));
  add("LENS KIT", "phys-lens", make(r, lensMaker), 'add "showImage": false and "showRays": false in the question when the learner must locate the image; the complete figure goes in the key');
  add("GLASS KIT", "phys-block", make(r, glassMaker));
  add("GLASS KIT 2", "phys-block", make(r, glassMaker));
  add("INSTRUMENT KIT", "phys-instrument", make(r, instrumentMaker));
  add("INSTRUMENT KIT 2", "phys-instrument", make(r, instrumentMaker));
  add("INSTRUMENT KIT 3", "phys-instrument", make(r, instrumentMaker));
  add("WAVE KIT", "phys-wave", make(r, waveMaker));
  add("LEVER KIT", "phys-lever", make(r, leverMaker));
  add("TRANSFORMER KIT", "phys-transformer", make(r, transformerMaker));
  add("LOGIC KIT", "phys-logic", make(r, logicMaker));
  const d = decayKit(r);
  examples["phys-decay"] = json(d.figure);
  parts.push(`DECAY KIT: ${fence(d.figure)}\nAnswers: ${answersText(d.answers)}.`);
  return { parts, examples };
}

// ─────────────────────────── Chemistry ───────────────────────────
const FIRST20 = ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca"];
const CODE_LETTERS = "ADEGJLMQRTVWXYZ".split(""); // no letter that is an element symbol among the first 20
function periodicMaker(r: Rng) {
  const groups = [["Li", "Na", "K"], ["Be", "Mg", "Ca"], ["Al"], ["C", "Si"], ["N", "P"], ["O", "S"], ["F", "Cl"], ["He", "Ne", "Ar"], ["H"]];
  const chosen = shuffle(r, groups).slice(0, 6).map((g) => pick(r, g));
  const letters = shuffle(r, CODE_LETTERS).slice(0, chosen.length).sort();
  const map: Record<string, string> = {};
  chosen.sort((a, b) => FIRST20.indexOf(a) - FIRST20.indexOf(b)).forEach((el, i) => (map[letters[i]] = el));
  const metal = Object.keys(map).find((k) => ["Li", "Na", "K", "Be", "Mg", "Ca", "Al"].includes(map[k]));
  const nonmetals = Object.keys(map).filter((k) => ["C", "N", "O", "S", "F", "Cl", "H", "P", "Si"].includes(map[k]));
  if (!metal || nonmetals.length < 2) return null;
  return { type: "periodic", letters: map, pairs: [[metal, nonmetals[0]], [nonmetals[0], nonmetals[1]]] };
}
function atomMaker(r: Rng) {
  const pool = FIRST20.filter((e, i) => i >= 2 && !["Ne", "Ar"].includes(e));
  const [a, b] = shuffle(r, pool).slice(0, 2);
  const [la, lb] = shuffle(r, ["X", "Y", "Q", "R"]).slice(0, 2);
  return { type: "atom", atoms: [{ element: a, label: la, ...(r() < 0.4 ? { mass: true } : {}) }, { element: b, label: lb }] };
}
const bondingMaker = (r: Rng) => ({ type: "bonding", compound: pick(r, ["MgO", "NaCl", "CaCl2", "Na2O", "Li2O", "MgCl2", "H2O", "NH3", "CH4", "CO2", "HCl", "N2", "O2", "Cl2", "C2H4", "CCl4"]) });
const REACTIONS: [string, string, number][] = [["CH₄ + 2O₂", "CO₂ + 2H₂O", -890], ["H₂ + Cl₂", "2HCl", -184], ["N₂ + 3H₂", "2NH₃", -92], ["2SO₂ + O₂", "2SO₃", -196], ["CaCO₃", "CaO + CO₂", 178], ["N₂ + O₂", "2NO", 180], ["2H₂O", "2H₂ + O₂", 572], ["C + O₂", "CO₂", -394], ["C₂H₅OH + 3O₂", "2CO₂ + 3H₂O", -1367]];
function energyMaker(r: Rng) {
  const [re, pr, dH] = pick(r, REACTIONS);
  const ea = dH < 0 ? pick(r, [60, 80, 100, 120, 150, 200, 250]) : dH + pick(r, [40, 60, 80, 100, 120]);
  const [l1, l2] = shuffle(r, ["X", "Y", "P", "Q"]).slice(0, 2);
  return { type: "energy-profile", reactants: re, products: pr, dH, ea, catalysed: r() < 0.4, labels: { dH: l1, ea: l2 } };
}
function chromatogramMaker(r: Rng) {
  const front = pick(r, [8, 9, 10]), n = int(r, 3, 4);
  const rf: number[] = [];
  for (let t = 0; t < 50 && rf.length < n; t++) { const v = int(r, 15, 85) / 100; if (rf.every((x) => Math.abs(x - v) >= 0.12)) rf.push(v); }
  if (rf.length < n) return null;
  const spot = (v: number) => Math.round(v * front * 10) / 10;
  const names = ["A", "B", "C", "D"].slice(0, n);
  const inM = shuffle(r, names).slice(0, int(r, 2, Math.min(3, n)));
  const extra = r() < 0.4 ? [spot(Math.min(0.92, Math.max(...rf) + 0.06))] : [];
  return { type: "chromatogram", samples: [{ name: "M", spots: [...inM.map((x) => spot(rf[names.indexOf(x)])), ...extra].sort((a, b) => a - b) }, ...names.map((x, i) => ({ name: x, spots: [spot(rf[i])] }))], front, showScale: true };
}
const ALK = (n: number) => "C".repeat(n);
function structureMaker(r: Rng, only?: "isomers" | "series" | "ester") {
  const kind = only ?? pick(r, ["isomers", "series"] as const);
  const L = ["I", "II", "III", "IV"];
  if (kind === "isomers") {
    const set = pick(r, [["CCCC", "CC(C)C", "CCCO", "C=CCC"], ["CCCCC", "CC(C)CC", "CC(C)(C)C", "CCCCO"], ["C=CCC", "CC=CC", "C=C(C)C", "CCCC"], ["CCCO", "CC(O)C", "CCOC", "CCC(=O)O"], ["CCCCO", "CC(O)CC", "CC(C)CO", "CCCC"]]);
    return { type: "structure", molecules: shuffle(r, set).map((s, i) => ({ smiles: s, label: L[i] })) };
  }
  if (kind === "series") {
    const ns = shuffle(r, [1, 2, 3, 4]);
    const mols = [ALK(ns[0] + 1), "C=C" + ALK(ns[1] - 1), ALK(ns[2]) + "O", ALK(Math.max(1, ns[3] - 1)) + "C(=O)O"].map((s) => s.replace(/^C=C$/, "C=C"));
    return { type: "structure", molecules: shuffle(r, mols).map((s, i) => ({ smiles: s, label: L[i] })) };
  }
  const acid = pick(r, [["CC(=O)O", "CC(=O)O"], ["CCC(=O)O", "CCC(=O)O"], ["OC=O", "O=CO"]] as const), alc = int(r, 1, 3);
  return { type: "structure", molecules: [{ smiles: acid[0], label: "X", then: "+" }, { smiles: ALK(alc) + "O", label: "Y", then: "→" }, { smiles: acid[1] + ALK(alc), label: "Z" }] };
}
const latticeMaker = (r: Rng) => (r() < 0.55 ? { type: "lattice", kind: "ionic", compound: pick(r, ["NaCl", "MgO", "KCl", "CaO"]), labels: shuffle(r, [["positive-ion", "X"], ["negative-ion", "Y"]]).reduce((o, [k, v]) => ({ ...o, [k]: v }), {}) } : r() < 0.6 ? { type: "lattice", kind: "metallic", metal: pick(r, ["Na", "Mg", "Al", "Zn", "Cu", "Fe"]), labels: { "metal-ion": "P", electrons: "Q" } } : { type: "lattice", kind: pick(r, ["diamond", "graphite"]) });
function statesMaker(r: Rng) {
  const all = [["solid", "liquid"], ["liquid", "solid"], ["liquid", "gas"], ["gas", "liquid"], ["solid", "gas"], ["gas", "solid"]];
  const keep = shuffle(r, all).slice(0, int(r, 4, 6));
  const nums = shuffle(r, ["1", "2", "3", "4", "5", "6"]);
  return { type: "states", top: pick(r, ["solid", "liquid", "gas"]), arrows: keep.map(([from, to], i) => ({ from, to, label: nums[i] })) };
}
const particlesMaker = (r: Rng) => ({ type: "particles", boxes: shuffle(r, ["solid", "liquid", "gas", "element-atoms", "element-molecules", "compound", "mixture-elements", "mixture", "alloy"]).slice(0, 4).map((kind, i) => ({ kind, label: "ABCD"[i] })) });

export function chemistryKits(r: Rng): { parts: string[]; examples: Record<string, string> } {
  const parts: string[] = [], examples: Record<string, string> = {};
  const add = (name: string, key: string | null, k: { figure: Record<string, unknown>; answers: Record<string, string> } | null) => {
    if (!k) return;
    const f = k.figure as { kind?: string };
    if (key && (key !== "chem-lattice" || f.kind === "ionic")) examples[key] = json(k.figure);
    parts.push(`${name}: ${fence(k.figure)}\nThe key gets (from the checker): ${answersText(k.answers, 7)}.`);
  };
  add("PERIODIC TABLE KIT", "chem-periodic", make(r, periodicMaker));
  add("ATOM KIT", "chem-atom", make(r, atomMaker));
  add("DOT-AND-CROSS KIT", "chem-bonding", make(r, bondingMaker));
  add("ENERGY PROFILE KIT", "chem-energy", make(r, energyMaker));
  add("CHROMATOGRAM KIT", "chem-chromatogram", make(r, chromatogramMaker));
  add("STRUCTURE KIT", "chem-structure", make(r, structureMaker));
  add("ESTER KIT", "chem-ester", make(r, (rr) => structureMaker(rr, "ester")));
  add("LATTICE KIT", "chem-lattice", make(r, latticeMaker));
  add("STATES KIT", "chem-states", make(r, statesMaker));
  add("PARTICLES KIT", "chem-particles", make(r, particlesMaker));
  // Scenes: the order of the tubes and the letters change; the server's scene checker gives the answers.
  const metals = shuffle(r, ["magnesium", "zinc", "iron", "copper", "aluminium", "calcium"]).slice(0, 4);
  const mia = { type: "scene", scene: "metals-in-acid", items: metals, labels: { "tube-1": "P", "tube-2": "Q", "tube-3": "R", "tube-4": "S" } };
  examples["chem-metals"] = json(mia);
  parts.push(`METALS IN ACID KIT: ${fence(mia)}`);
  const tubes = shuffle(r, ["A", "B", "C", "D"]);
  const rust = { type: "scene", scene: "rusting", variant: "four-tubes", labels: { "tube-water": tubes[0], "tube-boiled": tubes[1], "tube-dry": tubes[2], "tube-salt": tubes[3] } };
  examples["chem-rusting"] = json(rust);
  parts.push(`RUSTING KIT: ${fence(rust)}`);
  const gas = { type: "scene", scene: "gas-preparation", variant: pick(r, ["chlorine", "hydrogen-chloride", "sulphur-dioxide"]), labels: Object.fromEntries(shuffle(r, ["liquid-reactant", "solid-reactant", "drying-agent"]).map((p, i) => [p, "XYZ"[i]])) };
  parts.push(`GAS PREPARATION KIT: ${fence(gas)}`);
  return { parts, examples };
}

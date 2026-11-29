/**
 * Checks the Physics figures and works out their answers for the marking
 * key, with physicsMath.ts (the same file the school app draws them with):
 *   circuit     every current, p.d., meter reading and the effective resistance;
 *   rays        image position, size and nature (lens formula), angles of
 *               refraction, critical angle, total internal reflection;
 *   instrument  the reading, how it is made up (main scale + vernier,
 *               sleeve + thimble) and the corrected reading for a zero error;
 *   logic       the truth table and the Boolean expression of the output;
 *   wave        wavelength, amplitude, period, frequency and speed (v = fλ), spectrum letters;
 *   magnet      field directions, solenoid poles, transformer voltages, induced poles;
 *   machine     moments (the unknown force), pulley MA/VR/efficiency, hydraulic and manometer pressures.
 */
import type { CircuitSpec, InstrumentSpec, LogicSpec, MachineSpec, MagnetSpec, RaysSpec, WaveSpec } from "./spec.js";
import { SPECTRUM_COLOURS, croNumbers, prismRay, EM_SPECTRUM, EM_USES, hydraulic, leverBalance, logicOrder, logicProblems, manometerExcess, pulleyNumbers, solenoidNorth, transformer, truthTable, waveNumbers, type LogicCore } from "./physicsMath.js";
import { allParts, criticalAngle, fmtPhys, isParallel, lateralShift, lensImage, micrometerParts, refract, solveCircuit, vernierParts, type CircuitCore, type CircuitItem } from "./physicsMath.js";

interface Out { problems: string[]; answers: Record<string, string> }

const A = (v: number) => `${fmtPhys(v)} A`;
const V = (v: number) => `${fmtPhys(v)} V`;
const OHM = (v: number) => (v === Infinity ? "infinite (no current can pass)" : `${fmtPhys(v)} Ω`);

export function checkCircuit(spec: CircuitSpec, out: Out) {
  const core = spec as unknown as CircuitCore;
  const parts = allParts(core);
  // Every id once (parallel blocks too).
  const ids: string[] = [];
  const walk = (list: CircuitItem[]) => list.forEach((it) => { if (it.id) ids.push(it.id); if (isParallel(it)) it.parallel.forEach(walk); });
  walk(core.loop);
  walk(core.bottom ?? []);
  for (const vm of core.voltmeters ?? []) if (vm.id) ids.push(vm.id);
  const dupes = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dupes.length) out.problems.push(`The same id is used twice in the circuit: ${[...new Set(dupes)].join(", ")}.`);
  for (const p of parts) {
    if ((p.part === "cell" || p.part === "battery") && p.volts === undefined) out.problems.push(`The ${p.part}${p.id ? ` ${p.id}` : ""} needs its e.m.f. ("volts") so the currents can be worked out.`);
    if (["resistor", "lamp", "heater"].includes(p.part) && p.ohms === undefined && p.label === undefined)
      out.problems.push(`The ${p.part}${p.id ? ` ${p.id}` : ""} has no resistance ("ohms"); give its value (and "label" to hide it from learners).`);
  }
  const r = solveCircuit(core);
  out.problems.push(...r.problems);
  if (!r.ok) {
    if (r.shortCircuit) out.problems.push("The circuit is a short circuit: there is no resistance between the terminals of the cell.");
    return;
  }
  out.answers["Total e.m.f."] = V(r.emf);
  out.answers["Effective resistance of the circuit"] = OHM(r.external + r.internal);
  out.answers["Current from the supply"] = A(r.current);
  if (r.internal > 0) out.answers["Terminal p.d. of the supply"] = V(r.terminal);
  // Meter readings first, then every named part.
  const meters = parts.filter((p) => p.id && (p.part === "ammeter" || p.part === "galvanometer"));
  for (const m of meters) out.answers[`Reading on ammeter ${m.id}`] = A(r.byId[m.id!].current);
  for (const [name, v] of Object.entries(r.voltmeters)) out.answers[`Reading on voltmeter ${name}`] = V(v);
  for (const [id, x] of Object.entries(r.byId)) {
    if (x.kind === "ammeter" || x.kind === "galvanometer" || x.kind === "cell" || x.kind === "battery") continue;
    if (x.kind === "parallel") { out.answers[`${id} (parallel part)`] = `combined resistance ${OHM(x.ohms)}, p.d. ${V(x.pd)}, current ${A(x.current)}`; continue; }
    if (x.ohms === Infinity) { out.answers[id] = `no current (open), p.d. ${V(x.pd)}`; continue; }
    const power = x.current * x.pd;
    out.answers[id] = `current ${A(x.current)}, p.d. ${V(x.pd)}${x.ohms > 0 ? `, power ${fmtPhys(power)} W` : ""}`;
  }
  if (r.current === 0) out.answers["Note"] = "No current flows (an open switch, a reverse-biased diode or a voltmeter in series breaks the circuit).";
}

export function checkRays(spec: RaysSpec, text: string | undefined, out: Out) {
  const n = spec.index ?? 1.5;
  switch (spec.setup) {
    case "lens": {
      if (!spec.focal) out.problems.push('A lens needs its focal length ("focal", in cm).');
      if (!spec.object) out.problems.push('A lens needs an object ("object": {"distance": …, "height": …}).');
      if (!spec.focal || !spec.object) return;
      const conv = (spec.lens ?? "converging") === "converging";
      const f = spec.focal, u = spec.object.distance, h = spec.object.height ?? f * 0.4;
      const img = lensImage(conv ? f : -f, u, h);
      out.answers["Focal length"] = `${fmtPhys(f)} cm (${conv ? "converging" : "diverging"} lens)`;
      if (!Number.isFinite(img.v)) { out.answers["Image"] = img.nature; break; }
      out.answers["Image distance"] = `${fmtPhys(Math.abs(img.v))} cm from the lens, ${img.real ? "on the other side (real)" : "on the same side as the object (virtual)"}`;
      out.answers["Magnification"] = fmtPhys(img.magnification);
      if (spec.object.height) out.answers["Image height"] = `${fmtPhys(Math.abs(img.height))} cm`;
      out.answers["Nature of the image"] = img.nature;
      if (conv) out.answers["Object position"] = u > 2 * f + 1e-9 ? "beyond 2F" : Math.abs(u - 2 * f) < 1e-9 ? "at 2F" : u > f ? "between F and 2F" : "between F and the lens (magnifying glass)";
      if (Math.abs(img.magnification) >= 8) out.problems.push(`The image is ${fmtPhys(img.magnification)} times the size of the object, too big to draw: move the object further from F.`);
      if (Math.abs(img.v) > 6 * f && img.real) out.problems.push("The image is very far from the lens and will not fit on the drawing: move the object further from F.");
      // Distances stated in the question should match the figure.
      if (text) {
        const said = [...text.matchAll(/focal length (?:of )?\$?(\d+(?:\.\d+)?)\s*\\?,?\s*(?:\\text\{\s*)?cm/gi)].map((m) => Number(m[1]));
        if (said.length && !said.includes(f)) out.problems.push(`The question gives a focal length of ${said[0]} cm but the figure uses ${fmtPhys(f)} cm.`);
      }
      break;
    }
    case "mirror": {
      if (spec.object) {
        out.answers["Image distance"] = `${fmtPhys(spec.object.distance)} cm behind the mirror (image as far behind as the object is in front)`;
        out.answers["Nature of the image"] = "virtual, upright, the same size, laterally inverted";
      } else {
        const i = spec.incidence ?? 40;
        out.answers["Angle of reflection"] = `${fmtPhys(i)}° (angle of incidence = angle of reflection)`;
        out.answers["Angle between the reflected ray and the mirror"] = `${fmtPhys(90 - i)}°`;
      }
      break;
    }
    case "block": {
      const i = spec.incidence ?? 40;
      const r = refract(i, 1, n)!;
      const t = spec.thickness ?? 5, w = spec.width ?? 9;
      out.answers["Angle of refraction r"] = `${fmtPhys(r, 1)}° (sin r = sin ${fmtPhys(i)}° ÷ ${fmtPhys(n)})`;
      out.answers["Angle of emergence"] = `${fmtPhys(i)}° (the emergent ray is parallel to the incident ray)`;
      out.answers["Lateral displacement"] = `${fmtPhys(lateralShift(t, i, r))} cm (block ${fmtPhys(t)} cm thick)`;
      out.answers["Refractive index"] = `${fmtPhys(n)} (n = sin i ÷ sin r)`;
      if (0.32 * w + t * Math.tan((r * Math.PI) / 180) > w) out.problems.push("The ray would leave through the side of the block: make the block wider or the angle smaller.");
      break;
    }
    case "prism": {
      const kind = spec.prism ?? "dispersion";
      if (kind === "turn90" || kind === "turn180") {
        const c = criticalAngle(n);
        out.answers["Angle of incidence at the reflecting face"] = `45°, greater than the critical angle ${fmtPhys(c, 1)}°, so the light is totally internally reflected${kind === "turn180" ? " twice" : ""}`;
        out.answers["Ray turned through"] = kind === "turn90" ? "90° (used in periscopes)" : "180° (used in binoculars and bicycle reflectors)";
        out.answers["Why a prism, not a mirror"] = "all the light is reflected (no loss), the image is brighter and there are no multiple images";
        if (45 < c) out.problems.push(`With refractive index ${n} the critical angle is ${fmtPhys(c, 1)}°, more than 45°: no total internal reflection.`);
        break;
      }
      const i = spec.incidence ?? 40;
      if (spec.light === "monochromatic") {
        const p = prismRay(i, n);
        out.answers["Angle of refraction at the first face"] = `${fmtPhys(p.r1, 1)}°`;
        out.answers["Angle of incidence at the second face"] = `${fmtPhys(p.i2, 1)}° (60° − ${fmtPhys(p.r1, 1)}°)`;
        if (p.e === null) out.answers["At the second face"] = `total internal reflection (${fmtPhys(p.i2, 1)}° is above the critical angle ${fmtPhys(criticalAngle(n), 1)}°)`;
        else { out.answers["Angle of emergence"] = `${fmtPhys(p.e, 1)}°`; out.answers["Angle of deviation"] = `${fmtPhys(p.deviation!, 1)}° (towards the base)`; }
        break;
      }
      out.answers["Dispersion"] = "white light is split into its colours because each colour travels at a different speed in glass (a different refractive index)";
      out.answers["Order of colours"] = `${SPECTRUM_COLOURS.join(", ")} (red deviated least, violet most)`;
      for (const [k, v] of Object.entries(spec.labels ?? {})) if ((SPECTRUM_COLOURS as readonly string[]).includes(k) && letterMark(v)) out.answers[v] = k;
      break;
    }
    case "semicircle": {
      const i = spec.incidence ?? 30;
      const c = criticalAngle(n);
      const e = refract(i, n, 1);
      out.answers["Critical angle"] = `${fmtPhys(c, 1)}° (sin c = 1 ÷ ${fmtPhys(n)})`;
      if (Math.abs(i - c) < 0.05) out.answers["What happens at the flat face"] = "the angle of incidence equals the critical angle: the ray is refracted along the surface (angle of refraction 90°)";
      else if (e === null) out.answers["What happens at the flat face"] = `total internal reflection (${fmtPhys(i)}° is greater than the critical angle); the ray is reflected at ${fmtPhys(i)}° to the normal`;
      else out.answers["What happens at the flat face"] = `refraction into the air at ${fmtPhys(e, 1)}° to the normal (bent away from the normal), with a weak reflected ray`;
      break;
    }
  }
}

/** A "nice" step, as the app picks one when the figure gives none. */
function niceStep(range: number, target: number) {
  const raw = range / target, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
  return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
}

export function checkInstrument(spec: InstrumentSpec, out: Out) {
  const onStep = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-6;
  const corrected = (unit: string) => {
    if (spec.zeroError !== undefined) out.answers["Corrected reading"] = `${fmtPhys((spec.reading ?? 0) - spec.zeroError)} ${unit} (reading − zero error ${fmtPhys(spec.zeroError)} ${unit})`;
  };
  if (spec.kind === "cro") {
    const peak = spec.peak ?? 2, period = spec.period ?? 4;
    if (!spec.yGain) { out.problems.push('A CRO needs its Y-gain ("yGain", in V/div) so the voltage can be read.'); return; }
    const r = croNumbers(peak, spec.timebaseOff || spec.waveform === "dc" ? undefined : period, spec.yGain, spec.timebaseOff ? undefined : spec.timebase);
    if (spec.waveform === "dc") out.answers["Voltage"] = `${fmtPhys(r.peak)} V (${fmtPhys(peak)} div × ${fmtPhys(spec.yGain)} V/div)`;
    else {
      out.answers["Peak voltage"] = `${fmtPhys(r.peak)} V (${fmtPhys(peak)} div × ${fmtPhys(spec.yGain)} V/div)`;
      out.answers["Peak-to-peak voltage"] = `${fmtPhys(r.peakToPeak)} V`;
    }
    if (r.periodMs !== undefined) {
      out.answers["Period"] = `${fmtPhys(r.periodMs, 3)} ms (${fmtPhys(period)} div × ${fmtPhys(spec.timebase!)} ms/div) = ${fmtPhys(r.periodMs / 1000, 4)} s`;
      out.answers["Frequency"] = `${fmtPhys(r.frequency!, 3)} Hz (f = 1/T)`;
    } else if (!spec.timebaseOff && spec.waveform !== "dc") out.problems.push('Give the time-base ("timebase", in ms/div) so the period and frequency can be worked out.');
    if (peak > 4) out.problems.push("The trace is taller than the screen: lower the peak (at most 4 divisions).");
    if (!spec.timebaseOff && spec.waveform !== "dc" && period * 1 > 10) out.problems.push("Less than one whole wave fits on the screen: make the period shorter than 10 divisions.");
    return;
  }
  const v = spec.reading;
  if (v === undefined) { out.problems.push(`The ${spec.kind} needs its "reading".`); return; }
  switch (spec.kind) {
    case "vernier": {
      const p = vernierParts(v);
      if (!onStep(v, 0.01)) out.problems.push(`A vernier calliper reads to 0.01 cm; ${v} cm cannot be shown (use e.g. ${p.reading}).`);
      if (v < 0 || v > 15) out.problems.push("Vernier readings are between 0 and 15 cm.");
      out.answers["Reading"] = `${fmtPhys(p.reading)} cm (main scale ${p.main.toFixed(1)} cm + vernier ${p.division} × 0.01 cm)`;
      out.answers["Precision"] = "0.01 cm";
      corrected("cm");
      break;
    }
    case "micrometer": {
      const p = micrometerParts(v);
      if (!onStep(v, 0.01)) out.problems.push(`A micrometer reads to 0.01 mm; ${v} mm cannot be shown (use e.g. ${p.reading}).`);
      if (v < 0 || v > 25) out.problems.push("Micrometer readings are between 0 and 25 mm.");
      out.answers["Reading"] = `${fmtPhys(p.reading)} mm (sleeve ${p.sleeve.toFixed(1)} mm + thimble ${p.thimble} × 0.01 mm)`;
      out.answers["Precision"] = "0.01 mm";
      corrected("mm");
      break;
    }
    default: {
      const defaults = { meter: [0, 5, "A"], cylinder: [0, 100, "cm³"], thermometer: [-10, 110, "°C"] } as const;
      const [dMin, dMax, dUnit] = defaults[spec.kind];
      const min = spec.min ?? dMin, max = spec.max ?? dMax, unit = spec.unit ?? dUnit;
      if (min >= max) { out.problems.push("The scale's minimum must be below its maximum."); return; }
      if (v < min || v > max) out.problems.push(`The reading ${v} ${unit} is off the scale (${min} to ${max}).`);
      const step = spec.step ?? niceStep(max - min, spec.kind === "meter" ? 5 : spec.kind === "cylinder" ? 5 : 6);
      const minor = spec.minor ?? (spec.kind === "meter" ? Math.max(1, Math.round(step / niceStep(step, 5) || 5)) : 5);
      const small = step / minor;
      // ECZ readings sit on a division, or halfway between two.
      if (!onStep(v - min, small / 2)) out.problems.push(`The reading ${v} ${unit} is not on a division of the scale (each small division is ${fmtPhys(small)} ${unit}); learners could not read it exactly.`);
      out.answers["Reading"] = `${fmtPhys(v)} ${unit}`;
      out.answers["Value of one small division"] = `${fmtPhys(small)} ${unit}`;
      corrected(unit);
    }
  }
}

export function checkLogic(spec: LogicSpec, out: Out) {
  const core = spec as LogicCore;
  const probs = logicProblems(core);
  out.problems.push(...probs);
  if (probs.length) return;
  const order = logicOrder(core)!;
  const outName = spec.output ?? order[order.length - 1].id;
  const rows = truthTable(core)!;
  const names = [...spec.inputs, ...order.map((g) => g.id)];
  for (const c of [...(spec.columns ?? []), ...(spec.hide ?? [])]) if (!names.includes(c)) out.problems.push(`The truth table column "${c}" is not an input or a gate.`);
  // Boolean expression of each gate, built from its inputs.
  const expr: Record<string, string> = {};
  spec.inputs.forEach((x) => { expr[x] = x; });
  for (const g of order) {
    const ins = g.in.map((x) => (expr[x].includes(" ") ? `(${expr[x]})` : expr[x]));
    expr[g.id] = g.gate === "NOT" ? `NOT ${ins[0]}` : ["NAND", "NOR"].includes(g.gate) ? `NOT (${ins.join(g.gate === "NAND" ? " AND " : " OR ")})` : ins.join(` ${g.gate} `);
  }
  out.answers[`Output ${outName}`] = expr[outName];
  const head = spec.inputs.join("");
  out.answers[`Truth table (${head} → ${outName})`] = rows.map((r) => `${r.inputs.join("")}→${r.values[outName]}`).join(", ");
  for (const c of spec.hide ?? []) if (c !== outName && names.includes(c)) out.answers[`Column ${c}`] = rows.map((r) => r.values[c]).join(", ");
  for (const g of order) if (g.id !== outName && !(spec.hide ?? []).includes(g.id)) out.answers[`${g.id} (${g.gate} gate)`] = expr[g.id];
}

const letterMark = (s: string | undefined) => !!s && /^[A-Z]{1,2}\d?$/.test(s.trim());

export function checkWave(spec: WaveSpec, out: Out) {
  if (spec.kind === "ripple") {
    const effect = spec.effect ?? "diffraction";
    const u = spec.unit ?? "cm";
    if (effect === "diffraction") {
      const ratio = spec.gap !== undefined && spec.wavelength ? spec.gap / spec.wavelength : spec.gap ?? 1;
      out.answers["Diffraction"] = `the waves spread out after the gap; ${ratio <= 1.5 ? "the gap is about one wavelength wide, so they spread a lot (almost circular)" : "the gap is several wavelengths wide, so they spread only a little at the edges"}`;
      out.answers["What stays the same"] = "wavelength, frequency and speed do not change";
    } else if (effect === "refraction") {
      out.answers["Refraction"] = "in shallow water the waves slow down, so the wavelength gets shorter and the waves bend towards the normal; the frequency does not change";
      if (spec.wavelength && spec.shallowWavelength) {
        const r = spec.shallowWavelength / spec.wavelength;
        out.answers["Wavelength in shallow water"] = `${fmtPhys(spec.shallowWavelength)} ${u}`;
        if (spec.frequency) out.answers["Speeds"] = `deep ${fmtPhys(spec.frequency * spec.wavelength)} ${u}/s, shallow ${fmtPhys(spec.frequency * spec.shallowWavelength)} ${u}/s (v = fλ)`;
        const a = spec.angle ?? 40, b = (Math.asin(Math.sin((a * Math.PI) / 180) * r) * 180) / Math.PI;
        out.answers["Angle in shallow water"] = `${fmtPhys(b, 1)}° to the normal (sin r = sin ${fmtPhys(a)}° × ${fmtPhys(r, 3)})`;
        if (r >= 1) out.problems.push("Waves in shallow water have a SHORTER wavelength than in deep water.");
      }
    } else {
      const a = spec.angle ?? 40;
      out.answers["Reflection"] = `the reflected waves leave at ${fmtPhys(a)}° to the normal (angle of incidence = angle of reflection); wavelength, frequency and speed unchanged`;
    }
    return;
  }
  if (spec.kind === "spectrum") {
    for (const [band, shown] of Object.entries(spec.labels ?? {})) {
      if (!(EM_SPECTRUM as readonly string[]).includes(band)) { out.problems.push(`"${band}" is not a part of the spectrum; use: ${EM_SPECTRUM.join(", ")}.`); continue; }
      out.answers[shown] = `${band} (a use: ${EM_USES[band]})`;
    }
    out.answers["Order (increasing frequency)"] = EM_SPECTRUM.join(", ");
    out.answers["Common properties"] = "all are transverse waves, travel at 3 × 10⁸ m/s in a vacuum, need no medium, can be reflected and refracted";
    return;
  }
  const unit = spec.unit ?? "cm";
  const marks = spec.marks ?? {};
  if (spec.kind === "longitudinal") {
    if (letterMark(marks.compression)) out.answers[marks.compression!] = "compression (particles close together, higher pressure)";
    if (letterMark(marks.rarefaction)) out.answers[marks.rarefaction!] = "rarefaction (particles spread out, lower pressure)";
    if (letterMark(marks.wavelength)) out.answers[marks.wavelength!] = "one wavelength: from the centre of one compression to the next";
  }
  const timeAxis = spec.axis === "time";
  const w = waveNumbers({ wavelength: timeAxis ? spec.wavelength : spec.wavelength ?? (spec.kind === "transverse" ? 4 : undefined), period: timeAxis ? spec.period ?? 4 : spec.period, frequency: spec.frequency, speed: spec.speed });
  const tu = spec.timeUnit ?? "s";
  if (spec.kind === "transverse") {
    const amp = spec.amplitude ?? 2;
    out.answers["Amplitude"] = `${fmtPhys(amp)} ${unit}`;
    if (letterMark(marks.amplitude)) out.answers[marks.amplitude!] = `amplitude (${fmtPhys(amp)} ${unit})`;
    if (letterMark(marks.wavelength)) out.answers[marks.wavelength!] = timeAxis ? `period (${fmtPhys(w.period!)} ${tu})` : `wavelength (${fmtPhys(w.wavelength!)} ${unit})`;
    if (letterMark(marks.crest)) out.answers[marks.crest!] = "crest";
    if (letterMark(marks.trough)) out.answers[marks.trough!] = "trough";
    if (timeAxis && marks.wavelength && /wavelength/i.test(marks.wavelength)) out.problems.push("On a displacement–time graph the repeat distance is the PERIOD, not the wavelength.");
  }
  if (w.wavelength !== undefined) out.answers["Wavelength"] = `${fmtPhys(w.wavelength)} ${unit}`;
  if (w.period !== undefined) out.answers["Period"] = `${fmtPhys(w.period, 3)} ${tu}`;
  if (w.frequency !== undefined) out.answers["Frequency"] = `${fmtPhys(w.frequency, 3)} Hz (f = 1/T)`;
  if (w.speed !== undefined) out.answers["Speed"] = `${fmtPhys(w.speed, 3)} ${unit}/${tu} (v = fλ)`;
  if (spec.speed !== undefined && spec.frequency !== undefined && spec.wavelength !== undefined && Math.abs(spec.speed - spec.frequency * spec.wavelength) > 1e-6 * spec.speed)
    out.problems.push(`The numbers disagree: f × λ = ${fmtPhys(spec.frequency * spec.wavelength)}, but the speed given is ${spec.speed}.`);
}

export function checkMagnet(spec: MagnetSpec, out: Out) {
  const L = spec.labels ?? {};
  switch (spec.setup) {
    case "bar":
      out.answers["Field direction"] = "out of the N pole and into the S pole outside the magnet; strongest at the poles (lines closest)";
      break;
    case "two-bars": {
      const f = spec.facing ?? "N-S";
      if (f === "N-S" || f === "S-N") out.answers["Facing poles"] = "unlike poles: they attract; the lines run straight across the gap from N to S";
      else { out.answers["Facing poles"] = "like poles: they repel; the lines turn away from each other"; out.answers[L.neutral ?? "X"] = "neutral point (no resultant magnetic field)"; }
      break;
    }
    case "wire": {
      const outward = !spec.current || spec.current === "out" || spec.current === "up";
      out.answers["Field direction"] = `${outward ? "anticlockwise" : "clockwise"} circles round the wire (right-hand grip rule), weaker further from the wire`;
      break;
    }
    case "solenoid": {
      const nSide = solenoidNorth(spec.current === "down" ? "down" : "up");
      const left = nSide === "left" ? "north pole" : "south pole", right = nSide === "left" ? "south pole" : "north pole";
      out.answers["Poles"] = `left end: ${left}, right end: ${right} (right-hand grip rule)`;
      if (letterMark(L.left)) out.answers[L.left] = left;
      if (letterMark(L.right)) out.answers[L.right] = right;
      out.answers["Field inside"] = "strong and uniform, from the S end to the N end; increased by more turns, more current or a soft-iron core";
      break;
    }
    case "transformer": {
      if (!spec.primaryTurns || !spec.secondaryTurns) { out.problems.push('A transformer needs "primaryTurns" and "secondaryTurns".'); break; }
      const t = transformer(spec.primaryTurns, spec.secondaryTurns, spec.primaryVolts, spec.secondaryCurrent);
      out.answers["Type"] = `${t.kind} transformer (turns ratio Ns/Np = ${fmtPhys(t.ratio, 3)})`;
      if (t.vs !== undefined) out.answers["Output (secondary) voltage"] = `${fmtPhys(t.vs)} V (Vs/Vp = Ns/Np)`;
      if (t.ip !== undefined) out.answers["Primary current"] = `${fmtPhys(t.ip, 3)} A (Vp·Ip = Vs·Is, 100% efficient)`;
      out.answers["Why a.c."] = "only a changing current makes a changing magnetic field in the core, which induces a voltage in the secondary coil";
      break;
    }
    case "motor": {
      const away = spec.current !== "out";
      out.answers["Forces on the coil"] = `side AB is pushed ${away ? "down" : "up"} and side CD ${away ? "up" : "down"} (Fleming's left-hand rule), so the coil turns ${away ? "anticlockwise" : "clockwise"} seen from the commutator end`;
      out.answers["Split-ring commutator"] = "reverses the current in the coil every half turn, so the coil keeps turning the same way";
      out.answers["To make it turn faster"] = "more current, more turns on the coil, a stronger magnet (or a soft-iron core in the coil)";
      out.answers["Energy change"] = "electrical energy to kinetic energy";
      break;
    }
    case "generator": {
      const ac = spec.output !== "dc";
      out.answers["Why there is an e.m.f."] = "the turning coil cuts the magnetic field lines (electromagnetic induction)";
      out.answers["Output"] = ac ? "alternating current: the slip rings keep each end of the coil joined to the same brush, so the current reverses every half turn (a sine-wave graph)" : "direct current: the split ring reverses the connections every half turn, so the current always flows the same way (it rises and falls, never reverses)";
      out.answers["Largest e.m.f."] = "when the plane of the coil is parallel to the field (the sides cut the field lines fastest); zero when it is at right angles to the field";
      out.answers["To increase the e.m.f."] = "turn the coil faster, use more turns, a stronger magnet or a soft-iron core";
      out.answers["Energy change"] = "kinetic energy to electrical energy";
      break;
    }
    case "induction": {
      const facing = spec.facing === "S-N" || spec.facing === "S-S" ? "S" : "N";
      const inward = spec.motion !== "out";
      const induced = inward ? facing : facing === "N" ? "S" : "N";
      const pole = induced === "N" ? "north pole" : "south pole";
      out.answers["Induced pole at the end of the coil nearer the magnet"] = `${pole} (Lenz's law: it ${inward ? "repels the approaching magnet" : "attracts the leaving magnet"})`;
      if (letterMark(L.coilEnd)) out.answers[L.coilEnd] = pole;
      out.answers["Galvanometer"] = "deflects while the magnet moves; the other way when the motion is reversed; no deflection when it stops; a bigger deflection for faster motion, a stronger magnet or more turns";
      break;
    }
  }
}

export function checkMachine(spec: MachineSpec, out: Out) {
  switch (spec.setup) {
    case "lever": {
      const len = spec.length ?? 100, pivot = spec.pivot ?? len / 2, unit = spec.unit ?? "cm";
      const forces = spec.forces ?? [];
      if (!forces.length) { out.problems.push("A lever needs forces."); break; }
      if (pivot > len || forces.some((f) => f.at > len) || (spec.beamWeight && spec.beamWeight.at > len)) out.problems.push(`A force or the pivot is beyond the end of the ${len} ${unit} beam.`);
      const r = leverBalance(pivot, forces, spec.beamWeight);
      if (r.unknown > 1) out.problems.push("More than one force has no size: give all but one (the one the learner works out).");
      const mu = `N ${unit}`;
      if (r.unknown === 1) {
        const f = forces.find((x) => x.size === undefined);
        if (r.solved === undefined || r.solved <= 0) out.problems.push(`The beam cannot balance with ${f?.label ?? "the unknown force"} where it is: move it to the other side of the pivot.`);
        else out.answers[f?.label ?? "Unknown force"] = `${fmtPhys(r.solved)} N (sum of clockwise moments = sum of anticlockwise moments about the pivot)`;
      }
      out.answers["Clockwise moments"] = `${fmtPhys(r.clockwise)} ${mu}`;
      out.answers["Anticlockwise moments"] = `${fmtPhys(r.anticlockwise)} ${mu}`;
      if (r.unknown === 0 && !r.balanced) out.answers["Balanced?"] = `no: the beam turns ${r.clockwise > r.anticlockwise ? "clockwise" : "anticlockwise"} (resultant moment ${fmtPhys(Math.abs(r.clockwise - r.anticlockwise))} ${mu})`;
      if (r.reaction !== undefined && r.reaction > 0) out.answers["Upward force at the pivot"] = `${fmtPhys(r.reaction)} N`;
      break;
    }
    case "pulley": {
      const k = spec.strands ?? 2;
      const p = pulleyNumbers(k, spec.load, spec.effort);
      out.answers["Velocity ratio"] = `${k} (rope sections supporting the load)`;
      if (p.ma !== undefined) out.answers["Mechanical advantage"] = `${fmtPhys(p.ma)} (load ÷ effort)`;
      if (p.efficiency !== undefined) {
        out.answers["Efficiency"] = `${fmtPhys(p.efficiency, 1)}% (MA ÷ VR × 100)`;
        if (p.efficiency > 100) out.problems.push(`The efficiency comes out at ${fmtPhys(p.efficiency, 1)}%, above 100%: make the effort larger.`);
      }
      if (spec.load !== undefined) out.answers["Effort if 100% efficient"] = `${fmtPhys(spec.load / k)} N`;
      out.answers["Distance moved by the effort"] = `${k} times the distance the load rises`;
      break;
    }
    case "hydraulic": {
      if (!spec.smallArea || !spec.largeArea) { out.problems.push('A hydraulic press needs "smallArea" and "largeArea".'); break; }
      if (spec.smallArea >= spec.largeArea) out.problems.push("The small piston should have the smaller area.");
      const h = hydraulic(spec.smallArea, spec.largeArea, spec.effort, spec.load);
      const au = spec.areaUnit ?? "cm²";
      const pu = au === "m²" ? "Pa (N/m²)" : `N/${au}`;
      if (h.pressure === undefined) { out.problems.push('Give "effort" or "load" so the pressure can be worked out.'); break; }
      out.answers["Pressure in the liquid"] = `${fmtPhys(h.pressure, 3)} ${pu} (P = F ÷ A, the same everywhere in the liquid)`;
      if (spec.load === undefined) out.answers["Force on the large piston"] = `${fmtPhys(h.load!)} N`;
      if (spec.effort === undefined) out.answers["Force on the small piston"] = `${fmtPhys(h.effort!)} N`;
      if (spec.effort !== undefined && spec.load !== undefined && Math.abs(spec.load / spec.largeArea - spec.effort / spec.smallArea) > 1e-6 * h.pressure)
        out.problems.push(`The forces disagree: ${spec.effort} N on ${spec.smallArea} ${au} gives ${fmtPhys(h.pressure, 3)} ${pu}, so the large piston gets ${fmtPhys(h.pressure * spec.largeArea)} N, not ${spec.load} N.`);
      break;
    }
    case "manometer": {
      const h = spec.height ?? 10;
      const liquid = (spec.liquid ?? "water").toLowerCase();
      const rho = spec.density ?? (liquid.includes("mercury") ? 13600 : liquid.includes("oil") ? 800 : 1000);
      const excess = manometerExcess(h / 100, rho);
      const above = spec.gasHigher !== false;
      out.answers["Pressure difference"] = `${fmtPhys(excess)} Pa (p = hρg = ${fmtPhys(h / 100, 3)} m × ${rho} kg/m³ × 10 N/kg)`;
      out.answers["Gas pressure"] = `atmospheric pressure ${above ? "+" : "−"} ${fmtPhys(excess)} Pa (e.g. ${fmtPhys(100000 + (above ? 1 : -1) * excess)} Pa with 100 000 Pa air pressure); ${h} cm of ${liquid} ${above ? "above" : "below"} atmospheric`;
      break;
    }
  }
}

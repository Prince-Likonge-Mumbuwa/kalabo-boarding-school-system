/**
 * Checks the Chemistry figures and works out their answers for the marking
 * key, with chemMath.ts (the same file the school app draws them with):
 *   periodic        each letter's element, group, period, configuration,
 *                   metal or non-metal, its ion, and the compound two letters form;
 *   atom            protons, neutrons, electrons, configuration, group and period;
 *   bonding         ionic or covalent, the ions and charges, shared and lone pairs;
 *   energy-profile  ΔH, exothermic or endothermic, activation energies, the catalyst;
 *   chromatogram    pure or mixture, which samples each mixture contains, Rf values;
 *   particles       what each box shows;
 *   structure       each compound's IUPAC name, formula, Mr and homologous series,
 *                   isomers, the ester an acid and an alcohol make, a polymer's monomer;
 *   lattice         what each part of a giant structure is, and its properties;
 *   states          the change of state on each arrow, endothermic or exothermic.
 */
import type { AtomSpec, BondingSpec, ChromatogramSpec, EnergyProfileSpec, LatticeSpec, ParticlesSpec, PeriodicSpec, StatesSpec, StructureSpec } from "./spec.js";
import { GROUP_NAMES, acidReaction, compoundOf, parseFormula, configuration, element, fmtChem, groupName, ionCharge, ionText, isMetal, position, profileNumbers, rf, structureOf, subscripts } from "./chemMath.js";
import { BLOCK_POLYMERS, FUNCTIONAL_GROUP, SERIES_FORMULA, additionPolymer, isUnsaturated, molecularFormula, nameOf, parseSmiles, polymerName, relativeMass, seriesOf, valenceProblems, type OMol } from "./organicMath.js";

interface Out { problems: string[]; answers: Record<string, string> }

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line about an element: name and symbol, group, period, configuration, metal, ion. */
function describe(z: number): string {
  const e = element(z)!, p = position(z), g = groupName(z), q = ionCharge(z);
  const group = z === 1 ? "placed above Group I but not an alkali metal" : g ? `Group ${g}${GROUP_NAMES[g] ? ` (${GROUP_NAMES[g]})` : ""}` : "a transition metal";
  return `${cap(e.name)} (${e.symbol}): ${group}, Period ${p?.period}, electronic configuration ${configuration(z)}, ${isMetal(z) ? "metal" : "non-metal"}${q !== null && g !== "IV" ? `, forms the ${ionText(e.symbol, q)} ion` : ""}`;
}

export function checkPeriodic(spec: PeriodicSpec, out: Out) {
  const letters = spec.letters ?? {};
  const seen = new Map<number, string>();
  for (const [letter, s] of Object.entries(letters)) {
    const e = element(s);
    if (!e) { out.problems.push(`"${s}" (letter ${letter}) is not an element the app knows.`); continue; }
    if (seen.has(e.z)) out.problems.push(`Letters ${seen.get(e.z)} and ${letter} both stand for ${e.name}.`);
    seen.set(e.z, letter);
    if (letter === e.symbol) out.problems.push(`Letter ${letter} is ${e.name}'s real symbol; ECZ grids use letters that are NOT the real symbols.`);
    out.answers[letter] = describe(e.z);
  }
  for (const [a, b] of spec.pairs ?? []) {
    const ea = element(letters[a] ?? ""), eb = element(letters[b] ?? "");
    if (!ea || !eb) { out.problems.push(`Pair ${a}–${b}: both letters must be in "letters".`); continue; }
    const c = compoundOf(ea.z, eb.z);
    if (!c) { out.answers[`Compound of ${a} and ${b}`] = `${cap(ea.name)} and ${eb.name} do not form a simple compound the key can give.`; continue; }
    // Written with the letters, as the question asks ("formula of the compound formed between A and D").
    const counts = parseFormula(c.formula)!;
    const aFirst = new RegExp(`^${ea.symbol}(?![a-z])`).test(c.formula);
    const [l1, z1, l2, z2] = aFirst ? [a, ea, b, eb] : [b, eb, a, ea];
    const withLetters = `${l1}${counts[z1.symbol] > 1 ? counts[z1.symbol] : ""}${l2}${counts[z2.symbol] > 1 ? counts[z2.symbol] : ""}`;
    out.answers[`Compound of ${a} and ${b}`] = `${subscripts(withLetters)} (${subscripts(c.formula)}), ${c.bonding} bonding`;
  }
}

export function checkAtom(spec: AtomSpec, out: Out) {
  for (const a of spec.atoms) {
    const e = element(a.element);
    if (!e) { out.problems.push(`"${a.element}" is not an element the app knows.`); continue; }
    const name = a.label ?? cap(e.name);
    const electrons = e.z - (a.charge ?? 0);
    const parts = [`${cap(e.name)} (${e.symbol})`, `${e.z} protons`, a.mass ? `${a.mass - e.z} neutrons` : "", `${electrons} electrons`];
    if (a.mass && a.mass < e.z) out.problems.push(`${name}: the mass number ${a.mass} is smaller than the proton number ${e.z}.`);
    const conf = a.charge ? `${configuration(e.z)} in the atom` : configuration(e.z);
    out.answers[name] = `${parts.filter(Boolean).join(", ")}; electronic configuration ${conf}; Group ${groupName(e.z) || "(transition metal)"}, Period ${position(e.z)?.period}`;
    const q = ionCharge(e.z);
    if (a.charge && q !== a.charge) out.problems.push(`${name}: ${e.name} forms the ${q !== null ? ionText(e.symbol, q) : "no simple"} ion, not a ${a.charge > 0 ? "+" : ""}${a.charge} ion.`);
  }
  if (spec.atoms.length === 2) {
    const [x, y] = spec.atoms.map((a) => element(a.element));
    if (x && y) {
      const c = compoundOf(x.z, y.z);
      if (c) out.answers[`Compound of ${spec.atoms[0].label ?? x.symbol} and ${spec.atoms[1].label ?? y.symbol}`] = `${subscripts(c.formula)}, ${c.bonding} bonding`;
    }
  }
}

export function checkBonding(spec: BondingSpec, out: Out) {
  const st = structureOf(spec.compound);
  if (st.kind === "error") { out.problems.push(`${st.reason} Use a compound the dot-and-cross drawer can draw (MgO, NaCl, CaCl₂, Na₂O, H₂O, NH₃, CH₄, CO₂, HCl, Cl₂, N₂, O₂, C₂H₄ …).`); return; }
  const f = subscripts(spec.compound);
  if (st.kind === "ionic") {
    const [m, x] = st.solid.ions;
    out.answers["Bonding"] = `ionic: each ${element(m.z)!.name} atom gives ${m.charge} electron${m.charge > 1 ? "s" : ""} to ${x.count > 1 ? `${x.count} ${element(x.z)!.name} atoms` : `the ${element(x.z)!.name} atom`}`;
    out.answers["Ions"] = `${m.count > 1 ? `${m.count} ` : ""}${ionText(m.symbol, m.charge)} and ${x.count > 1 ? `${x.count} ` : ""}${ionText(x.symbol, x.charge)}, both with full outer shells (noble-gas configuration)`;
    out.answers["Marking points"] = `correct electrons on each ion [1]; charges shown [1]; ${f} formula / ratio of ions [1]`;
    out.answers["Properties"] = "high melting and boiling points; conducts electricity when molten or dissolved, not when solid; usually soluble in water";
  } else {
    const { atoms, bonds, lone } = st.molecule;
    const pairs = bonds.reduce((a, b) => a + b.order, 0);
    const kinds = bonds.map((b) => `${atoms[b.a]}${["", "–", "=", "≡"][b.order]}${atoms[b.b]}`);
    out.answers["Bonding"] = `covalent: ${pairs} shared pair${pairs > 1 ? "s" : ""} of electrons (${[...new Set(kinds)].join(", ")})`;
    const lp = atoms.map((s, i) => (lone[i] ? `${lone[i] / 2} on each ${s}` : "")).filter(Boolean);
    out.answers["Lone pairs"] = lp.length ? [...new Set(lp)].join("; ") : "none";
    out.answers["Marking points"] = `shared pairs correct [1]; the other outer electrons correct, every atom with a full outer shell [1]`;
    out.answers["Properties"] = "simple molecular: low melting and boiling points; does not conduct electricity";
  }
}

export function checkEnergyProfile(spec: EnergyProfileSpec, text: string | undefined, out: Out) {
  const unit = spec.unit ?? "kJ/mol";
  let p;
  if (spec.levels) p = profileNumbers(spec.levels);
  else if (spec.dH !== undefined) {
    const ea = spec.ea ?? Math.abs(spec.dH) * 1.6;
    p = { dH: spec.dH, ea, eaReverse: ea - spec.dH, eaCatalysed: spec.catalysed ? spec.eaCatalysed ?? ea * 0.55 : undefined, exothermic: spec.dH < 0 };
  } else { out.problems.push('Give "dH" (and "ea"), or the energy "levels".'); return; }
  const L: Record<string, string> = spec.labels ?? {};
  const dHtext = `${p.dH > 0 ? "+" : ""}${fmtChem(p.dH)} ${unit}`;
  out.answers[L.dH ? `${L.dH} (enthalpy change, ΔH)` : "Enthalpy change, ΔH"] = `${dHtext} (products − reactants)`;
  out.answers["Type of reaction"] = p.exothermic ? "exothermic: the products have less energy than the reactants; heat is given out (ΔH negative)" : "endothermic: the products have more energy than the reactants; heat is taken in (ΔH positive)";
  if (spec.style !== "level") {
    out.answers[L.ea ? `${L.ea} (activation energy)` : "Activation energy"] = `${fmtChem(p.ea)} ${unit} (the minimum energy the particles need to react)`;
    if (p.eaCatalysed !== undefined) out.answers[L.eaCatalysed ? `${L.eaCatalysed} (with a catalyst)` : "Activation energy with a catalyst"] = `${fmtChem(p.eaCatalysed)} ${unit}: the catalyst gives another route with a lower activation energy; ΔH is unchanged`;
  }
  if (p.ea <= Math.max(0, p.dH)) out.problems.push("The activation energy must be bigger than ΔH (the peak must be above both levels).");
  if (text) {
    const m = /ΔH\s*=\s*([+−-]?\s*\d+(?:\.\d+)?)/.exec(text.replace(/\\Delta\s*H/g, "ΔH"));
    if (m) { const said = Number(m[1].replace(/[−\s]/g, (c) => (c === "−" ? "-" : ""))); if (Math.abs(said - p.dH) > 0.5) out.problems.push(`The question says ΔH = ${m[1].trim()} but the figure shows ${dHtext}.`); }
  }
}

export function checkChromatogram(spec: ChromatogramSpec, out: Out) {
  const front = spec.front ?? 10;
  const tol = Math.max(0.15, front * 0.02);
  const singles = spec.samples.filter((s) => s.spots.length === 1 && s.spots[0] > 0);
  for (const s of spec.samples) {
    if (s.spots.some((d) => d > front)) out.problems.push(`Sample ${s.name} has a spot above the solvent front.`);
    const moved = s.spots.filter((d) => d > 0);
    const desc: string[] = [];
    desc.push(s.spots.length === 1 ? (moved.length ? "pure (one spot)" : "insoluble in the solvent (stays on the baseline)") : `a mixture of ${s.spots.length} substances (${s.spots.length} spots)`);
    if (s.spots.some((d) => d === 0) && s.spots.length > 1) desc.push("one substance is insoluble (stays on the baseline)");
    if (s.spots.length > 1) {
      const has = singles.filter((t) => t !== s && moved.some((d) => Math.abs(d - t.spots[0]) <= tol)).map((t) => t.name);
      if (has.length) desc.push(`contains ${has.join(" and ")} (spots at the same heights)`);
    }
    desc.push(`Rf ${moved.map((d) => fmtChem(rf(d, front))).join(", ") || "0"}`);
    out.answers[`Sample ${s.name}`] = desc.join("; ");
  }
  // Single-spot samples that are not in any mixture.
  const mixtures = spec.samples.filter((s) => s.spots.length > 1);
  if (mixtures.length && singles.length) {
    for (const m of mixtures) {
      const absent = singles.filter((t) => t !== m && !m.spots.some((d) => Math.abs(d - t.spots[0]) <= tol)).map((t) => t.name);
      if (absent.length) out.answers[`NOT present in ${m.name}`] = absent.join(", ");
    }
  }
  out.answers["Rf"] = `distance moved by the spot ÷ distance moved by the solvent (${fmtChem(front)} cm)`;
}

const PARTICLE_ANSWERS: Record<string, string> = {
  solid: "a solid: particles close together in a regular arrangement, vibrating about fixed positions",
  liquid: "a liquid: particles close together but irregular, moving past each other",
  gas: "a gas: particles far apart, moving fast and randomly",
  "element-atoms": "an element made of single atoms (e.g. a noble gas)",
  "element-molecules": "an element made of molecules (e.g. O₂, Cl₂)",
  compound: "a compound: molecules of two different atoms joined chemically",
  "mixture-elements": "a mixture of two elements",
  mixture: "a mixture of an element and a compound",
  alloy: "an alloy: atoms of a different size spread among the metal atoms (layers cannot slide easily)",
  metal: "a pure metal: identical atoms in regular layers that can slide",
};
export function checkParticles(spec: ParticlesSpec, out: Out) {
  spec.boxes.forEach((b, i) => { out.answers[b.label ?? `Box ${i + 1}`] = PARTICLE_ANSWERS[b.kind]; });
}

/** What each part of a gas preparation is, for that gas (ECZ asks "Name reactants A and B", "State the purpose of …"). */
const GAS_PARTS: Record<string, Record<string, string>> = {
  chlorine: { "liquid-reactant": "concentrated hydrochloric acid", "solid-reactant": "manganese(IV) oxide (or potassium manganate(VII))", "wash-bottle": "water (removes hydrogen chloride gas)", "drying-agent": "concentrated sulphuric acid (dries the chlorine)", gas: "chlorine, collected by downward delivery (denser than air)" },
  "hydrogen-chloride": { "liquid-reactant": "concentrated sulphuric acid", "solid-reactant": "sodium chloride", "drying-agent": "concentrated sulphuric acid (dries the gas)", gas: "hydrogen chloride, collected by downward delivery (denser than air)" },
  "sulphur-dioxide": { "liquid-reactant": "dilute hydrochloric acid", "solid-reactant": "sodium sulphite", "drying-agent": "concentrated sulphuric acid (dries the gas)", gas: "sulphur dioxide, collected by downward delivery (denser than air)" },
  "carbon-dioxide": { "solid-reactant": "marble chips (calcium carbonate) with dilute hydrochloric acid", "thistle-funnel": "thistle funnel (adds the dilute hydrochloric acid)", gas: "carbon dioxide, collected by downward delivery (denser than air) or over water" },
  hydrogen: { "solid-reactant": "zinc granules with dilute hydrochloric (or sulphuric) acid", "thistle-funnel": "thistle funnel (adds the dilute acid)", gas: "hydrogen, collected over water (insoluble; lighter than air)" },
  oxygen: { "liquid-reactant": "hydrogen peroxide solution", "solid-reactant": "manganese(IV) oxide (catalyst)", gas: "oxygen, collected over water (only slightly soluble)" },
  ammonia: { "solid-reactant": "ammonium chloride and calcium hydroxide, heated", "drying-agent": "calcium oxide (concentrated sulphuric acid would react with ammonia)", gas: "ammonia, collected by upward delivery (less dense than air; very soluble, so not over water)" },
};

/** A fuller meaning of a scene's part for Chemistry scenes, or undefined (the catalog's words are used). */
export function chemistryPartDetail(scene: string, variant: string | undefined, part: string, items: string[] = []): string | undefined {
  if (scene === "gas-preparation") return GAS_PARTS[variant ?? "chlorine"]?.[part];
  const tube = /^tube-(\d)$/.exec(part);
  if (tube) {
    const item = items[Number(tube[1]) - 1];
    if (scene === "metals-in-acid") { const r = acidReaction(item ?? ["magnesium", "zinc", "iron", "copper"][Number(tube[1]) - 1] ?? ""); return r?.words; }
    if (scene === "gas-test-tubes") return item ?? ["potassium iodide solution", "acidified potassium manganate(VII)"][Number(tube[1]) - 1];
    if (scene === "water-baths" && item) return `the test tube in ${item}`;
  }
  return undefined;
}

/** Extra answers for scenes that take items (metals in order of reactivity …). */
export function chemistrySceneAnswers(scene: string, items: string[], labels: Record<string, string>, out: Out) {
  if (scene === "metals-in-acid") {
    const metals = (items.length ? items : ["magnesium", "zinc", "iron", "copper"]).map((m, k) => ({ m, k, r: acidReaction(m) }));
    for (const x of metals) if (!x.r) out.problems.push(`"${x.m}" is not a metal in the reactivity series the app knows.`);
    const known = metals.filter((x) => x.r).sort((a, b) => a.r!.rank - b.r!.rank);
    const tag = (x: (typeof known)[number]) => labels[`tube-${x.k + 1}`] ?? x.m;
    if (known.length > 1) out.answers["Order of reactivity (most reactive first)"] = known.map(tag).join(", ");
    const none = known.filter((x) => x.r!.rate === 0);
    if (none.length) out.answers["No hydrogen given off"] = `${none.map(tag).join(", ")} (below hydrogen in the reactivity series)`;
    if (known.some((x) => x.r!.rate >= 5)) out.problems.push("Potassium and sodium are never added to acid in a school laboratory; use metals from calcium downwards.");
  }
  if (scene === "apparatus-set") for (const it of items) if (!APPARATUS_NAMES.has(it)) out.problems.push(`"${it}" is not apparatus the app draws.`);
}
const APPARATUS_NAMES = new Set(["beaker", "conical-flask", "round-bottomed-flask", "flat-bottomed-flask", "measuring-cylinder", "pipette", "burette", "volumetric-flask", "separating-funnel", "filter-funnel", "thistle-funnel", "dropping-funnel", "evaporating-basin", "crucible", "test-tube", "boiling-tube", "gas-jar", "gas-syringe", "bunsen-burner", "tripod", "thermometer", "watch-glass", "condenser"]);

// ───────────────────────────── Displayed formulae and polymers ─────────────────────────────

const SERIES_FACTS: Record<string, string> = {
  alkane: "saturated; burns; reacts with chlorine in sunlight (substitution); does not decolourise bromine water",
  alkene: "unsaturated: decolourises bromine water (addition); can be polymerised (addition polymerisation)",
  alkyne: "unsaturated: decolourises bromine water",
  alcohol: "reacts with sodium giving hydrogen; burns; oxidised to a carboxylic acid; with a carboxylic acid forms an ester",
  "carboxylic acid": "weak acid: turns blue litmus red, gives CO₂ with carbonates, H₂ with reactive metals (e.g. sodium, magnesium); with an alcohol forms an ester",
  ester: "sweet, fruity smell; made from a carboxylic acid and an alcohol (concentrated sulphuric acid catalyst)",
  halogenoalkane: "contains a halogen atom in place of hydrogen",
  "carboxylate salt": "the salt of a carboxylic acid",
};

/** "ethyl ethanoate" -> ["ethanoic acid", "ethanol"]. */
const esterParts = (name: string) => { const m = /^(\w+)yl (\w+)anoate$/.exec(name); return m ? [`${m[2]}anoic acid`, `${m[1]}anol`] : null; };

function describeMolecule(m: OMol): { text: string; name?: string; formula: string } {
  const name = nameOf(m), series = seriesOf(m), formula = molecularFormula(m), mr = relativeMass(m);
  const bits = [`${name ? `${name}, ` : ""}${formula}${mr ? ` (Mr ${fmtChem(mr, 1)})` : ""}`];
  if (series !== "other") bits.push(`${/^[aeiou]/.test(series) ? "an" : "a"} ${series}${FUNCTIONAL_GROUP[series] ? ` (functional group: ${FUNCTIONAL_GROUP[series]})` : ""}${SERIES_FORMULA[series] ? `; general formula ${SERIES_FORMULA[series]}` : ""}`);
  if (SERIES_FACTS[series]) bits.push(SERIES_FACTS[series]);
  else if (isUnsaturated(m)) bits.push("unsaturated: decolourises bromine water");
  if (series === "ester" && name) { const p = esterParts(name); if (p) bits.push(`made from ${p[0]} and ${p[1]}`); }
  return { text: bits.join("; "), name, formula: molecularFormula(m, true) };
}

export function checkStructure(spec: StructureSpec, out: Out) {
  const done: { tag: string; name?: string; formula: string; series: string; then?: string }[] = [];
  (spec.molecules ?? []).forEach((mol, k) => {
    const tag = mol.label ?? mol.name ?? `Structure ${k + 1}`;
    if (!mol.smiles) return; // reported where the name was looked up
    const r = parseSmiles(mol.smiles);
    if (!r.mol) { out.problems.push(`${tag}: ${r.error}`); return; }
    const bad = valenceProblems(r.mol);
    if (bad.length) { out.problems.push(...bad.map((p) => `${tag}: ${p}`)); return; }
    const d = describeMolecule(r.mol);
    out.answers[tag] = d.text;
    if (mol.name && d.name && mol.name.toLowerCase() !== d.name && !/[A-Z]/.test(mol.name)) out.answers[`${tag} (named in the figure "${mol.name}")`] = `IUPAC name: ${d.name}`;
    done.push({ tag, name: d.name, formula: d.formula, series: seriesOf(r.mol), then: mol.then });
  });
  // Isomers, the same compound twice, members of one series.
  for (let i = 0; i < done.length; i++) for (let j = i + 1; j < done.length; j++) {
    const a = done[i], b = done[j];
    if (a.formula !== b.formula) continue;
    if (a.name && b.name && a.name === b.name) out.answers[`${a.tag} and ${b.tag}`] = `the same compound (${a.name}) drawn differently, NOT isomers`;
    else out.answers[`${a.tag} and ${b.tag}`] = `isomers: the same molecular formula (${subscripts(a.formula)}) but different structures`;
  }
  const bySeries = new Map<string, string[]>();
  for (const d of done) if (d.series !== "other") bySeries.set(d.series, [...(bySeries.get(d.series) ?? []), d.tag]);
  for (const [series, tags] of bySeries) if (tags.length > 1 && tags.length < done.length + 1) out.answers[`Same homologous series (${series})`] = tags.join(", ");
  // An acid and an alcohol drawn as reacting: the ester must be the right one.
  const plus = done.findIndex((d) => d.then === "+"), arrow = done.findIndex((d) => d.then === "→");
  if (plus >= 0 && arrow === plus + 1 && done[arrow + 1]) {
    const pair = [done[plus], done[arrow]];
    const acid = pair.find((d) => d.series === "carboxylic acid"), alcohol = pair.find((d) => d.series === "alcohol");
    if (acid?.name && alcohol?.name && /^\w+(anol|an-1-ol)$/.test(alcohol.name)) {
      const want = `${alcohol.name.replace(/an-1-ol$|anol$/, "")}yl ${acid.name.replace(/anoic acid$/, "")}anoate`;
      const got = done[arrow + 1];
      out.answers["Ester formed"] = `${want} (and water); condition: warm with a few drops of concentrated sulphuric acid (catalyst)`;
      if (got.name && got.name !== want) out.problems.push(`${acid.name} and ${alcohol.name} make ${want}, but the product drawn is ${got.name}.`);
    }
  }
  if (spec.polymer) {
    const r = parseSmiles(spec.polymer.monomer);
    if (!r.mol) out.problems.push(`Monomer: ${r.error}`);
    else {
      const p = additionPolymer(r.mol, 1);
      if (!p.mol) out.problems.push(p.error!);
      else {
        const mname = nameOf(r.mol);
        const tag = spec.polymer.label ?? "Polymer";
        out.answers[tag] = `${mname ? polymerName(mname) : "an addition polymer"}: made by addition polymerisation of ${mname ?? "the monomer"} (${molecularFormula(r.mol)}); the C=C double bond opens and the monomers join; no other product`;
        out.answers[`${spec.polymer.monomerLabel ?? "Monomer"}`] = `${mname ?? "the monomer"}${mname ? `, ${molecularFormula(r.mol)}` : ""}: unsaturated (C=C), decolourises bromine water`;
        out.answers["Repeat unit"] = `${molecularFormula(r.mol)} (same atoms as the monomer, with single C–C bonds)`;
      }
    }
  }
  for (const b of spec.blocks ?? []) {
    const info = BLOCK_POLYMERS[b.polymer];
    if (!info) continue;
    const tag = b.label ?? (b.show === "monomers" ? `Monomers of ${b.polymer}` : b.polymer[0].toUpperCase() + b.polymer.slice(1));
    out.answers[tag] = `${info.name}: ${info.kind}; ${info.linkage}; monomers: ${info.monomers.join(" and ")}${info.byProduct ? `; ${info.byProduct} is given off as each link forms (condensation)` : ""}; ${info.examples}`;
  }
}

// ───────────────────────────── Giant structures ─────────────────────────────

const ANION_NAMES: Record<string, string> = { O: "oxide", Cl: "chloride", F: "fluoride", Br: "bromide", I: "iodide", S: "sulphide", N: "nitride", H: "hydride" };

export function checkLattice(spec: LatticeSpec, out: Out) {
  const L: Record<string, string> = spec.labels ?? {};
  const PARTS: Record<string, string[]> = { ionic: ["positive-ion", "negative-ion"], metallic: ["metal-ion", "electrons"], diamond: ["carbon-atom", "covalent-bond"], graphite: ["carbon-atom", "covalent-bond", "layer", "weak-forces"] };
  for (const k of Object.keys(L)) if (!PARTS[spec.kind]?.includes(k)) out.problems.push(`A ${spec.kind} lattice has no part "${k}" (parts: ${PARTS[spec.kind]?.join(", ")}).`);
  const put = (part: string, what: string) => { out.answers[L[part] ?? part.replace(/-/g, " ")] = what; };
  if (spec.kind === "ionic") {
    const st = structureOf(spec.compound ?? "NaCl");
    if (st.kind !== "ionic") { out.problems.push(`${spec.compound} is not an ionic compound the app knows.`); return; }
    const pos = st.solid.ions.find((i) => i.charge > 0)!, neg = st.solid.ions.find((i) => i.charge < 0)!;
    const pe = element(pos.symbol)!, ne = element(neg.symbol)!;
    const name = `${pe.name} ${ANION_NAMES[neg.symbol] ?? ne.name}`;
    put("positive-ion", `${ionText(pos.symbol, pos.charge)} (${pe.name} ion): positive ion`);
    put("negative-ion", `${ionText(neg.symbol, neg.charge)} (${ANION_NAMES[neg.symbol] ?? ne.name} ion): negative ion`);
    out.answers["The substance"] = `${name}, ${subscripts(spec.compound ?? "NaCl")}${spec.symbols ? "" : ` (ions of charge ${pos.charge}+ and ${-neg.charge}−${pos.charge === 1 && neg.charge === -1 ? "; also any other 1+/1− compound such as NaCl" : ""})`}: a giant ionic lattice; strong electrostatic attraction between oppositely charged ions, so a high melting point; conducts electricity only when molten or dissolved (ions free to move), not as a solid`;
  } else if (spec.kind === "metallic") {
    const e = element(spec.metal ?? "Mg");
    if (!e) { out.problems.push(`"${spec.metal}" is not an element the app knows.`); return; }
    const q = ionCharge(e.z) ?? 1;
    put("metal-ion", `${ionText(e.symbol, q)} (positive ${e.name} ions) in a regular lattice`);
    put("electrons", "sea of delocalised (free) electrons");
    out.answers["Metallic bonding"] = `attraction between the positive metal ions and the sea of delocalised electrons; metals conduct electricity and heat (the electrons move), are malleable and ductile (layers of ions slide), and have high melting points (strong attraction)`;
  } else if (spec.kind === "diamond") {
    put("carbon-atom", "a carbon atom, joined to FOUR other carbon atoms (tetrahedral)");
    put("covalent-bond", "a strong covalent bond");
    out.answers["The structure"] = "diamond: a giant covalent (macromolecular) structure, each carbon bonded to four others; very hard (used in drills and cutting tools), very high melting point, does not conduct electricity (no free electrons)";
  } else if (spec.kind === "graphite") {
    put("carbon-atom", "a carbon atom, joined to THREE others in a layer of hexagons");
    put("covalent-bond", "a strong covalent bond within a layer");
    put("layer", "a layer of carbon atoms in hexagons");
    put("weak-forces", "weak forces between the layers (the layers slide over each other)");
    out.answers["The structure"] = "graphite: giant covalent layers; each carbon bonded to three others, the fourth electron delocalised, so graphite conducts electricity (electrodes); layers slide, so it is soft and slippery (lubricant, pencil 'lead'); high melting point";
  }
  if (spec.kind === "diamond" || spec.kind === "graphite") out.answers["Allotropes"] = "diamond and graphite are allotropes of carbon: different structural forms of the same element";
}

// ───────────────────────────── Changes of state ─────────────────────────────

const CHANGE: Record<string, [string, boolean]> = {
  "solid>liquid": ["melting", true], "liquid>solid": ["freezing (solidification)", false], "liquid>gas": ["evaporation / boiling", true],
  "gas>liquid": ["condensation", false], "solid>gas": ["sublimation", true], "gas>solid": ["deposition (reverse sublimation; ECZ also calls it sublimation)", false],
};
export function checkStates(spec: StatesSpec, out: Out) {
  for (const a of spec.arrows) {
    const c = CHANGE[`${a.from}>${a.to}`];
    if (!c) { out.problems.push(`${a.from} → ${a.to} is not a change of state.`); continue; }
    const name = (s: string) => spec.names?.[s as "solid"] ?? s;
    out.answers[a.label ?? `${name(a.from)} → ${name(a.to)}`] = `${c[0]} (${name(a.from)} → ${name(a.to)}): ${c[1] ? "endothermic: heat energy is absorbed, particles gain energy and move further apart" : "exothermic: heat energy is given out, particles lose energy and come closer together"}`;
  }
  const endo = spec.arrows.filter((a) => CHANGE[`${a.from}>${a.to}`]?.[1]).map((a) => a.label).filter(Boolean);
  const exo = spec.arrows.filter((a) => CHANGE[`${a.from}>${a.to}`] && !CHANGE[`${a.from}>${a.to}`][1]).map((a) => a.label).filter(Boolean);
  if (endo.length && exo.length) { out.answers["Endothermic"] = endo.join(", "); out.answers["Exothermic"] = exo.join(", "); }
}

// @/components/ai/figures/render/scene.ts — draws a "scene": one of the
// textbook diagrams listed in sceneCatalog.ts (Geography, Biology, Agricultural
// Science, Art and Design, Chemistry, Design and Technology, Food and Nutrition, Hospitality),
// with its parts labelled in words or letters. Each scene's drawing lives
// in render/scenes/*.ts; this file picks it and adds the labels.
import type { SceneSpec } from '../spec';
import { SCENES } from '../sceneCatalog';
import { placeholder, uid } from './svg';
import { sceneDefs, withLabels, type Anchor, type Drawer, type Drawn } from './scenes/kit';
import { dayNight, earthLayers, earthSunRays, eclipse, seasons, solarSystem } from './scenes/earth';
import { blockMountain, fold, landslide, riftValley, soilCreep, volcanicFeatures, volcano } from './scenes/landforms';
import { hep, irrigation, mining } from './scenes/economy';
import { flower, germination, leafSection, rootSection, rootTip, seed, stemSection } from './scenes/plants';
import { alveolus, circulation, digestiveSystem, heart, kidney, nephron, respiratorySystem, tooth } from './scenes/human1';
import { armMuscles, brain, ear, endocrineGlands, eye, femaleReproductive, foetus, maleReproductive, neurone, reflexArc, skin } from './scenes/human2';
import { fishGill, spinalCord, synovialJoint, vertebra } from './scenes/skeleton';
import { choiceChamber, germinationFlasks, menstrualCycle, osmometer, potometer, respirationApparatus, soilDrainage } from './scenes/apparatus';
import { foodTest, microscope, photosynthesis } from './scenes/practicals';
import { bloodVessels, insect, tissueFluid, villus } from './scenes/structures';
import { mammalTeeth, rhizopus } from './scenes/fungi';
import { animalCell, bacterialCell, mitosis, osmosisCells, plantCell, specialisedCell } from './scenes/cells';
import { aluminiumCell, blastFurnace, chromatographySetup, conductivityTest, crudeOilColumn, crystallisation, diffusion, distillation, electrolysis, filtration, gasCollection, gasPreparation, rateApparatus, simpleCell, thermalDecomposition, titration } from './scenes/chemlab';
import { apparatusSet, candleProducts, crucibleHeating, gasTestTubes, metalsInAcid, reductionTube, rusting, separatingFunnel, sublimation, waterBaths } from './scenes/chemlab2';
import { carbonCycle, ecologicalPyramid, foodChain, nitrogenCycle, rockCycle } from './scenes/cycles';
import { settlementPatterns, settlementSites, urbanModel } from './scenes/settlement';
import { woodJoint } from './scenes/dtjoints';
import { benchVice, clawHammer, file, hacksaw, markingGauge, oddLegCalipers, screw, tenonSaw, threePinPlug, trySquare, woodChisel } from './scenes/dttools';
import { beltPulley, camFollower, chainSprocket, crankSlider, gears, linkage } from './scenes/dtmech';
import { chisel, combinationSquare, countersinkBit, hammer, machineVice, markingKnife, pincers, saw, screwdriver, tinSnips } from './scenes/dttools2';
import { hinge, nutBolt, rivet } from './scenes/dtfittings';
import { circuitSymbols, transistorCircuit } from './scenes/dtelec';
import { carBrake, safetySigns, structure, windlass } from './scenes/dtstruct';
import { orthographic } from './scenes/dtortho';
import { foodPyramid, heatTransfer, henEgg, kitchenLayout, pressureCooker, refrigerator, tableCover, wheatGrain } from './scenes/homeec';
import { careSymbols, faceShape, glassware, hairShaft, nail } from './scenes/hospitality';
import { colourWheel, loom, patternRepeats, perspectiveScene, shadingTechniques } from './scenes/art';
import { cultivator, discPlough, fishPond, fourStrokeEngine, henDigestive, knapsackSprayer, maizeCrib, mouldboardPlough, rootSystems, ruminantStomach, soilCapillarity, soilSedimentation, topBarHive, vegetativePropagation } from './scenes/agric';
import { delta, drainagePattern, floodplain, meander, oxbowLake, rainfallConvectional, rainfallFrontal, rainfallRelief, riverProfile, vValley, waterCycle, waterfall } from './scenes/water';

const DRAWERS: Record<string, Drawer> = {
  'earth-layers': earthLayers, 'solar-system': solarSystem, 'earth-sun-rays': earthSunRays, seasons, eclipse, 'day-night': dayNight,
  fold, 'rift-valley': riftValley, 'block-mountain': blockMountain, 'volcanic-features': volcanicFeatures, volcano, 'soil-creep': soilCreep, landslide,
  'water-cycle': waterCycle, 'river-profile': riverProfile, waterfall, meander, 'oxbow-lake': oxbowLake, floodplain, 'v-valley': vValley, delta, 'drainage-pattern': drainagePattern,
  irrigation, hep, mining, 'rock-cycle': rockCycle, 'carbon-cycle': carbonCycle, 'nitrogen-cycle': nitrogenCycle, 'ecological-pyramid': ecologicalPyramid, 'food-chain': foodChain,
  'settlement-patterns': settlementPatterns, 'settlement-sites': settlementSites, 'urban-model': urbanModel,
  'plant-cell': plantCell, 'animal-cell': animalCell, 'bacterial-cell': bacterialCell, 'specialised-cell': specialisedCell, mitosis, 'osmosis-cells': osmosisCells,
  flower, 'leaf-section': leafSection, 'root-section': rootSection, 'stem-section': stemSection, seed, germination, 'root-tip': rootTip,
  heart, circulation, 'digestive-system': digestiveSystem, tooth, 'respiratory-system': respiratorySystem, alveolus, kidney, nephron,
  eye, ear, brain, skin, 'endocrine-glands': endocrineGlands, 'female-reproductive': femaleReproductive, 'male-reproductive': maleReproductive, foetus,
  vertebra, 'arm-muscles': armMuscles, 'synovial-joint': synovialJoint, 'fish-gill': fishGill, 'spinal-cord': spinalCord, 'reflex-arc': reflexArc, neurone,
  osmometer, potometer, 'respiration-apparatus': respirationApparatus, 'germination-flasks': germinationFlasks, 'choice-chamber': choiceChamber, 'soil-drainage': soilDrainage, 'menstrual-cycle': menstrualCycle,
  microscope, photosynthesis, 'food-test': foodTest, villus, 'blood-vessels': bloodVessels, 'tissue-fluid': tissueFluid, insect, rhizopus, 'mammal-teeth': mammalTeeth,
  'rainfall-relief': rainfallRelief, 'rainfall-convectional': rainfallConvectional, 'rainfall-frontal': rainfallFrontal,
  distillation, filtration, crystallisation, 'chromatography-setup': chromatographySetup, 'gas-preparation': gasPreparation, 'gas-collection': gasCollection,
  titration, 'thermal-decomposition': thermalDecomposition, electrolysis, 'aluminium-cell': aluminiumCell, 'blast-furnace': blastFurnace, 'simple-cell': simpleCell,
  'conductivity-test': conductivityTest, diffusion, 'rate-apparatus': rateApparatus, 'crude-oil-column': crudeOilColumn,
  'separating-funnel': separatingFunnel, 'apparatus-set': apparatusSet, rusting, 'reduction-tube': reductionTube, sublimation, 'candle-products': candleProducts,
  'metals-in-acid': metalsInAcid, 'gas-test-tubes': gasTestTubes, 'water-baths': waterBaths, 'crucible-heating': crucibleHeating,
  // Design and Technology
  'claw-hammer': clawHammer, 'try-square': trySquare, 'marking-gauge': markingGauge, 'tenon-saw': tenonSaw, 'wood-chisel': woodChisel, hacksaw, file,
  'bench-vice': benchVice, 'odd-leg-calipers': oddLegCalipers, 'wood-screw': screw, 'three-pin-plug': threePinPlug, 'wood-joint': woodJoint,
  gears, 'cam-follower': camFollower, 'crank-slider': crankSlider, 'belt-pulley': beltPulley, 'chain-sprocket': chainSprocket, linkage,
  screwdriver, hammer, chisel, 'marking-knife': markingKnife, 'combination-square': combinationSquare, saw, 'tin-snips': tinSnips, pincers, 'countersink-bit': countersinkBit, 'machine-vice': machineVice,
  hinge, rivet, 'nut-bolt': nutBolt, 'circuit-symbols': circuitSymbols, 'transistor-circuit': transistorCircuit, structure, 'car-brake': carBrake, windlass, 'safety-signs': safetySigns, orthographic,
  // Food and Nutrition, Hospitality Management
  'table-cover': tableCover, 'heat-transfer': heatTransfer, 'wheat-grain': wheatGrain, 'hen-egg': henEgg, 'kitchen-layout': kitchenLayout, refrigerator,
  'pressure-cooker': pressureCooker, 'food-pyramid': foodPyramid, glassware, 'face-shape': faceShape, 'hair-shaft': hairShaft, nail, 'care-symbols': careSymbols,
  // Agricultural Science
  'mouldboard-plough': mouldboardPlough, cultivator, 'disc-plough': discPlough, 'four-stroke-engine': fourStrokeEngine, 'ruminant-stomach': ruminantStomach,
  'hen-digestive': henDigestive, 'root-systems': rootSystems, 'vegetative-propagation': vegetativePropagation, 'soil-sedimentation': soilSedimentation,
  'soil-capillarity': soilCapillarity, 'maize-crib': maizeCrib, 'knapsack-sprayer': knapsackSprayer, 'top-bar-hive': topBarHive, 'fish-pond': fishPond,
  // Art and Design
  'perspective-scene': perspectiveScene, 'shading-techniques': shadingTechniques, 'colour-wheel': colourWheel, loom, 'pattern-repeats': patternRepeats,
};

/**
 * Diagrams that may be drawn as a mirror image. Left and right mean nothing in
 * these (a waterfall, a flask, a plant cell, a hammer). Left out on purpose:
 * body organs (the heart, the reproductive systems), maps and plans (north),
 * the Earth and the Sun (the direction of spin), anything read left to right
 * (stages, cycles, profiles, the menstrual cycle), a laid table (fork left,
 * knife right), screw threads, orthographic projection and symbols.
 */
const MIRROR_SAFE = new Set([
  // Landforms, rivers, rain, economy
  'fold', 'rift-valley', 'block-mountain', 'volcanic-features', 'volcano', 'soil-creep', 'landslide', 'water-cycle', 'waterfall', 'meander', 'oxbow-lake',
  'floodplain', 'v-valley', 'delta', 'drainage-pattern', 'irrigation', 'hep', 'mining', 'rainfall-relief', 'rainfall-convectional', 'rainfall-frontal', 'eclipse',
  // Biology
  'plant-cell', 'animal-cell', 'bacterial-cell', 'specialised-cell', 'flower', 'leaf-section', 'root-section', 'stem-section', 'seed', 'root-tip', 'tooth',
  'alveolus', 'nephron', 'neurone', 'villus', 'insect', 'blood-vessels', 'osmometer', 'potometer', 'choice-chamber', 'soil-drainage', 'photosynthesis',
  'food-test', 'microscope', 'synovial-joint', 'vertebra', 'skin', 'rhizopus', 'fish-gill', 'spinal-cord',
  // Agricultural Science
  'root-systems', 'vegetative-propagation', 'soil-sedimentation', 'soil-capillarity', 'top-bar-hive', 'fish-pond', 'maize-crib', 'knapsack-sprayer',
  'cultivator', 'mouldboard-plough', 'disc-plough',
  // Chemistry
  'distillation', 'filtration', 'crystallisation', 'chromatography-setup', 'gas-preparation', 'gas-collection', 'titration', 'thermal-decomposition',
  'electrolysis', 'simple-cell', 'conductivity-test', 'diffusion', 'rate-apparatus', 'separating-funnel', 'rusting', 'reduction-tube', 'sublimation',
  'crucible-heating', 'candle-products', 'aluminium-cell', 'blast-furnace',
  // Design and Technology
  'claw-hammer', 'try-square', 'marking-gauge', 'tenon-saw', 'wood-chisel', 'hacksaw', 'file', 'bench-vice', 'odd-leg-calipers', 'hammer', 'chisel',
  'marking-knife', 'combination-square', 'saw', 'tin-snips', 'pincers', 'screwdriver', 'machine-vice', 'hinge', 'rivet', 'nut-bolt', 'wood-joint',
  'cam-follower', 'crank-slider', 'belt-pulley', 'chain-sprocket', 'linkage', 'windlass', 'car-brake', 'structure',
  // Food and Nutrition, Hospitality, Art
  'kitchen-layout', 'refrigerator', 'pressure-cooker', 'hen-egg', 'wheat-grain', 'glassware', 'hair-shaft', 'nail', 'heat-transfer', 'perspective-scene', 'loom',
]);

/**
 * The mirror image of a drawn scene. The drawing is flipped; every word in it
 * is flipped back on its own spot so it still reads left to right; the parts'
 * points move across and their label columns swap sides.
 */
function mirror(d: Drawn): Drawn {
  const body = d.body.replace(/<text ([^>]*)>/g, (_m, attrs: string) => {
    const x = Number(/\bx="(-?[\d.]+)"/.exec(attrs)?.[1] ?? 0);
    const swapped = attrs.replace(/text-anchor="(start|end)"/, (_a, v: string) => `text-anchor="${v === 'start' ? 'end' : 'start'}"`);
    return `<text ${swapped} transform="matrix(-1,0,0,1,${2 * x},0)">`;
  });
  const anchors = Object.fromEntries(Object.entries(d.anchors).map(([k, a]): [string, Anchor] =>
    [k, { ...a, x: d.w - a.x, side: a.side === 'l' ? 'r' : a.side === 'r' ? 'l' : a.side }]));
  return { ...d, body: `<g transform="matrix(-1,0,0,1,${d.w},0)">${body}</g>`, anchors };
}

/** Diagrams that can be drawn as a mirror image (for the AI server and tests). */
export const MIRRORABLE_SCENES = [...MIRROR_SAFE];

export function renderScene(spec: SceneSpec): { svg: string; problems: string[] } {
  const info = SCENES[spec.scene];
  const draw = DRAWERS[spec.scene];
  if (!info || !draw) return { svg: placeholder(`No drawing for "${spec.scene}".`), problems: [`Unknown scene "${spec.scene}".`] };
  const variant = spec.variant && info.variants?.includes(spec.variant) ? spec.variant : info.variants?.[0] ?? '';
  const problems: string[] = [];
  if (spec.variant && !info.variants?.includes(spec.variant)) problems.push(`"${spec.variant}" is not a kind of ${spec.scene}; drawn as ${variant || 'the usual kind'}.`);
  const id = uid('sc');
  // No "labels" at all: a fully labelled textbook diagram (every part named).
  // An empty "labels": {} gives the bare diagram (for "Draw and label…" keys or learners to label).
  const allNames = Object.fromEntries(Object.entries(info.parts).map(([k, v]) => [k, nice(v)]));
  // The view the AI server picked for this figure (none in older documents: the classic drawing).
  const seed = Math.abs(Math.round(spec.view?.seed ?? 0));
  const flip = Boolean(spec.view?.flip) && MIRROR_SAFE.has(spec.scene);
  const plain = draw({ variant, items: spec.items ?? [], id, labels: spec.labels ?? allNames, seed, values: spec.values });
  const drawn = flip ? mirror(plain) : plain;
  const labels = spec.labels ?? Object.fromEntries(Object.keys(drawn.anchors).filter((k) => info.parts[k]).map((k) => [k, allNames[k]]));
  // Values the drawing used itself (teeth on the gears) are not written a second time.
  const values = spec.values && Object.fromEntries(Object.entries(spec.values).filter(([k]) => !drawn.usedValues?.includes(k)));
  const out = withLabels(drawn, labels, spec.title ?? info.title, sceneDefs(id), { seed, values });
  for (const k of Object.keys(spec.labels ?? {})) if (drawn.inline?.includes(k) && !drawn.anchors[k]) out.problems.push(`This diagram has no part "${k}".`);
  return { svg: out.svg, problems: [...problems, ...out.problems] };
}

/** "river cliff (erosion on the outer bend)" -> "River cliff": the short name for a label. */
// Only the last bracket is dropped (matching nested ones), so "copper(II) oxide (black)" keeps its "(II)".
const nice = (s: string) => {
  let short = s.trimEnd();
  if (short.endsWith(')')) {
    let depth = 0;
    for (let i = short.length - 1; i >= 0; i--) {
      if (short[i] === ')') depth++;
      else if (short[i] === '(' && --depth === 0) { if (i > 0) short = short.slice(0, i).trimEnd(); break; }
    }
  }
  return short[0].toUpperCase() + short.slice(1);
};

/** The scenes this app can draw (for tests: every catalog entry needs a drawer). */
export const DRAWN_SCENES = Object.keys(DRAWERS);

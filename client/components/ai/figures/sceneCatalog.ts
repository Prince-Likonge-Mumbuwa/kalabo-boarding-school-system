// sceneCatalog.ts — the list of textbook diagrams ("scenes") the app can
// draw for Geography, Biology, Agricultural Science, Chemistry, Integrated
// Science, Design and Technology, Food and Nutrition and Hospitality Management, and the parts
// of each one that a question can label: with words ("plunge pool") or with a
// letter for "Identify the feature marked X".
//
// Used twice, like figureMath.ts:
//   client/components/ai/figures/sceneCatalog.ts     (the drawers check against it)
//   ai-server/src/services/figures/sceneCatalog.ts   (the server checks specs and
//                                                     writes "X = plunge pool" in the key;
//                                                     the AI is told this list)
// KEEP THE TWO COPIES IDENTICAL.

export interface SceneInfo {
  /** What the diagram shows. */
  title: string;
  /** Kinds of the same diagram ("solar" or "lunar" eclipse…). The first is the default. */
  variants?: string[];
  /** Part key -> what it is (the answer when the part carries a letter). */
  parts: Record<string, string>;
  /** What "items" means for this scene, when it takes a list (pyramid levels…). */
  items?: string;
}

export const SCENES: Record<string, SceneInfo> = {
  // ── The Earth and the solar system ──
  'earth-layers': { title: 'Internal structure of the Earth', parts: { crust: 'crust (lithosphere)', mantle: 'mantle', 'outer-core': 'outer core (liquid)', 'inner-core': 'inner core (solid)' } },
  'solar-system': {
    title: 'The solar system', parts: {
      sun: 'the Sun', mercury: 'Mercury', venus: 'Venus', earth: 'Earth', mars: 'Mars', 'asteroid-belt': 'asteroid belt',
      jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', 'inner-planets': 'inner (terrestrial) planets', 'outer-planets': 'outer (gas giant) planets',
    },
  },
  'earth-sun-rays': {
    title: "The Earth's position and the Sun's rays", variants: ['june', 'december', 'equinox'], parts: {
      'north-pole': 'North Pole', 'south-pole': 'South Pole', 'arctic-circle': 'Arctic Circle (66½°N)', 'tropic-cancer': 'Tropic of Cancer (23½°N)', equator: 'Equator (0°)',
      'tropic-capricorn': 'Tropic of Capricorn (23½°S)', 'antarctic-circle': 'Antarctic Circle (66½°S)', axis: "Earth's axis", 'sun-rays': "Sun's rays", 'overhead-sun': 'where the midday sun is overhead',
    },
  },
  seasons: {
    title: 'Revolution of the Earth and the seasons', parts: {
      sun: 'the Sun', march: '21 March (equinox)', june: '21 June (summer solstice in the north)', september: '23 September (equinox)', december: '22 December (winter solstice in the north)', orbit: 'orbit of the Earth',
    },
  },
  eclipse: { title: 'An eclipse', variants: ['solar', 'lunar'], parts: { sun: 'the Sun', moon: 'the Moon', earth: 'the Earth', umbra: 'umbra (total shadow)', penumbra: 'penumbra (partial shadow)' } },
  'day-night': { title: 'Rotation of the Earth: day and night', parts: { day: 'day (side facing the Sun)', night: 'night', axis: "Earth's axis", rotation: 'rotation from west to east', 'sun-rays': "Sun's rays" } },

  // ── Internal earth movements ──
  fold: { title: 'Folding', variants: ['simple', 'overfold', 'recumbent'], parts: { anticline: 'anticline (upfold)', syncline: 'syncline (downfold)', limb: 'limb', crest: 'crest', trough: 'trough', compression: 'compression (forces pushing together)' } },
  'rift-valley': { title: 'Formation of a rift valley', variants: ['tension', 'compression'], parts: { 'rift-valley': 'rift valley (graben)', fault: 'fault', escarpment: 'escarpment (fault scarp)', block: 'sunken block', tension: 'tension forces pulling apart', compression: 'compression forces pushing together' } },
  'block-mountain': { title: 'Formation of a block mountain (horst)', parts: { 'block-mountain': 'block mountain (horst)', fault: 'fault', escarpment: 'fault scarp', force: 'compression forces' } },
  'volcanic-features': {
    title: 'Intrusive and extrusive volcanic features', parts: {
      batholith: 'batholith', dyke: 'dyke', sill: 'sill', laccolith: 'laccolith', lopolith: 'lopolith', 'volcanic-plug': 'volcanic plug',
      vent: 'vent (pipe)', crater: 'crater', volcano: 'volcanic cone', 'lava-flow': 'lava flow', 'ash-cloud': 'ash and gas cloud',
    },
  },
  volcano: {
    title: 'A composite volcano', parts: {
      crater: 'crater', 'main-vent': 'main vent', 'side-vent': 'side vent', 'parasitic-cone': 'parasitic (secondary) cone',
      'magma-chamber': 'magma chamber', 'lava-layer': 'layer of lava', 'ash-layer': 'layer of ash', 'lava-flow': 'lava flow', 'ash-cloud': 'ash cloud',
    },
  },

  // ── Weathering and mass movement ──
  'soil-creep': { title: 'Soil creep', parts: { 'bent-tree': 'bent tree trunks', 'tilted-post': 'tilted posts / poles', wall: 'bulging wall', terracettes: 'terracettes', 'soil-movement': 'slow downslope movement of soil', 'parent-rock': 'parent rock' } },
  landslide: { title: 'A landslide (rotational slump)', parts: { scar: 'scar (scarp)', 'slip-plane': 'slip plane', 'slumped-mass': 'slumped material', 'original-slope': 'original slope', toe: 'toe' } },

  // ── Rivers ──
  'water-cycle': {
    title: 'The hydrological (water) cycle', parts: {
      sun: 'the Sun', sea: 'sea / ocean', evaporation: 'evaporation', transpiration: 'transpiration', condensation: 'condensation (cloud formation)',
      precipitation: 'precipitation (rain)', 'surface-runoff': 'surface run-off', infiltration: 'infiltration', percolation: 'percolation',
      'groundwater-flow': 'groundwater flow', river: 'river', lake: 'lake',
    },
  },
  'river-profile': { title: 'Long profile of a river', parts: { source: 'source', 'upper-course': 'upper course (youthful stage)', 'middle-course': 'middle course (mature stage)', 'lower-course': 'lower course (old stage)', mouth: 'mouth', 'sea-level': 'sea level (base level)' } },
  waterfall: { title: 'A waterfall', parts: { 'hard-rock': 'hard (resistant) rock', 'soft-rock': 'soft (less resistant) rock', overhang: 'overhang', 'plunge-pool': 'plunge pool', gorge: 'gorge (retreat of the waterfall)', waterfall: 'waterfall' } },
  meander: { title: 'A meander', parts: { 'river-cliff': 'river cliff (erosion on the outer bend)', 'slip-off-slope': 'slip-off slope (deposition on the inner bend)', 'fastest-flow': 'line of fastest flow', 'point-bar': 'point bar (deposits)', 'outer-bend': 'outer bend', 'inner-bend': 'inner bend' } },
  'oxbow-lake': { title: 'Formation of an ox-bow lake', parts: { neck: 'meander neck', 'new-course': 'new straight course', 'oxbow-lake': 'ox-bow lake', deposits: 'deposits sealing off the meander', erosion: 'erosion on the outer bends' } },
  floodplain: { title: 'A flood plain with levees', parts: { levee: 'levee', floodplain: 'flood plain', channel: 'river channel', alluvium: 'alluvium (deposited silt)', bluff: 'bluff (valley side)' } },
  'v-valley': { title: 'A V-shaped valley with interlocking spurs', parts: { 'v-valley': 'V-shaped valley', spur: 'interlocking spur', river: 'river', 'steep-side': 'steep valley side' } },
  delta: { title: 'A delta', variants: ['arcuate', 'birds-foot', 'cuspate'], parts: { 'main-river': 'main river', distributary: 'distributary', delta: 'delta (deposits)', sea: 'sea', lagoon: 'lagoon', sandbar: 'sand bar' } },
  'drainage-pattern': { title: 'A drainage pattern', variants: ['dendritic', 'trellis', 'radial', 'parallel', 'rectangular', 'centripetal'], parts: { 'main-river': 'main river', tributary: 'tributary', confluence: 'confluence', pattern: 'the drainage pattern' } },

  // ── Weather and climate ──
  'rainfall-relief': { title: 'Relief (orographic) rainfall', parts: { sea: 'sea', 'moist-wind': 'warm moist wind from the sea', windward: 'windward side (wet)', leeward: 'leeward side (rain shadow, dry)', cloud: 'cloud (condensation)', rain: 'heavy rain', mountain: 'mountain', 'descending-air': 'descending, warming dry air' } },
  'rainfall-convectional': { title: 'Convectional rainfall', parts: { sun: 'the Sun', 'heated-ground': 'heated ground', 'rising-air': 'warm air rising', condensation: 'condensation level', cloud: 'cumulonimbus cloud', rain: 'heavy rain (often with thunder)' } },
  'rainfall-frontal': { title: 'Frontal (cyclonic) rainfall', parts: { 'warm-air': 'warm (lighter) air', 'cold-air': 'cold (heavier) air', front: 'front', cloud: 'cloud', rain: 'rain' } },

  // ── Biology: cells ──
  'plant-cell': {
    title: 'A plant cell', variants: ['light', 'electron'], parts: {
      'cell-wall': 'cell wall', 'cell-membrane': 'cell membrane', cytoplasm: 'cytoplasm', vacuole: 'vacuole (cell sap)', nucleus: 'nucleus', chloroplast: 'chloroplast',
      mitochondrion: 'mitochondrion', nucleolus: 'nucleolus', 'nuclear-membrane': 'nuclear membrane (envelope)', 'rough-er': 'rough endoplasmic reticulum',
      golgi: 'Golgi body (apparatus)', ribosome: 'ribosomes', plasmodesma: 'plasmodesma',
    },
  },
  'animal-cell': {
    title: 'An animal cell', variants: ['light', 'electron'], parts: {
      'cell-membrane': 'cell membrane', cytoplasm: 'cytoplasm', nucleus: 'nucleus', mitochondrion: 'mitochondrion', vacuole: 'small (temporary) vacuole',
      nucleolus: 'nucleolus', 'nuclear-membrane': 'nuclear membrane (envelope)', 'rough-er': 'rough endoplasmic reticulum', golgi: 'Golgi body (apparatus)',
      centriole: 'centrioles', lysosome: 'lysosome', ribosome: 'ribosomes',
    },
  },
  'bacterial-cell': {
    title: 'A bacterial cell', parts: {
      capsule: 'capsule (slime layer)', 'cell-wall': 'cell wall', 'cell-membrane': 'cell membrane', cytoplasm: 'cytoplasm', dna: 'circular DNA (nucleoid, no nucleus)',
      plasmid: 'plasmid', ribosome: 'ribosomes', flagellum: 'flagellum', pilus: 'pili',
    },
  },
  'specialised-cell': {
    title: 'A specialised cell', variants: ['root-hair', 'palisade', 'guard-cells', 'xylem', 'phloem', 'red-blood-cell', 'white-blood-cell', 'sperm', 'ciliated'], parts: {
      'root-hair': 'root hair (increases surface area for absorption)', 'cell-wall': 'cell wall', 'cell-membrane': 'cell membrane', cytoplasm: 'cytoplasm',
      vacuole: 'vacuole', nucleus: 'nucleus', 'soil-particle': 'soil particle', chloroplast: 'chloroplasts', 'guard-cell': 'guard cell', stoma: 'stoma',
      'thick-inner-wall': 'thick inner cell wall', 'epidermal-cell': 'epidermal cell', lignin: 'lignin thickening', lumen: 'hollow lumen (no cytoplasm)',
      'vessel-wall': 'vessel wall', 'end-wall-remains': 'remains of end wall', 'sieve-tube': 'sieve tube element', 'sieve-plate': 'sieve plate',
      'companion-cell': 'companion cell', haemoglobin: 'cytoplasm full of haemoglobin', 'no-nucleus': 'no nucleus', biconcave: 'biconcave shape',
      'lobed-nucleus': 'lobed nucleus', 'large-nucleus': 'large round nucleus', 'thin-cytoplasm': 'thin layer of cytoplasm', acrosome: 'acrosome (enzymes)',
      head: 'head', 'middle-piece': 'middle piece', mitochondria: 'mitochondria', tail: 'tail (flagellum)', cilia: 'cilia', mitochondrion: 'mitochondrion',
    },
  },
  mitosis: {
    title: 'Mitosis', variants: ['all', 'interphase', 'prophase', 'metaphase', 'anaphase', 'telophase'], parts: {
      'cell-membrane': 'cell membrane', 'nuclear-membrane': 'nuclear membrane', chromatin: 'chromatin', nucleolus: 'nucleolus', centriole: 'centriole',
      chromosome: 'chromosome (two chromatids)', 'spindle-fibre': 'spindle fibre', equator: 'equator', centromere: 'centromere', chromatid: 'chromatid',
    },
  },
  'osmosis-cells': {
    title: 'Osmosis in cells', variants: ['plant', 'animal'], parts: {
      'cell-wall': 'cell wall', 'cell-membrane': 'cell membrane', vacuole: 'vacuole', cytoplasm: 'cytoplasm', space: 'space filled with the outside solution',
    },
  },

  // ── Biology: plants ──
  flower: {
    title: 'Half flower', variants: ['insect', 'wind'], parts: {
      petal: 'petal', sepal: 'sepal', anther: 'anther', filament: 'filament', stigma: 'stigma', style: 'style', ovary: 'ovary', ovule: 'ovule',
      receptacle: 'receptacle', nectary: 'nectary', pedicel: 'flower stalk (pedicel)', bract: 'bract',
    },
  },
  'leaf-section': {
    title: 'Transverse section through a leaf', parts: {
      cuticle: 'waxy cuticle', 'upper-epidermis': 'upper epidermis', palisade: 'palisade mesophyll', 'spongy-mesophyll': 'spongy mesophyll', 'air-space': 'air space',
      'lower-epidermis': 'lower epidermis', xylem: 'xylem', phloem: 'phloem', 'vascular-bundle': 'vascular bundle (vein)', stoma: 'stoma', 'guard-cell': 'guard cell', chloroplast: 'chloroplasts',
    },
  },
  'root-section': {
    title: 'Transverse section of a root', variants: ['dicot', 'monocot'], parts: {
      epidermis: 'epidermis (piliferous layer)', 'root-hair': 'root hair', cortex: 'cortex', endodermis: 'endodermis', pericycle: 'pericycle', xylem: 'xylem', phloem: 'phloem', pith: 'pith',
    },
  },
  'stem-section': {
    title: 'Transverse section of a stem', variants: ['dicot', 'monocot'], parts: {
      epidermis: 'epidermis', cortex: 'cortex', 'vascular-bundle': 'vascular bundle', xylem: 'xylem', phloem: 'phloem', cambium: 'cambium', pith: 'pith', 'ground-tissue': 'ground tissue',
    },
  },
  seed: {
    title: 'Structure of a seed', variants: ['bean', 'maize'], parts: {
      testa: 'testa (seed coat)', cotyledon: 'cotyledon', plumule: 'plumule', radicle: 'radicle', hilum: 'hilum', micropyle: 'micropyle',
      endosperm: 'endosperm', 'fruit-wall': 'fruit wall (pericarp) fused with testa',
    },
  },
  germination: {
    title: 'Stages of germination', variants: ['epigeal', 'hypogeal'], parts: {
      'soil-level': 'soil level', cotyledon: 'cotyledon', hypocotyl: 'hypocotyl', epicotyl: 'epicotyl', plumule: 'plumule', radicle: 'radicle',
      'foliage-leaves': 'first foliage leaves', 'root-hairs': 'lateral roots', testa: 'testa',
    },
  },
  'root-tip': {
    title: 'Longitudinal section of a root tip', parts: {
      'root-cap': 'root cap', 'cell-division': 'region of cell division', elongation: 'region of cell elongation', differentiation: 'region of differentiation (maturation)',
      'root-hairs': 'root hairs', 'xylem-forming': 'developing xylem',
    },
  },

  // ── Biology: the human body ──
  heart: {
    title: 'Longitudinal section through the human heart', variants: ['section', 'flow'], parts: {
      'right-atrium': 'right atrium', 'left-atrium': 'left atrium', 'right-ventricle': 'right ventricle', 'left-ventricle': 'left ventricle',
      septum: 'septum', 'tricuspid-valve': 'tricuspid valve', 'bicuspid-valve': 'bicuspid (mitral) valve', 'semilunar-valve': 'semilunar valve',
      tendons: 'tendons (chordae tendineae)', aorta: 'aorta', 'pulmonary-artery': 'pulmonary artery', 'pulmonary-vein': 'pulmonary vein',
      'vena-cava': 'vena cava (superior)', 'inferior-vena-cava': 'inferior vena cava', 'muscle-wall': 'thick muscular wall of the left ventricle',
    },
  },
  circulation: {
    title: 'Double circulation in a mammal', parts: {
      'pulmonary-artery': 'pulmonary artery', 'pulmonary-vein': 'pulmonary vein', aorta: 'aorta', 'vena-cava': 'vena cava', 'hepatic-artery': 'hepatic artery',
      'hepatic-portal-vein': 'hepatic portal vein', 'hepatic-vein': 'hepatic vein', 'renal-artery': 'renal artery', 'renal-vein': 'renal vein',
    },
  },
  'digestive-system': {
    title: 'The human digestive system', parts: {
      mouth: 'mouth', 'salivary-gland': 'salivary gland', oesophagus: 'oesophagus (gullet)', stomach: 'stomach', liver: 'liver', 'gall-bladder': 'gall bladder',
      'bile-duct': 'bile duct', duodenum: 'duodenum', pancreas: 'pancreas', 'small-intestine': 'small intestine (ileum)', 'large-intestine': 'large intestine (colon)',
      appendix: 'appendix', rectum: 'rectum', anus: 'anus',
    },
  },
  tooth: {
    title: 'Longitudinal section of a tooth', variants: ['molar', 'incisor'], parts: {
      enamel: 'enamel', dentine: 'dentine', 'pulp-cavity': 'pulp cavity', cement: 'cement', gum: 'gum', 'jaw-bone': 'jaw bone',
      'nerves-blood-vessels': 'nerves and blood vessels', crown: 'crown', root: 'root',
    },
  },
  'respiratory-system': {
    title: 'The human respiratory system', parts: {
      larynx: 'larynx', trachea: 'trachea (windpipe)', 'cartilage-ring': 'ring of cartilage', bronchus: 'bronchus', bronchiole: 'bronchiole', lung: 'lung',
      'pleural-membrane': 'pleural membranes', rib: 'rib', 'intercostal-muscle': 'intercostal muscles', diaphragm: 'diaphragm',
    },
  },
  alveolus: {
    title: 'Gaseous exchange in an alveolus', parts: {
      alveolus: 'alveolus (air sac)', 'alveolar-wall': 'thin alveolar wall', 'moisture-film': 'film of moisture', capillary: 'blood capillary',
      'red-blood-cell': 'red blood cell', oxygen: 'oxygen diffusing into the blood', 'carbon-dioxide': 'carbon dioxide diffusing into the alveolus',
    },
  },
  kidney: {
    title: 'The kidney', variants: ['section', 'urinary-system'], parts: {
      cortex: 'cortex', medulla: 'medulla', pyramid: 'pyramid', pelvis: 'pelvis', 'renal-artery': 'renal artery', 'renal-vein': 'renal vein', ureter: 'ureter',
      capsule: 'capsule', kidney: 'kidney', bladder: 'urinary bladder', urethra: 'urethra', aorta: 'aorta', 'vena-cava': 'vena cava',
    },
  },
  nephron: {
    title: 'A nephron (kidney tubule)', parts: {
      'afferent-arteriole': 'afferent arteriole', glomerulus: 'glomerulus', 'bowmans-capsule': "Bowman's capsule", 'efferent-arteriole': 'efferent arteriole',
      'proximal-tubule': 'proximal convoluted tubule', 'loop-of-henle': 'loop of Henle', 'distal-tubule': 'distal convoluted tubule',
      'collecting-duct': 'collecting duct', capillary: 'blood capillaries',
    },
  },
  eye: {
    title: 'Horizontal section through the human eye', parts: {
      conjunctiva: 'conjunctiva', cornea: 'cornea', 'aqueous-humour': 'aqueous humour', iris: 'iris', pupil: 'pupil', 'ciliary-muscle': 'ciliary muscle (body)',
      'suspensory-ligament': 'suspensory ligaments', lens: 'lens', 'vitreous-humour': 'vitreous humour', retina: 'retina', choroid: 'choroid', sclera: 'sclera',
      fovea: 'fovea (yellow spot)', 'blind-spot': 'blind spot', 'optic-nerve': 'optic nerve',
    },
  },
  ear: {
    title: 'The human ear', parts: {
      pinna: 'pinna', 'auditory-canal': 'auditory canal', eardrum: 'eardrum (tympanic membrane)', malleus: 'malleus', incus: 'incus', stapes: 'stapes',
      'oval-window': 'oval window', 'round-window': 'round window', 'semicircular-canals': 'semicircular canals', cochlea: 'cochlea',
      'auditory-nerve': 'auditory nerve', 'eustachian-tube': 'Eustachian tube',
    },
  },
  brain: {
    title: 'Median section through the human brain', parts: {
      cerebrum: 'cerebrum (cerebral hemisphere)', 'corpus-callosum': 'corpus callosum', thalamus: 'thalamus', hypothalamus: 'hypothalamus',
      'pituitary-gland': 'pituitary gland', cerebellum: 'cerebellum', pons: 'pons', 'medulla-oblongata': 'medulla oblongata', 'spinal-cord': 'spinal cord',
    },
  },
  skin: {
    title: 'Section through human skin', parts: {
      hair: 'hair', 'cornified-layer': 'cornified (dead) layer', 'granular-layer': 'granular layer', epidermis: 'epidermis', 'nerve-ending': 'nerve ending (sense receptor)',
      'hair-follicle': 'hair follicle', dermis: 'dermis', 'fat-layer': 'subcutaneous fat', 'sebaceous-gland': 'sebaceous gland', 'erector-muscle': 'erector (hair) muscle',
      'blood-capillary': 'blood capillary', 'sweat-pore': 'sweat pore', 'sweat-duct': 'sweat duct', 'sweat-gland': 'sweat gland',
    },
  },
  'endocrine-glands': {
    title: 'Positions of the endocrine glands', variants: ['female', 'male'], parts: {
      'pituitary-gland': 'pituitary gland', 'thyroid-gland': 'thyroid gland', 'adrenal-gland': 'adrenal gland', pancreas: 'pancreas', ovary: 'ovary', testis: 'testis',
    },
  },
  'female-reproductive': {
    title: 'The female reproductive system', parts: {
      ovary: 'ovary', funnel: 'funnel of the oviduct', oviduct: 'oviduct (fallopian tube)', uterus: 'uterus', endometrium: 'endometrium (uterus lining)',
      'uterus-wall': 'muscular wall of the uterus', cervix: 'cervix', vagina: 'vagina',
    },
  },
  'male-reproductive': {
    title: 'The male reproductive system', parts: {
      ureter: 'ureter', bladder: 'bladder', 'seminal-vesicle': 'seminal vesicle', prostate: 'prostate gland', 'sperm-duct': 'sperm duct',
      epididymis: 'epididymis', testis: 'testis', scrotum: 'scrotum', urethra: 'urethra', penis: 'penis',
    },
  },
  foetus: {
    title: 'A foetus in the uterus', parts: {
      placenta: 'placenta', 'umbilical-cord': 'umbilical cord', amnion: 'amnion', 'amniotic-fluid': 'amniotic fluid', 'uterus-wall': 'uterus wall',
      foetus: 'foetus', cervix: 'cervix', vagina: 'vagina',
    },
  },
  vertebra: {
    title: 'A vertebra (back view) or part of the vertebral column (section)', variants: ['thoracic', 'cervical', 'lumbar', 'column'], parts: {
      centrum: 'centrum', 'neural-canal': 'neural canal (spinal cord passes)', 'neural-spine': 'neural spine', 'transverse-process': 'transverse process',
      facet: 'articulating facet', 'vertebrarterial-canal': 'vertebrarterial canal (cervical only)', 'rib-facet': 'facet for the rib (thoracic only)',
      disc: 'intervertebral disc (cartilage; column only)', 'spinal-cord': 'spinal cord (column only)',
    },
  },
  'arm-muscles': {
    title: 'Bones and muscles of the arm', parts: {
      scapula: 'scapula', humerus: 'humerus', radius: 'radius', ulna: 'ulna', biceps: 'biceps', triceps: 'triceps', tendon: 'tendon', 'elbow-joint': 'elbow (hinge) joint',
    },
  },
  'synovial-joint': {
    title: 'A synovial joint', parts: {
      bone: 'bone', cartilage: 'cartilage', ligament: 'ligament', capsule: 'capsule', 'synovial-membrane': 'synovial membrane', 'synovial-fluid': 'synovial fluid',
    },
  },
  'fish-gill': {
    title: 'A gill of a bony fish', parts: {
      'gill-filaments': 'gill filaments (large surface area for gaseous exchange)', 'gill-rakers': 'gill rakers (strain food particles, protect the filaments)',
      'gill-arch': 'gill arch (supports the gill)', 'blood-vessels': 'blood vessels (bring deoxygenated blood, take oxygenated blood away)',
    },
  },
  'spinal-cord': {
    title: 'The spinal cord in cross-section', parts: {
      'grey-matter': 'grey matter (cell bodies, relay neurones)', 'white-matter': 'white matter (nerve fibres)', 'central-canal': 'central canal',
      'dorsal-root': 'dorsal root (sensory neurones in)', 'dorsal-root-ganglion': 'dorsal root ganglion (sensory cell bodies)', 'ventral-root': 'ventral root (motor neurones out)', 'spinal-nerve': 'spinal nerve',
    },
  },
  'reflex-arc': {
    title: 'A reflex arc', parts: {
      receptor: 'receptor', 'sensory-neurone': 'sensory neurone', 'relay-neurone': 'relay neurone', 'motor-neurone': 'motor neurone', effector: 'effector (muscle)',
      'dorsal-root-ganglion': 'dorsal root ganglion', 'grey-matter': 'grey matter', 'white-matter': 'white matter', 'central-canal': 'central canal', 'ventral-root': 'ventral root',
    },
  },
  neurone: {
    title: 'A neurone', variants: ['motor', 'sensory'], parts: {
      dendrite: 'dendrites', 'cell-body': 'cell body', nucleus: 'nucleus', axon: 'axon', 'myelin-sheath': 'myelin sheath', 'node-of-ranvier': 'node of Ranvier',
      'motor-end-plate': 'motor end plate', muscle: 'muscle fibre', receptor: 'receptor', dendron: 'dendron', 'axon-terminals': 'axon terminals',
    },
  },

  // ── Biology: experiments ──
  osmometer: {
    title: 'An experiment on osmosis', variants: ['thistle-funnel', 'potato-cylinders'], parts: {
      'capillary-tube': 'capillary (glass) tube', 'sugar-solution': 'sugar solution', membrane: 'partially permeable membrane (Visking tubing)', water: 'distilled water',
      beaker: 'beaker', clamp: 'clamp', 'distilled-water': 'distilled water', 'potato-cylinder': 'potato cylinder',
    },
  },
  potometer: {
    title: 'A potometer (rate of water uptake / transpiration)', parts: {
      'leafy-shoot': 'leafy shoot', 'rubber-bung': 'rubber bung (airtight)', reservoir: 'water reservoir', tap: 'tap (to reset the bubble)',
      'air-bubble': 'air bubble', 'capillary-tube': 'capillary tube', scale: 'scale', beaker: 'beaker of water',
    },
  },
  'respiration-apparatus': {
    title: 'Carbon dioxide is produced in respiration', variants: ['animal', 'seeds'], parts: {
      'sodium-hydroxide': 'sodium hydroxide solution (absorbs carbon dioxide from the air)', 'limewater-check': 'limewater (shows the air entering has no carbon dioxide)',
      organism: 'living organism (respiring)', 'bell-jar': 'bell jar', limewater: 'limewater (turns milky)',
    },
  },
  'germination-flasks': {
    title: 'Oxygen is needed for germination', parts: {
      seeds: 'soaked seeds', 'cotton-wool': 'cotton wool', 'alkaline-pyrogallol': 'alkaline pyrogallol (absorbs oxygen)', water: 'water (control)', 'rubber-bung': 'rubber bung',
    },
  },
  'choice-chamber': {
    title: 'A choice chamber', variants: ['light', 'moisture'], parts: {
      'dark-side': 'dark side (covered)', 'light-side': 'light side', 'humid-side': 'humid side (water below)', 'dry-side': 'dry side (drying agent below)',
      gauze: 'gauze platform', organism: 'woodlice (small animals)',
    },
  },
  'soil-drainage': {
    title: 'Drainage (water retention) of soils', items: 'the names of the three soils, e.g. ["X","Y","Z"] or ["clay","loam","sand"]; the most water collects under the last one', parts: {
      funnel: 'funnel', soil: 'soil sample', 'cotton-wool': 'cotton wool (filter)', 'measuring-cylinder': 'measuring cylinder', water: 'water that drained through',
    },
  },
  'menstrual-cycle': {
    title: 'The menstrual cycle (28 days)', parts: {
      menstruation: 'menstruation (days 1–5)', 'fertile-period': 'fertile period', ovulation: 'ovulation (about day 14)', 'day-1': 'day 1 of the cycle',
    },
  },

  microscope: {
    title: 'The compound light microscope', variants: ['mirror', 'lamp'], parts: {
      eyepiece: 'eyepiece (ocular lens)', 'body-tube': 'body tube', nosepiece: 'revolving nosepiece', objective: 'objective lens', clip: 'stage clip',
      slide: 'slide (with the specimen)', stage: 'stage', condenser: 'condenser (focuses light on the specimen)', diaphragm: 'iris diaphragm (controls the amount of light)',
      mirror: 'mirror (reflects light up through the specimen)', lamp: 'lamp (light source)', base: 'base', arm: 'arm',
      'coarse-focus': 'coarse focus (adjustment) knob', 'fine-focus': 'fine focus (adjustment) knob',
    },
  },
  photosynthesis: {
    title: 'Experiments on photosynthesis', variants: ['pondweed', 'variegated-leaf', 'foil-leaf'], parts: {
      lamp: 'lamp (light source)', beaker: 'beaker', water: 'water with sodium hydrogencarbonate (supplies carbon dioxide)', funnel: 'inverted funnel',
      'test-tube': 'test tube (full of water at the start)', oxygen: 'oxygen collected', bubbles: 'bubbles of oxygen', pondweed: 'pondweed (Elodea)',
      'green-part': 'green part (has chlorophyll)', 'white-part': 'white part (no chlorophyll)', 'blue-black': 'blue-black (starch present)', brown: 'brown / orange (no starch)',
      foil: 'aluminium foil (keeps out light)', 'uncovered-part': 'uncovered part (received light)',
    },
  },
  'food-test': {
    title: "A food test in a water bath (Benedict's test)", parts: {
      'test-tube': 'test tube', 'food-solution': "food solution with Benedict's solution", 'water-bath': 'boiling water bath', thermometer: 'thermometer',
      beaker: 'beaker', tripod: 'tripod stand', gauze: 'wire gauze', 'bunsen-burner': 'Bunsen burner',
    },
  },

  villus: {
    title: 'A villus (longitudinal section)', parts: {
      microvilli: 'microvilli (increase the surface area)', epithelium: 'epithelium (one cell thick)', 'goblet-cell': 'goblet cell (makes mucus)',
      capillary: 'blood capillary (absorbs glucose and amino acids)', lacteal: 'lacteal (absorbs fatty acids and glycerol)', arteriole: 'arteriole', venule: 'venule (to the hepatic portal vein)',
    },
  },
  'blood-vessels': {
    title: 'Blood vessels', variants: ['transverse-sections', 'vein-valves'], parts: {
      'outer-coat': 'outer coat (fibrous)', 'thick-wall': 'thick wall of muscle and elastic fibres', 'narrow-lumen': 'narrow lumen', endothelium: 'endothelium (lining)',
      'thin-wall': 'thin wall (little muscle)', 'wide-lumen': 'wide lumen', 'one-cell-wall': 'wall one cell thick', 'red-blood-cell': 'red blood cell',
      valve: 'valve (prevents backflow)', wall: 'wall of the vein', lumen: 'lumen',
    },
  },
  'tissue-fluid': {
    title: 'Formation of tissue fluid and lymph', parts: {
      'body-cell': 'body cell', 'tissue-fluid': 'tissue fluid', capillary: 'blood capillary', 'red-blood-cell': 'red blood cell (too large to leave)',
      'fluid-out': 'fluid forced out at the arterial end (high pressure)', 'fluid-in': 'fluid returns at the venous end', 'lymph-vessel': 'lymph vessel (blind-ended)', lymph: 'lymph',
    },
  },
  rhizopus: {
    title: 'Rhizopus (bread mould) growing on bread', variants: ['whole', 'burst'], parts: {
      sporangium: 'sporangium', spores: 'spores', columella: 'columella', sporangiophore: 'sporangiophore', stolon: 'stolon',
      rhizoids: 'rhizoids (release enzymes and absorb food)', hypha: 'hypha (part of the mycelium)', substrate: 'bread (the food it grows on)',
    },
  },
  'mammal-teeth': {
    title: 'Jaws and teeth of a mammal', variants: ['herbivore', 'carnivore'], parts: {
      incisor: 'incisor', canine: 'canine', premolar: 'premolar', molar: 'molar', carnassial: 'carnassial tooth', diastema: 'diastema (gap)',
      pad: 'horny pad', 'upper-jaw': 'upper jaw (skull)', 'lower-jaw': 'lower jaw (mandible)', 'jaw-joint': 'jaw joint', 'eye-socket': 'eye socket (orbit)',
    },
  },
  insect: {
    title: 'An insect: the housefly', parts: {
      head: 'head', thorax: 'thorax', abdomen: 'abdomen', 'compound-eye': 'compound eye', antenna: 'antenna', proboscis: 'proboscis (sucking/sponging mouthparts)',
      wing: 'wing (one pair)', haltere: 'haltere (balancer)', leg: 'jointed leg (three pairs, on the thorax)', spiracle: 'spiracle (breathing pore)',
    },
  },

  // ── Ecology (Biology, Geography) ──
  'rock-cycle': {
    title: 'The rock cycle', parts: {
      igneous: 'igneous rock', sedimentary: 'sedimentary rock', metamorphic: 'metamorphic rock', magma: 'magma',
      weathering: 'weathering and erosion', deposition: 'deposition, compaction and cementation', 'heat-pressure': 'heat and pressure', melting: 'melting', cooling: 'cooling and solidification',
    },
  },
  'carbon-cycle': {
    title: 'The carbon cycle', parts: {
      atmosphere: 'carbon dioxide in the air', photosynthesis: 'photosynthesis', 'plant-respiration': 'respiration (plants)', 'animal-respiration': 'respiration (animals)', feeding: 'feeding (carbon passes to animals)',
      decomposition: 'decomposition by decomposers', combustion: 'combustion (burning fuels)', 'fossil-fuels': 'fossil fuels', death: 'death and waste',
    },
  },
  'nitrogen-cycle': {
    title: 'The nitrogen cycle', parts: {
      atmosphere: 'nitrogen gas in the air', lightning: 'lightning (fixation)', 'nitrogen-fixing': 'nitrogen-fixing bacteria (root nodules of legumes)', nitrification: 'nitrifying bacteria (nitrification)',
      nitrates: 'nitrates in the soil', absorption: 'absorption by plant roots', feeding: 'feeding (animals eat plants)', decomposition: 'decomposers (ammonification)', denitrification: 'denitrifying bacteria', ammonium: 'ammonium compounds', death: 'death and excretion',
    },
  },
  'ecological-pyramid': {
    title: 'An ecological pyramid', variants: ['numbers', 'biomass', 'energy'], items: 'the organisms from the producer at the bottom to the top consumer, e.g. ["Grass","Grasshopper","Frog","Snake"]',
    parts: { producer: 'producers (first trophic level)', 'primary-consumer': 'primary consumers (herbivores)', 'secondary-consumer': 'secondary consumers', 'tertiary-consumer': 'tertiary consumers' },
  },
  'food-chain': {
    title: 'A food chain', items: 'the organisms in order, e.g. ["Grass","Grasshopper","Frog","Snake","Eagle"]',
    parts: { producer: 'producer', 'primary-consumer': 'primary consumer', 'secondary-consumer': 'secondary consumer', 'tertiary-consumer': 'tertiary consumer', 'energy-flow': 'direction of energy flow' },
  },

  // ── Population and settlement ──
  'settlement-patterns': {
    title: 'Settlement patterns', variants: ['all', 'nucleated', 'linear', 'dispersed', 'isolated', 'cruciform'], parts: {
      nucleated: 'nucleated (clustered) settlement', linear: 'linear (ribbon) settlement', dispersed: 'dispersed (scattered) settlement', isolated: 'isolated settlement',
      cruciform: 'cruciform (cross-shaped) settlement', road: 'road', river: 'river', centre: 'central feature (market, school, crossroads)',
    },
  },
  'settlement-sites': {
    title: 'Sites of settlements', parts: {
      'wet-point': 'wet-point site (by a spring or river)', 'dry-point': 'dry-point site (raised ground above a flood plain)', 'bridging-point': 'bridging point',
      'gap-town': 'gap town (in a gap between hills)', confluence: 'confluence town / route centre', defensive: 'defensive site (in a meander loop or on a hill)', marsh: 'marsh / flood plain', hills: 'hills',
    },
  },
  'urban-model': {
    title: 'Models of urban land use', variants: ['concentric', 'sector', 'multiple-nuclei'], parts: {
      cbd: 'Central Business District (CBD)', industry: 'wholesale and light industry', transition: 'zone of transition', 'low-class': 'low-class (high-density) housing',
      'middle-class': 'medium-class housing', 'high-class': 'high-class (low-density) housing', commuter: 'commuter zone', 'heavy-industry': 'heavy industry', 'outlying-business': 'outlying business district', suburb: 'residential suburb',
    },
  },

  // ── Economic activities ──
  irrigation: {
    title: 'Irrigation', variants: ['furrow', 'sprinkler', 'drip', 'centre-pivot', 'basin', 'canal-layout', 'canal-section'], parts: {
      source: 'water source (river or dam)', pump: 'pump / pumping station', 'main-canal': 'main canal', 'field-canal': 'field canal (ditch)', furrow: 'furrow', ridge: 'ridge with crops',
      crops: 'crops', sprinkler: 'sprinkler head', pipe: 'pipe', emitter: 'dripper (emitter)', 'pivot-arm': 'rotating pivot arm', basin: 'basin', bund: 'bund (earth bank)', drain: 'drainage channel',
      siphon: 'siphon', 'water-level': 'water level', freeboard: 'freeboard', bank: 'canal bank',
    },
  },
  hep: {
    title: 'A hydro-electric power station', variants: ['dam', 'waterfall'], parts: {
      reservoir: 'reservoir (lake behind the dam)', dam: 'dam wall', intake: 'intake', penstock: 'penstock', 'power-station': 'power station', turbine: 'turbine',
      generator: 'generator', tailrace: 'tailrace (outlet)', river: 'river', 'power-lines': 'transmission lines', head: 'head of water',
    },
  },
  mining: {
    title: 'Methods of mining', variants: ['open-cast', 'underground'], parts: {
      overburden: 'overburden (waste rock and soil)', 'ore-body': 'ore body', benches: 'benches (terraces)', 'waste-dump': 'waste dump', shaft: 'vertical shaft',
      headframe: 'headframe (winding gear)', level: 'level (gallery)', adit: 'adit (horizontal entrance)', truck: 'haul truck',
    },
  },
  // ── Chemistry: laboratory set-ups and industrial processes ──
  distillation: {
    title: 'Distillation', variants: ['simple', 'fractional'], parts: {
      flask: 'round-bottomed (distillation) flask', mixture: 'mixture being separated', 'anti-bumping': 'anti-bumping granules (smooth boiling)', thermometer: 'thermometer (bulb level with the side arm)',
      condenser: 'Liebig condenser', 'water-in': 'cold water in (at the lower end)', 'water-out': 'water out', receiver: 'receiver (conical flask)', distillate: 'distillate',
      heat: 'heat (Bunsen burner)', tripod: 'tripod and gauze', column: 'fractionating column (glass beads)',
    },
  },
  filtration: {
    title: 'Filtration', parts: { funnel: 'filter funnel', 'filter-paper': 'filter paper', residue: 'residue (insoluble solid)', filtrate: 'filtrate', flask: 'conical flask', stand: 'retort stand' },
  },
  crystallisation: {
    title: 'Evaporation and crystallisation', variants: ['direct', 'water-bath'], parts: {
      'evaporating-basin': 'evaporating basin', solution: 'solution', crystals: 'crystals', gauze: 'wire gauze', tripod: 'tripod stand', burner: 'Bunsen burner', 'water-bath': 'water bath',
    },
  },
  'chromatography-setup': {
    title: 'Paper chromatography', parts: {
      lid: 'lid (keeps the air saturated with solvent)', paper: 'chromatography paper', solvent: 'solvent (below the baseline)', baseline: 'baseline (drawn in pencil)',
      spot: 'spot of dye', 'solvent-front': 'solvent front', beaker: 'beaker (tank)',
    },
  },
  'gas-preparation': {
    title: 'Laboratory preparation of a gas', variants: ['chlorine', 'hydrogen-chloride', 'sulphur-dioxide', 'carbon-dioxide', 'hydrogen', 'oxygen', 'ammonia'], parts: {
      'dropping-funnel': 'dropping (tap) funnel', 'thistle-funnel': 'thistle funnel', 'liquid-reactant': 'liquid reactant', 'solid-reactant': 'solid reactant',
      'reaction-vessel': 'flask (reaction vessel)', heat: 'heat', 'wash-bottle': 'wash bottle of water (removes acid spray)', 'drying-agent': 'drying agent',
      'delivery-tube': 'delivery tube', 'gas-jar': 'gas jar', gas: 'the gas collected', trough: 'trough', 'beehive-shelf': 'beehive shelf', water: 'water',
    },
  },
  'gas-collection': {
    title: 'Methods of collecting a gas', variants: ['over-water', 'downward-delivery', 'upward-delivery', 'gas-syringe'], parts: {
      'gas-jar': 'gas jar', gas: 'gas', water: 'water', trough: 'trough', 'beehive-shelf': 'beehive shelf', 'delivery-tube': 'delivery tube', 'gas-syringe': 'gas syringe', plunger: 'plunger', flask: 'conical flask',
    },
  },
  titration: {
    title: 'Titration', parts: {
      burette: 'burette', tap: 'tap', 'conical-flask': 'conical flask', 'white-tile': 'white tile (to see the colour change)', 'clamp-stand': 'clamp stand', pipette: 'pipette', solution: 'solution with indicator',
    },
  },
  'thermal-decomposition': {
    title: 'Heating a solid and testing the gas', parts: { 'boiling-tube': 'boiling tube', solid: 'solid being heated', heat: 'heat', 'delivery-tube': 'delivery tube', limewater: 'limewater' },
  },
  electrolysis: {
    title: 'Electrolysis', variants: ['inert', 'plating', 'refining', 'molten', 'gas-collection'], parts: {
      anode: 'anode (positive electrode)', cathode: 'cathode (negative electrode)', electrolyte: 'electrolyte', beaker: 'beaker', battery: 'battery (d.c. supply)',
      'gas-bubbles': 'bubbles of gas', object: 'object to be plated (cathode)', 'anode-sludge': 'anode sludge (impurities)', crucible: 'crucible', heat: 'heat',
      'gas-at-anode': 'gas collected at the anode', 'gas-at-cathode': 'gas collected at the cathode',
    },
  },
  'aluminium-cell': {
    title: 'Extraction of aluminium by electrolysis', parts: {
      'carbon-anode': 'carbon (graphite) anodes', 'carbon-lining': 'carbon lining (cathode)', electrolyte: 'aluminium oxide dissolved in molten cryolite',
      'molten-aluminium': 'molten aluminium', 'tap-hole': 'tap hole (aluminium out)', 'steel-case': 'steel case', crust: 'crust of solid electrolyte',
    },
  },
  'blast-furnace': {
    title: 'The blast furnace', variants: ['iron', 'zinc'], parts: {
      charge: 'charge (ore, coke and limestone)', 'waste-gases': 'waste gases', 'hot-air': 'blast of hot air', slag: 'molten slag (outlet)', 'molten-iron': 'molten iron (outlet)', 'molten-zinc': 'molten zinc (outlet)',
      'reduction-zone': 'zone where the oxide is reduced by carbon monoxide', 'hottest-zone': 'hottest zone (coke burns in the air blast)',
    },
  },
  'simple-cell': {
    title: 'A simple cell', variants: ['voltmeter', 'bulb'], parts: { 'metal-1': 'first metal (electrode)', 'metal-2': 'second metal (electrode)', electrolyte: 'electrolyte (dilute acid or salt solution)', meter: 'voltmeter / bulb' },
  },
  'conductivity-test': {
    title: 'Testing whether a substance conducts', parts: { bulb: 'bulb', electrodes: 'carbon electrodes', substance: 'substance being tested', switch: 'switch', battery: 'battery' },
  },
  diffusion: {
    title: 'Diffusion', variants: ['ammonia-hcl', 'crystal-in-water', 'gas-jars'], parts: {
      'ammonia-end': 'cotton wool soaked in concentrated ammonia', 'hydrogen-chloride-end': 'cotton wool soaked in concentrated hydrochloric acid', 'white-ring': 'white ring of ammonium chloride',
      'glass-tube': 'long glass tube', crystal: 'crystal (potassium manganate(VII))', water: 'water', 'coloured-region': 'colour spreading', 'upper-jar': 'upper gas jar (air)', 'lower-jar': 'lower gas jar (coloured gas)', 'glass-plate': 'glass plate (removed)',
    },
  },
  'rate-apparatus': {
    title: 'Measuring the rate of a reaction', variants: ['gas-syringe', 'mass-loss'], parts: {
      'gas-syringe': 'gas syringe', plunger: 'plunger', flask: 'conical flask', 'delivery-tube': 'delivery tube', balance: 'top-pan balance', 'cotton-wool': 'cotton wool (lets gas out, keeps acid spray in)', 'marble-chips': 'marble chips (calcium carbonate)', acid: 'dilute hydrochloric acid',
    },
  },
  'separating-funnel': {
    title: 'Separating two immiscible liquids', variants: ['two-layers', 'empty'], parts: {
      'separating-funnel': 'separating funnel (separates immiscible liquids, e.g. oil and water)', stopper: 'stopper', tap: 'tap (opened to run off the lower layer)',
      'upper-layer': 'upper layer (the less dense liquid, e.g. oil or paraffin)', 'lower-layer': 'lower layer (the denser liquid, e.g. water)', beaker: 'beaker (collects the lower layer)', 'ring-stand': 'retort stand and ring',
    },
  },
  'apparatus-set': {
    title: 'Laboratory apparatus', items: 'the apparatus drawn, in order (2 to 6 of the part names); label each with a letter', parts: {
      beaker: 'beaker (holds and mixes liquids; its volume marks are only rough)', 'conical-flask': 'conical flask (used in titration; swirling without spilling)', 'round-bottomed-flask': 'round-bottomed flask (heated strongly or evenly, e.g. in distillation)',
      'flat-bottomed-flask': 'flat-bottomed flask (stands on the bench; gas preparation)', 'measuring-cylinder': 'measuring cylinder (measures volumes of liquid, to about 0.5 cm³)', pipette: 'pipette (measures a fixed volume, e.g. 25.0 cm³, accurately)',
      burette: 'burette (delivers a variable volume accurately, to 0.1 cm³, in titration)', 'volumetric-flask': 'volumetric (graduated) flask (makes up a solution of exact volume, e.g. 250 cm³)', 'separating-funnel': 'separating funnel (separates immiscible liquids)',
      'filter-funnel': 'filter funnel (filtration, with filter paper)', 'thistle-funnel': 'thistle funnel (adds liquid to a flask)', 'dropping-funnel': 'dropping (tap) funnel (adds liquid a little at a time)', 'evaporating-basin': 'evaporating basin (evaporates a solution to crystallise a salt)',
      crucible: 'crucible with lid (heats solids strongly)', 'test-tube': 'test tube', 'boiling-tube': 'boiling tube (heats substances; wider and stronger than a test tube)', 'gas-jar': 'gas jar with cover (collects gases)', 'gas-syringe': 'gas syringe (measures the volume of a gas)',
      'bunsen-burner': 'Bunsen burner (heats)', tripod: 'tripod stand (supports apparatus over a burner)', thermometer: 'thermometer (measures temperature)', 'watch-glass': 'watch glass (evaporates small amounts; covers a beaker)', condenser: 'Liebig condenser (cools vapour to liquid)',
    },
  },
  rusting: {
    title: 'Conditions needed for iron to rust', variants: ['three-tubes', 'four-tubes'], parts: {
      'tube-water': 'nail in tap water with air (rusts: both water and oxygen present)', 'tube-boiled': 'nail in boiled water under a layer of oil (does not rust: no oxygen; boiling removed dissolved air, the oil keeps air out)',
      'tube-dry': 'nail in dry air over calcium chloride (does not rust: no water; anhydrous calcium chloride absorbs moisture)', 'tube-salt': 'nail in salt water with air (rusts fastest: salt speeds up rusting)',
      nail: 'iron nail', 'tap-water': 'tap water', oil: 'layer of oil (keeps air out)', 'boiled-water': 'boiled water (dissolved air removed)', 'cotton-wool': 'cotton wool', 'calcium-chloride': 'anhydrous calcium chloride (drying agent)', bung: 'stopper (bung)', 'salt-water': 'salt water',
    },
  },
  'reduction-tube': {
    title: 'Reducing a metal oxide', variants: ['hydrogen-copper-oxide', 'carbon-copper-oxide'], parts: {
      'thistle-funnel': 'thistle funnel', 'dilute-acid': 'dilute hydrochloric (or sulphuric) acid', zinc: 'zinc granules', flask: 'flask (hydrogen generator)', 'combustion-tube': 'combustion tube',
      'copper-oxide': 'copper(II) oxide (black, turns pink-brown as it is reduced to copper)', heat: 'heat', 'water-droplets': 'droplets of water formed (hydrogen is oxidised)', 'burning-gas': 'excess hydrogen burnt at the jet (safety)',
      'boiling-tube': 'boiling tube', mixture: 'mixture of copper(II) oxide and carbon (powdered charcoal)', 'delivery-tube': 'delivery tube', limewater: 'limewater (turns milky: carbon dioxide formed)',
    },
  },
  sublimation: {
    title: 'Separating a mixture by sublimation', variants: ['funnel', 'cold-flask'], parts: {
      mixture: 'mixture (e.g. sodium chloride with iodine or ammonium chloride)', sublimate: 'sublimate (the solid that sublimed and collected on the cold surface: iodine or ammonium chloride)', funnel: 'inverted filter funnel',
      'cotton-wool': 'cotton wool (stops the vapour escaping)', 'evaporating-basin': 'evaporating basin', heat: 'heat', tripod: 'tripod and gauze', flask: 'flask of cold water (cold surface)', 'cold-water': 'cold water', beaker: 'beaker',
    },
  },
  'candle-products': {
    title: 'Products of a burning candle', parts: {
      candle: 'burning candle (wax, a hydrocarbon)', funnel: 'inverted funnel', 'u-tube': 'U-tube', ice: 'ice (cools the gases so water vapour condenses)',
      'water-collected': 'water collected (colourless liquid; turns white anhydrous copper(II) sulphate blue and blue cobalt chloride paper pink)', limewater: 'limewater (turns milky: carbon dioxide)', pump: 'suction pump (draws the gases through)',
    },
  },
  'metals-in-acid': {
    title: 'Metals added to dilute acid', items: 'the metals, one per test tube (2 to 5), e.g. magnesium, zinc, iron, copper', parts: {
      'tube-1': 'first test tube', 'tube-2': 'second test tube', 'tube-3': 'third test tube', 'tube-4': 'fourth test tube', 'tube-5': 'fifth test tube',
      acid: 'dilute hydrochloric acid', metal: 'piece of metal', bubbles: 'bubbles of hydrogen',
    },
  },
  'gas-test-tubes': {
    title: 'Passing a gas through test solutions', items: 'the two solutions, in the order the gas meets them', parts: {
      'gas-in': 'the gas being tested', 'tube-1': 'first test solution', 'tube-2': 'second test solution', 'gas-out': 'gas out',
    },
  },
  'water-baths': {
    title: 'Reactions in water baths at different temperatures', items: 'the condition of each bath (2 to 4), e.g. "hot water (60 °C)", "ice-cold water"', parts: {
      'tube-1': 'first test tube', 'tube-2': 'second test tube', 'tube-3': 'third test tube', 'tube-4': 'fourth test tube',
      'water-bath': 'water bath (keeps the temperature steady)', thermometer: 'thermometer', 'reaction-mixture': 'reaction mixture',
    },
  },
  'crucible-heating': {
    title: 'Heating magnesium in a crucible', parts: {
      crucible: 'crucible', lid: 'lid (lifted now and then to let air in, kept on to stop magnesium oxide smoke escaping)', magnesium: 'magnesium ribbon (coiled)', 'pipeclay-triangle': 'pipeclay triangle', tripod: 'tripod stand', heat: 'heat',
    },
  },
  'crude-oil-column': {
    title: 'Fractional distillation of crude oil', parts: {
      'refinery-gas': 'refinery gas', petrol: 'petrol (gasoline)', kerosene: 'kerosene (paraffin)', diesel: 'diesel', 'lubricating-oil': 'lubricating oil', bitumen: 'bitumen',
      'crude-oil': 'heated crude oil in', column: 'fractionating column',
    },
  },
  // ── Design and Technology (tools, joints, mechanisms) ──
  'claw-hammer': {
    title: 'The claw hammer', parts: {
      face: 'face (striking surface, slightly domed)', head: 'head (drop-forged steel)', eye: 'eye (the hole the handle fits into, wedged tight)', claw: 'claw (for pulling out nails)', handle: 'handle (shaft, ash or hickory)',
    },
  },
  'try-square': {
    title: 'The try square', parts: {
      stock: 'stock (hardwood or cast handle, held against the face edge)', blade: 'blade (steel, marked out at 90° to the stock)', rivet: 'rivet (holds the blade to the stock)', 'face-strip': 'brass face strip (wear strip on the stock)',
    },
  },
  'marking-gauge': {
    title: 'The marking gauge', parts: {
      stem: 'stem (beam)', stock: 'stock (slides along the stem, held against the face edge)', thumbscrew: 'thumbscrew (locks the stock at the set distance)', spur: 'spur (steel pin that scratches the line along the grain)',
    },
  },
  'tenon-saw': {
    title: 'The tenon saw', parts: {
      back: 'back (brass or steel strip that stiffens the blade)', blade: 'blade', teeth: 'teeth (fine, for cutting across the grain and joints)', handle: 'handle', toe: 'toe (front end of the blade)', heel: 'heel (end of the blade nearest the handle)', screw: 'saw screws (hold the handle to the blade)',
    },
  },
  'wood-chisel': {
    title: 'The firmer chisel', parts: {
      handle: 'handle (ash, beech or plastic)', ferrule: 'ferrule (metal ring that stops the handle splitting)', tang: 'tang (fits into the handle)', shoulder: 'shoulder (bolster)', blade: 'blade',
      bevel: 'grinding bevel (25°)', 'cutting-edge': 'cutting edge (honing angle 30°)',
    },
  },
  hacksaw: {
    title: 'The hacksaw', parts: {
      frame: 'frame (adjustable for blade length)', blade: 'blade (teeth pointing forward, away from the handle)', 'wing-nut': 'wing nut (tensions the blade)', pin: 'pin (holds the blade)', handle: 'handle (pistol grip)', teeth: 'teeth (cut on the forward stroke)',
    },
  },
  file: {
    title: 'Parts of a file', parts: {
      tang: 'tang (fits into the handle)', heel: 'heel (shoulder)', face: 'face (the cutting surface)', edge: 'edge (a safe edge has no teeth)', point: 'point (tip)',
    },
  },
  'bench-vice': {
    title: "The woodworker's bench vice", parts: {
      'fixed-jaw': 'fixed jaw (fastened to the bench)', 'moving-jaw': 'moving (sliding) jaw', 'jaw-plate': 'wooden jaw lining (protects the work)', screw: 'main screw', handle: 'tommy bar (handle)', body: 'body', base: 'bench top',
    },
  },
  'odd-leg-calipers': {
    title: 'Odd-leg calipers (jenny calipers)', parts: {
      rivet: 'rivet (joint)', 'scriber-leg': 'scriber leg (straight, pointed)', point: 'scriber point', 'stepped-leg': 'stepped (curved) leg', heel: 'heel (rests against the edge of the work)',
    },
  },
  'wood-screw': {
    title: 'Wood screws', variants: ['countersunk', 'round-head', 'raised-head', 'cross-head'], parts: {
      head: 'head (countersunk heads finish flush; round heads hold thin sheet; raised heads are decorative)', slot: 'slot or cross recess (for the screwdriver)', shank: 'shank (plain, no thread)', thread: 'thread (core and thread)', point: 'gimlet point',
    },
  },
  'three-pin-plug': {
    title: 'The three-pin (13 A) plug, wired', parts: {
      'earth-pin': 'earth pin (top, longest)', 'live-pin': 'live pin (bottom right, through the fuse)', 'neutral-pin': 'neutral pin (bottom left)', fuse: 'cartridge fuse (in the live line)', 'cord-grip': 'cord grip (cable clamp)', cable: 'flexible cable (flex)',
      'earth-wire': 'earth wire (green and yellow)', 'live-wire': 'live wire (brown)', 'neutral-wire': 'neutral wire (blue)',
    },
  },
  'wood-joint': {
    title: 'Wood joints', variants: ['mortise-tenon', 'butt', 'corner-halving', 'cross-halving', 't-halving', 'lap', 'dovetail', 'housing', 'mitre', 'comb'], parts: {
      'piece-a': 'first piece', 'piece-b': 'second piece', shoulder: 'shoulder', cheek: 'cheek', housing: 'housing (trench cut across the grain)',
      tenon: 'tenon', mortise: 'mortise', rail: 'rail (carries the tenon)', stile: 'stile (carries the mortise)',
      tail: 'tail', pin: 'pin', 'tail-board': 'tail board', 'pin-board': 'pin board', shelf: 'shelf', side: 'side (upright)', mitre: 'mitred faces (cut at 45°)', finger: 'fingers (combs)', rebate: 'rebate (a step cut along the end, as deep as the other board is thick)',
    },
  },
  gears: {
    title: 'Gears', variants: ['spur', 'idler', 'rack-and-pinion', 'worm-and-wheel'], parts: {
      driver: 'driver gear (input)', driven: 'driven gear (output, turns the opposite way)', idler: 'idler gear (makes the driven gear turn the same way as the driver; does not change the ratio)', shaft: 'shaft (axle)', teeth: 'teeth',
      pinion: 'pinion (rotary motion)', rack: 'rack (linear motion)', worm: 'worm (driver; one start = one tooth)', 'worm-wheel': 'worm wheel (driven; large speed reduction, turns at 90° to the worm)',
    },
  },
  'cam-follower': {
    title: 'Cam and follower', variants: ['pear', 'eccentric', 'heart', 'snail'], parts: {
      follower: 'follower (moves up and down: reciprocating)', guide: 'guide (keeps the follower vertical)', cam: 'cam (rotary motion)', camshaft: 'camshaft', 'knife-edge': 'knife-edge follower tip',
    },
  },
  'crank-slider': {
    title: 'Crank and slider', parts: {
      crank: 'crank (rotates)', 'connecting-rod': 'connecting rod', slider: 'slider (piston; reciprocating motion)', guide: 'guide (cylinder)', crankshaft: 'crankshaft (pivot)',
    },
  },
  'belt-pulley': {
    title: 'Belt and pulley drive', variants: ['open', 'crossed'], parts: {
      'driver-pulley': 'driver pulley (input)', 'driven-pulley': 'driven pulley (output)', belt: 'belt (open belt: same direction; crossed belt: opposite direction)', shaft: 'shaft',
    },
  },
  'chain-sprocket': {
    title: 'Chain and sprocket', parts: {
      'driver-sprocket': 'driver sprocket (chain wheel, pedals)', 'driven-sprocket': 'driven sprocket (rear wheel)', chain: 'chain (both sprockets turn the same way; does not slip)',
    },
  },
  linkage: {
    title: 'Linkages', variants: ['reverse-motion', 'parallel-motion', 'bell-crank'], parts: {
      input: 'input (effort)', output: 'output', 'fixed-pivot': 'fixed pivot', 'moving-pivot': 'moving pivot', link: 'link',
      'bell-crank': 'bell crank (turns the motion through 90°)', pivot: 'fixed pivot',
    },
  },
  screwdriver: {
    title: 'Screwdrivers', variants: ['flat', 'cross'], parts: {
      handle: 'handle (fluted for grip)', ferrule: 'ferrule', shank: 'shank (blade)', tip: 'tip (flat for slotted screws; cross for cross-head screws)',
    },
  },
  hammer: {
    title: 'Hammers', variants: ['ball-pein', 'cross-pein', 'mallet'], parts: {
      face: 'face (striking end)', head: 'head', eye: 'eye (holds the handle)', pein: 'pein (ball pein: shaping metal and riveting; cross pein: starting small nails)', handle: 'handle (shaft)', wedge: 'wedge (keeps the head tight)',
    },
  },
  chisel: {
    title: 'Chisels', variants: ['bevel-edge', 'mortise', 'cold'], parts: {
      handle: 'handle', ferrule: 'ferrule', shoulder: 'shoulder (bolster)', blade: 'blade', bevel: 'grinding bevel', 'cutting-edge': 'cutting edge',
      section: 'cross-section (bevel-edged sides reach into corners; a thick square mortise chisel resists levering; a cold chisel is a hexagonal steel bar)', head: 'head (struck with a hammer; grind off any mushrooming)', body: 'body',
    },
  },
  'marking-knife': {
    title: 'The marking knife', parts: { handle: 'handle', blade: 'blade', bevel: 'bevel (ground on one side only)', point: 'point (cuts a fine line across the grain)' },
  },
  'combination-square': {
    title: 'The combination square', parts: {
      rule: 'steel rule (blade)', stock: 'stock (head)', 'face-45': '45° face (for mitres)', 'spirit-level': 'spirit level', 'locking-nut': 'locking nut', scriber: 'scriber',
    },
  },
  saw: {
    title: 'Saws', variants: ['rip', 'cross-cut', 'coping'], parts: {
      blade: 'blade', teeth: 'teeth', handle: 'handle', toe: 'toe', heel: 'heel', 'teeth-enlarged': 'teeth enlarged (rip: chisel-shaped, cuts along the grain; cross-cut: knife points, cuts across the grain)',
      frame: 'frame (U-shaped spring steel)', pin: 'pin (holds the thin blade; the blade can be turned to cut curves)',
    },
  },
  'tin-snips': {
    title: 'Straight tin snips', parts: { blade: 'blade (jaw)', 'cutting-edge': 'cutting edge', pivot: 'pivot (bolt or rivet)', handle: 'handle (with grips)' },
  },
  pincers: {
    title: 'Pincers', parts: { jaws: 'jaws (grip and lever out nails)', pivot: 'pivot', handle: 'handle', 'tack-lifter': 'tack lifter (claw)' },
  },
  'countersink-bit': {
    title: 'The countersink bit', parts: { shank: 'shank (held in the drill chuck)', head: 'cutting head (90° cone)', 'cutting-edge': 'cutting edges (flutes)' },
  },
  'machine-vice': {
    title: 'The machine (drill) vice', parts: {
      base: 'base', slot: 'slot (to bolt the vice to the drill table)', 'fixed-jaw': 'fixed jaw', 'moving-jaw': 'moving jaw', 'jaw-plate': 'hardened jaw plates', screw: 'screw', handle: 'handle (tommy bar)', work: 'work held for drilling',
    },
  },
  hinge: {
    title: 'Hinges', variants: ['butt', 'piano', 'tee'], parts: {
      leaf: 'leaf (flap)', knuckle: 'knuckle', pin: 'pin', 'screw-hole': 'countersunk screw hole', strap: 'long strap (fixed to the door or gate)',
    },
  },
  rivet: {
    title: 'Rivets', variants: ['snap-head', 'countersunk', 'pop'], parts: {
      head: 'head', body: 'shank (body)', tail: 'tail (closed to hold the sheets)', sheet: 'metal sheets being joined', mandrel: 'mandrel (pulled by the pop-rivet gun, then snaps off)',
    },
  },
  'nut-bolt': {
    title: 'Nuts and bolts', variants: ['bolt-nut', 'coach-bolt', 'exploded'], parts: {
      head: 'head', shank: 'shank (plain part)', thread: 'thread', washer: 'washer (spreads the load, protects the surface)', nut: 'nut', plates: 'parts being joined',
      'square-neck': 'square neck (grips the wood so the bolt does not turn)', bolt: 'bolt', 'member-a': 'first member', 'member-b': 'second member', 'centre-line': 'centre line (all the parts line up on it)',
    },
  },
  'circuit-symbols': {
    title: 'Circuit symbols', items: 'the symbols to show (up to 20), from the part keys, e.g. ["ldr","thermistor","led","transistor"]; leave out for all of them', parts: {
      cell: 'cell', battery: 'battery', lamp: 'lamp', switch: 'switch (open)', 'push-switch': 'push switch', resistor: 'resistor', 'variable-resistor': 'variable resistor',
      ldr: 'light-dependent resistor (LDR)', thermistor: 'thermistor', diode: 'diode', led: 'light-emitting diode (LED)', fuse: 'fuse', motor: 'motor', buzzer: 'buzzer',
      capacitor: 'capacitor', transistor: 'transistor (NPN)', relay: 'relay', voltmeter: 'voltmeter', ammeter: 'ammeter',
    },
  },
  'transistor-circuit': {
    title: 'Transistor switching circuit', variants: ['light-sensor', 'heat-sensor', 'relay-motor'], parts: {
      battery: 'battery', 'variable-resistor': 'variable resistor (sets the sensitivity)', ldr: 'light-dependent resistor (resistance rises in the dark, turning the transistor on)',
      thermistor: 'thermistor (resistance falls when hot, turning the transistor on)', 'base-resistor': 'base resistor (protects the transistor)', transistor: 'transistor (an electronic switch)',
      led: 'LED (lights when the transistor is on)', 'led-resistor': 'resistor (limits the LED current)', buzzer: 'buzzer (sounds the alarm)', 'relay-coil': 'relay coil',
      diode: 'diode (protects the transistor from the coil)', 'relay-contacts': 'relay contacts (switch the motor circuit)', motor: 'motor (e.g. opens an automatic gate)', 'motor-supply': 'separate supply for the motor',
    },
  },
  structure: {
    title: 'Frame structures', variants: ['roof-truss', 'bridge-truss', 'wall-bracket', 'tank-stand'], parts: {
      rafter: 'rafter', 'tie-beam': 'tie beam (in tension)', 'king-post': 'king post', strut: 'strut (in compression)', gusset: 'gusset plate (strengthens the joint)', wall: 'wall',
      'top-member': 'top member (in compression)', 'bottom-member': 'bottom member (in tension)', diagonal: 'diagonal member (triangulation)', 'fixed-support': 'fixed (pinned) support', 'roller-support': 'roller support (allows expansion)', load: 'load',
      tie: 'tie (in tension)', joint: 'joint', tank: 'water tank', platform: 'platform', leg: 'leg', brace: 'diagonal brace (triangulation stops the frame swaying)', rail: 'rail', footing: 'concrete footing',
    },
  },
  'car-brake': {
    title: 'Hydraulic brake of a car', parts: {
      pedal: 'brake pedal (a lever)', pivot: 'pivot (fulcrum)', 'master-cylinder': 'master cylinder', 'brake-fluid': 'brake fluid (cannot be compressed: passes the pressure on)', pipe: 'brake pipe',
      'wheel-cylinder': 'wheel cylinder (slave cylinder: its two pistons push the shoes out)', 'brake-shoe': 'brake shoe', lining: 'friction lining', drum: 'brake drum (turns with the wheel)', 'return-spring': 'return spring (pulls the shoes off when the pedal is released)',
    },
  },
  windlass: {
    title: 'The windlass (wheel and axle)', parts: {
      handle: 'handle', crank: 'crank (the effort turns a large circle)', drum: 'drum (the axle the rope winds on)', rope: 'rope', load: 'load (bucket)', support: 'support (bearing)',
    },
  },
  'safety-signs': {
    title: 'Safety signs', items: 'the signs to show (up to 8), from the part keys; leave out for all of them', parts: {
      'eye-protection': 'eye protection must be worn (mandatory sign: blue circle)', 'ear-protection': 'ear protection must be worn (mandatory sign)', 'no-smoking': 'no smoking (prohibition sign: red circle and bar)',
      'electric-shock': 'danger of electric shock (warning sign: yellow triangle)', flammable: 'flammable material (warning sign)', 'first-aid': 'first aid (safe condition sign: green square)',
      'fire-extinguisher': 'fire extinguisher (fire equipment sign: red square)', recycling: 'recycling symbol (the material can be recycled)',
    },
  },
  orthographic: {
    title: 'Orthographic projection', variants: ['frustum', 'cone', 'cylinder', 'square-pyramid', 'pyramid-frustum', 'hexagonal-prism', 'truncated-cylinder', 'intersecting-cylinders'], parts: {
      'base-diameter': 'base diameter', 'top-diameter': 'top diameter', diameter: 'diameter', height: 'height', base: 'length of the side of the base', top: 'length of the side of the top',
      'across-flats': 'distance across the flats', 'short-height': 'height of the short side (where the cutting plane meets it)',
      'main-diameter': 'diameter of the main pipe', 'main-length': 'length of the main pipe', 'branch-diameter': 'diameter of the branch pipe', 'branch-height': 'height of the branch above the axis of the main pipe',
    },
  },
  // ── Food and Nutrition, Hospitality Management ──
  'table-cover': {
    title: 'Laying a table cover', variants: ['lunch', 'breakfast', 'a-la-carte'], parts: {
      'main-fork': 'main fork (joint fork, on the left)', 'main-knife': 'main knife (joint knife: on the right, blade facing the plate)', 'soup-spoon': 'soup spoon (outside the knife: used first)',
      'dessert-spoon': 'dessert spoon (above the cover, handle to the right)', 'dessert-fork': 'dessert fork (above the cover, handle to the left)', 'side-plate': 'side plate (for bread, on the left)',
      'side-knife': 'side knife (on the side plate)', 'water-glass': 'water glass (above the tip of the knife)', napkin: 'napkin (serviette)', cruet: 'cruet (salt and pepper)',
      'cereal-spoon': 'cereal spoon', 'cup-saucer': 'cup and saucer (handle to the right)', teaspoon: 'teaspoon (on the saucer)', 'fish-fork': 'fish fork', 'fish-knife': 'fish knife', 'wine-glass': 'wine glass',
    },
  },
  'heat-transfer': {
    title: 'Heat transfer in cooking', parts: {
      conduction: 'conduction (heat passes through the metal of the pan)', convection: 'convection currents (heated water rises, cooler water sinks)', radiation: 'radiation (heat rays from the grill)',
      saucepan: 'saucepan (metal: a good conductor)', handle: 'handle (wood or plastic: a poor conductor, safe to hold)', lid: 'lid (keeps the heat in)', water: 'water', flame: 'heat source (gas flame)', grill: 'grill element', bread: 'bread being toasted',
    },
  },
  'wheat-grain': {
    title: 'Longitudinal section of a wheat grain', parts: {
      bran: 'bran (outer layers: dietary fibre, B vitamins; removed in white flour)', 'aleurone-layer': 'aleurone layer (protein, B vitamins)', endosperm: 'endosperm (starch and protein, gluten; white flour comes from it)',
      germ: 'germ (embryo: fat, protein, vitamin E and B vitamins)', beard: 'beard (brush hairs)',
    },
  },
  'hen-egg': {
    title: "Structure of a hen's egg", parts: {
      shell: 'shell (calcium carbonate, porous)', 'shell-membrane': 'shell membranes', 'air-space': 'air space (at the broad end; grows as the egg gets older)', 'thin-white': 'thin (outer) white', 'thick-white': 'thick white (albumen)',
      yolk: 'yolk (fat, protein, iron, vitamins A and D)', 'yolk-membrane': 'yolk (vitelline) membrane', chalaza: 'chalaza (twisted cord that holds the yolk in the centre)', 'germinal-disc': 'germinal disc',
    },
  },
  'kitchen-layout': {
    title: 'Kitchen layout and the work triangle', variants: ['l-shape', 'u-shape', 'galley', 'single-line', 'island'], parts: {
      sink: 'sink (under the window)', cooker: 'cooker (stove)', fridge: 'refrigerator', worktop: 'worktop (work surface)', 'work-triangle': 'work triangle (sink, cooker and fridge close together: saves time and energy)',
      door: 'door', window: 'window', 'island-unit': 'island unit',
    },
  },
  refrigerator: {
    title: 'Storing food in a refrigerator', parts: {
      freezer: 'freezer (frozen foods, ice: -18 °C)', 'drip-tray': 'drip (chiller) tray', 'upper-shelf': 'upper shelf (cooked foods, dairy products, leftovers covered)', 'lower-shelf': 'lowest shelf (raw meat and fish, covered, so they cannot drip onto other food)',
      crisper: 'crisper (salad drawer: vegetables and fruit)', 'egg-rack': 'egg rack', 'door-rack': 'door racks (milk, drinks, butter)', 'door-seal': 'door seal (rubber gasket: keeps the cold in)', thermostat: 'thermostat (keeps 1–5 °C)',
    },
  },
  'pressure-cooker': {
    title: 'The pressure cooker', parts: {
      lid: 'lid (locks onto the body)', gasket: 'gasket (rubber sealing ring)', 'weight-valve': 'weight (pressure regulator)', 'vent-pipe': 'vent pipe', 'safety-valve': 'safety valve (releases steam if the vent is blocked)',
      'lid-handle': 'lid handle', 'body-handle': 'body handle', body: 'body (pan)', trivet: 'trivet (separator: keeps food out of the water)', water: 'water (makes steam under pressure)', base: 'thick base (spreads the heat evenly)',
    },
  },
  'food-pyramid': {
    title: 'The food pyramid', items: 'the levels from the base (eat most) to the top (eat least), 3 to 5, e.g. "Cereals, roots and tubers"', parts: {
      'level-1': 'base level (eat most)', 'level-2': 'second level', 'level-3': 'third level', 'level-4': 'fourth level', 'level-5': 'fifth level',
    },
  },
  glassware: {
    title: 'Glassware used in food and beverage service', parts: {
      'water-goblet': 'water goblet', 'wine-glass': 'wine glass', 'champagne-flute': 'champagne flute (sparkling wine)', 'brandy-balloon': 'brandy balloon (snifter)', 'cocktail-glass': 'cocktail glass',
      highball: 'highball glass (long drinks)', tumbler: 'old-fashioned tumbler (spirits on ice)', 'beer-mug': 'beer mug (tankard)',
    },
  },
  'face-shape': {
    title: 'Face shapes (face mapping)', variants: ['oval', 'round', 'square', 'heart', 'oblong', 'diamond'], parts: {
      forehead: 'forehead', 't-zone': 'T-zone (forehead and nose: often oily)', cheekbones: 'cheekbones (widest part of a diamond face)', jawline: 'jawline', chin: 'chin',
    },
  },
  'hair-shaft': {
    title: 'Structure of a hair', parts: {
      cuticle: 'cuticle (overlapping scales; protects the hair)', cortex: 'cortex (gives strength and elasticity; permanent dye works here)', medulla: 'medulla (soft core)', melanin: 'melanin (natural colour pigment in the cortex)',
    },
  },
  nail: {
    title: 'Structure of the nail', variants: ['top', 'section'], parts: {
      'nail-plate': 'nail plate (body)', 'free-edge': 'free edge', lunula: 'lunula (half-moon)', cuticle: 'cuticle (eponychium)', 'nail-wall': 'nail wall (side fold)',
      'nail-bed': 'nail bed', matrix: 'matrix (where the nail grows from)', hyponychium: 'hyponychium', 'nail-root': 'nail root',
    },
  },
  'care-symbols': {
    title: 'Laundry care symbols', parts: {
      'wash-40': 'machine wash at 40 °C', 'hand-wash': 'hand wash only', 'do-not-wash': 'do not wash', bleach: 'may be bleached', 'do-not-bleach': 'do not bleach',
      'iron-cool': 'iron on a cool setting', 'iron-hot': 'iron on a hot setting', 'do-not-iron': 'do not iron', 'tumble-dry': 'may be tumble dried', 'do-not-tumble-dry': 'do not tumble dry',
      'dry-clean': 'dry clean', 'do-not-dry-clean': 'do not dry clean',
    },
  },
  // ── Agricultural Science ──
  'mouldboard-plough': {
    title: 'An animal-drawn mouldboard plough', parts: {
      hitch: 'hitch (clevis; the chain from the yoke is attached here)', beam: 'beam', 'depth-wheel': 'depth (land) wheel (controls the depth of ploughing)',
      standard: 'standard (leg; joins the body to the beam)', frog: 'frog (the frame the share, mouldboard and landside are fixed to)',
      mouldboard: 'mouldboard (lifts and turns the furrow slice)', share: 'share (cuts the furrow slice)', landside: 'landside (presses against the furrow wall to steady the plough)',
      handles: 'handles (for steering and controlling the depth)',
    },
  },
  cultivator: {
    title: 'An animal-drawn cultivator', parts: {
      hitch: 'hitch (clevis)', 'depth-wheel': 'depth wheel', 'adjusting-lever': 'depth-adjusting lever', frame: 'frame (beam)', tine: 'tine (spring tine)',
      sweep: 'sweep (duck-foot share; cuts weeds and loosens the soil)', handles: 'handles',
    },
  },
  'disc-plough': {
    title: 'A tractor-drawn disc plough', parts: {
      headstock: 'headstock (attaches the plough to the tractor)', 'top-link': 'top-link point (three-point linkage)', 'lower-link': 'lower-link point (three-point linkage)',
      frame: 'frame', disc: 'concave disc (cuts and turns the soil)', scraper: 'scraper (keeps soil from sticking to the disc)', 'furrow-wheel': 'rear furrow wheel (steadies the plough against side pressure)',
    },
  },
  'four-stroke-engine': {
    title: 'The four-stroke petrol engine', variants: ['cycle', 'induction', 'compression', 'power', 'exhaust', 'diesel'], parts: {
      induction: 'induction (intake) stroke (inlet valve open; the piston moves down and draws in the fuel–air mixture)',
      compression: 'compression stroke (both valves closed; the piston moves up and compresses the mixture)',
      power: 'power stroke (the spark ignites the mixture; both valves closed; the burning gases push the piston down)',
      exhaust: 'exhaust stroke (exhaust valve open; the piston moves up and pushes out the burnt gases)',
      'inlet-valve': 'inlet valve', 'exhaust-valve': 'exhaust valve', 'inlet-port': 'inlet port (manifold)', 'exhaust-port': 'exhaust port (manifold)',
      'spark-plug': 'spark plug (petrol engine)', injector: 'fuel injector (diesel engine; no spark plug: the air is compressed until hot enough to ignite the fuel)',
      'combustion-chamber': 'combustion chamber', cylinder: 'cylinder', piston: 'piston', 'piston-rings': 'piston rings', 'connecting-rod': 'connecting rod', crankshaft: 'crankshaft',
    },
  },
  'ruminant-stomach': {
    title: 'The stomach of a ruminant', parts: {
      oesophagus: 'oesophagus (gullet)', rumen: 'rumen (microbes digest cellulose; food is stored and later brought back up as cud)',
      reticulum: 'reticulum (honeycomb; forms the cud and traps heavy objects)', omasum: 'omasum (many leaves; absorbs water)', abomasum: 'abomasum (true stomach; digestion by enzymes)',
      'small-intestine': 'small intestine',
    },
  },
  'hen-digestive': {
    title: 'The digestive system of a hen', parts: {
      beak: 'beak', oesophagus: 'oesophagus', crop: 'crop (stores and softens food)', proventriculus: 'proventriculus (glandular stomach; secretes digestive juices)',
      gizzard: 'gizzard (grinds food with grit)', liver: 'liver', duodenum: 'duodenum', pancreas: 'pancreas', 'small-intestine': 'small intestine (ileum)',
      caeca: 'caeca (bacteria digest fibre here)', 'large-intestine': 'large intestine (rectum)', cloaca: 'cloaca', vent: 'vent',
    },
  },
  'root-systems': {
    title: 'Root systems of maize and groundnut', variants: ['both', 'fibrous', 'tap'], parts: {
      'maize-plant': 'maize (a monocotyledon with a fibrous root system)', 'groundnut-plant': 'groundnut (a dicotyledon and legume with a tap root system)',
      'fibrous-roots': 'fibrous roots (many roots of about the same size)', 'prop-roots': 'prop (adventitious) roots (support the stem)',
      'tap-root': 'tap root (main root)', 'lateral-roots': 'lateral roots', 'root-nodules': 'root nodules (contain nitrogen-fixing Rhizobium bacteria)',
      'soil-level': 'soil level', stem: 'stem',
    },
  },
  'vegetative-propagation': {
    title: 'Vegetative propagation', variants: ['layering', 'grafting', 'budding'], parts: {
      'parent-plant': 'parent plant', 'bent-stem': 'stem bent down to the soil', peg: 'peg (holds the stem in the soil)', wound: 'wound (cut where the roots form)',
      'new-roots': 'new roots', 'shoot-tip': 'shoot tip (grows into the new plant)', soil: 'soil',
      scion: 'scion (a shoot of the wanted variety)', rootstock: 'rootstock (stock)', union: 'graft union', tape: 'grafting tape', bud: 'bud',
      'bud-shield': 'bud shield (a bud with a piece of bark)', 't-cut': 'T-shaped cut in the bark', tie: 'tie (budding tape)',
    },
  },
  'soil-sedimentation': {
    title: 'Soil shaken with water and left to settle', parts: {
      humus: 'humus (organic matter, floating)', water: 'water', clay: 'clay (finest particles; settle last)', silt: 'silt', sand: 'sand',
      gravel: 'gravel and stones (heaviest; settle first)', 'measuring-cylinder': 'measuring cylinder',
    },
  },
  'soil-capillarity': {
    title: 'Capillarity in different soils', items: 'the names of the soils in the tubes, e.g. ["sand","loam","clay"] or ["X","Y","Z"]; the water rises highest in the last one', parts: {
      'glass-tube': 'glass tube', soil: 'dry soil', 'cotton-wool': 'cotton wool (holds the soil in)', 'capillary-rise': 'height the water has risen by capillarity', water: 'water in the trough',
    },
  },
  'maize-crib': {
    title: 'A raised maize store (crib)', parts: {
      roof: 'thatched roof (a wide overhang keeps rain off)', 'slatted-wall': 'slatted walls (let air through to dry the maize)', cobs: 'maize cobs',
      floor: 'raised floor', 'rat-guard': 'rat guard (stops rats climbing the legs)', leg: 'leg (raises the store off damp ground, away from termites)',
    },
  },
  'knapsack-sprayer': {
    title: 'A knapsack sprayer', parts: {
      tank: 'tank', lid: 'lid (filler cap with strainer)', strap: 'shoulder strap', pump: 'pump (pressure chamber)', lever: 'pump lever (handle)',
      hose: 'hose (delivery tube)', 'cut-off-valve': 'cut-off (trigger) valve', lance: 'lance', nozzle: 'nozzle (breaks the liquid into fine droplets)',
    },
  },
  'top-bar-hive': {
    title: 'A top-bar beehive (end view)', parts: {
      roof: 'roof', 'top-bar': 'top bar (the bees build a comb down from each bar)', comb: 'comb', 'hive-body': 'hive body (sloping sides)',
      entrance: 'entrance', stand: 'stand', 'ant-guard': 'ant guard (grease or water)',
    },
  },
  'fish-pond': {
    title: 'A fish pond (cross-section)', parts: {
      inlet: 'inlet pipe', screen: 'screen (keeps out wild fish and debris)', dyke: 'dyke (embankment)', water: 'water', fish: 'fish (e.g. tilapia)',
      'pond-bottom': 'pond bottom (slopes towards the outlet)', monk: 'monk (standpipe; controls the water level)', outlet: 'outlet (drain pipe)',
    },
  },
  // ── Art and Design ──
  'perspective-scene': {
    title: 'A picture showing perspective', variants: ['landscape', 'one-point', 'two-point'], parts: {
      horizon: 'horizon line (eye level)', background: 'background', 'middle-ground': 'middle ground', foreground: 'foreground',
      overlapping: 'overlapping (one object in front of another shows depth)', diminishing: 'diminishing size (objects smaller with distance)',
      'aerial-perspective': 'aerial perspective (distant hills paler and less detailed)', hatching: 'hatching (line shading on the post)', path: 'path narrowing to the horizon',
      'vanishing-point': 'vanishing point', orthogonals: 'orthogonals (lines going back to the vanishing point)', road: 'road',
      'left-vanishing-point': 'left vanishing point', 'right-vanishing-point': 'right vanishing point', 'leading-edge': 'leading edge (the nearest corner)', 'eye-level': 'eye level',
    },
  },
  'shading-techniques': {
    title: 'Shading techniques', variants: ['techniques', 'tonal-scale', 'sphere'], parts: {
      hatching: 'hatching', 'cross-hatching': 'cross-hatching', stippling: 'stippling (dots)', blending: 'blending (smudging)', scumbling: 'scumbling (small circles)', 'contour-shading': 'contour shading',
      white: 'white (lightest value)', 'mid-tone': 'mid-tone', black: 'black (darkest value)',
      'light-source': 'light source', highlight: 'highlight', 'light-side': 'light side', 'core-shadow': 'core shadow', 'reflected-light': 'reflected light', 'cast-shadow': 'cast shadow',
    },
  },
  'colour-wheel': {
    title: 'The colour wheel', parts: {
      yellow: 'yellow (primary)', 'yellow-orange': 'yellow-orange (tertiary)', orange: 'orange (secondary)', 'red-orange': 'red-orange (tertiary)', red: 'red (primary)',
      'red-violet': 'red-violet (tertiary)', violet: 'violet (secondary)', 'blue-violet': 'blue-violet (tertiary)', blue: 'blue (primary)', 'blue-green': 'blue-green (tertiary)',
      green: 'green (secondary)', 'yellow-green': 'yellow-green (tertiary)',
    },
  },
  loom: {
    title: 'A frame loom', parts: {
      frame: 'loom frame', warp: 'warp (threads stretched lengthwise on the loom)', weft: 'weft (thread passed over and under the warp)', 'woven-cloth': 'woven cloth (plain weave)',
      'shed-stick': 'shed stick (lifts alternate warp threads)', shuttle: 'shuttle (needle) carrying the weft',
    },
  },
  'pattern-repeats': {
    title: 'Pattern repeats of one motif', variants: ['all', 'block', 'half-drop', 'mirror'], parts: {
      motif: 'motif (the unit that is repeated)', block: 'block (full-drop) repeat', 'half-drop': 'half-drop (brick) repeat', mirror: 'mirror repeat',
    },
  },
};

/** All scene names, for prompts and checks. */
export const SCENE_NAMES = Object.keys(SCENES);

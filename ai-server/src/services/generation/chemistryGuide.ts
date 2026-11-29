/**
 * Chemistry teaching guide: what the generator needs to know about each
 * sub-topic of the O Level Chemistry syllabus (CDC 2024, Forms 1–4) to write a
 * good lesson plan, scheme of work, homework, remedial work, learner notes or
 * test, and how ECZ examines it.
 *
 * Built in November 2026 from:
 *   - the syllabus (19 topics, 83 sub-topics; codes as read by SyllabusParser;
 *     topic 1.5 has no name in the printed syllabus);
 *   - the 16 ECZ Chemistry 5070 papers in Desktop\paspapers (Paper 1: 8 papers,
 *     320 questions; Paper 2: 8 papers, 96 questions, 2016–2026).
 *   See CHEMISTRY_STUDY.md in the project folder for the full findings.
 *
 * How it is used: buildUserMessage (prompts.ts) adds a "CHEMISTRY GUIDE" block
 * to every Chemistry prompt, with the entries for the sub-topics being taught
 * and the rules for that kind of document. remedialWork.ts adds the
 * sub-topic's common mistakes to a remedial plan. It works like physicsGuide.ts.
 *
 * To improve it: edit the wording below and restart the AI server. Keep every
 * entry short; the model reads all of them for a scheme of work.
 */

export interface ChemistryEntry {
  /** Syllabus sub-topic code (Form = first digit). */
  code: string;
  name: string;
  /** Facts, equations, rules and formulae learners must know. */
  facts?: string;
  /** A practical or demonstration that works in a school with a small laboratory, with improvised materials. */
  practical: string;
  /** Safety points for the practical, when there are any. */
  safety?: string;
  /** Mistakes and misconceptions learners commonly have (for remedial work and "watch out" notes). */
  mistakes: string;
  /** How ECZ examines it in Paper 1 (multiple choice) and Paper 2 (structured), from the 2016–2026 papers. */
  ecz: string;
  /** A real-life Zambian context for hooks and questions. */
  context: string;
}

export const CHEMISTRY_ENTRIES: ChemistryEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  {
    code: "1.1.1", name: "Branches of Chemistry",
    practical: "Card sort: groups place everyday examples (soap making, fertiliser testing, copper smelting, food preservation, medicine) under organic, inorganic, physical, analytical and biochemistry.",
    mistakes: "Thinking chemistry only happens in a laboratory; mixing up analytical (what and how much is there) with physical chemistry (energy and rates).",
    ecz: "Not examined directly in Papers 1 and 2; useful as a CBC introduction.",
    context: "Chemists at Konkola Copper Mines, ZAMRA medicines testing, ZABS checking food and fuel quality.",
  },
  {
    code: "1.1.2", name: "Importance of Chemistry",
    practical: "Learners bring labels from home (soap, cooking oil, fertiliser, medicine) and list the chemicals and what each is for.",
    mistakes: "Seeing chemicals only as harmful; not linking chemistry to farming, water treatment and medicine.",
    ecz: "Not examined directly; contexts reappear in Paper 2 (\"State one use of …\").",
    context: "Water chlorination by Lusaka Water, fertiliser (D-compound, urea) for maize, chloroquine and ARVs.",
  },
  {
    code: "1.1.3", name: "Safety and Waste Management in the Laboratory",
    practical: "Hazard-symbol matching with real or printed bottle labels (corrosive, flammable, toxic, oxidising, irritant); role-play dealing with an acid or alkali spill (neutralise, dilute with plenty of water, clean up).",
    safety: "Goggles when heating or using acids and alkalis; point test tubes away from people; never smell gases directly (waft); add acid to water, never water to acid.",
    mistakes: "Pouring water on concentrated acid; pouring organic solvents down the sink; tasting or sniffing directly.",
    ecz: "Paper 2 A1 often: why laboratories have rough floors, what to do when a bottle of sodium hydroxide breaks (one precaution with a reason), the meaning of a laboratory rule.",
    context: "A school laboratory with a sand bucket and fire blanket; safe disposal of mercury and lead waste.",
  },
  {
    code: "1.1.4", name: "Apparatus and Equipment in Chemistry",
    facts: "Measuring a volume: burette (to 0.1 cm³, variable volume), pipette (one fixed exact volume), measuring cylinder (approximate), volumetric flask (making up a solution); gas syringe for gas volumes; a round-bottomed flask, beaker and conical flask do NOT measure volume.",
    practical: "Apparatus stations: learners name and sketch each piece, measure 25.0 cm³ with a pipette and with a measuring cylinder and compare; read a burette at eye level to the bottom of the meniscus.",
    safety: "Clamp flasks before heating; use a pipette filler, never mouth suction.",
    mistakes: "Reading the meniscus from above; thinking a beaker measures accurately; calling a burette a pipette.",
    ecz: "Paper 1 Q3 almost every year: which apparatus measures 15.6 cm³ / an exact volume / is NOT used to measure volume. Paper 2: \"Name the apparatus labelled A and B\" on a set-up.",
    context: "Improvised apparatus: plastic bottles cut as beakers, syringes from the clinic as droppers and gas syringes.",
  },
  {
    code: "1.2.1", name: "States and Basic units of matter",
    facts: "Basic units: atoms (metals, noble gases, carbon), molecules (water, CO₂, O₂, sugar), ions (salts such as NaCl).",
    practical: "Particle models with beans or bottle tops in a tray for solid, liquid and gas; sort substances into atoms, molecules and ions.",
    mistakes: "Saying particles of a solid do not move; calling salt molecular; drawing gas particles touching.",
    ecz: "Paper 1 Q1 often: basic particles of argon, salt and water (atoms, ions, molecules); particles of copper at r.t.p. Diagrams of particle arrangement.",
    context: "Ice blocks melting at a market stall; steam from a nshima pot.",
  },
  {
    code: "1.2.2", name: "Kinetic theory of matter",
    facts: "Diffusion is the random movement of particles from high to low concentration; lighter (lower Mr) gases diffuse faster; higher temperature = faster.",
    practical: "Potassium permanganate crystal in water (cold and hot beakers); ammonia and hydrochloric acid on cotton wool at the ends of a long glass tube: the white ring of ammonium chloride forms nearer the HCl end.",
    safety: "Use concentrated ammonia and HCl in a fume cupboard or outdoors, with stoppers.",
    mistakes: "Thinking particles expand when heated (they move faster and further apart); saying heavier gases diffuse faster; saying diffusion stops when evenly mixed (particles keep moving).",
    ecz: "Every Paper 1 (Q1–2): test tubes in hot and cold water, U-tube with two gases (equal levels = equal Mr), which gas diffuses fastest. Paper 2 A1: explain diffusion of ammonia's smell; effect of temperature.",
    context: "Smell of frying kapenta spreading through a house; perfume in a classroom.",
  },
  {
    code: "1.2.3", name: "Heating and Cooling curves of matter",
    facts: "Flat parts: change of state at constant temperature (energy breaks or forms forces between particles): melting/freezing point and boiling point.",
    practical: "Heat ice to boiling, recording temperature every 30 s; or let melted candle wax (or naphthalene substitute: stearic acid) cool in a boiling tube; plot temperature against time.",
    safety: "Stir gently with the thermometer clamped; hot wax burns.",
    mistakes: "Thinking temperature rises during melting; reading the melting point at the start of the slope instead of the flat part.",
    ecz: "Paper 1: changes of state diagram (which change involves condensation and freezing). Paper 2 A2: heating curve with labelled A–D: states at A and C, melting and boiling points, movement of particles, what happens on the flat part.",
    context: "Water boiling at about 96 °C in high places like Mbala; shea butter melting in the sun.",
  },
  {
    code: "1.3.1", name: "Elements",
    practical: "Display of elements available locally (copper wire, aluminium foil, carbon/charcoal, iron nails, sulphur): classify as metal or non-metal by appearance, conductivity (simple circuit) and malleability.",
    mistakes: "Calling an alloy (brass) an element; thinking all elements are solids.",
    ecz: "Paper 1: which mixture contains elements only; particle diagrams of elements.",
    context: "Copper and cobalt from the Copperbelt; gold at Kasenseli; manganese at Mansa.",
  },
  {
    code: "1.3.2", name: "Compounds",
    practical: "Heat iron filings with sulphur (in a fume cupboard): compare the product with the mixture (magnet, appearance).",
    safety: "Sulphur dioxide may form; heat in a well-ventilated place.",
    mistakes: "Thinking a compound keeps the properties of its elements; thinking compounds can be separated physically.",
    ecz: "Paper 1: particle diagrams (element, compound, mixture); \"2N and N₂\" (Paper 2 2020).",
    context: "Common salt, water, limestone (CaCO₃) from Ndola, copper sulphate in the laboratory.",
  },
  {
    code: "1.3.3", name: "Mixtures",
    practical: "Make and separate a mixture of sand, salt and iron filings (magnet, dissolve, filter, evaporate).",
    mistakes: "Thinking a solution is a compound; saying mixtures have fixed composition.",
    ecz: "Paper 1: which is a mixture/pure compound; air as a mixture.",
    context: "Air, sea water, soil, crude oil, brass.",
  },
  {
    code: "1.3.4", name: "Physical and Chemical changes",
    practical: "Stations: melting wax, dissolving sugar, burning a match, rusting nail (set up a week earlier), adding vinegar to baking soda; learners decide physical or chemical and give evidence (new substance, energy change, hard to reverse).",
    mistakes: "Calling dissolving a chemical change; calling all colour changes chemical.",
    ecz: "Paper 1: which change is chemical/physical; classify a reaction type.",
    context: "Cooking an egg, making nshima, burning charcoal, rusting roofing sheets.",
  },
  {
    code: "1.3.5", name: "Criteria of Purity",
    facts: "A pure substance has a sharp, fixed melting and boiling point; impurities lower the melting point and raise the boiling point and widen the range; one spot on a chromatogram.",
    practical: "Compare the boiling point of pure water and salty water; melting of pure and impure ice (add salt).",
    mistakes: "Thinking impurities raise the melting point; confusing pure (one substance) with safe to drink.",
    ecz: "Paper 1: which is pure (single spot, sharp melting point). Paper 2 A1/A2: three physical properties to test purity.",
    context: "Salt on roads in cold countries; checking purity of medicines (ZAMRA).",
  },
  {
    code: "1.3.6", name: "Purification and Separation Techniques",
    facts: "Filtration (insoluble solid), evaporation/crystallisation (soluble solid), simple distillation (solvent from solution), fractional distillation (liquids of different boiling points), chromatography (dyes), separating funnel (immiscible liquids), magnet, sublimation (iodine, ammonium chloride). Rf = distance moved by spot ÷ distance moved by solvent.",
    practical: "Paper chromatography of felt-pen or sweet dyes on filter paper or blotting paper, baseline in pencil above the solvent; distillation of salty or inky water with an improvised condenser (copper tube in cold water).",
    safety: "Anti-bumping granules; never heat a closed system; do not distil to dryness.",
    mistakes: "Drawing the baseline in ink or below the solvent; water in at the top of the condenser (it goes in at the bottom); confusing residue and filtrate; heating to dryness instead of crystallising.",
    ecz: "EVERY Paper 1 Q4: a chromatogram (which dyes a mixture contains, which salts are NOT present, Rf). Paper 2 A2: apparatus numbered 1–4 (name, assemble in order), fractional distillation (name A and B, what is separated), steps to get crystals of CuSO₄·5H₂O with reasons, a soil + copper(II) sulphate mixture filtered.",
    context: "Crude oil refining at Indeni (Ndola); salt from Lake Mweru brine pans; water treatment by filtration.",
  },
  {
    code: "1.4.1", name: "Structure of an Atom",
    practical: "Build atom models with seeds or bottle tops (protons, neutrons) in the middle and rings drawn on paper for shells; draw atoms of the first 20 elements.",
    mistakes: "Putting electrons in the nucleus; thinking an atom is mostly solid.",
    ecz: "Paper 2 A3: diagrams of nuclei (n protons, l neutrons) or shell diagrams of X and Y to interpret.",
    context: "Uranium deposits in Siavonga and the history of the atom model.",
  },
  {
    code: "1.4.2", name: "Properties of the Sub-atomic particles",
    facts: "Proton: relative mass 1, charge +1, in nucleus. Neutron: 1, 0, nucleus. Electron: 1/1840, −1, shells.",
    practical: "Table-building activity and a quiz game with charge and mass cards.",
    mistakes: "Giving the electron a mass of 1; saying neutrons are negative.",
    ecz: "Paper 1: which particle has a given charge and mass; ions X⁻ with 10 electrons.",
    context: "Electricity as moving electrons in ZESCO cables.",
  },
  {
    code: "1.4.3", name: "Atomic number, Z proton number and mass number, A nucleon number",
    facts: "Z = protons (= electrons in an atom); A = protons + neutrons; neutrons = A − Z; ions: electrons = Z − charge.",
    practical: "Card game: given A and Z, find protons, neutrons, electrons; for ions too.",
    mistakes: "Subtracting the wrong way (neutrons = Z − A); forgetting that ions change only the electrons.",
    ecz: "Paper 1: number of neutrons in a nuclide, an ion with 10 electrons and relative atomic mass 19. Paper 2 A3: which atom has atomic number 4; what 10 and 20 stand for in a symbol.",
    context: "Carbon-14 dating of fossils at Kalambo Falls.",
  },
  {
    code: "1.5.1", name: "Chemical Symbols and Nuclide Notation",
    facts: "Nuclide notation: mass number top left, atomic number bottom left (²³₁₁Na).",
    practical: "Make Periodic-Table symbol cards; learners write nuclide notation for given atoms and swap to check.",
    mistakes: "Writing symbols with two capitals (CO for cobalt); swapping the two numbers.",
    ecz: "Paper 1: which term describes two nuclides (isotopes); neutrons in ²³⁸X. Paper 2: what the numbers in the notation stand for.",
    context: "Cobalt (Co) and copper (Cu) from the Copperbelt; their symbols on export documents.",
  },
  {
    code: "1.5.2", name: "Electronic Configuration",
    facts: "Shells hold 2, 8, 8 (then 18 for the third shell overall, max 2n²); the number of outer electrons = group number; number of shells = period.",
    practical: "Draw shell diagrams for the first 20 elements and colour-code by group; spot the pattern.",
    mistakes: "Putting 8 electrons in the first shell; forgetting electrons gained or lost by ions.",
    ecz: "Paper 1: maximum electrons in the M (third) shell (18); configuration of an ion 2,8 (Na⁺, Mg²⁺, F⁻, O²⁻). Paper 2 A3/A5: group and period from 2,8,3; element with 2,8,18,7.",
    context: "Why sodium in salt and chlorine in water treatment behave so differently.",
  },
  {
    code: "1.5.3", name: "Isotopic Nature of Elements",
    facts: "Isotopes: same Z, different A (different neutrons), same chemical properties. Relative atomic mass = Σ(mass × %) ÷ 100.",
    practical: "Model chlorine-35/37 with bags of beans of two masses; calculate the average mass.",
    safety: "Radioisotopes: shielding, distance, time; never handled in school.",
    mistakes: "Saying isotopes have different numbers of protons; forgetting to divide by 100.",
    ecz: "Paper 1: which pair are isotopes from a table of neutrons and electrons; relative atomic mass from % abundances (60.10% of 63, 39.90% of 65).",
    context: "Cobalt-60 in cancer treatment at the Cancer Diseases Hospital, Lusaka.",
  },
  // ── Form 2 ─────────────────────────────────────────────────────────────
  {
    code: "2.1.1", name: "Chemical Bonding",
    practical: "Compare properties of salt, sugar and copper (melting, solubility, conductivity) to introduce the three bond types.",
    mistakes: "Thinking atoms bond to 'become happy'; mixing up ionic (transfer) and covalent (sharing).",
    ecz: "Paper 2 A3: will X and Y form an ionic or covalent compound, and why.",
    context: "Salt (ionic), water (covalent), copper cables (metallic).",
  },
  {
    code: "2.1.2", name: "Ions",
    facts: "Metals lose outer electrons to form positive ions (Na⁺, Mg²⁺, Al³⁺); non-metals gain them to form negative ions (Cl⁻, O²⁻, N³⁻). Ions have a noble-gas configuration.",
    practical: "Electron-transfer role play with paper electrons; draw ion diagrams in square brackets with the charge.",
    mistakes: "Saying sodium gains an electron; giving O the charge 2+.",
    ecz: "Paper 1: which set of particles has the same number of electrons; ion with configuration 2,8. Paper 2 A3: the changes in electronic structure when X and Y react.",
    context: "Ions in sea water and in borehole water (hardness).",
  },
  {
    code: "2.1.3", name: "Chemical Formulae",
    facts: "Valency (combining power) and the cross-over method; common radicals: SO₄²⁻, NO₃⁻, CO₃²⁻, OH⁻, NH₄⁺, PO₄³⁻.",
    practical: "Ion cards with 'hooks' for charges: learners build neutral formulae (Al₂O₃, Ca(OH)₂).",
    mistakes: "Forgetting brackets: CaOH₂; changing the formula of a radical.",
    ecz: "Paper 1 every year: deduce an unfamiliar formula by analogy (phosphate of praseodymium is Pr₃(PO₄)₄ → its oxide; calcium perchlorate Ca(ClO₄)₂ → sodium perchlorate; atoms in aluminium tetraborate).",
    context: "Formulae on fertiliser bags (NH₄NO₃, (NH₄)₂SO₄, KCl).",
  },
  {
    code: "2.1.4", name: "Ionic Bonding",
    facts: "Giant lattice of ions; high melting points; conduct when molten or dissolved (ions free to move), not when solid; often soluble in water.",
    practical: "Test conductivity of solid salt, salt solution and (demonstration) molten salt or PbBr₂ with a lamp circuit; grow salt crystals.",
    safety: "Molten lead(II) bromide is toxic: demonstration only, in a fume cupboard.",
    mistakes: "Saying ionic solids conduct because they contain ions (ions must be free to move); drawing shared electrons in ionic diagrams.",
    ecz: "Paper 1: why PbBr₂ conducts only when molten; structure of the compound of Z=12 and Z=8. Paper 2: dot-and-cross diagram of magnesium oxide (outer shells only), two differences between ionic and covalent compounds.",
    context: "Table salt, limestone, the rock salt licks for cattle.",
  },
  {
    code: "2.1.5", name: "Covalent Bonding",
    facts: "Shared pairs of electrons; simple molecules have low melting/boiling points and do not conduct; giant covalent (diamond, graphite, SiO₂) are hard with high melting points; graphite conducts (delocalised electrons).",
    practical: "Build molecules (H₂O, CH₄, CO₂, NH₃, N₂) with clay balls and sticks; draw dot-and-cross diagrams.",
    mistakes: "Not showing all outer electrons; giving CO₂ single bonds; thinking covalent bonds break when a simple substance melts.",
    ecz: "Paper 1: molecule with exactly four electrons in its bonds; identify L, M, N from a dot-and-cross diagram of L–M≡N (H–C≡N). Paper 2: draw dot-and-cross diagrams of CO₂ (all shells), Cl₂O, NH₃.",
    context: "Methane in biogas digesters; carbon in pencils (graphite).",
  },
  {
    code: "2.1.6", name: "Metallic Bonding",
    facts: "Positive ions in a 'sea' of delocalised electrons: conduct when solid, malleable, ductile, high melting points.",
    practical: "Bend copper wire, hammer an aluminium can, test conductivity; model with marbles in a tray (layers slide).",
    mistakes: "Saying metals conduct because of ions moving; drawing metallic bonds as ionic.",
    ecz: "Paper 1: the structure of positive ions in free electrons; substance with both positive ions and mobile electrons; P conducts when solid and molten (a metal).",
    context: "Copper wire from Mopani; aluminium pots.",
  },
  {
    code: "2.1.7", name: "Structure of Compounds",
    facts: "Simple molecular (water, CO₂, iodine) vs giant structures (ionic lattices, diamond, graphite, silicon dioxide, metals).",
    practical: "Compare melting of sugar and salt on a tin lid over a candle; compare diamond and graphite models.",
    mistakes: "Thinking giant covalent substances have low melting points; mixing up diamond and graphite properties.",
    ecz: "Paper 1: properties table to identify the type of structure; which substance lights the bulb (graphite, metals, molten ionic).",
    context: "Sand (SiO₂) for building and glass making; graphite in dry cells.",
  },
  {
    code: "2.2.1", name: "Chemical Reactions",
    facts: "Types: combination (synthesis), decomposition (thermal, electrolytic), displacement, double decomposition (precipitation), neutralisation, redox, combustion.",
    practical: "Stations: heat copper(II) carbonate (decomposition), iron nail in copper sulphate (displacement), silver nitrate + salt (precipitation), acid + alkali with indicator (neutralisation).",
    mistakes: "Calling every reaction with oxygen 'combustion'; mixing up displacement and double decomposition.",
    ecz: "Paper 1: classify 2Na + 2HCl → 2NaCl + H₂; reaction type of starch → glucose (hydrolysis). Paper 2: name the type of reaction in a step of a flow chart.",
    context: "Burning charcoal, limestone kilns at Ndola, rusting bicycles.",
  },
  {
    code: "2.2.2", name: "Chemical Equations",
    facts: "Balance atoms on both sides; state symbols (s), (l), (g), (aq); ionic equations show only the ions that change.",
    practical: "Balance with model 'atoms' (bottle tops of different colours) before writing; check by counting atoms in a table.",
    mistakes: "Changing formulae to balance (H₂O₂ instead of 2H₂O); missing state symbols when asked; writing the products of a different reaction.",
    ecz: "Paper 1: find a, b, c, d in aP₄ + bKClO₃ → cP₄O₁₀ + dKCl; which equation is correctly balanced. Paper 2 every question: \"Write a balanced equation (with state symbols)\" [2].",
    context: "Equation for burning methane in biogas; for making quicklime.",
  },
  {
    code: "2.3.1", name: "Rates of Chemical Reactions",
    facts: "Rate increases with concentration, temperature, surface area (powder), pressure (gases), and a catalyst; explained by more frequent and more energetic collisions (activation energy). Measured by gas volume (gas syringe/over water), mass loss on a balance, time for a cross to disappear (thiosulphate + acid).",
    practical: "Marble chips (or eggshell) + vinegar or dilute HCl: lumps vs powder, mass loss every 30 s; sodium thiosulphate + acid 'disappearing cross' at different concentrations; plot graphs.",
    safety: "Goggles; thiosulphate + acid gives SO₂: ventilate.",
    mistakes: "Thinking a catalyst increases the amount of product; that the graph's final volume changes with the rate (it changes only with the amount of limiting reactant); confusing rate with time.",
    ecz: "Paper 1 every year: volume of gas against time graphs (curve 1 vs curve 2 with lumps vs powder, why the graph becomes flat), which tube reacts fastest, the gas-syringe apparatus, which change does NOT increase the rate. Paper 2: table of results → plot, read the time, explain with collision theory; effect of concentration (thiosulphate table).",
    context: "Fine coal dust explosions in mines; chewing food; refrigerating fish to slow decay.",
  },
  {
    code: "2.4.1", name: "Oxidation and Reduction",
    facts: "Oxidation: gain of oxygen / loss of hydrogen / loss of electrons / increase in oxidation state (OIL RIG). Oxidising agent is itself reduced. Tests: acidified KMnO₄ purple → colourless with a reducing agent; KI colourless → brown with an oxidising agent.",
    practical: "Copper(II) oxide reduced by hydrogen or carbon (demonstration); iron nail in copper sulphate; SO₂ (or sulphite) decolourising acidified permanganate.",
    safety: "Hydrogen and air mixtures explode: demonstration only, with a safety screen.",
    mistakes: "Saying the oxidising agent is oxidised; working out oxidation states with the wrong sign for oxygen.",
    ecz: "Paper 1: which equation is NOT redox; oxidation state of Cr in K₂Cr₂O₇ (+6); in which change is N reduced; colour changes of KI and KMnO₄ with a reducing gas (answer in a table). Paper 2: meaning of redox in 16HCl + 2KMnO₄ → … ; identify the oxidising agent.",
    context: "Smelting copper ore (reduction) at Nkana; rusting (oxidation).",
  },
  {
    code: "2.5.1", name: "Composition of Acids, Bases and Salts",
    facts: "Acids give H⁺(aq) ions in water; alkalis give OH⁻(aq); a salt forms when the H of an acid is replaced by a metal or ammonium ion.",
    practical: "Make lists of acids, bases and salts from home (vinegar, lemon, soap, baking soda, salt); test with litmus.",
    mistakes: "Thinking all bases are alkalis (only soluble bases are); saying acids contain H⁺ even when dry.",
    ecz: "Paper 1: which best defines an acid; which salt from which acid.",
    context: "Sour milk (lactic acid), sulphuric acid in car batteries.",
  },
  {
    code: "2.5.2", name: "Acids",
    facts: "Acid + metal → salt + hydrogen; + base → salt + water; + carbonate → salt + water + CO₂. Strong (fully ionised: HCl, H₂SO₄, HNO₃) vs weak (ethanoic, citric). pH below 7.",
    practical: "Reactions of dilute HCl with magnesium ribbon (test H₂ with a lighted splint: pop), with copper oxide (warm), with chalk (test CO₂ with limewater).",
    safety: "Dilute acids only; goggles.",
    mistakes: "Confusing strong with concentrated; saying copper reacts with dilute acid.",
    ecz: "Paper 1: which metal gives the most bubbles; equation for zinc + HCl; raising the pH of ethanoic acid. Paper 2 B9: test to find whether a solid S is acidic.",
    context: "Acid mine drainage on the Copperbelt; acid in fruits; sulphuric acid plants at Nkana and Kansanshi.",
  },
  {
    code: "2.5.3", name: "Bases",
    facts: "Base + acid → salt + water (neutralisation); alkali + ammonium salt → ammonia (test: damp red litmus turns blue). pH above 7.",
    practical: "Neutralise dilute NaOH with dilute HCl using an indicator; warm an ammonium salt with alkali and test the gas.",
    safety: "Alkalis are more harmful to eyes than acids: goggles; rinse spills with plenty of water.",
    mistakes: "Saying all bases dissolve in water; thinking neutral means 'no ions'.",
    ecz: "Paper 1: substance that neutralises both HCl and NaOH; ammonium salt identification; indigestion tablets (excess stomach acid). Paper 2: NaOH spill precautions.",
    context: "Lime (calcium hydroxide) to treat acid soils in Northern Province; antacid tablets.",
  },
  {
    code: "2.5.4", name: "Oxides",
    facts: "Acidic oxides (non-metal: CO₂, SO₂, NO₂, P₄O₁₀); basic oxides (metal: CaO, MgO, CuO, Na₂O); amphoteric (ZnO, Al₂O₃, PbO: react with acids and alkalis); neutral (CO, H₂O, NO, N₂O).",
    practical: "Burn sulphur and magnesium (demonstration) in gas jars with water and universal indicator; compare the colours.",
    safety: "Burning sulphur gives toxic SO₂: fume cupboard; do not look directly at burning magnesium.",
    mistakes: "Calling CO acidic; forgetting amphoteric oxides.",
    ecz: "Paper 1: oxide that reacts with both NaOH and HCl; oxide giving pH 7; PbO with NaOH and HCl (table). Paper 2 A6: from a list (Al₂O₃, CaO, CO, Fe₂O₃, H₂O, ZnO) pick amphoteric, neutral, and name the other types.",
    context: "Sulphur dioxide from copper smelters causing acid rain on the Copperbelt.",
  },
  {
    code: "2.5.5", name: "Acid-Base Indicators",
    facts: "Litmus (red in acid, blue in alkali), phenolphthalein (colourless in acid, pink in alkali), methyl orange (red in acid, yellow in alkali), universal indicator and the pH scale (1–14).",
    practical: "Make an indicator from red cabbage, hibiscus (sorrel) flowers or beetroot; test household solutions and build a colour chart.",
    mistakes: "Saying phenolphthalein turns red in acid; thinking pH 1 is weak.",
    ecz: "Paper 1: indicator colours, pH of solutions; titration end point.",
    context: "Soil pH testing for maize and groundnuts; hibiscus drinks.",
  },
  {
    code: "2.5.6", name: "Salts",
    facts: "Solubility rules: all sodium, potassium, ammonium and nitrate salts are soluble; chlorides except AgCl, PbCl₂; sulphates except BaSO₄, PbSO₄, CaSO₄ (slightly); carbonates insoluble except Na, K, NH₄. Methods: insoluble salt by precipitation; soluble salt of Na/K/NH₄ by titration; other soluble salts with an excess of insoluble base, metal or carbonate, filter, evaporate to crystallise.",
    practical: "Prepare copper(II) sulphate crystals from copper(II) oxide (or carbonate) and dilute sulphuric acid: excess solid, filter, evaporate to the crystallising point, cool, filter, dry between filter papers; precipitate barium sulphate.",
    safety: "Do not evaporate to dryness (spitting); barium salts are toxic.",
    mistakes: "Choosing titration for an insoluble salt; evaporating to dryness; forgetting to use the base in excess.",
    ecz: "Every year: Paper 1 best way to make an insoluble salt (zinc carbonate), which salt by precipitation / titration, set of reagents for CuSO₄, how to obtain a pure precipitate (filter, wash, dry). Paper 2 B9: crystals of copper(II) sulphate from copper(II) carbonate: acid, equation, steps, why excess; sodium sulphate by titration.",
    context: "Copper sulphate (bluestone) used by farmers as a fungicide; Epsom salts.",
  },
  {
    code: "2.5.7", name: "Qualitative Analysis",
    facts: "Cations with NaOH(aq): Cu²⁺ blue ppt; Fe²⁺ green ppt; Fe³⁺ red-brown ppt; Zn²⁺ white ppt, soluble in excess (also in excess NH₃); Al³⁺ white ppt soluble in excess NaOH, not NH₃; Ca²⁺ white ppt insoluble in excess; NH₄⁺ ammonia on warming. Anions: CO₃²⁻ effervescence with acid, CO₂ turns limewater milky; Cl⁻ white ppt with acidified AgNO₃; SO₄²⁻ white ppt with acidified BaCl₂; NO₃⁻ ammonia with NaOH and aluminium foil. Gases: H₂ pop, O₂ relights splint, CO₂ limewater, NH₃ damp red litmus blue, Cl₂ bleaches damp litmus, SO₂ turns acidified dichromate orange → green.",
    practical: "Unknown-salt stations: learners test with NaOH(aq) and record observations in an ECZ-style table (test | observation | inference).",
    safety: "Use dilute reagents; silver nitrate stains skin.",
    mistakes: "Writing 'a precipitate forms' without the colour; forgetting 'in excess'; confusing Zn²⁺ and Al³⁺ (excess ammonia).",
    ecz: "Paper 1: white ppt with dilute H₂SO₄ AND with AgNO₃ (identify X); test for a gas. Paper 2 B9: flow chart of an ion with NaOH (substances C, D, E), distinguishing Fe²⁺ from Fe³⁺, copper flow chart P → U.",
    context: "Testing borehole water for iron (red-brown stains); detecting fake fertiliser.",
  },
  // ── Form 3 ─────────────────────────────────────────────────────────────
  {
    code: "3.1.1", name: "Relative Formula Mass /Relative Molecular Mass RFM/RMM",
    facts: "Mr = sum of the relative atomic masses (Ar) of all atoms in the formula, no units; water of crystallisation included (CuSO₄·5H₂O = 250).",
    practical: "Relay race: teams calculate Mr of fertiliser and household compounds from a Periodic Table; check each other's working.",
    mistakes: "Forgetting to multiply inside brackets (Ca₃(PO₄)₂ = 310); adding units (g).",
    ecz: "Paper 1: Mr of calcium phosphate, of nandrolone C₁₈H₂₆O₂. Used in every mole question.",
    context: "Comparing fertilisers by Mr: urea vs ammonium nitrate.",
  },
  {
    code: "3.1.2", name: "Mass Composition/ Percentage Composition",
    facts: "% of element = (Ar × number of atoms ÷ Mr) × 100.",
    practical: "Which fertiliser gives the most nitrogen per kilogram? (urea 46.7%, ammonium nitrate 35%, ammonium sulphate 21.2%).",
    mistakes: "Forgetting the number of atoms of the element; dividing the wrong way.",
    ecz: "Paper 1: percentage of sulphur in CuSO₄. Paper 2 A4: percentage composition of brass from the hydrogen given off.",
    context: "Nitrogen content on fertiliser bags from Nitrogen Chemicals of Zambia (Kafue).",
  },
  {
    code: "3.1.3", name: "The Mole",
    facts: "n = mass ÷ Mr; 1 mol of any gas occupies 24 dm³ (24 000 cm³) at r.t.p.; 1 mol contains 6.02 × 10²³ particles.",
    practical: "Weigh out one mole of water (18 g), salt (58.5 g), sugar (342 g) and compare the heaps; count the number of 'moles of beans'.",
    mistakes: "Using 22.4 dm³ (that is at s.t.p.); multiplying instead of dividing by Mr; mixing cm³ and dm³.",
    ecz: "Paper 1 (about 6 questions every year): mass of 2 mol of Cl atoms, mass of N₂O in 18.0 dm³, which amount has the lowest mass, same volume as 11 g of CO₂. Paper 2 A4: moles, limiting reagent, gas volume at r.t.p.",
    context: "Moles of CO₂ from burning a bag of charcoal.",
  },
  {
    code: "3.1.4", name: "Empirical and Molecular Formula",
    facts: "Empirical formula: simplest whole-number ratio (divide masses by Ar, then by the smallest). Molecular formula = n × empirical, with n = Mr ÷ empirical mass.",
    practical: "Burn magnesium ribbon in a crucible (lid lifted now and then), weigh before and after, find the formula of magnesium oxide.",
    safety: "Hot crucible: tongs; do not look directly at burning magnesium.",
    mistakes: "Dividing by Mr instead of Ar; rounding 1.5 to 2 (multiply by 2 instead).",
    ecz: "Paper 1: empirical formula from 1.15 g Na and 0.8 g O; from 127 g Cu → 143 g oxide; what extra information gives the molecular formula (Mr). Paper 2 A5: 40.00% C, 6.67% H; molecular formula from Mr.",
    context: "Finding the formula of copper oxide from Copperbelt ore samples.",
  },
  {
    code: "3.1.5", name: "Concentration of Solutions",
    facts: "Concentration (mol/dm³) = moles ÷ volume (dm³); g/dm³ = mol/dm³ × Mr; cm³ ÷ 1000 = dm³.",
    practical: "Dissolve 5.85 g of salt in water and make up to 1 dm³ (0.1 mol/dm³) in a measuring bottle; compare concentrations of sugar drinks.",
    mistakes: "Forgetting to change cm³ to dm³; using the mass instead of moles.",
    ecz: "Paper 1: concentration when 2.8 g KOH makes 250 cm³; 14.0 g KOH in 50 cm³; volume of 0.5 mol/dm³ Na₂CO₃ containing 2.0 g.",
    context: "Oral rehydration solution: the right concentration of salt and sugar.",
  },
  {
    code: "3.1.6", name: "Standard Solutions",
    facts: "A solution of exactly known concentration, made by weighing the solute, dissolving and making up to the mark in a volumetric flask.",
    practical: "Make a standard sodium carbonate solution in a volumetric flask; titrate dilute HCl with it (methyl orange).",
    mistakes: "Adding solute to a full flask; not shaking to mix; reading the burette wrongly.",
    ecz: "Paper 2 B10: titration set-up (name burette, pipette, conical flask), why a pipette is used, concentration from a titre.",
    context: "Quality control of drinking water and fruit juice in Zambian factories.",
  },
  {
    code: "3.1.7", name: "Reacting Quantities",
    facts: "Use the equation's mole ratio: moles of A → moles of B → mass/volume. % yield = actual ÷ theoretical × 100; % purity = pure mass ÷ sample mass × 100; hydrate n = moles of water ÷ moles of salt; limiting reagent = the one that runs out.",
    practical: "React a known mass of chalk (CaCO₃) with excess acid, measure the mass of CO₂ lost and compare with the theoretical value (% yield).",
    mistakes: "Ignoring the mole ratio (using 1:1 every time); using the reagent in excess to calculate the product.",
    ecz: "Every year: moles of H₂SO₄ for 0.5 mol Al₂(SO₄)₃; volume of H₂ from 0.2 mol Na; % yield of copper oxide; titration 25.0 cm³ KOH with acid; hydrate X·nH₂O with 9 g of water in 0.1 mol. Paper 2 A4: limiting reagent (Zn + S), mass of Pb(NO₃)₂, % yield of CO₂.",
    context: "Mass of copper from a tonne of ore; yield of a bakery recipe as an analogy.",
  },
  {
    code: "3.1.8", name: "Environmental Stoichiometry",
    facts: "Atom economy = Mr of desired product ÷ total Mr of all products × 100; mass of pollutant from a mass of fuel (e.g. SO₂ from sulphur in ore).",
    practical: "Calculate the mass of SO₂ released when a tonne of copper sulphide ore (Cu₂S) is roasted; discuss capture as sulphuric acid.",
    mistakes: "Confusing atom economy with % yield.",
    ecz: "New in the 2024 syllabus; expect calculations of pollutant masses and comparing processes by atom economy.",
    context: "Sulphur dioxide capture at Mopani's smelter in Mufulira; CO₂ from charcoal burning.",
  },
  {
    code: "3.2.1", name: "Thermochemical Reactions",
    facts: "Exothermic: heat given out, ΔH negative, products lower than reactants; endothermic: ΔH positive. ΔH = energy to break bonds − energy released forming bonds. Activation energy = the hump. A catalyst lowers the activation energy, not ΔH. Heat = m × c × ΔT (c of water 4.2 J/g °C).",
    practical: "Measure temperature changes: NaOH + HCl (rise), ammonium nitrate dissolving (fall); burn ethanol under a can of water to find the energy per gram.",
    safety: "Ethanol is flammable: small spirit lamp, away from the bottle.",
    mistakes: "Giving exothermic ΔH a positive sign; drawing the activation energy from products; thinking a catalyst changes ΔH.",
    ecz: "Every year: Paper 1 energy profile labels (which is ΔH), ΔH from bond energies (C–H, Cl–Cl …), fuels table (most energy per gram), dissolving NH₄NO₃ (endothermic). Paper 2: calculate ΔH from bond energies then DRAW the energy level diagram; label the activation energy with and without a catalyst; enthalpy of combustion of alkanes trend.",
    context: "Charcoal vs LPG vs firewood energy per kg; cold packs.",
  },
  {
    code: "3.2.2", name: "Sources of Energy",
    facts: "Fossil fuels (coal, oil, gas) are non-renewable and give CO₂; renewables: solar, hydro, wind, biogas, biomass; hydrogen burns to water only.",
    practical: "Build a small biogas digester from a bottle with cow dung; compare the time to boil water with charcoal vs a solar cooker.",
    mistakes: "Calling charcoal renewable without replanting; thinking hydroelectric power burns fuel.",
    ecz: "Paper 1: which fuel is environmentally friendly; hydrazine burning (a rocket fuel).",
    context: "Kariba and Kafue Gorge hydropower; Maamba coal; solar mini-grids; deforestation for charcoal.",
  },
  {
    code: "3.2.3", name: "Nuclear Energy",
    facts: "Fission of uranium-235 releases large energy; waste is radioactive for a long time; no CO₂ while running.",
    practical: "Debate: should Zambia build its planned nuclear plant? Use a dominoes chain reaction demonstration.",
    safety: "Radioactive sources never handled in school.",
    mistakes: "Confusing fission with fusion; thinking nuclear power gives CO₂.",
    ecz: "New emphasis in the 2024 syllabus: uses and dangers of nuclear energy.",
    context: "Zambia's nuclear research plans with partners; uranium at Lumwana.",
  },
  {
    code: "3.3.1", name: "Chemical Equilibrium",
    facts: "In a closed system, a reversible reaction reaches equilibrium when the forward and backward rates are equal; concentrations stay constant.",
    practical: "Model with two groups passing water between two beakers with different-sized cups until the levels stop changing.",
    mistakes: "Thinking the reaction stops at equilibrium; thinking equal concentrations.",
    ecz: "Paper 1: how forward and reverse rates change with pressure in N₂ + 3H₂ ⇌ 2NH₃.",
    context: "Making ammonia for fertiliser at Kafue.",
  },
  {
    code: "3.3.2", name: "Reversible Reactions",
    facts: "Hydrated copper(II) sulphate (blue) ⇌ anhydrous (white) + water; heating ammonium chloride ⇌ ammonia + hydrogen chloride.",
    practical: "Heat blue copper sulphate crystals until white, then add water drops (blue again, heat given out); heat ammonium chloride in a tube (white solid re-forms at the cool end).",
    safety: "Point the test tube away; hot copper sulphate spits.",
    mistakes: "Thinking all reactions go to completion; mixing up which direction is endothermic.",
    ecz: "Paper 1: test for water with anhydrous CuSO₄; what n in X·nH₂O represents.",
    context: "Silica gel in medicine packets; testing for water in diesel.",
  },
  {
    code: "3.3.3", name: "Dynamic Equilibrium",
    facts: "Le Chatelier: the position shifts to oppose a change. More pressure → side with fewer gas moles; higher temperature → endothermic direction; adding a reactant → more product; a catalyst does not shift it (only reaches it faster). Haber: 450 °C, 200 atm, iron catalyst; Contact: 450 °C, 1–2 atm, V₂O₅.",
    practical: "Chromate/dichromate (yellow ⇌ orange) with acid and alkali; cobalt chloride paper colour changes with temperature or water.",
    safety: "Chromates are toxic: wear gloves, small amounts.",
    mistakes: "Saying a catalyst increases the yield; getting the temperature effect backwards for exothermic reactions.",
    ecz: "Every year: conditions for the maximum yield of ammonia; effect of lowering temperature on N₂ + 3H₂ ⇌ 2NH₃ (exothermic); conditions that raise the yield of HCl; which change does not affect H₂ + Cl₂ ⇌ 2HCl (pressure).",
    context: "Ammonia at Nitrogen Chemicals of Zambia, Kafue; sulphuric acid plants at the copper mines.",
  },
  {
    code: "3.4.1", name: "Electrochemistry",
    facts: "Electrolyte: an ionic compound molten or in solution that conducts and is decomposed. Anode (+) attracts anions (oxidation); cathode (−) attracts cations (reduction). PANIC: Positive Anode, Negative Is Cathode.",
    practical: "Electrolyse copper(II) chloride solution with pencil leads and a 9 V battery: copper on the cathode, chlorine (bleaches litmus) at the anode.",
    safety: "Chlorine is toxic: small scale, ventilate.",
    mistakes: "Saying electrons flow through the electrolyte; mixing anode and cathode.",
    ecz: "Paper 1: which particles carry the current in the electrolyte / graphite; why PbBr₂ conducts only when molten.",
    context: "Copper refining at Nkana refinery (Kitwe).",
  },
  {
    code: "3.4.2", name: "Conductors and Non - Conductors",
    facts: "Metals and graphite conduct by electrons; molten or dissolved ionic compounds conduct by ions; covalent liquids (ethanol, sugar solution) do not.",
    practical: "Test conductivity of materials and solutions with a battery, lamp (or LED) and two nail electrodes: salt water, sugar water, ethanol, vinegar, copper, plastic, pencil lead.",
    mistakes: "Saying sugar solution conducts because it is a solution; saying graphite conducts by ions.",
    ecz: "Paper 1: which substance lights the bulb (circuit with a substance in a beaker); which substance conducts; P conducts both solid and molten.",
    context: "Why wet hands are dangerous near ZESCO sockets.",
  },
  {
    code: "3.4.3", name: "Electrolysis",
    facts: "Products: molten binary salt → metal at the cathode, non-metal at the anode. Aqueous: cathode gives H₂ unless the metal is less reactive than hydrogen (Cu, Ag); anode gives O₂ unless a concentrated halide (Cl₂). Brine → H₂ (cathode), Cl₂ (anode), NaOH left (pH rises). Copper electrodes in CuSO₄: anode dissolves, cathode gains copper.",
    practical: "Electrolyse dilute sulphuric acid (Hofmann voltameter or two test tubes over electrodes: H₂ : O₂ = 2 : 1), copper sulphate with carbon then copper electrodes.",
    safety: "Low voltage only; test gases carefully.",
    mistakes: "Saying sodium forms at the cathode in brine; ignoring concentration; mixing up which electrode dissolves.",
    ecz: "Every year: products of molten PbBr₂/PbCl₂; brine (gas P, gas Q, pH); concentrated NiCl₂ with carbon electrodes; dilute CuSO₄ with inert electrodes; mass of the anode against time with copper electrodes (graph). Paper 2 A8: concentrated KCl, gases A and B, electrode material.",
    context: "Chlor-alkali products: bleach, soap making; electroplated taps.",
  },
  {
    code: "3.4.4", name: "Quantitative Electrolysis Faraday’s Laws",
    facts: "Q = I × t (A × s); 1 Faraday = 96 500 C = 1 mol of electrons; Cu²⁺ + 2e⁻ → Cu needs 2 F per mole.",
    practical: "Electroplate a copper strip for a measured time and current; weigh before and after; compare with the calculated mass.",
    mistakes: "Forgetting to change minutes to seconds; ignoring the charge of the ion.",
    ecz: "Every year: mass of nickel from 0.4 A for 965 s; Faradays to deposit 1 mol of X; charge of an ion from 0.5 A for 16 min 5 s; Mg and Ti cells in series; which extra apparatus is needed (a clock/stopwatch). Paper 2 B11: two voltameters in series, quantity of electricity, moles of electrons, mass of product.",
    context: "Calculating the electricity bill for refining a tonne of copper.",
  },
  {
    code: "3.4.5", name: "Industrial Application of Electrolysis",
    facts: "Purifying copper: impure copper anode, pure copper cathode, CuSO₄ electrolyte, anode sludge (gold, silver). Electroplating: object = cathode, plating metal = anode, electrolyte contains the plating metal's ions. Aluminium: alumina dissolved in molten cryolite (lowers the melting point), carbon anodes burn away. Anodising thickens the oxide layer on aluminium.",
    practical: "Copper-plate a coin or key (as the cathode) in copper sulphate with a copper strip anode and a 1.5–4.5 V battery.",
    mistakes: "Making the object the anode in electroplating; saying cryolite is the ore.",
    ecz: "Every year: best arrangement to silver-plate a ring, why plating failed, anode/cathode/electrolyte for nickel plating, % purity from anode loss and cathode gain, function of cryolite. Paper 2: draw a labelled diagram of copper purification (and electrode equations); anodising an aluminium pan; extraction of aluminium.",
    context: "Nkana and Mufulira refineries; chrome-plated bicycle parts.",
  },
  {
    code: "3.4.6", name: "Chemical Cell",
    facts: "Two different metals in an electrolyte give a voltage; the further apart in the reactivity series, the bigger the voltage; the more reactive metal is the negative electrode and dissolves.",
    practical: "Lemon or salt-water cells with copper and zinc (galvanised nail), measure voltage; swap metals and compare.",
    mistakes: "Thinking two identical metals give a voltage; mixing up the negative electrode.",
    ecz: "Paper 1: which simple cell lights the bulb (Cu/Cu does not), which pair gives the highest reading; copper and metal P in acid. Paper 2 A6: zinc and iron cell, energy change, which electrode bubbles.",
    context: "Torch cells, car batteries, solar storage batteries.",
  },
  {
    code: "3.5.1", name: "Periodic Table",
    facts: "Group = outer electrons (same chemical properties); period = number of shells. Group I (alkali metals): reactivity increases down the group, react with water giving H₂ and alkali. Group VII (halogens): reactivity decreases down; displacement (Cl₂ + 2KBr). Group 0 (noble gases): full outer shell, unreactive (He balloons, Ne signs, Ar in bulbs). Metals left, non-metals right; metallic character increases down a group.",
    practical: "Periodic-Table puzzle with element cards (melting point, reactivity facts) arranged into groups; halogen displacement in test tubes (chlorine water + KBr/KI).",
    safety: "Alkali metals with water: teacher demonstration with tiny pieces behind a screen.",
    mistakes: "Saying halogen reactivity increases down the group; counting the group from the wrong side; thinking noble gases have 8 electrons in every case (He has 2).",
    ecz: "Every year: Periodic Table outline with letters (most metallic element, melting points of X and Z, formulae of compounds of a letter with another); selenium like sulphur (formulae); a metal of density 0.9 that reacts violently with water (Group I); bar chart of a property across Li → Ne. Paper 2 A5: a grid with letters that are NOT the real symbols (formula of the compound of A and D, trend, same configuration as a stable ion, group name).",
    context: "Elements mined in Zambia placed on the table: Cu, Co, Mn, Au, Zn, Pb, U.",
  },
  {
    code: "3.5.2", name: "Transition Metals",
    facts: "High density and melting points, coloured compounds, variable oxidation states, catalysts (Fe in Haber, V₂O₅ in Contact, Ni in margarine, Pt in catalytic converters).",
    practical: "Compare colours of solutions of copper, iron(II), iron(III), cobalt and nickel salts; use MnO₂ to speed up hydrogen peroxide decomposition.",
    mistakes: "Saying aluminium is a transition metal; thinking all transition metal compounds are blue.",
    ecz: "Paper 1: element E forms coloured compounds and is a catalyst (where in the table); which property is shown when CuO gives a blue solution; transition metals among catalysts listed; pair of properties NOT correct.",
    context: "Copper and cobalt (Copperbelt), manganese (Mansa), the catalyst in vehicle exhausts.",
  },
  {
    code: "3.5.3", name: "Properties of Metals",
    facts: "Physical: shiny, malleable, ductile, conduct heat and electricity, high density. Chemical: react with oxygen (basic oxides), water/steam, dilute acids (H₂); thermal stability of carbonates and nitrates falls down the reactivity series (silver nitrate least stable).",
    practical: "React Mg, Zn, Fe and Cu with dilute acid and compare bubbling; heat metal carbonates and test for CO₂.",
    safety: "Small pieces; goggles.",
    mistakes: "Saying all metals react with acid (Cu and Ag do not); thinking mercury is a non-metal.",
    ecz: "Paper 1: which is NOT a physical property of metals; mercury statement; which metal forms the least stable nitrate. Paper 2 B9: one chemical property of metals, alloys.",
    context: "Aluminium roofing, copper wire, iron sheets.",
  },
  {
    code: "3.5.4", name: "Reactivity Series",
    facts: "K Na Ca Mg Al (C) Zn Fe Pb (H) Cu Ag Au. A metal displaces a less reactive metal from its salt solution; metals below carbon are extracted by reduction with carbon.",
    practical: "Displacement grid: small pieces of Mg, Zn, Fe, Cu in solutions of each other's salts; tick where a reaction happens; build the series.",
    mistakes: "Thinking a less reactive metal can displace a more reactive one; leaving out carbon and hydrogen.",
    ecz: "Every year: order from displacement results (Cr displaces Ni, Mn displaces Ni, Cr does not displace Mn); which metal is extracted by heating its oxide with carbon; in which mixture is the oxide reduced; which metal gives the most bubbles.",
    context: "Sacrificial zinc on boat hulls; why gold is found native.",
  },
  // ── Form 4 ─────────────────────────────────────────────────────────────
  {
    code: "4.1.1", name: "Mineral Ores",
    facts: "Ores: chalcopyrite (CuFeS₂) and malachite (Cu₂CO₃(OH)₂) for copper; haematite (Fe₂O₃) and magnetite for iron; bauxite (Al₂O₃) for aluminium; zinc blende (ZnS); galena (PbS). Gold and silver occur native.",
    practical: "Ore display (or photographs) with streak tests; map of Zambian mining areas.",
    mistakes: "Calling every rock an ore; confusing the ore with the metal.",
    ecz: "Paper 1: metal that occurs native and as a compound; main ore of a metal. Paper 2 B11: main ore and method of extraction of Al, Cu, Zn.",
    context: "Copperbelt (copper, cobalt), Kabwe (lead, zinc), Sanje (iron), Kasempa (gold).",
  },
  {
    code: "4.1.2", name: "Extraction of Metals",
    facts: "Method depends on reactivity: very reactive (K–Al) by electrolysis of the molten compound; middle (Zn, Fe, Pb) by reduction with carbon/CO in a furnace; low (Cu) by roasting and reduction or electrolysis. Blast furnace: coke burns (C + O₂ → CO₂, CO₂ + C → 2CO), CO reduces Fe₂O₃; limestone → CaO removes SiO₂ as slag. Zinc: roast ZnS to ZnO (+SO₂), reduce with carbon.",
    practical: "Reduce copper(II) oxide by heating with charcoal powder in a crucible; see the copper; model the blast furnace with a labelled poster.",
    safety: "Carbon monoxide is poisonous: good ventilation.",
    mistakes: "Saying iron is extracted by electrolysis; forgetting the role of limestone; writing the reducing agent as carbon at the bottom only.",
    ecz: "Every year: Paper 1 metal extracted by carbon, diagram of an electrolytic cell (name the ore), function of cryolite. Paper 2 B11: blast furnace (raw materials, equations, slag, why aluminium is extracted by electrolysis but iron by carbon), zinc blende (solid D and gas E, equation, use of zinc), extraction of aluminium (2026 GCE).",
    context: "Smelters at Nkana, Mufulira and Chambishi; Kabwe lead-zinc mine and its pollution.",
  },
  {
    code: "4.1.3", name: "Uses of Metals",
    facts: "Use matches property: copper (conductivity, ductile) for wires; aluminium (light, does not corrode: oxide layer) for pans and aircraft; zinc for galvanising; lead for batteries (toxic). Lead, mercury and cadmium are toxic in ecosystems.",
    practical: "Survey of metal objects at home or school; table of metal | use | property.",
    mistakes: "Giving a use without the property that explains it; saying aluminium corrodes easily.",
    ecz: "Paper 1: row matching a metal, its use and the reason; why copper makes electricity cables. Paper 2: lead oxides from car exhausts cause brain damage.",
    context: "Kabwe lead poisoning in children; mercury in artisanal gold mining.",
  },
  {
    code: "4.1.4", name: "Alloys",
    facts: "Mixtures of a metal with other elements: brass (Cu + Zn), bronze (Cu + Sn), steel (Fe + C), stainless steel (Fe + Cr + Ni), solder (Sn + Pb). Different-sized atoms stop layers sliding: harder.",
    practical: "Model with marbles of two sizes in a tray; compare hardness of copper wire and brass.",
    mistakes: "Calling an alloy a compound; giving brass as copper and tin.",
    ecz: "Paper 1: which diagram represents an alloy; mild steel is iron and carbon; brass is copper and zinc; correct alloy and its use. Paper 2 A4: percentage composition of brass.",
    context: "Brass door fittings, stainless steel cutlery, solder for electronics.",
  },
  {
    code: "4.1.5", name: "Corrosion and its Prevention",
    facts: "Rusting needs water AND oxygen (air); salt speeds it up. Prevention: barrier (paint, oil, plastic, tin), galvanising (zinc), sacrificial protection (a more reactive metal such as Mg or Zn attached), alloying (stainless steel).",
    practical: "Three-tube nail experiment (air + water; boiled water with oil layer; dry air with calcium chloride) left for a week.",
    mistakes: "Thinking iron rusts in dry air; saying galvanising only works as a coating (it is also sacrificial).",
    ecz: "Paper 1: method that does NOT involve coating; magnesium on an iron pipe (which statement is false); sacrificial protection of a steel tank.",
    context: "Rusting iron sheets on rural houses; galvanised water tanks.",
  },
  {
    code: "4.2.1", name: "General Properties of Non-Metals",
    facts: "Dull, brittle, poor conductors (except graphite), low melting points (except diamond, silicon), form acidic or neutral oxides, gain electrons to form negative ions.",
    practical: "Compare sulphur, carbon (charcoal and graphite) and iodine with metals: appearance, conductivity, brittleness.",
    mistakes: "Saying all non-metals are gases; forgetting graphite conducts.",
    ecz: "Paper 1: properties table to pick a non-metal; oxide behaviour.",
    context: "Sulphur from smelter gases; charcoal; silicon solar panels.",
  },
  {
    code: "4.2.2", name: "Hydrogen",
    facts: "Lab: zinc + dilute HCl or H₂SO₄, collect over water; test: lighted splint 'pops'. Industry: from natural gas or electrolysis of water/brine. Uses: making ammonia (Haber), hardening vegetable oils to margarine (Ni catalyst, 180 °C), fuel.",
    practical: "Prepare hydrogen from zinc and dilute acid, collect over water in test tubes, pop test.",
    safety: "Hydrogen–air mixtures explode: no flames near the generator; test small tubes only.",
    mistakes: "Collecting hydrogen by downward delivery (it is lighter than air: upward delivery or over water); writing H for hydrogen gas.",
    ecz: "Paper 1: NOT a commercial use of hydrogen; gas P + vegetable oil with Ni at 180 °C gives margarine (hydrogen). Paper 2 A4: chemical test for hydrogen.",
    context: "Margarine from sunflower oil; Kafue ammonia plant.",
  },
  {
    code: "4.2.3", name: "Oxygen",
    facts: "Lab: hydrogen peroxide with MnO₂ catalyst (or heating KMnO₄/KClO₃), collect over water; test: relights a glowing splint. Industry: fractional distillation of liquid air (cool and compress, remove CO₂ and water, distil: N₂ boils off first at −196 °C, O₂ at −183 °C). Uses: hospitals, welding, steel making. Ozone layer protects from UV; CFCs destroy it.",
    practical: "Decompose hydrogen peroxide with manganese(IV) oxide (or a slice of potato), collect over water, relight a glowing splint.",
    safety: "Hydrogen peroxide is corrosive; keep oxygen away from oil and flames.",
    mistakes: "Saying oxygen burns (it supports burning); mixing up the order of boiling off in liquid air.",
    ecz: "Paper 1: method to obtain oxygen from liquid air (fractional distillation); graph of mass of MnO₂ catalyst over time (constant). Paper 2 A8: manufacture of oxygen from liquid air: two stages, why CO₂ is removed, uses.",
    context: "Oxygen cylinders at the University Teaching Hospital; welding in Kitwe workshops.",
  },
  {
    code: "4.2.4", name: "Nitrogen",
    facts: "Ammonia in the lab: heat an ammonium salt with calcium hydroxide, dry with calcium oxide (not conc. H₂SO₄ or CaCl₂), collect by upward delivery (lighter than air; very soluble so not over water). Haber: N₂ (from air) + 3H₂ ⇌ 2NH₃, 450 °C, 200 atm, iron catalyst. Ostwald: ammonia → nitric acid (platinum catalyst). Fertilisers: ammonium nitrate, urea; eutrophication.",
    practical: "Warm ammonium chloride with calcium hydroxide (small scale), test with damp red litmus and with an HCl stopper (white smoke).",
    safety: "Ammonia irritates eyes and lungs: small amounts, ventilate.",
    mistakes: "Saying ammonia can be collected over water; drying ammonia with concentrated sulphuric acid (it reacts).",
    ecz: "Paper 1: why ammonia cannot be collected over water (very soluble); source of nitrogen for the Haber process (air); catalyst in the Ostwald process; conditions for the Haber process. Paper 2 A8: preparation of ammonia (equation, drying agent, collection, test).",
    context: "Nitrogen Chemicals of Zambia (Kafue): ammonium nitrate fertiliser; algal blooms in Kafue River.",
  },
  {
    code: "4.2.5", name: "Chlorine",
    facts: "Lab: concentrated HCl dropped onto MnO₂ (heat) or KMnO₄; pass through water (removes HCl) then concentrated H₂SO₄ (dries); collect by downward delivery (denser than air). Test: bleaches damp litmus. Industry: electrolysis of brine. Uses: water treatment, bleach, PVC. HCl gas: concentrated H₂SO₄ on NaCl, dried with conc. H₂SO₄.",
    practical: "Bleaching of damp coloured paper by chlorine water (bought bleach + dilute acid, very small scale, outdoors).",
    safety: "Chlorine is toxic: teacher demonstration only, in a fume cupboard.",
    mistakes: "Forgetting the water wash; collecting chlorine upwards.",
    ecz: "Paper 2 A7 (preparing chlorine): name reactants A and B, balanced equation, test, electrolysis of brine equation, use of chlorine. A8 (2019): hydrogen chloride gas: reactants, purpose of concentrated H₂SO₄ in the wash bottle. Paper 1: NaCl warmed with concentrated H₂SO₄ and the gas dried with the acid.",
    context: "Chlorination of drinking water by Nkana Water and Lusaka Water.",
  },
  {
    code: "4.2.6", name: "Sulphur",
    facts: "SO₂ in the lab: dilute HCl on sodium sulphite (Na₂SO₃ + 2HCl → 2NaCl + H₂O + SO₂), dry with conc. H₂SO₄, collect by downward delivery. Test: acidified potassium dichromate orange → green. Contact process: S → SO₂ → SO₃ (V₂O₅, 450 °C) → oleum → H₂SO₄. Acid rain.",
    practical: "Demonstration (fume cupboard): bleaching of a flower petal by SO₂ from sulphite and dilute acid; acid rain model: gas jar with damp blue litmus.",
    safety: "SO₂ is toxic and irritates the lungs: fume cupboard only.",
    mistakes: "Saying SO₃ is dissolved directly in water (it forms a mist; dissolved in sulphuric acid first); wrong catalyst.",
    ecz: "Paper 1: how SO₂ in the diagram is collected; in which step of S → SO₂ → SO₃ → H₂SO₄ a catalyst is used; volcanoes as a source. Paper 2 A8/B10 (most years): preparing sulphur dioxide (X and Y, purpose of concentrated sulphuric acid, collection), the Contact process.",
    context: "Sulphuric acid plants at Nkana, Kansanshi and Mufulira (used to leach copper); acid rain near smelters.",
  },
  {
    code: "4.2.7", name: "Carbon",
    facts: "Allotropes: diamond and graphite. CO₂ in the lab: dilute HCl + marble chips (CaCO₃), collect over water or by downward delivery; test: limewater milky. CO is poisonous (combines with haemoglobin). Limestone cycle: CaCO₃ → CaO (quicklime) + CO₂; CaO + H₂O → Ca(OH)₂ (slaked lime); limewater + CO₂ → CaCO₃.",
    practical: "Make CO₂ from vinegar and eggshells or baking soda; bubble it through limewater; extinguish a candle.",
    mistakes: "Confusing quicklime and slaked lime; saying CO turns limewater milky.",
    ecz: "Paper 1: why CO pollutes; statements about how CO₂ forms; common name for saturated Ca(OH)₂ solution (limewater); spilt nitric acid neutralised by CaCO₃. Paper 2 A8: interconversion of CaO, Ca(OH)₂ and CaCO₃; rate of marble chips + acid with a gas syringe (table → graph).",
    context: "Lime from Ndola and Chilanga cement; charcoal; CO poisoning from braziers in closed rooms.",
  },
  {
    code: "4.2.8", name: "Silicon",
    facts: "Silicon dioxide (sand, quartz) is a giant covalent structure; silicon is a semiconductor (solar cells, chips); glass and cement from silicates.",
    practical: "Examine sand, quartz and glass; discuss how solar panels work.",
    mistakes: "Confusing silicon (element) with silicone (polymer).",
    ecz: "New emphasis in the 2024 syllabus: uses of silicon and its compounds.",
    context: "Solar panels on rural schools and clinics; glass bottles; sand for building.",
  },
  {
    code: "4.3.1", name: "Introduction to Organic Chemistry",
    facts: "Homologous series: same general formula, same functional group, similar chemical properties, gradual change in physical properties, each member differs by CH₂. Isomers: same molecular formula, different structure. Crude oil fractions by fractional distillation: refinery gas, petrol, kerosene (paraffin), diesel, lubricating oil, bitumen (boiling point and viscosity increase down the column).",
    practical: "Build models of the first four alkanes and their isomers (butane, methylpropane); compare the volatility of petrol, paraffin and diesel by smelling cautiously / evaporation on a tile.",
    safety: "No flames near fuels.",
    mistakes: "Thinking isomers have different molecular formulae; mixing up the order of fractions.",
    ecz: "Paper 1: fractions on a fractionating column (P top … U bottom); petrol, kerosene, diesel in order of volatility; minimum carbons in an alkene named …-4-ene. Paper 2: naming compounds, homologous series table (second members), fractional distillation of crude oil (2019).",
    context: "TAZAMA pipeline and Indeni refinery, Ndola; paraffin for lamps.",
  },
  {
    code: "4.3.2", name: "Saturated and Unsaturated Hydrocarbons Non-Cyclic",
    facts: "Alkanes CₙH₂ₙ₊₂ (single bonds, saturated): combustion and substitution with chlorine in UV light. Alkenes CₙH₂ₙ (C=C, unsaturated): decolourise bromine water; addition (hydrogen → alkane with Ni; steam → alcohol with H₃PO₄ catalyst; addition polymerisation). Cracking: long alkanes → shorter alkanes + alkenes (heat + catalyst).",
    practical: "Bromine water (or dilute potassium permanganate) test on cooking oil (unsaturated) vs paraffin wax (saturated).",
    safety: "Bromine water is toxic: small amounts, gloves.",
    mistakes: "Writing the alkene general formula as CₙH₂ₙ₊₂; saying alkanes decolourise bromine water quickly.",
    ecz: "Every year: balanced equation for the complete combustion of propane; cracking C₁₀H₂₂; the monomer of a polymer; which compound gives two isomeric alcohols when hydrated. Paper 2 B12: next two members of the alkanes, general formula, isomers, enthalpy of combustion trend.",
    context: "LPG (propane/butane) for cooking; margarine; ethene ripening bananas.",
  },
  {
    code: "4.3.3", name: "Carboxylic Acids and Alcohols Alkyl Alkanoates Esters",
    facts: "Alcohols CₙH₂ₙ₊₁OH: ethanol by fermentation of sugar (yeast, 30–37 °C, no air) or by ethene + steam; oxidised by acidified K₂Cr₂O₇ (orange → green) to carboxylic acids. Carboxylic acids CₙH₂ₙ₊₁COOH: weak acids, react with carbonates giving CO₂. Esters: acid + alcohol with concentrated H₂SO₄ catalyst (warm), fruity smell; named alcohol-part then acid-part (propyl ethanoate).",
    practical: "Ferment sugar solution with yeast (limewater bubbler); make ethyl ethanoate (small scale: ethanol + ethanoic acid + drops of conc. H₂SO₄, warm in a water bath, pour into sodium carbonate solution and smell).",
    safety: "Concentrated sulphuric acid: teacher adds it; water bath, no flames near ethanol.",
    mistakes: "Naming esters the wrong way round; thinking alcohols are alkalis because of OH.",
    ecz: "Paper 1: substance containing ethanoic acid (vinegar); compound C₂H₄O₂ reacting with Na₂CO₃; which compound is an ester; catalyst for ethyl ethanoate; ethyl ethanoate + water (hydrolysis); functional group of carboxylic acids; ethanol from ethene and steam (reaction type). Paper 2 B12: propyl ethanoate (preparation, name the acid and alcohol), ester linkage.",
    context: "Chibuku and Shake-Shake (fermentation); vinegar; fruit flavours.",
  },
  {
    code: "4.3.4", name: "Macromolecules Polymers",
    facts: "Addition polymers from alkenes (poly(ethene), poly(propene), PVC, PTFE): repeat unit from the C=C. Condensation polymers: nylon (amide links, like proteins), Terylene (ester links); water is lost. Natural macromolecules: starch, cellulose and proteins (ECZ marking schemes also count fats). Hydrolysis: starch → glucose, proteins → amino acids (identified by chromatography), fats + NaOH → soap + glycerol (saponification). Plastics are non-biodegradable.",
    practical: "Make soap from cooking oil and sodium hydroxide solution (teacher-led); compare plastics' burning and bending.",
    safety: "Sodium hydroxide is corrosive: gloves and goggles; teacher handles it.",
    mistakes: "Drawing the monomer with a single bond; writing the repeat unit with extra hydrogens; calling fats polymers.",
    ecz: "Every Paper 1: monomer of poly(propene)/poly(vinyl bromide)/a polymer shown; which structure represents Terylene; set of natural polymers; amino acids from proteins; fat + NaOH products; natural fibres (wool, cotton). Paper 2 B12: draw the polymer of tetrafluoroethene (at least 4 units), uses of PTFE, nylon vs protein.",
    context: "Plastic litter in Lusaka's drains (Statutory Instrument on plastics); soap making as a small business.",
  },
  {
    code: "4.4.1", name: "Chemistry and the Environment",
    facts: "Chemistry's role: water treatment, recycling, green chemistry (fewer wastes, renewable feedstocks), safe disposal of chemicals.",
    practical: "Audit the school's waste and water use; propose a recycling plan.",
    mistakes: "Thinking all chemicals pollute; ignoring the life cycle of products.",
    ecz: "New emphasis in the 2024 syllabus; expect explain/suggest questions in Paper 2.",
    context: "ZEMA regulations; recycling of PET bottles and scrap metal in Lusaka.",
  },
  {
    code: "4.4.2", name: "Pollution and Remediation",
    facts: "Air: CO (incomplete combustion, poisonous), SO₂ and NOₓ (acid rain), lead compounds (brain damage), CO₂ (greenhouse). Water: fertilisers (eutrophication), mine effluent, heavy metals. Remedies: catalytic converters, desulphurisation/acid plants, liming acid soils and lakes, treating effluent.",
    practical: "Test rainwater and borehole water pH; observe algal growth in water with and without fertiliser over two weeks.",
    mistakes: "Saying CO₂ causes acid rain mainly; confusing the greenhouse effect with ozone depletion.",
    ecz: "Paper 1: why CO pollutes; harmful effect of lead oxides from exhausts (brain damage); environmentally friendly fuel.",
    context: "Kafue River pollution from mines; lead in Kabwe; SO₂ near Mufulira smelter.",
  },
  {
    code: "4.4.3", name: "Role of Chemistry in Sustainable Agriculture",
    facts: "NPK fertilisers (N for leaves, P for roots, K for flowering/fruit); lime for acid soils; organic manure and compost; pesticide safety; excess fertiliser → eutrophication.",
    practical: "Grow maize or bean seedlings with and without fertiliser/compost; test soil pH with indicator.",
    mistakes: "Thinking more fertiliser is always better; adding lime to alkaline soil.",
    ecz: "Paper 1: element Z needed for plant growth added as an oxo-ion ZO₄³⁻ (phosphorus). Expect applied questions in Paper 2.",
    context: "FISP fertiliser (D-compound, urea); conservation farming; lime for soils in Northern and Luapula Provinces.",
  },
  {
    code: "4.4.4", name: "Climate Change",
    facts: "Greenhouse gases (CO₂, CH₄, N₂O, water vapour) trap heat; sources: fossil fuels, deforestation, cattle, rice; effects: droughts, floods, crop failure; mitigation: renewables, afforestation, efficiency.",
    practical: "Model the greenhouse effect: two jars with thermometers in the sun, one with extra CO₂ (from vinegar + baking soda), or one covered.",
    mistakes: "Confusing climate change with ozone depletion; saying the greenhouse effect is entirely bad (it keeps the Earth warm).",
    ecz: "New emphasis in the 2024 syllabus.",
    context: "The 2024 drought, Kariba's low water level and load-shedding; tree planting campaigns.",
  },
  {
    code: "4.4.5", name: "Water Management",
    facts: "Water treatment: screening, sedimentation with alum (coagulation), filtration (sand beds), chlorination; hard water (Ca²⁺, Mg²⁺) and softening (boiling for temporary hardness, washing soda); conserving water.",
    practical: "Build a sand-gravel-charcoal filter in a cut bottle and filter muddy water (not to drink); test hardness with soap lather.",
    safety: "Filtered water is not safe to drink until boiled or chlorinated.",
    mistakes: "Thinking filtration kills germs; thinking clear water is pure.",
    ecz: "Expect questions on treatment stages and the purpose of chlorine (chlorine: sterilising drinking water).",
    context: "Lusaka Water and Sanitation; cholera outbreaks and household chlorine solution (Clorin).",
  },
];

const BY_CODE = new Map(CHEMISTRY_ENTRIES.map((e) => [e.code, e]));

/** How ECZ sets the two Chemistry papers, from the 16 papers studied. */
export const CHEMISTRY_PAPERS = `HOW ECZ SETS CHEMISTRY (5070), from the 16 papers of 2016–2026:
- Paper 1: 40 multiple-choice questions (A–D), 1 mark each, in syllabus order: particles and diffusion (Q1–2), apparatus for measuring volume (Q3), a CHROMATOGRAM (Q4, every year), atomic structure, ions and bonding (Q5–7), about SIX mole calculations (Q8–14), electrolysis and cells, energy changes and rates (graphs of gas volume or mass against time), redox, acids, bases and salts, qualitative analysis, the Periodic Table (an outline with letters), reactivity series, metals and industry (blast furnace, cryolite, alloys, rusting), non-metals and gases (Haber, Contact, collecting ammonia), organic chemistry and polymers (Q35–40). About a third have a figure; options are often a table (| anode | cathode |, | aqueous KI | acidified KMnO₄ |).
- Paper 2: 80 marks. Section A (50 marks): eight compulsory structured questions A1–A8. Section B (30 marks): four questions B9–B12 of 10 marks, candidates answer any three.
- Paper 2 order: A1 kinetic theory, diffusion or laboratory safety; A2 separation (apparatus numbered 1–4, fractional distillation, crystallisation steps), a chromatogram or a heating curve; A3 atomic structure → bonding (dot-and-cross); A4 a mole calculation (limiting reagent, gas volume at r.t.p., % yield or purity); A5 a Periodic Table grid whose letters are NOT the real symbols; A6–A7 electrolysis, rates or energy (bond energies, energy level diagram); A8 a gas preparation (liquid A on solid B, washed, dried with concentrated sulphuric acid, collected) or an industrial process; B9 salts and qualitative analysis (flow charts of reactions with letters P, Q, R …); B10 rates (table → plot a graph) or gas preparation; B11 metal extraction (blast furnace, alumina, zinc blende) or Faraday calculations; B12 organic chemistry (homologous series, esters, polymers, enthalpy of combustion).
- Every structured question gives letters for unknowns ("gas A at the anode", "solid D and gas E"), then asks: Name / Identify [1] → Write a balanced equation (with state symbols where asked) [2] → Calculate, showing working (moles, mass, volume at r.t.p. 24 dm³, concentration in mol/dm³, Faraday 96 500 C) [2]–[4] → Explain / State a reason [1]–[2] → Describe a test (test and result) [2] or Draw (dot-and-cross with outer shells, energy level diagram, labelled apparatus) [2]–[3].
- Figures are numbered or referred to by letter: "The diagram below shows …"; tables of results to plot ("Plot a graph of volume of carbon dioxide against time").
- Give Ar values or say "use the Periodic Table"; molar gas volume 24 dm³ at r.t.p.; 1 F = 96 500 C.`;

/** Rules for each kind of document, added after the sub-topic entries. */
const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN A CHEMISTRY LESSON (follow these inside the lesson plan layout):
- Introduction: a hook from Zambian daily life or industry tied to the sub-topic (use the entry's context), or a quick demonstration with a question ("Why does …?").
- Lesson Development: the core idea with the key FACTS; for equations, write the word equation, then the balanced symbol equation with state symbols; for calculations, ONE worked example set out as ECZ marks it (moles = mass ÷ Mr, the mole ratio from the equation, the answer with units).
- At least one Activity row is the entry's PRACTICAL or demonstration, done in groups with improvised materials named (so it works in a school with a small laboratory); learners record observations in a table (test | observation | inference, or time | volume). Put the entry's SAFETY points in the teacher's role of that row.
- Teaching and Learning Materials: list the chemicals and apparatus AND the improvised alternatives.
- Assessment Criteria: observable, e.g. "Learners write a balanced equation with state symbols for the reaction of zinc with dilute hydrochloric acid".
- Exercise: 2 or 3 ECZ-style questions: one equation or calculation, one "State/Explain", and where it fits one that reads a figure, table or graph. In the teacher's role, name the common mistake to watch for (from the entry's MISTAKES).`,
  homework: `CHEMISTRY HOMEWORK (the ## Homework section of the lesson plan):
- Write it like a short ECZ Paper 2 question about one situation (a laboratory preparation, an industrial process, a set of results): 3 to 4 parts worth about 10 marks in total, marks in brackets: (a) Name / State [1]; (b) Write a balanced equation with state symbols [2]; (c) Calculate, with "Show your working" [2]–[3]; (d) Explain or describe a test [2].
- Give the Ar values needed and r.t.p. molar volume (24 dm³) where used. Use local contexts.
- End with one line beginning "**Answers (for the teacher):**" giving the expected answers and the mark for each part.`,
  schemeOfWork: `CHEMISTRY SCHEME OF WORK:
- In Learning Activities, include each sub-topic's PRACTICAL (short, e.g. "Practical: prepare copper(II) sulphate crystals") so every week has hands-on work.
- In Teaching and Learning Materials, name the chemicals and apparatus and an improvised alternative.
- In Remarks leave "________", but give more weeks to what ECZ tests most (see each entry's ECZ line): separation and chromatography, atomic structure and bonding, the mole and calculations, electrolysis, energy and rates, acids, bases and salts with qualitative analysis, the Periodic Table, metals and their extraction, non-metals and gas preparations, and organic chemistry.`,
  assessment: `CHEMISTRY TESTS:
- Follow HOW ECZ SETS CHEMISTRY above: Paper 1 style multiple-choice items (often with a figure or a table of options) and Paper 2 style structured questions with letters for unknown substances, balanced equations, calculations with working and drawn diagrams.
- Test the sub-topics in the entries below in the way their ECZ line describes, and use their MISTAKES to write plausible wrong options.
- A longer paper includes a chromatogram or separation item, at least one mole calculation, an equation to balance and an organic item when those topics are being tested.`,
  learnerNotes: `CHEMISTRY LEARNER NOTES:
- For every reaction: the word equation, then the balanced symbol equation with state symbols.
- For every calculation type: the formula in words and symbols (moles = mass ÷ Mr), then a worked example step by step with units.
- Describe the entry's practical as "Try it yourself" with simple, safe materials.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box saying how ECZ asks about it (from the entry's ECZ line), without naming years.`,
  recordOfWork: "",
};

/** The entries for a code (exact sub-topic, or every sub-topic of a topic, or of a Form). */
function entriesForCode(code: string): ChemistryEntry[] {
  const c = code.trim().replace(/\.$/, "");
  if (BY_CODE.has(c)) return [BY_CODE.get(c)!];
  const parts = c.split(".");
  if (parts.length >= 4) return entriesForCode(parts.slice(0, 3).join("."));
  return CHEMISTRY_ENTRIES.filter((e) => e.code.startsWith(`${c}.`));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** The entries whose name appears in a piece of text ("Electrolysis", "Salts"). */
function entriesForText(text: string): ChemistryEntry[] {
  const t = ` ${norm(text)} `;
  return CHEMISTRY_ENTRIES.filter((e) => t.includes(` ${norm(e.name)} `));
}

/** A "Form 3" level → 3. */
const formOf = (level?: string) => Number(/(\d)/.exec(level ?? "")?.[1] ?? 0);

/** Which entries a document is about, from its form fields. */
export function chemistryEntriesFor(inputs: Record<string, string | undefined>, feature: string): ChemistryEntry[] {
  const codes = [inputs.subTopicCode, ...(inputs.topicCodes ?? "").split(/[,;\s]+/)].filter((c): c is string => Boolean(c?.trim()));
  let found = codes.flatMap(entriesForCode);
  if (!found.length) found = entriesForText([inputs.subTopic, inputs.topic, inputs.topics, inputs.taught].filter(Boolean).join(" "));
  if (!found.length && feature === "schemeOfWork") {
    const form = formOf(inputs.level);
    found = CHEMISTRY_ENTRIES.filter((e) => Number(e.code[0]) === form);
  }
  // keep the order of the syllabus, without repeats
  return [...new Set(found)].sort((a, b) => CHEMISTRY_ENTRIES.indexOf(a) - CHEMISTRY_ENTRIES.indexOf(b));
}

/** One entry as prompt text. `brief` keeps only what a scheme of work needs. */
function entryText(e: ChemistryEntry, brief: boolean): string {
  if (brief) return `- ${e.code} ${e.name}: PRACTICAL: ${e.practical} ECZ: ${e.ecz}`;
  return [
    `### ${e.code} ${e.name}`,
    e.facts && `FACTS AND EQUATIONS: ${e.facts}`,
    `PRACTICAL: ${e.practical}`,
    e.safety && `SAFETY: ${e.safety}`,
    `MISTAKES: ${e.mistakes}`,
    `ECZ: ${e.ecz}`,
    `CONTEXT: ${e.context}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export const isChemistry = (subject?: string) => /chemi/i.test(subject ?? "");

/**
 * The CHEMISTRY GUIDE block for a prompt, or "" when the subject is not
 * Chemistry or nothing matches. Treated by the model as reference material.
 */
export function chemistryGuideBlock(feature: string, inputs: Record<string, string | undefined>): string {
  if (!isChemistry(inputs.subject)) return "";
  const entries = chemistryEntriesFor(inputs, feature);
  const brief = feature === "schemeOfWork" || entries.length > 6;
  const rules = [feature === "lessonPlan" ? `${RULES.lessonPlan}\n\n${RULES.homework}` : RULES[feature] ?? ""].filter(Boolean).join("\n\n");
  const papers = feature === "assessment" || feature === "learnerNotes" ? `${CHEMISTRY_PAPERS}\n\n` : "";
  if (!entries.length && !rules && !papers) return "";
  return `CHEMISTRY GUIDE (for teaching and assessing O Level Chemistry in Zambia, to use with the OFFICIAL SYLLABUS: follow its rules inside the required layout; use the sub-topic entries as reference material and write in your own words, never copying them out):

${papers}${rules ? `${rules}\n\n` : ""}${entries.length ? `SUB-TOPIC ENTRIES:\n${entries.map((e) => entryText(e, brief)).join(brief ? "\n" : "\n\n")}` : ""}`.trim();
}

/** The common mistakes for a sub-topic, for remedial work (remedialWork.ts). */
export function chemistryMistakesFor(inputs: Record<string, string | undefined>): string {
  if (!isChemistry(inputs.subject)) return "";
  const entries = chemistryEntriesFor(inputs, "remedial");
  if (!entries.length) return "";
  return entries
    .map((e) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA practical to re-teach it: ${e.practical}${e.facts ? `\nKey facts: ${e.facts}` : ""}`)
    .join("\n\n");
}

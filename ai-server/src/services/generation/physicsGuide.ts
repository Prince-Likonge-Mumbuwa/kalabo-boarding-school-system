/**
 * Physics teaching guide: what the generator needs to know about each
 * sub-topic of the O Level Physics syllabus (CDC 2024, Forms 1–4) to write a
 * good lesson plan, scheme of work, homework, remedial work, learner notes or
 * test, and how ECZ examines it.
 *
 * Built in November 2026 from:
 *   - the syllabus (19 topics, 55 sub-topics; codes as read by SyllabusParser,
 *     with the two misprints corrected: Electric Cells 3.3.2, Renewable Energy 4.4.1);
 *   - all 29 ECZ Physics 5054 papers in Desktop\paspapers (Paper 1: 14 papers,
 *     531 questions; Paper 2: 15 papers, 177 questions, 2016–2026).
 *   See PHYSICS_STUDY.md in the project folder for the full findings.
 *
 * How it is used: buildUserMessage (prompts.ts) adds a "PHYSICS GUIDE" block
 * to every Physics prompt, with the entries for the sub-topics being taught
 * (by code, or by name when there is no code) and the rules for that kind of
 * document (lesson plan, scheme, homework, test …). remedialWork.ts adds the
 * sub-topic's common mistakes to a remedial plan.
 *
 * To improve it: edit the wording below and restart the AI server. Keep every
 * entry short; the model reads all of them for a scheme of work.
 */

export interface PhysicsEntry {
  /** Syllabus sub-topic code (Form = first digit). */
  code: string;
  name: string;
  /** Formulae and units learners must use. */
  formulae?: string;
  /** A practical or demonstration that works in a school with a small laboratory, with improvised apparatus. */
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

export const PHYSICS_ENTRIES: PhysicsEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  {
    code: "1.1.1", name: "Safety Rules (Laboratory Safety)",
    practical: "Laboratory hazard hunt: groups find and list hazards (trailing wires, wet floor near sockets, uncovered chemicals, blocked exits) and the rule for each; role-play the response to a small fire and an electric shock (switch off at the mains first).",
    safety: "Never touch a person still in contact with a live wire; switch off first.",
    mistakes: "Thinking safety rules are only for chemistry; pulling a plug by its cable; using water on an electrical fire.",
    ecz: "Not examined directly; precautions appear inside practical questions (\"State one precaution …\").",
    context: "Rough laboratory floors and fire buckets in a Zambian school laboratory; ZESCO safety notices.",
  },
  {
    code: "1.1.2", name: "Waste Management",
    practical: "Sort laboratory waste (broken glass, used cells, paper, metal offcuts) into labelled bins by state and material; discuss safe disposal of dry cells and broken thermometers.",
    mistakes: "Throwing used cells and broken glass in the ordinary bin; burning plastics.",
    ecz: "Not examined in Paper 1 or 2; good for a CBC formative task.",
    context: "Used dry cells from torches and radios in the village; e-waste at a local repair shop.",
  },
  {
    code: "1.1.3", name: "Apparatus in Physics",
    practical: "Identify and use common apparatus (metre rule, measuring cylinder, spring balance, stop-watch, thermometer, ammeter, voltmeter); improvise: a spring balance from a spring and a ruler, a measuring cylinder from a marked plastic bottle.",
    mistakes: "Reading a scale at an angle (parallax); confusing a beaker with a measuring cylinder for measuring volume.",
    ecz: "Paper 1: \"Which apparatus is used to measure …?\" with four apparatus as options.",
    context: "Improvised apparatus from local materials (bottles, sticks, stones, tins).",
  },
  {
    code: "1.1.4", name: "Fundamental Concepts of Physics",
    practical: "Short stations showing a force (pushing a box), energy change (a torch), a wave (a rope), magnetism (a magnet and pins); learners name the branch of physics for each.",
    mistakes: "Thinking physics is only calculations; confusing physics with chemistry.",
    ecz: "Not examined directly.",
    context: "Physics in a bicycle, a radio, a solar panel and a borehole pump.",
  },
  {
    code: "1.1.5", name: "Application of Physics",
    practical: "Learners list physics at home (charging a phone, cooking on a brazier, a radio) and present one in detail.",
    mistakes: "Naming a device without the physics idea behind it.",
    ecz: "Not examined directly; supplies contexts for later topics.",
    context: "Solar home systems, mobile phones, irrigation pumps on the Barotse floodplain.",
  },
  {
    code: "1.2.1", name: "Basic Principles of Scientific Investigations",
    practical: "Plan and carry out a fair test (does the length of a pendulum change its period?): hypothesis, variables, table of results with units in the headings, conclusion; write a short report.",
    mistakes: "Changing more than one variable; units in every cell instead of the column heading; a conclusion that does not answer the question.",
    ecz: "Inside practical questions: \"State one precaution\", \"Why are 20 oscillations timed?\", complete a table of readings.",
    context: "Testing which local soil drains fastest; which roofing sheet heats up most.",
  },
  {
    code: "1.2.2", name: "Physical Quantities",
    formulae: "Base SI units: m, kg, s, A, K, mol, cd. Prefixes: n (10^-9), µ (10^-6), m (10^-3), c (10^-2), k (10^3), M (10^6), G (10^9). Standard form.",
    practical: "Sort cards of quantities into basic and derived and match each to its unit; convert measurements between prefixes (mm to m, g to kg).",
    mistakes: "Treating weight and mass as the same; converting cm² or cm³ by 100 instead of 10^4 or 10^6; writing units as plurals or with capitals (Kg, Mtrs).",
    ecz: "Paper 1 most years: \"Which is the same as 6.0 × 10^3 nanometres?\", which quantity is a base quantity, which unit is derived. Paper 2 2025 GCE Q1: physical quantities.",
    context: "Bags of mealie-meal in kg; distances to Mongu in km.",
  },
  {
    code: "1.2.3", name: "Precision and Accuracy",
    formulae: "density ρ = m / V (kg/m³ or g/cm³; 1 g/cm³ = 1000 kg/m³). Volume of a cylinder V = πr²h. Period T = (time for n oscillations) / n. Vernier reading = main scale + (coinciding vernier division × 0.01 cm). Micrometer reading = sleeve + thimble (× 0.01 mm); correct reading = reading − zero error.",
    practical: "Measure a coin with a vernier caliper and a wire with a micrometer (or improvise: wrap 20 turns of wire round a pencil and measure with a ruler); find the density of a stone by displacement in a measuring cylinder or an improvised overflow can; time 20 oscillations of a pendulum made from string and a stone.",
    mistakes: "Forgetting the zero error or adding it the wrong way; reading the vernier at the wrong line; timing one oscillation; using the diameter instead of the radius in πr²h; mixing g/cm³ and kg/m³.",
    ecz: "Paper 2 Question 1 in almost EVERY paper: a vernier caliper or micrometer drawn with its scales (read it, correct for zero error), then use the reading for a volume or density; or density by displacement or with a density bottle; thickness of one sheet from a stack. Paper 1: pendulum timing (\"20 oscillations and divide by 20\"), which instrument for a wire's diameter.",
    context: "Thickness of a sheet of exercise-book paper; density of copper wire from the Copperbelt; a COVID-19 sample tube.",
  },
  {
    code: "1.2.4", name: "Equilibrium",
    formulae: "Stable, unstable and neutral equilibrium; stability improves with a low centre of mass and a wide base.",
    practical: "Find the centre of mass of an irregular card with a plumb line (a thread and a stone); tilt a bottle half-full of sand and a bottle on its neck to compare stability.",
    mistakes: "Thinking the centre of mass must be inside the object; thinking heavier means more stable regardless of height.",
    ecz: "Paper 1: which object is most stable; where the centre of mass of a lamina lies; a tilted bus or a loaded lorry.",
    context: "An overloaded minibus or a lorry piled high with maize bags toppling on a bend.",
  },
  {
    code: "1.3.1", name: "The Universe",
    practical: "Build a scale model of the solar system along the school corridor (Sun at one end, planets at scaled distances); observe and sketch the Moon's phases for two weeks.",
    mistakes: "Thinking the Moon makes its own light; confusing a galaxy with the solar system; thinking seasons are caused by distance from the Sun.",
    ecz: "Rarely examined (once in 14 Paper 1s). Teach for understanding; test lightly.",
    context: "The clear night sky over the Barotse plain; the Milky Way.",
  },
  {
    code: "1.4.1", name: "Structure and Composition of the Earth",
    practical: "Model the Earth's layers with clay of different colours, cut in half; model a seismic wave with a slinky or rope.",
    mistakes: "Thinking the core is hollow or liquid throughout; confusing the crust with the mantle.",
    ecz: "Not examined in the 2016–2026 papers.",
    context: "Earth tremors felt along the Luangwa and Kariba rift.",
  },
  {
    code: "1.4.2", name: "Structure and Composition of the Earth's Atmosphere",
    practical: "Draw the layers of the atmosphere to scale on a long paper strip; show that air has pressure with a crushed-can or card-on-a-glass demonstration.",
    mistakes: "Thinking the atmosphere ends just above the clouds; confusing the ozone layer with the greenhouse effect.",
    ecz: "Not examined in the 2016–2026 papers.",
    context: "Bush burning, smoke and air quality; aircraft flying at 10 km.",
  },
  {
    code: "1.5.1", name: "Scalar and Vector Quantities",
    formulae: "Scalars: distance, speed, mass, time, energy. Vectors: displacement, velocity, acceleration, force, momentum. Resultant of two forces by scale drawing (parallelogram or nose-to-tail) or Pythagoras for right angles.",
    practical: "Walk a path on the school ground (10 m east, then 10 m north) and compare the distance walked with the straight-line displacement; find the resultant of two forces with two spring balances and a ring.",
    mistakes: "Adding vectors at an angle as numbers; forgetting the direction in a vector answer; choosing a scale that makes the drawing too small.",
    ecz: "Paper 1: identify the vector quantity; resultant of two forces. Paper 2 2016 Q2: a boat crossing a river (velocities at right angles, by drawing or Pythagoras).",
    context: "A banana boat crossing the Zambezi at Mongu harbour against the current.",
  },
  {
    code: "1.5.2", name: "Linear Motion",
    formulae: "speed = distance / time; v = u + at; s = (u + v)t / 2; a = (v − u) / t. On a speed–time graph: gradient = acceleration, area under the graph = distance. On a distance–time graph: gradient = speed. g = 10 m/s². Free fall: all objects fall with the same acceleration without air resistance; terminal velocity when weight = air resistance.",
    practical: "Time a trolley or a ball rolling down a plank with marks every metre; plot distance–time and speed–time graphs from the readings; drop a stone and a sheet of paper, then the stone and the crumpled paper.",
    mistakes: "Reading the gradient where the area is wanted (and the reverse); finding the area of a trapezium as a rectangle; thinking heavier objects fall faster; thinking a body at its highest point has zero acceleration; using km/h with metres and seconds.",
    ecz: "Paper 2 Question 2 in most years: a speed–time or velocity–time graph (describe each part, find acceleration from the gradient and distance from the area, the total or average speed); a car or train journey drawn from a description; a ball thrown upwards. Paper 1: read a graph (\"On which part was the object accelerating?\"), distance from area, free fall timing.",
    context: "A minibus on the Mongu–Kalabo road; a mango falling from a tree; a train on the TAZARA line.",
  },
  {
    code: "1.5.3", name: "Forces",
    formulae: "F = ma (N); weight W = mg; Hooke's law F = kx up to the limit of proportionality; friction opposes motion; resultant force zero means constant velocity or rest.",
    practical: "Load a spring (or a rubber band) with known masses, measure the extension with a ruler, plot load against extension, find the limit of proportionality; pull a block with a spring balance on different surfaces to compare friction.",
    mistakes: "Thinking a moving object needs a resultant force to keep moving; confusing mass (kg) with weight (N); reading the limit of proportionality at the wrong point; extension measured as total length.",
    ecz: "Paper 1: limit of proportionality from a load–extension table, F = ma, the effect of friction. Paper 2: load–extension graphs (2020 Q11, 2022 GCE Q3), two springs supporting a load (2021 GCE Q3), a body pulled at an angle (2023 GCE Q3), force–time graph (2025 GCE Q2).",
    context: "An ox-cart pulling a load; a car braking on a gravel road.",
  },
  {
    code: "1.5.4", name: "Circular Motion",
    formulae: "A body moving in a circle needs a resultant force towards the centre (centripetal force); it increases with mass and speed and with a smaller radius.",
    practical: "Whirl a rubber bung (or a stone tied in cloth) on a string through a tube; feel the pull increase with speed; release it and watch it fly off along the tangent.",
    mistakes: "Thinking there is an outward \"centrifugal\" force; thinking the object flies off outwards along the radius when released.",
    ecz: "Rare; Paper 1 occasionally (direction of the force, path when the string breaks). 2025 Section B: a sports car on a curved track.",
    context: "A bicycle or a car turning on a roundabout; a satellite orbiting the Earth.",
  },
  {
    code: "1.5.5", name: "Moment of a Force",
    formulae: "moment = force × perpendicular distance from the pivot (N m); principle of moments: sum of clockwise moments = sum of anticlockwise moments in equilibrium.",
    practical: "Balance a metre rule on a pencil or a nail with stones or coins of known mass at different distances; verify the principle of moments; make a see-saw balance from a plank.",
    mistakes: "Using the distance along a slanted bar instead of the perpendicular distance; forgetting the weight of the beam acting at its centre; mixing grams and newtons.",
    ecz: "Paper 1: a balanced beam (find the missing mass, e.g. 6 kg balanced by glass blocks), spanners. Paper 2: a fold-away bed (2018), a mole wrench (2025 GCE Q4), a brake pedal (2026 GCE Q9), levers (2025 GCE Section B).",
    context: "A wheelbarrow carrying bricks; a see-saw in the school playground; opening a tap with a spanner.",
  },
  {
    code: "1.5.6", name: "Equilibrium",
    formulae: "For equilibrium: no resultant force AND no resultant moment. Stability depends on the centre of mass and the base.",
    practical: "Suspend a metre rule from two spring balances and move a load along it; read both balances and check that up forces = down forces and moments balance.",
    mistakes: "Checking only the forces or only the moments; taking moments about a point but forgetting a force through another point.",
    ecz: "Combined with moments in Paper 1 and Paper 2 (beam on two supports, stability of a vehicle).",
    context: "A plank bridge across a stream supported at both ends.",
  },

  // ── Form 2 ─────────────────────────────────────────────────────────────
  {
    code: "2.1.1", name: "Work, Energy, and Power",
    formulae: "W = Fd (J); P = W / t = E / t (W); KE = ½mv²; PE = mgh; efficiency = useful output / input × 100%; conservation of energy (PE at the top = KE at the bottom when there is no friction).",
    practical: "Learners run up the stairs, measure their mass, the height and the time, and calculate their power; drop a ball and measure the bounce height to discuss energy losses.",
    mistakes: "Using the distance along a slope for PE instead of the vertical height; forgetting to square v in ½mv²; using grams instead of kg; giving efficiency above 100%.",
    ecz: "Paper 2 nearly every year: a block sliding down a curved track (2024 Q2), a roller-coaster toy car (2016 GCE), a van down a hill, a football bouncing 10 m to 6 m (2023 GCE Q2), a solar panel's energy, a stone hitting a bird (2026 GCE Q2). Paper 1: energy changes, power of a motor.",
    context: "Kariba and Kafue Gorge hydro-electric stations (PE to KE to electrical); a solar water heater; a learner carrying a bucket of water up a slope.",
  },
  {
    code: "2.1.2", name: "Linear Momentum",
    formulae: "p = mv (kg m/s); conservation of momentum: total momentum before = total momentum after a collision (no external force); F = change in momentum / time.",
    practical: "Collide two trolleys (or toy cars or marbles) on a flat track, one at rest; measure speeds with a ruler and stop-watch before and after; compare momentum.",
    mistakes: "Ignoring direction (momentum to the left is negative); adding kinetic energies instead of momenta; thinking momentum is not conserved in a sticky collision.",
    ecz: "Paper 2 2026 GCE Q2: a stone hits a bird and both move together (momentum, force from change of momentum, power). Paper 1: momentum and its unit.",
    context: "A minibus colliding with a stationary car; a footballer kicking a ball.",
  },
  {
    code: "2.1.3", name: "Simple Machines",
    formulae: "MA = load / effort; VR = distance moved by effort / distance moved by load; efficiency = MA / VR × 100%; inclined plane VR = length / height; pulley system VR = number of rope sections supporting the load; wheel and axle VR = R / r; hydraulic press: P1 = P2 so F1/A1 = F2/A2.",
    practical: "Pull a load up an inclined plank with a spring balance and compare with lifting it directly; set up a pulley system with cotton reels and string; find MA, VR and efficiency.",
    mistakes: "Thinking a machine reduces work (it reduces force); swapping MA and VR; counting the rope pulled by the effort as supporting the load; efficiency above 100%.",
    ecz: "Paper 2 nearly every year: a ramp to a lorry (2016 Q3), a crate dragged up a ramp (2017 GCE Q3), a block and tackle (2024 Q4), a wheel and axle (2022 GCE Q4), a belt drive (2025 Q2), a hydraulic brake system (2026 GCE Q9), cranes (2020 Section B). Learners must explain why efficiency is below 100% (friction, weight of moving parts).",
    context: "Loading maize bags onto a lorry with a plank; a borehole windlass; a bicycle chain and gears.",
  },
  {
    code: "2.1.4", name: "Pressure",
    formulae: "P = F / A (Pa = N/m²); pressure in a liquid P = ρgh; atmospheric pressure ≈ 100 000 Pa (760 mmHg); manometer: pressure difference = ρgh of the liquid; hydraulic machines pass pressure equally.",
    practical: "Press a pin and a thumb into soft clay or a bar of soap; punch holes at three heights in a tall plastic bottle of water and compare the jets; make a manometer from clear tubing and coloured water.",
    mistakes: "Using cm² with N without converting (1 cm² = 10^-4 m²); thinking liquid pressure depends on the shape or width of the container; using the total depth instead of the depth below the surface.",
    ecz: "Paper 1 most years: vessels of different shapes with the same depth (same pressure), pressure of a box on the floor, barometer and manometer. Paper 2: a nail point (2016 GCE Q5), a wheelbarrow tyre, a bicycle pump (2020 Q4), dam design (2024 Q3, thicker at the bottom), sea and blood pressure (2023 GCE Section B), manometer (2025 GCE Q5).",
    context: "Kariba dam wall thicker at the bottom; drawing water from a borehole; a woman's high heel versus a flat sandal on a soft floor.",
  },
  {
    code: "2.2.1", name: "Simple Kinetic Theory of Matter",
    formulae: "Solids: particles close, fixed positions, vibrate; liquids: close, move past each other; gases: far apart, fast and random. Evaporation cools; it is faster with a higher temperature, a larger surface area, wind and low humidity. Gas laws at O Level: pV constant at constant temperature; volume ∝ absolute temperature (T in K = °C + 273).",
    practical: "Watch smoke particles or chalk dust in a beam of light (Brownian motion); compare drying of wet cloths spread out, folded, in the sun and in the shade; feel the cooling of spirit or water on the skin.",
    mistakes: "Thinking particles expand when heated (the spaces grow, not the particles); thinking evaporation happens only at the boiling point; using °C instead of K in the gas law.",
    ecz: "Paper 1: particle arrangements, evaporation, a gas law calculation (volume of gas when heated, in K). Paper 2: drying a jersey (2023 GCE Q5), arrangement and motion of molecules of solid wax (2026 GCE Q10), evaporation at two temperatures.",
    context: "Drying fish or clothes in the sun on the floodplain; a clay water pot (nsima pot) keeping water cool.",
  },
  {
    code: "2.2.2", name: "Measurement of Temperature",
    formulae: "Fixed points: ice point 0 °C, steam point 100 °C. Temperature on an uncalibrated scale: θ = (l − l0) / (l100 − l0) × 100 °C. Thermocouple: e.m.f. depends on the temperature difference between two junctions.",
    practical: "Calibrate an unmarked thermometer (or a drinking-straw thermometer) in melting ice and boiling water and mark a scale; compare a clinical thermometer with a laboratory thermometer.",
    mistakes: "Confusing heat with temperature; thinking a clinical thermometer's kink is a fault; using the wrong length in the calibration formula.",
    ecz: "Paper 1: fixed points, the kink in a clinical thermometer, the range of a thermometer. Paper 2: a thermocouple thermometer (2017 GCE Q9), heat, temperature and thermometers (2018).",
    context: "Checking a child's temperature for malaria fever at the clinic.",
  },
  {
    code: "2.2.3", name: "Expansion of Solids, Liquids and Gases",
    formulae: "Gases expand most, then liquids, then solids; a bimetallic strip bends towards the metal that expands less; water expands between 4 °C and 0 °C (anomalous expansion).",
    practical: "Ball-and-ring (or a coin and two nails) heated over a candle; a bottle with a balloon on its neck put into warm water; a bimetallic strip of foil glued to paper over a candle.",
    mistakes: "Saying the bimetallic strip bends towards the metal that expands more; forgetting that gaps are left in rails and bridges for expansion.",
    ecz: "Paper 1: bimetallic strips (fire alarms, thermostats), gaps in railway lines, sagging power lines in hot weather. Paper 2: a latched fire alarm (2020 Section B).",
    context: "Gaps in the Livingstone bridge and railway lines; ZESCO lines sagging on a hot October afternoon.",
  },
  {
    code: "2.2.4", name: "The Internal Combustion Engine",
    formulae: "Four-stroke cycle: induction (intake), compression, power (ignition), exhaust; energy change: chemical → heat → kinetic. Petrol engine uses a spark plug; diesel engine uses compression ignition.",
    practical: "Model the four strokes with a syringe as the cylinder and labelled cards for the valves; visit a local mechanic to identify the parts of an engine.",
    mistakes: "Mixing up the order of strokes; thinking both valves open in the power stroke; thinking a diesel engine has a spark plug.",
    ecz: "Paper 2 2021 GCE Q5: the power stroke of a four-stroke engine. Paper 1 occasionally: which stroke, which valves open.",
    context: "Minibus and motorbike engines; diesel water pumps and tractors on farms.",
  },
  {
    code: "2.2.5", name: "Heat Transfer",
    formulae: "Conduction (through solids, by vibrating particles and free electrons), convection (in fluids, by density currents), radiation (infra-red, no medium needed). Dull black surfaces are good absorbers and emitters; shiny white surfaces are poor absorbers and good reflectors.",
    practical: "Wax-stuck pins on rods of different metals heated at one end; potassium permanganate crystal (or a tea leaf) in a beaker of water heated at one side; two tins, one painted black and one wrapped in foil, filled with hot water and left in the sun, temperatures recorded every 2 minutes.",
    safety: "Use tongs and a heat-proof mat; never heat a closed container.",
    mistakes: "Saying \"cold travels\"; thinking radiation needs air; saying heat rises (hot fluid rises because it is less dense).",
    ecz: "Paper 1 most years: which method of heat transfer, vacuum flask parts, sea breeze, the best absorber. Paper 2: a copper-and-wood rod in paper over a flame (2017 Q5), radiators and absorbers (2016 Q12), sea breeze (2022 GCE Q6), solar panels (2026 GCE Q3).",
    context: "A brazier warming a room; a solar water heater on a clinic roof; sea and land breezes on Lake Kariba.",
  },
  {
    code: "2.2.6", name: "Measurement of Heat",
    formulae: "Q = mcΔθ (J; c of water = 4200 J/kg°C); latent heat Q = mL (L of fusion of ice ≈ 334 000 J/kg, the value ECZ gives; L of vaporisation of water ≈ 2 260 000 J/kg); electrical heater energy E = Pt = VIt. During melting and boiling the temperature stays constant: the energy breaks bonds, it does not raise kinetic energy.",
    practical: "Heat a known mass of water with an immersion heater (or a kettle of known power) and record the temperature every minute; plot a heating curve of wax or ice; find c of a metal block with a heater and thermometer.",
    safety: "Keep water away from mains sockets; use low-voltage heaters where possible.",
    mistakes: "Using the temperature reading instead of the change Δθ; using grams instead of kg; adding latent heat to the temperature change wrongly; thinking temperature rises while ice melts; forgetting heat lost to the surroundings makes the measured c too high.",
    ecz: "Paper 2 every year, often in Section B: a heating or cooling curve (plot temperature against time from a table, read the melting point, find the latent heat) (2025 GCE Q3, 2026 GCE Q10), specific heat capacity of a solid (2020 Section B, 2016 Q4), latent heat of fusion (2025 Q3), boiling water away (2024 Q5), an electric kettle (2022 Q4), a water bath (2023 GCE). Paper 1: melting point from a table, energy from a kettle.",
    context: "Boiling water for tea or nshima on an electric hotplate; ice blocks from a fish trader's freezer melting.",
  },
  {
    code: "2.3.1", name: "Longitudinal and Transverse Waves",
    formulae: "v = fλ (m/s); f = 1 / T; amplitude, wavelength, frequency, period; transverse (water, light) and longitudinal (sound: compressions and rarefactions); reflection, refraction (slower in shallow water), diffraction (more spreading when the gap ≈ wavelength).",
    practical: "Make waves on a long rope and a slinky (or a long spring from wire); use a basin or a ripple tray improvised from a glass baking dish on a table with a torch below to show reflection, refraction and diffraction through gaps between two bricks.",
    mistakes: "Measuring wavelength from crest to trough; measuring amplitude from crest to trough instead of from the rest position; thinking the medium travels with the wave; thinking frequency changes on refraction.",
    ecz: "Paper 1 most years: v = fλ, label wavelength and amplitude, diffraction through a gap. Paper 2: water waves moving a floating ball up and down (2025 Q4, 2026 GCE Q4: label the wavelength, find amplitude and frequency, draw the reflected wave direction), wavefronts entering glass (2018).",
    context: "Waves on the Zambezi moving a canoe up and down; ripples from a stone thrown into a pond.",
  },
  {
    code: "2.3.2", name: "Electromagnetic Spectrum",
    formulae: "Order (increasing frequency): radio, microwaves, infra-red, visible, ultraviolet, X-rays, gamma rays. All travel at 3 × 10^8 m/s in a vacuum and are transverse.",
    practical: "Make a large class chart of the spectrum with uses and dangers; show infra-red from a TV remote with a phone camera; show radio waves blocked by a metal tin around a phone or radio.",
    mistakes: "Thinking sound is part of the spectrum; thinking they travel at different speeds in a vacuum; mixing the order of UV and X-rays.",
    ecz: "Paper 1: order, uses and dangers. Paper 2: a gap-fill spectrum (2016 GCE Q6), radio waves over hills and mobile phones (2024 Section B Q9), why infra-red is not used for some purposes.",
    context: "ZNBC radio and TV masts; X-rays at Lewanika General Hospital; mobile phone towers.",
  },
  {
    code: "2.4.1", name: "Properties and Application of Sound",
    formulae: "Sound needs a medium (longitudinal); speed in air ≈ 330 m/s, faster in water (≈ 1500 m/s) and solids. Echo: distance = speed × time / 2. Pitch ↔ frequency, loudness ↔ amplitude. Human hearing 20 Hz to 20 kHz; ultrasound above 20 kHz.",
    practical: "Measure the speed of sound outside: one learner claps two blocks of wood 100 m from a wall, another times 20 echoes (or time the flash and bang of two blocks over a measured distance); show pitch with a ruler vibrating over the desk edge.",
    mistakes: "Forgetting to halve the echo time; thinking sound travels in a vacuum; confusing pitch with loudness; thinking a louder sound travels faster.",
    ecz: "Paper 1: echo depth of a fish shoal (ultrasound), pitch and loudness, speed in different media. Paper 2 most years: echo sounding and ultrasound in medicine (2022 Q5, 2026 GCE Q5), sound waves and the ear (2025 Q6), speed of sound by echo (2016 GCE Q10), bat echolocation (2023 GCE Q4), interference from two speakers (2021 GCE Q4), thunder 4 s after lightning (2017 GCE Q4).",
    context: "Thunder during the rainy season; echo-sounding by fishermen on Lake Kariba; ultrasound scans at antenatal clinics.",
  },

  // ── Form 3 ─────────────────────────────────────────────────────────────
  {
    code: "3.1.1", name: "Rectilinear Propagation of Light",
    formulae: "Light travels in straight lines; shadows (umbra and penumbra); pinhole camera: image is real, inverted; magnification = image height / object height = image distance / object distance.",
    practical: "Make a pinhole camera from a tin or a box with tracing paper; show that light travels in straight lines through three holed cards in a line; make shadows of a ball with a small and a large lamp.",
    mistakes: "Thinking the pinhole image is upright; thinking a bigger hole gives a sharper image.",
    ecz: "Paper 1: pinhole camera image (inverted, brighter and blurred with a bigger hole), eclipses and shadows.",
    context: "Watching a solar eclipse safely with a pinhole camera.",
  },
  {
    code: "3.1.2", name: "Reflection of Light",
    formulae: "Angle of incidence = angle of reflection (measured from the normal). Plane-mirror image: virtual, upright, same size, laterally inverted, as far behind the mirror as the object is in front. Number of images between two mirrors at angle θ: 360/θ − 1.",
    practical: "Ray-box (or a torch with a slit card) and a plane mirror on paper: trace incident and reflected rays and measure angles; locate an image with pins (no-parallax method); build a periscope from a juice box and two mirror pieces.",
    mistakes: "Measuring angles from the mirror instead of the normal; drawing the virtual rays behind the mirror as solid lines; thinking the image is on the mirror surface.",
    ecz: "Paper 1: angles of reflection, image in a plane mirror. Paper 2: a virtual image seen by an observer (2026 GCE Q6, with its characteristics and a use), two mirrors at right angles (2023 GCE Q6), a periscope (2021 GCE Section B).",
    context: "A side mirror of a minibus; a barber's mirror.",
  },
  {
    code: "3.1.3", name: "Refraction of Light",
    formulae: "Refraction: light bends towards the normal entering a denser medium (it slows down); refractive index n = sin i / sin r = real depth / apparent depth = speed in air / speed in medium; critical angle sin c = 1 / n; total internal reflection when i > c (optical fibres, prisms in periscopes, mirages). Dispersion of white light by a prism (red bends least).",
    practical: "Trace rays through a glass (or clear plastic) block with pins or a torch slit and measure i and r for several angles; plot sin i against sin r and find n from the gradient; show total internal reflection in a semicircular block; a coin in a cup appears when water is added.",
    mistakes: "Bending the ray the wrong way at the second face; measuring angles from the surface; using degrees in sin wrongly on the calculator; thinking total internal reflection happens going from air into glass.",
    ecz: "Paper 1: the critical angle, a ray through a black box, which way a ray bends. Paper 2 most years: complete the path of a ray through a glass block (2026 GCE Q6) or a semicircular block (2024 Q7), critical angle of diamond (2025 Q5), optical fibre (2025 GCE Q6), prism dispersion (2022 Q6), mirage on a tarred road (2017 Q7), camera and critical angle (2020 Q6).",
    context: "A mirage on the tarred Lusaka–Mongu road on a hot day; a fish looking nearer than it is to a fisherman's spear; fibre-optic internet cables.",
  },
  {
    code: "3.1.4", name: "Lenses",
    formulae: "Converging (convex) and diverging (concave) lenses; principal focus F, focal length f; ray rules: a ray parallel to the axis passes through F; a ray through the optical centre goes straight on; magnification = image height / object height; 1/f = 1/u + 1/v (if taught). Object beyond 2F: real, inverted, diminished (camera, eye); between F and the lens: virtual, upright, magnified (magnifying glass).",
    practical: "Find the focal length of a convex lens (or a water-filled round bottle) by focusing a distant window or tree on a screen; use a lens, a candle and a white card to find images at different distances and record their nature.",
    mistakes: "Drawing rays without arrows or not from the top of the object; confusing real and virtual images; thinking covering half the lens removes half the image; measuring f from the edge of the lens.",
    ecz: "Paper 1 every year: nature of the image in a magnifying glass, where the image forms (\"real at F or virtual at X\"), how to sharpen a blurred image. Paper 2: an ATM card seen through a lens (2016 Q5, ray diagram to scale), astronomical telescope (2022 GCE Section B), convex lens and periscope (2021 GCE Section B), the eye and its defects.",
    context: "Reading glasses sold at the market; a phone camera; a magnifying glass to read small print on a medicine label.",
  },
  {
    code: "3.2.1", name: "Introduction to Static Electricity",
    formulae: "Two kinds of charge; like charges repel, unlike attract; charging by friction moves electrons (the rod that gains electrons becomes negative); charging by induction (earthing then removing the earth); gold-leaf electroscope; lightning and lightning conductors (points discharge).",
    practical: "Rub a plastic pen or a balloon on hair or wool and pick up paper bits; suspend two rubbed straws on threads to show repulsion and attraction; make a simple electroscope from a glass jar, a nail and aluminium foil leaves; charge a can by induction.",
    safety: "During a thunderstorm: keep away from tall trees and open fields; do not shelter under a lone tree.",
    mistakes: "Thinking positive charges (protons) move during charging; thinking an uncharged object cannot be attracted; earthing in the wrong order in induction.",
    ecz: "Paper 1 every year: why a rubbed rod is charged (electrons transferred), charges on the near and far sides of a sphere (Y and Z), the gold-leaf electroscope (why the leaf falls). Paper 2: a charged sphere near an uncharged conductor (2016 Q7), a thundercloud over a tree (2016 specimen), electrostatics in Section B (2025, 2025 GCE).",
    context: "Lightning strikes in Western Province during the rainy season; a lightning conductor on the school block; shocks from car doors in the dry season.",
  },
  {
    code: "3.3.1", name: "Electric Charge, Current and Potential Difference",
    formulae: "Q = It (C); current is the rate of flow of charge (A); p.d. V = W / Q (V = J/C); ammeter in series, voltmeter in parallel; in series the current is the same everywhere; in parallel the p.d. is the same across each branch and the currents add.",
    practical: "Build series and parallel circuits with torch bulbs, dry cells and wires (or bulbs from old torches and foil strips); measure current with an ammeter at different points; measure p.d. across each bulb.",
    mistakes: "Thinking current is used up by a bulb; putting the voltmeter in series; thinking a cell gives a fixed current; adding p.d.s across parallel branches.",
    ecz: "Paper 1 every year: work done moving a charge across a component (QV), readings on ammeters A1 and A2, what happens when one lamp in a circuit breaks (ammeter and voltmeter readings as a table of increases/decreases). Paper 2 most years: lamps and an ammeter (2021 GCE Q7), bulbs and a rheostat (2022 GCE Q7), complete a circuit by drawing an ammeter symbol (2024 Q8).",
    context: "Torch bulbs and batteries; a solar home system with LED bulbs in series and parallel.",
  },
  {
    code: "3.3.2", name: "Electric Cells",
    formulae: "e.m.f. = p.d. across the cell when no current flows; terminal p.d. = e.m.f. − Ir (internal resistance r); cells in series: e.m.f.s add; primary cells (not rechargeable) and secondary cells (accumulators, rechargeable).",
    practical: "Make a lemon or potato cell with a copper coin and a galvanised nail and measure its voltage; compare the voltage of one, two and three dry cells in series; discuss charging a phone battery and a car battery.",
    safety: "Never short-circuit a car battery; acid from a lead-acid battery burns.",
    mistakes: "Thinking a cell stores current or charge; thinking cells in parallel add their voltages.",
    ecz: "Paper 1 occasionally: e.m.f. of cells in series, primary versus secondary cells.",
    context: "Solar batteries in village homes; disposing of used dry cells safely.",
  },
  {
    code: "3.3.3", name: "Ohm's Law",
    formulae: "V = IR (Ω); resistance in series R = R1 + R2 + …; in parallel 1/R = 1/R1 + 1/R2 + …; resistance increases with length, decreases with cross-sectional area (R ∝ L/A; doubling the diameter quarters R); ohmic conductor: straight line through the origin on an I–V graph; a filament lamp's resistance rises as it heats (curve).",
    practical: "Verify Ohm's law: a nichrome (or pencil-lead) wire, an ammeter, a voltmeter and 1–4 cells; record V and I, plot V against I, and find R from the gradient; repeat with a torch bulb to show the curve.",
    mistakes: "Adding parallel resistances like series ones; using the diameter ratio instead of the area ratio; reading the gradient upside down (I/V instead of V/I); thinking resistance is the same as current.",
    ecz: "Paper 1 every year: p.d. across one resistor in a series chain, two wires of different length and diameter, readings of ammeters in a parallel circuit. Paper 2 nearly every year: verifying Ohm's law (2016 GCE Q11), a 60 V battery with four resistors (2017 GCE Q6), resistors in series (2024 Q8), the I–V graph of a filament lamp (2023 GCE Q7), a thermistor in series (2016 Q11).",
    context: "The heating element of a hotplate; extension cables that get warm.",
  },
  {
    code: "3.3.4", name: "Electric Energy and Power",
    formulae: "P = VI = I²R = V²/R (W); E = Pt = VIt (J); 1 kWh = 3.6 × 10^6 J; cost = kWh × price per kWh.",
    practical: "Read the power ratings on appliances (kettle, iron, bulb, phone charger) and calculate the cost of using each for a week at the ZESCO tariff; compare a filament bulb and an LED for the same light.",
    mistakes: "Using W instead of kW (or minutes instead of hours) in kWh; confusing power with energy; forgetting to convert ngwee and kwacha.",
    ecz: "Paper 1: cost of electricity, power of an appliance. Paper 2: an electric stove on a 30 A fuse (2026 GCE Q7: power, cost at 55 ngwee per kWh), a hair dryer (2021 GCE Section B), domestic electricity (2022 Section B).",
    context: "ZESCO prepaid units; load-shedding and choosing energy-saving bulbs.",
  },
  {
    code: "3.3.5", name: "Electric Safety",
    formulae: "Live (brown), neutral (blue), earth (green and yellow); the fuse and switch go in the live wire; fuse rating just above the normal current (I = P / V); earthing makes a metal case safe; circuit breakers; double insulation.",
    practical: "Wire a three-pin plug correctly (unplugged, on a desk); find the wrong wiring in diagrams; calculate the right fuse for appliances in the house.",
    safety: "Practise only with plugs NOT connected to the mains.",
    mistakes: "Putting the fuse in the neutral; choosing a fuse much larger than the current; thinking the earth wire carries current normally.",
    ecz: "Paper 1: why a fuse blows (\"live wire touches the metal case\"), which wire has the fuse. Paper 2: a wrongly wired three-pin plug for a cooker (2017 Q9), why a stove is earthed (2026 GCE Q7), domestic wiring (2022 Section B).",
    context: "Illegal connections and electrocutions; a fuse box in a staff house.",
  },
  {
    code: "3.4.1", name: "Phenomenon of Magnetism",
    formulae: "Like poles repel, unlike attract; magnetic and non-magnetic materials; making magnets (single and double touch stroking, a solenoid with d.c.); demagnetising (heating, hammering, a.c. solenoid); domain theory; field lines run from N to S; soft iron (temporary) and steel (permanent).",
    practical: "Plot field lines round a bar magnet with a compass or iron filings (from steel wool) on paper; magnetise a needle or a nail by stroking and test it with pins; make a floating needle compass.",
    mistakes: "Drawing field lines from S to N or crossing; thinking all metals are magnetic; thinking a magnet attracts aluminium; repulsion versus attraction as the test for a magnet (only repulsion proves it).",
    ecz: "Paper 1 every year: the poles made by double-touch stroking, the field pattern, a compass near a magnet. Paper 2: two compasses and iron (2017 Q4), domain theory for magnetising an iron bar (2024 Section B Q10).",
    context: "A compass for finding direction on the plain; magnets in a radio speaker.",
  },
  {
    code: "3.5.1", name: "Magnetic effect of Electric Current",
    formulae: "A current makes a magnetic field (right-hand grip rule for a solenoid, circles round a straight wire); electromagnet strength rises with current, number of turns and a soft-iron core; motor effect: Fleming's left-hand rule (force on a current in a field); d.c. motor with a split-ring commutator; electric bell and relay.",
    practical: "Make an electromagnet by winding insulated wire round a nail and count the pins it lifts with 1, 2 and 3 cells; make a simple motor from a cell, a magnet and a bent wire (homopolar or coil motor).",
    mistakes: "Using the right hand for the motor effect; thinking a stronger magnet is made by a bigger nail rather than more turns or current; mixing up commutator and slip rings.",
    ecz: "Paper 1 every year: poles R and T of an electromagnet and the core material (table options), direction of the force on a conductor. Paper 2: a solenoid (2016 specimen Q7, 2022 Q7), a d.c. motor (2017 GCE Q11), electromagnet with an a.c. generator (2023 GCE Section B), beta particles deflected in a field (2017 GCE Q7).",
    context: "Electric motors in maize mills (hammer mills) and water pumps; scrap-yard electromagnets.",
  },
  {
    code: "3.6.1", name: "Introduction to Electromagnetic Induction",
    formulae: "An e.m.f. is induced when a conductor cuts magnetic field lines or the field through a coil changes (Faraday); its size rises with the speed of motion, the strength of the magnet and the number of turns; Lenz's law: the induced current opposes the change that causes it.",
    practical: "Push a magnet in and out of a coil connected to a centre-zero meter (or two LEDs back to back, as ECZ shows) and note the deflections for different speeds and directions; move the coil instead of the magnet.",
    mistakes: "Thinking a stationary magnet in a coil induces a current; forgetting that only a CHANGE induces an e.m.f.; stating Lenz's law without \"opposes the change\".",
    ecz: "Paper 1: a magnet oscillating on a spring above a coil (a.c. induced). Paper 2 most years in Section B: a magnet on a spring with LEDs (2026 GCE Q11: explain the e.m.f., state Lenz's law, which LED lights, how to make them brighter), mutual induction with a centre-zero galvanometer (2025 Q7), induced current and transmission (2022 GCE Section B), electromagnetic induction (2025 GCE Q7).",
    context: "A bicycle dynamo lighting a lamp; generators at the Kafue Gorge power station.",
  },
  {
    code: "3.6.2", name: "The Simple AC and DC Generators",
    formulae: "A.c. generator: a coil rotating in a field with slip rings, output a sine wave; the e.m.f. is largest when the coil is parallel to the field (cutting fastest) and zero when perpendicular; d.c. generator uses a split-ring commutator. Faster rotation: larger and more frequent peaks.",
    practical: "Turn a bicycle dynamo by hand and light a bulb; show its output on a centre-zero meter at slow turning; sketch the output graph for one and two turns.",
    mistakes: "Saying the e.m.f. is largest when the coil is perpendicular to the field; confusing slip rings (a.c.) with a commutator (d.c.).",
    ecz: "Paper 2 Section B: an a.c. generator (2025 Q10, 2023 GCE): label the parts, sketch the output, explain the effect of faster rotation. Paper 1: in an a.c. generator current is conducted by slip rings and brushes.",
    context: "The generators at Kariba North Bank; a diesel generator at a rural health post.",
  },
  {
    code: "3.6.3", name: "Transformers",
    formulae: "Vs / Vp = Ns / Np; for a 100% efficient transformer VpIp = VsIs; step-up (Ns > Np) and step-down; works only on a.c.; soft-iron laminated core reduces eddy-current losses; efficiency = output power / input power × 100%.",
    practical: "Demonstrate mutual induction with two coils on a nail or an iron bolt and a centre-zero meter (switching on and off); inspect a phone charger's label (230 V in, 5 V out) and calculate the turns ratio.",
    mistakes: "Inverting the turns ratio; thinking a transformer works on d.c.; thinking it increases power; forgetting that a step-up transformer steps the current down.",
    ecz: "Paper 1 every year: the lamp lit from a 300-turn/20-turn transformer (brightness), output voltage. Paper 2 most years: a transformer with 6000 and 150 turns (2025 Q7: primary current, power in the resistor), complete the secondary circuit (2024 Section B Q10), step-down transformer (2022 Q8), how a transformer works (2016 Q6).",
    context: "A ZESCO pole-mounted transformer in a township; a phone charger.",
  },
  {
    code: "3.6.4", name: "Electrical Energy Transmission",
    formulae: "Power is transmitted at high voltage and low current to reduce heat losses in the cables (P_loss = I²R); step-up at the power station, step-down near the users; the national grid.",
    practical: "Model transmission with two long thin wires to a bulb (dim), then with the same wires but higher voltage and transformers (or by discussing data); calculate I²R losses for two voltages.",
    mistakes: "Saying high voltage reduces resistance; thinking power is lost because of high voltage.",
    ecz: "Paper 2: explain why electricity is transmitted at high voltage and low current (2025 Q7 (c)), transmission lines (2017 Q6, 2022 GCE Section B).",
    context: "The 330 kV lines from Kariba and Kafue Gorge to the Copperbelt and Western Province.",
  },

  // ── Form 4 ─────────────────────────────────────────────────────────────
  {
    code: "4.1.1", name: "Introduction to Basic Electronics",
    formulae: "Thermionic emission; cathode-ray tube (electron gun: heated filament/cathode, anode; deflection by plates and magnets); cathode-ray oscilloscope (time-base and Y-gain: read the period from divisions × time/div and f = 1/T, peak voltage from divisions × V/div); conductors, insulators and semiconductors.",
    practical: "Use a CRO (or a phone oscilloscope app with a microphone) to show a.c. and sound waves; read period and peak voltage from printed CRO traces.",
    mistakes: "Counting divisions from the bottom instead of the centre line for peak voltage; reading time/div as the period; thinking electrons come from the anode.",
    ecz: "Paper 2 often in Section B: an electron tube or cathode-ray tube (2016 GCE Q7, 2016 specimen Q10, 2017 Q10, 2021 GCE Section B, 2022 GCE Section B), an a.c. signal on a CRO (2018 Q8, 2020 Q8). Paper 1: thermionic emission.",
    context: "Old TV sets; the oscilloscope in a radio repair shop.",
  },
  {
    code: "4.1.2", name: "Circuit Components",
    formulae: "Resistor colour code (black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, grey 8, white 9; third band = number of zeros); variable resistor (rheostat), potential divider Vout = Vin × R2 / (R1 + R2); thermistor (R falls when hot), LDR (R falls in light); diode (conducts one way), LED; capacitor stores charge; half-wave and full-wave (bridge) rectification and smoothing with a capacitor; transistor as a switch.",
    practical: "Read the colour codes of resistors from old radios; build an LED circuit with a protective resistor and reverse the LED; build a potential divider with an LDR to switch an LED in the dark (if components are available, or with a simulator).",
    mistakes: "Reading the colour code from the wrong end; reversing the diode symbol; thinking an LDR's resistance rises in light; thinking a full-wave rectifier gives smooth d.c. without a capacitor.",
    ecz: "Paper 1: resistance from colour bands, diode and LED symbols. Paper 2: resistor colour code and capacitor (2021 GCE Q6), diode and LED (2023 GCE Q8), rectification (2024 Section B Q11: draw a half-wave rectifier, explain a bridge), transistor as a switch (2016 specimen Q11, 2017 GCE Q10, 2022 Section B), thermistor circuits (2016 Q11).",
    context: "A phone charger rectifying a.c.; an automatic security light using an LDR.",
  },
  {
    code: "4.1.3", name: "Digital Electronic System",
    formulae: "Logic gates NOT, AND, OR, NAND, NOR with their symbols and truth tables; combinations of gates; switches in series act as AND, in parallel as OR.",
    practical: "Model gates with switches and a bulb (two switches in series = AND, in parallel = OR); complete truth tables for combined gates; design a door alarm or a latched fire alarm with gates.",
    mistakes: "Mixing up the NAND and NOR outputs; missing a row in a two-input truth table (there are four); drawing the NOT circle on the wrong side.",
    ecz: "Paper 1 every year: which truth table is a NAND gate, which gate a switch circuit represents, the symbol of an AND gate. Paper 2 nearly every year: NAND gates (2025 Q8), a NOR gate followed by a NOT gate (2026 GCE Q8), logic gates for a door (2025 GCE Q8), a latched fire alarm (2020 Section B), logic gates with a cathode ray tube (2022 GCE Section B).",
    context: "A security alarm for a school storeroom; automatic irrigation that waters only when the soil is dry AND it is night.",
  },
  {
    code: "4.1.4", name: "Electronic Waste Management",
    practical: "Survey e-waste at home and at a phone repair shop; sort parts that can be reused, recycled or need safe disposal (batteries, circuit boards, screens).",
    mistakes: "Burning cables to get copper (toxic smoke); dumping batteries in water sources.",
    ecz: "Not examined in the 2016–2026 papers; good for a CBC project.",
    context: "Old phones, radios and solar panels piling up in homes and repair shops.",
  },
  {
    code: "4.2.1", name: "Communication System",
    formulae: "A communication system: transmitter, channel, receiver; analogue and digital signals (digital is less affected by noise and can be regenerated); radio, microwaves and satellites; optical fibres use total internal reflection.",
    practical: "Send messages with a torch (on/off code) and with a string telephone; compare an analogue and a digital signal drawn on graph paper; show total internal reflection in a stream of water from a bottle lit by a torch.",
    mistakes: "Thinking digital means \"modern\" only; thinking mobile phones use sound waves to the tower.",
    ecz: "Paper 1 occasionally: digital versus analogue, satellites. Paper 2: radio waves over hills and mobile phones (2024 Section B Q9), optical fibre (2025 GCE Q6).",
    context: "Mobile network towers in Kalabo; community radio (Radio Lyambai); satellite TV dishes.",
  },
  {
    code: "4.3.1", name: "Nuclear Atom",
    formulae: "Atom: nucleus of protons and neutrons, electrons around it; nucleon (mass) number A, proton (atomic) number Z, neutrons = A − Z; isotopes have the same Z, different A; the alpha-particle scattering experiment showed a small, dense, positive nucleus.",
    practical: "Model the atom with seeds or beads (nucleus) on a large circle of paper; work out protons, neutrons and electrons for given nuclides; model isotopes.",
    mistakes: "Swapping A and Z; thinking isotopes have different numbers of protons; thinking electrons are in the nucleus.",
    ecz: "Paper 1 every year: what the nucleus of ⁴⁰₁₉X contains. Paper 2: isotopes of oxygen (2017 Q8), nuclear radiation and isotopes (2016 GCE Q12).",
    context: "Carbon dating of archaeological finds; radioisotopes in medicine.",
  },
  {
    code: "4.3.2", name: "Radioactivity",
    formulae: "Alpha (helium nucleus, stopped by paper, most ionising), beta (fast electron, stopped by a few mm of aluminium, deflected more), gamma (electromagnetic, reduced by thick lead); alpha decay: A − 4, Z − 2; beta decay: A same, Z + 1; half-life: time for the activity (or number of undecayed nuclei) to halve; subtract the background count first; uses (tracers, sterilising, thickness control, cancer treatment, dating) and dangers; detection with a G-M tube or cloud chamber; fission and chain reactions; nuclear waste.",
    practical: "Model decay with 100 bottle tops or dice: shake, remove the ones landing face up, record, repeat; plot the number left against throws and read the half-life; use data tables of count rate (no real sources in school).",
    safety: "Real sources are handled only with tongs, never pointed at people, and kept in lead boxes; schools normally use simulations.",
    mistakes: "Forgetting to subtract the background count; thinking half-life means half the time; thinking the whole sample is gone after two half-lives; mixing which radiation is stopped by paper; balancing only one number in a decay equation.",
    ecz: "Paper 2 LAST QUESTION (Question 12, Section B) in EVERY paper from 2020 to 2026, and most earlier ones: a decay equation (alpha or beta), half-life from a table or a graph after subtracting the background count, which radiation from an absorption table, uses (sodium-24, cobalt-60, iodine-131, americium-241, plutonium-238), a cloud chamber or G-M tube, fission and the chain reaction. Paper 1 every year: half-life from a decay graph, which source emits alpha only (count-rate table with paper, aluminium and lead), the nucleus after alpha emission.",
    context: "Cobalt-60 cancer treatment at the Cancer Diseases Hospital in Lusaka; smoke detectors with americium-241; uranium deposits in Siavonga.",
  },
  {
    code: "4.4.1", name: "Renewable Energy Systems",
    formulae: "Renewable (solar, wind, hydro, biomass, geothermal) and non-renewable (coal, oil, gas, nuclear) sources; energy changes in each; efficiency; solar panel power = intensity × area × efficiency.",
    practical: "Build a solar cooker from a box and foil, or a model wind turbine from a bottle and a toy motor; measure the output of a small solar panel facing the sun at different angles.",
    mistakes: "Calling nuclear energy renewable; thinking solar panels produce energy at night; confusing solar water heaters (thermal) with solar panels (electric).",
    ecz: "Barely examined so far (one Paper 2 question); new emphasis in the 2024 syllabus, good for CBC projects.",
    context: "Solar mini-grids in Western Province; Kariba's low water level and load-shedding; biogas from cattle dung.",
  },
];

const BY_CODE = new Map(PHYSICS_ENTRIES.map((e) => [e.code, e]));

/** How ECZ sets the two Physics papers, from the 29 papers studied. */
export const PHYSICS_PAPERS = `HOW ECZ SETS PHYSICS (5054), from the 29 papers of 2016–2026:
- Paper 1: 40 multiple-choice questions (A–D), 1 mark each. More than half have a small figure (a graph, a circuit, a ray diagram, apparatus, a table of readings). Options are often a TABLE (ammeter reading | voltmeter reading: "Increases / Decreases"; pole R | pole T | core | coil) or four small diagrams (four water levels, four magnets). Every topic appears every year: electricity and motion most (about 10% each), then forces, heat, waves, measurement, light, energy, magnetism, atomic physics (half-life graph, which source emits alpha only).
- Paper 2: 80 marks. Section A (50 marks): eight compulsory structured questions of 4–8 marks. Section B (30 marks): four questions of 10 marks, candidates answer any three.
- Paper 2 order in recent years: Q1 a measuring instrument (vernier caliper or micrometer drawn with its scales; then volume or density); Q2 motion or a graph; Q3–Q4 forces, machines, pressure or energy; Q5 heat; Q6 waves, sound or light; Q7–Q8 electricity, electromagnetism or logic gates; Section B Q9 mechanics, machines or pressure; Q10 heat, optics or electricity (often "plot a graph from Table 10.1"); Q11 electromagnetic induction or electronics; Q12 RADIOACTIVITY (every year 2020–2026).
- Every structured question opens with "Figure n.1 shows …" or a short real situation with all the numbers, then goes: state or define [1] → calculate (formula, substitution, answer with unit) [2]–[3] → explain [1]–[2] → apply or suggest [1]. Figures are numbered by question: Figure 4.1, Figure 4.2; tables: Table 10.1.
- Answer lines end with the quantity and a space for the unit: "Speed = …………… [2]".
- Command words in Paper 2 (all 15 papers): Calculate (most common), State, Explain, Describe, Name, Give, Determine, Define, Draw, Complete, Suggest, Plot, Sketch, Show that.
- Learners complete figures: draw the ray through a glass block, label the wavelength on Figure 4.1, draw the ammeter symbol into Figure 8.1, complete the secondary circuit, sketch the curve "on the same axes".
- Constants are given in the question: g = 10 m/s² (or N/kg), c of water = 4 200 J/kg °C, speed of sound, π = 22/7 or 3.142, the kWh price in ngwee.`;

/** Rules for each kind of document, added after the sub-topic entries. */
const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN A PHYSICS LESSON (follow these inside the lesson plan layout):
- Introduction: a hook from Zambian daily life tied to the sub-topic (use the entry's context), or a quick demonstration with a question ("Why does …?").
- Lesson Development: the core idea, then ONE worked example on the board set out as ECZ marks it (formula in symbols, substitution with units, answer with unit), where the sub-topic has formulae.
- At least one Activity row is the entry's PRACTICAL or demonstration, done in groups with the improvised apparatus named (so it works in a school with a small laboratory); learners record readings in a table with units in the headings, and where it fits plot a graph or draw a labelled diagram. Put the entry's SAFETY points in the teacher's role of that row.
- Teaching and Learning Materials: list the real AND the improvised apparatus.
- Assessment Criteria: observable, e.g. "Learners record the period of 20 oscillations correctly to 0.1 s".
- Exercise: 2 or 3 ECZ-style questions: one calculation (show the formula, substitution and unit), one "State" or "Explain", and where it fits one that reads a figure or a graph. In the teacher's role, name the common mistake to watch for (from the entry's MISTAKES).`,
  homework: `PHYSICS HOMEWORK (the ## Homework section of the lesson plan):
- Write it like a short ECZ Paper 2 question about one real situation: 3 to 4 parts worth about 10 marks in total, marks in brackets: (a) State or Define [1]; (b) Calculate, with "Show your working" (formula, substitution, answer with unit) [2]–[3]; (c) Explain [2]; (d) where it fits, draw, label or complete a diagram or read a graph [2].
- Give every number its unit and the constants needed (g = 10 m/s², c of water = 4 200 J/kg °C …). Use local names and places.
- End with one line beginning "**Answers (for the teacher):**" giving the expected answers and the mark for each part, so the homework can be marked quickly.`,
  schemeOfWork: `PHYSICS SCHEME OF WORK:
- In Learning Activities, include each sub-topic's PRACTICAL (short, e.g. "Practical: time 20 oscillations of a pendulum") so every week has hands-on work.
- In Teaching and Learning Materials, name the apparatus and an improvised alternative.
- In Remarks leave "________", but give more weeks to the sub-topics ECZ tests most (see each entry's ECZ line): measurement, motion and graphs, forces and moments, work and energy, machines, pressure, heat measurement, current electricity, light, induction and transformers, logic gates and radioactivity.`,
  assessment: `PHYSICS TESTS:
- Follow HOW ECZ SETS PHYSICS above: Paper 1 style multiple-choice items (often with a figure, and options as a table or four small diagrams) and Paper 2 style structured questions opening with "Figure n.1 shows …" or a short real situation, numbered figures, "Quantity = …… [2]" answer lines, constants given.
- Test the sub-topics in the entries below in the way their ECZ line describes, and use their MISTAKES to write plausible wrong options.
- A longer paper ends with a radioactivity question when Atomic Physics is among the topics, and starts with a measuring-instrument question when measurement is among them.`,
  learnerNotes: `PHYSICS LEARNER NOTES:
- For every formula: the formula in words and in symbols, each symbol with its unit, then a worked example set out formula → substitution → answer with unit.
- Describe the entry's practical as "Try it yourself" with simple materials.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box saying how ECZ asks about it (from the entry's ECZ line), without naming years.`,
  recordOfWork: "",
};

/** The entries for a code (exact sub-topic, or every sub-topic of a topic, or of a Form). */
function entriesForCode(code: string): PhysicsEntry[] {
  const c = code.trim().replace(/\.$/, "");
  if (BY_CODE.has(c)) return [BY_CODE.get(c)!];
  const parts = c.split(".");
  if (parts.length >= 4) return entriesForCode(parts.slice(0, 3).join("."));
  return PHYSICS_ENTRIES.filter((e) => e.code.startsWith(`${c}.`));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** The entries whose name appears in a piece of text ("Ohm's Law", "Transformers"). */
function entriesForText(text: string): PhysicsEntry[] {
  const t = ` ${norm(text)} `;
  const found = PHYSICS_ENTRIES.filter((e) => t.includes(` ${norm(e.name)} `));
  return found;
}

/** A "Form 3" level → 3. */
const formOf = (level?: string) => Number(/(\d)/.exec(level ?? "")?.[1] ?? 0);

/** Which entries a document is about, from its form fields. */
export function physicsEntriesFor(inputs: Record<string, string | undefined>, feature: string): PhysicsEntry[] {
  const codes = [inputs.subTopicCode, ...(inputs.topicCodes ?? "").split(/[,;\s]+/)].filter((c): c is string => Boolean(c?.trim()));
  let found = codes.flatMap(entriesForCode);
  if (!found.length) found = entriesForText([inputs.subTopic, inputs.topic, inputs.topics, inputs.taught].filter(Boolean).join(" "));
  if (!found.length && feature === "schemeOfWork") {
    const form = formOf(inputs.level);
    found = PHYSICS_ENTRIES.filter((e) => Number(e.code[0]) === form);
  }
  // keep the order of the syllabus, without repeats
  return [...new Set(found)].sort((a, b) => PHYSICS_ENTRIES.indexOf(a) - PHYSICS_ENTRIES.indexOf(b));
}

/** One entry as prompt text. `brief` keeps only what a scheme of work needs. */
function entryText(e: PhysicsEntry, brief: boolean): string {
  if (brief) return `- ${e.code} ${e.name}: PRACTICAL: ${e.practical} ECZ: ${e.ecz}`;
  return [
    `### ${e.code} ${e.name}`,
    e.formulae && `FORMULAE AND FACTS: ${e.formulae}`,
    `PRACTICAL: ${e.practical}`,
    e.safety && `SAFETY: ${e.safety}`,
    `MISTAKES: ${e.mistakes}`,
    `ECZ: ${e.ecz}`,
    `CONTEXT: ${e.context}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export const isPhysics = (subject?: string) => /physic/i.test(subject ?? "");

/**
 * The PHYSICS GUIDE block for a prompt, or "" when the subject is not
 * Physics or no sub-topic matches. Treated by the model as reference material.
 */
export function physicsGuideBlock(feature: string, inputs: Record<string, string | undefined>): string {
  if (!isPhysics(inputs.subject)) return "";
  const entries = physicsEntriesFor(inputs, feature);
  const brief = feature === "schemeOfWork" || entries.length > 6;
  const rules = [feature === "lessonPlan" ? `${RULES.lessonPlan}\n\n${RULES.homework}` : RULES[feature] ?? ""].filter(Boolean).join("\n\n");
  const papers = feature === "assessment" || feature === "learnerNotes" ? `${PHYSICS_PAPERS}\n\n` : "";
  if (!entries.length && !rules && !papers) return "";
  return `PHYSICS GUIDE (for teaching and assessing O Level Physics in Zambia, to use with the OFFICIAL SYLLABUS: follow its rules inside the required layout; use the sub-topic entries as reference material and write in your own words, never copying them out):

${papers}${rules ? `${rules}\n\n` : ""}${entries.length ? `SUB-TOPIC ENTRIES:\n${entries.map((e) => entryText(e, brief)).join(brief ? "\n" : "\n\n")}` : ""}`.trim();
}

/** The common mistakes for a sub-topic, for remedial work (remedialWork.ts). */
export function physicsMistakesFor(inputs: Record<string, string | undefined>): string {
  if (!isPhysics(inputs.subject)) return "";
  const entries = physicsEntriesFor(inputs, "remedial");
  if (!entries.length) return "";
  return entries
    .map((e) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA practical to re-teach it: ${e.practical}${e.formulae ? `\nFormulae: ${e.formulae}` : ""}`)
    .join("\n\n");
}

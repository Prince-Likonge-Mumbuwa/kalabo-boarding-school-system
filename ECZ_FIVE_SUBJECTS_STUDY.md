# ECZ question techniques: Mathematics, English, Biology, Chemistry, Physics

Studied on 25 November 2026 to decide which subject the AI assessment
generator should perfect next, and what "an ECZ-quality paper" means in each.

**Papers read** (from `Desktop\paspapers`, ZEDPastPapers copies: the left
column of each page is a scan of the real ECZ question, the right column is
their typed solution, so the questions were read by OCR and by eye):

| Subject | Papers |
|---|---|
| Mathematics 4024 | P1 2021, 2025, 2026 GCE; P2 2022, 2024, 2025 |
| English 1121 | P1 2022, 2024, 2025; P2 2023, 2026 GCE |
| Chemistry 5070 | P1 2017, 2019; P2 2017, 2020 (internal), 2026 GCE |
| Physics 5054 | P1 2023, 2025; P2 2022, 2024, 2025 |
| Biology 5090 | P1 2023, P2 2023 (to check against `BIOLOGY_FIGURES_STUDY.md`) |

The folder holds 128 papers for these five subjects (plus 28 Science 5124
papers, which mix Physics and Chemistry), so every finding below can be
checked against more years later.

---

## 1. Paper structure at a glance

| Subject | Paper 1 | Paper 2 |
|---|---|---|
| **Mathematics** | 22–26 short questions, 1–3 marks each, all compulsory. Many have a small figure; learners answer **on** the figure ("Shade … on the diagram", "draw triangle N on the grid"). | **Section A (52 marks)**: all questions, each split (a), (b), (c) across *different* topics. **Section B (48 marks)**: answer any four, 12 marks each; long single-topic questions (construction and loci, linear programming, graph of a cubic, statistics with a cumulative frequency curve, earth geometry, trigonometry). |
| **English** | 1 h 45 min, two sections, both compulsory. **A (20)**: one composition from six topics (story beginning or ending, describe, explain, two titles, argue for/against, discuss), 250–350 words. **B (20)**: guided writing (report, speech, letter) from a list of notes, 250–350 words. | **Q1 Structure (20)**: vocabulary (20 blanks, a 20-word bank, ½ mark each) + 10 sentence transformations (A complete → B started). **Q2 Comprehension (20)**: a passage with numbered paragraphs, 2-mark multiple-choice items that name the paragraph, then "find one word from the underlined words" (½ each). **Q3 Summary (20)**: "In not more than 125/130 words, explain the … The summary has been started for you." |
| **Biology** | 40 multiple choice; about half have a figure with numbered or lettered pointers; options are often a table. | Section A structured "Figure n shows …" questions; Section B essays, answer three, no figures; genetics every year. (Full detail in `BIOLOGY_FIGURES_STUDY.md`; the 2023 papers follow the same pattern.) |
| **Chemistry** | 40 multiple choice. Options are very often a **table** (Anode / Cathode, Atom P / Atom R, volumes of N₂ / H₂ / NH₃). Figures: apparatus, chromatogram, energy levels around a nucleus, energy profile, industrial flow (contact process), structural formulae. | **Section A** (questions A1–A8, all compulsory, structured). **Section B** (B9–B12, answer three, 10 marks each). Plot a graph from a results table on graph paper, then "on the same axes sketch the curve if powdered …". Dot-and-cross, displayed structures, balanced equations with state symbols. |
| **Physics** | 40 multiple choice. **More than half have a figure**, and the options themselves are often figures (four water-level diagrams, four bar magnets) or tables (ammeter / voltmeter readings: increases, decreases). | **Section A (50 marks)**: about eight structured questions of 4–7 marks, each built on "Figure n.1 shows …". **Section B (30 marks)**: answer any three, 10 marks each. Learners complete figures ("On Figure 6.1 draw the ray…", "Complete Figure 8.1 by drawing the ammeter symbol"). |

## 2. How ECZ builds a question (what the generator must copy)

These hold across all five subjects:

1. **Local, real-life context first.** A boy taking two buses to school, a
   village banking cooperative paying a dividend, scones for sale, a palm
   paper measured with a ruler, wild animals attacking a village, cobra floor
   polish in the laboratory. Money in kwacha, Zambian names (Mbangweta,
   Chewe, Ntwala), Zambian places (Mulungushi Conference Centre).
2. **The stem gives every number, and then the question escalates.** A
   typical structured question goes *state → calculate → explain → apply
   or predict*. Physics 2025 Q2: circumference → belt speed → direction of
   the machine pulley → which pulley turns faster → give a reason.
3. **Marks are shown for every part** (`[1]`, `[2]`) and a total per
   question (`[Total: 7 marks]`). Answer lines carry the unit:
   "Speed = ……… [2]".
4. **Figures are numbered by question** in Paper 2 (Figure 4.1, Figure 4.2)
   and simply called "the diagram" in Paper 1.
5. **Figures are part of the answer**: shade on it, draw on it, complete
   it, read a value from it. A good generator needs both a *question* version
   of the figure (blank, partly done) and a *marking key* version (finished).
6. **Multiple choice distractors are the usual mistakes**: a wrong unit
   conversion, the reciprocal, the right word for the wrong electrode, a
   table row that is half right.
7. **"Which … not …"** is in bold and is common in all the science Paper 1s.

## 3. Subject by subject

### Mathematics

- **Topic spread in one Paper 1 (2025):** algebra, factorising, Venn
  shading, coordinate geometry, matrices, sets, commercial arithmetic
  (dividend), AP, probability, similar solids, earth geometry, tolerance
  and percentage error, symmetry, trigonometric ratio, bearings, distance
  between points, flowchart, functions, circle theorems with a tangent,
  variation table, calculus (integration), translation on a grid, vectors,
  sector area, inequalities from a shaded region, graph of a quadratic.
  In short, nearly the whole syllabus, one small item each.
- **Figures seen:** 3-set Venn (blank, to shade); line through points on
  axes; globe with N/S, meridians and parallels; circle divided into
  triangles (symmetry); bearings triangle with north line and angle arcs;
  circle theorem figure with tangent TR; triangle on a grid (translation);
  sector with angle; inequality region with hatching on the unwanted side;
  quadratic or cubic graph to read roots from; flowchart (ovals,
  parallelograms, diamonds) to trace or draw from pseudocode; frequency
  table → relative cumulative frequency curve; triangle of land with two
  sides and the included angle (cosine rule); triangle with vectors and a
  ratio point (FJ : JG = 1 : 3).
- **Techniques:** "Show that …" (collinear points, vector results);
  "Use your graph to solve …" (a second equation turned into a line);
  "Using a scale of 2 cm to represent …" (learner draws the axes);
  "Showing your method clearly, use your graph to estimate …"; pseudocode
  → flowchart.

### English

No diagrams. Quality comes from the text, so the generator's job here is
different:

- **Composition topics** always come as six types: a story with a given
  beginning or ending, *describe* an occasion, *explain* (often
  figurative: "how laziness is like a disease"), two titles to choose from
  (Either … Or), *discuss*, and *argue for or against*.
- **Guided writing notes deliberately include irrelevant or wrong
  points** that a good candidate leaves out ("allow poaching", "build more
  schools and churches", "examinations too difficult for learners", "most
  uneducated people make it in life"). The instruction always says "Using
  the relevant points and some of your own". **This is the key technique to
  copy**, and the marking key must list which points are relevant.
- **Vocabulary**: 20 sentences, 20 words in a box (each used once), Zambian
  names, one blank per sentence.
- **Transformations**: about 10 pairs, with B started with a cue word
  ("Having …", "But for …", "Apart from …", "The manager …", "so …"),
  covering comparatives, reported speech, participle phrases, conditionals,
  question tags ("Rewrite the whole sentence and add a question tag"),
  relative clauses and passive voice.
- **Comprehension**: 600–700 word adapted passage with a source line
  ("Adapted from Encyclopedia Britannica"), numbered paragraphs, 8–9
  multiple-choice items that each name their paragraph, one "Which … is
  **not** given as a reason", then 4 synonyms taken from underlined words.
- **Summary**: a passage of about 8 paragraphs on a social or health
  issue (impatience, body piercing), a word limit, and the opening words
  given.

### Biology

Already studied in `BIOLOGY_FIGURES_STUDY.md`, and the generator now has
41 Biology scenes, `curve`, `food-web` and `genetic-cross`. The 2023 papers
match that study (half-flower, bean seed L.S., skin section, leaf cells,
experiment flasks, a mass-against-time graph). **Biology is the furthest
ahead.**

### Chemistry

- **Figures seen:** diffusion apparatus (porous pot and U-tube),
  measuring apparatus to pick from (measuring cylinder, burette, flasks),
  chromatogram (spots above a baseline of crosses), energy levels around a
  nucleus (K, L, M), conical flask and gas syringe, energy profile (with
  ΔH and activation energy to label), contact process flow, blast furnace
  and aluminium extraction cell, sulphur dioxide preparation, structural
  formulae (fat, carbohydrate, ester, polymer repeating units),
  particle arrangement boxes (solid, liquid, gas), dot-and-cross diagrams.
- **Tables are everywhere**: options as tables in Paper 1, "copy and complete
  Table 9.1" in Paper 2, results tables (time / volume of CO₂) to plot.
- **Techniques:** a coded Periodic Table ("group : period" codes like
  5 : 3); "Show that this data is consistent with the equation"; write
  equations with state symbols; bond energies → ΔH, then draw the energy
  level diagram; rate graph, then "sketch on the same axes" for a change in
  conditions; identify X and Y in a flow scheme.
- **What the generator has today:** `molecule` (structures from PubChem),
  `graph` and `chart`, Mermaid flowcharts. **There are no apparatus,
  energy profile, chromatogram, dot-and-cross, particle or industrial
  diagrams.**

### Physics

- **The most figure-heavy subject.** In Paper 1 2025, figures appear in
  about 22 of 40 questions, and several questions have four diagrams as
  their options.
- **Figures seen:** falling ball with timing marks; train passing a
  platform; connected tubes of water (four options); box on a floor
  (pressure); thermometer results table; waves through a gap (diffraction),
  water waves with a beach ball (wavelength letters); wave machine in a pool
  (reflection, draw the new direction); lens forming a blurred image on a
  screen; rays into a "black box"; glass prism and semi-circular block;
  diamond with critical angle; electromagnet and coil; double-touch stroking
  of a steel bar; charged rod near an insulated sphere (induction);
  circuits with lamps, ammeter and voltmeter (series and parallel,
  resistors with values); transformer with turns; mutual induction coils
  with a centre-zero galvanometer; conductor in a magnetic field; logic
  gates (symbols and switch circuits); resistor colour code; half-wave and
  full-wave rectifier; block and tackle pulleys; wheel and axle belt drive;
  micrometer screw gauge; velocity–time graph; half-life decay graph;
  loudness–frequency curve; barometer; electric kettle; electromagnetic
  wave uses (radio signals over hills).
- **Techniques:** read an instrument; calculate with the formula and unit;
  "Explain why …" (one physics reason, 1–2 marks); learner draws or
  completes the figure (ray path, circuit symbol, secondary circuit,
  rectifier diagram); "Suggest …" for an applied situation (mobile phone
  use, rough laboratory floors); options as tables of increases/decreases.
- **What the generator has today:** `graph`, `chart`, Mermaid. **No
  circuits, ray diagrams, waves, magnets, machines or apparatus at all.**

## 4. Where the generator stands

| Subject | Figure dependence | What we draw today | Gap |
|---|---|---|---|
| Biology | High | 41 scenes + curve, food web, genetic cross | Small: check against more years |
| Mathematics | High | graph, inequalities, venn, circle, globe, plane, geometry, solid | Medium: ECZ-shaped flowcharts, constructions and loci (key), cumulative frequency curves, vector triangles with ratio points, pseudocode ↔ flowchart |
| Chemistry | Medium-high | molecule, graph, chart | Large: apparatus kit, energy profile, chromatogram, dot-and-cross, particle boxes, electrolysis cell, industrial diagrams |
| Physics | **Highest** | graph, chart | **Largest**: circuits, rays and lenses, waves, magnets and fields, machines, apparatus, logic gates, options-as-figures |
| English | None | (not needed) | Text techniques: irrelevant notes in guided writing, transformation cue words, paragraph-tagged comprehension items, summary with started sentence |

## 5. Suggested order

1. **Physics**: the biggest gap and the most figure-dependent paper.
   Circuit and ray-diagram drawers can be exact (computed like the maths
   figures), and the server can check answers (total resistance, current,
   angle of refraction, image position).
2. **Chemistry**: reuses Physics's apparatus kit (flasks, tubes, syringe,
   beakers, electrodes) and adds energy profiles, chromatograms, and
   dot-and-cross diagrams.
3. **Mathematics**: polish the remaining ECZ figures (flowcharts,
   constructions, cumulative frequency).
4. **English**: no drawing, just prompt and checking rules for the four
   techniques above.
5. **Biology**: checking only.

Reasons to start somewhere else instead: Mathematics is closest to finished,
so it gives the quickest complete subject; English needs no drawing and is
the fastest to improve.

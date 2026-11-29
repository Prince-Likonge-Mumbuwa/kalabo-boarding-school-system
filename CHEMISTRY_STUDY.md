# Chemistry: syllabus and ECZ paper study

Sources:

- **Syllabus:** the CDC 2024 O Level Chemistry syllabus, Forms 1–4. It has 19 topics and 83 sub-topics, as read by `SyllabusParser`.
- **Past papers:** 16 ECZ Chemistry 5070 papers in `Desktop\paspapers`, all solution packs from zedpastpapers:
  - Paper 1: 8 papers (2016 ×3, 2017 ×2, 2018, 2019 ×2), 320 questions;
  - Paper 2: 8 papers (2016 ×3, 2017 ×2, 2019, 2020, 2026 GCE), 96 questions.

## Syllabus notes

- **Topic 1.5 has no name in the printed syllabus.** The topic row was left out; only 1.5.1–1.5.3 are printed (Chemical Symbols and Nuclide Notation, Electronic Configuration, Isotopic Nature of Elements). When you review the map, type a name such as "Chemical Symbols and Electronic Structure".
- Form 1 covers matter, separation and atomic structure. Form 2 covers bonding, reactions, rates, redox, and acids, bases and salts. Form 3 covers moles, energy, equilibrium, electrolysis and the Periodic Table. Form 4 covers metals, non-metals, organic and environmental chemistry.

## Paper format (5070)

| Paper | Format |
|---|---|
| 1 | 40 multiple-choice questions (A–D), 1 mark each. About a third have a figure. Options are often a table (\| anode \| cathode \|, \| aqueous KI \| acidified KMnO₄ \|). |
| 2 | Section A: 8 compulsory structured questions (A1–A8), 50 marks. Section B: answer any 3 of 4 (B9–B12), 10 marks each. 80 marks in all. |

**Paper 1 runs in nearly the same order every year:**

- **Q1–2:** particles, diffusion (test tubes in hot and cold water; U-tube gases), changes of state (a steam–water–ice triangle).
- **Q3:** apparatus for measuring a volume (burette, pipette, measuring cylinder, volumetric flask).
- **Q4:** a chromatogram, every year (which dyes are in the mixture, Rf, pure substance = one spot).
- **Q5–7:** atomic structure, isotopes, ions with configuration 2,8, and a dot-and-cross diagram.
- **Q8–14:** mole calculations, about 6 per paper (mass of 2 mol, gas volume at r.t.p. from 24 dm³, concentration, empirical formula, % yield, hydrates).
- **Q13–17:** electricity (lamp lights only when PbBr₂ is molten, electroplating, Faraday calculations, copper refining, simple cells).
- **Q17–22:** energy (energy profile, bond-energy ΔH, fuels table) and rates (volume or mass against time graphs, "curve 2 is slower").
- **Q22–27:** redox (oxidation states), acids, bases and salts (preparation method, amphoteric oxides, pH), qualitative analysis.
- **Q27–31:** the Periodic Table (an outline with letters, group properties, transition-metal catalysts), the reactivity series and displacement.
- **Q31–35:** metals and industry (blast furnace, aluminium with cryolite, alloys, sacrificial protection), non-metals and gases (Haber, Contact, Ostwald; ammonia collection; SO₂ preparation).
- **Q35–40:** organic chemistry (monomer from a polymer repeat unit, cracking, esters, fats hydrolysed, combustion equations, homologous series, crude oil fractions), environment (CO, lead, CO₂).

**Paper 2 order:**

- **A1:** kinetic theory, diffusion or laboratory safety ("why rough floors", "a NaOH spill").
- **A2:** separation (apparatus numbered 1–4 to name and put in order, fractional distillation, crystallisation steps) or a chromatogram or heating curve.
- **A3:** atomic structure (nuclei drawn with protons and neutrons; shell diagrams of X and Y, then the bond and the dot-and-cross).
- **A4:** a mole calculation (limiting reagent, gas volume, % yield, % composition of brass).
- **A5:** a Periodic Table grid with letters that are not the real symbols (formula of the compound of A and D, trends, group names).
- **A6–A7:** electrolysis (purifying copper, anodising), rates (table of results), energy (bond energies, energy level diagram).
- **A8:** a gas preparation train (liquid A dropped onto solid B, washed, dried with concentrated H₂SO₄, collected), or an industrial process (oxygen from liquid air).
- **B9–B12:**
  - salts and qualitative analysis (a flow chart of copper compounds P → U; reactions with NaOH);
  - rates (table → plot a graph);
  - metal extraction (blast furnace, alumina, zinc blende) or Faraday;
  - organic (homologous series table, esters, polymers, enthalpy of combustion of alkanes).

**Habits in every Paper 2:**

- A letter stands for each unknown ("gas A at the anode", "solid D and gas E").
- Write a balanced equation, with state symbols where asked.
- "Draw a dot-and-cross diagram (outer shells only)."
- "Draw the energy level diagram."
- "Plot a graph of … against …".
- "Name the apparatus labelled A and B."
- "State the purpose of the concentrated sulphuric acid."
- "Describe a chemical test for … (test → result)."
- Marks are shown in brackets, and each part ends with "[Total n]".

## Figures ECZ uses

| Figure | Where it appears | How the generator will draw it |
|---|---|---|
| Laboratory set-ups: distillation, fractional distillation, filtration, crystallisation, gas preparation trains, gas collection (over water, upward, downward, gas syringe), titration, rate apparatus (gas syringe, mass loss on a balance), diffusion (NH₃/HCl tube, test tubes in water) | Both papers, every year | New Chemistry scenes with lettered parts |
| Electrolysis cells: inert electrodes, electroplating, copper purification, molten PbBr₂, the aluminium cell, simple cells, a conductivity test circuit | Every year | Scenes |
| Blast furnace (iron, zinc) | Most years | Scene |
| Chromatogram (baseline, spots, solvent front) | Every Paper 1 | New `chromatogram` type: the server works out Rf and which dyes are in each sample |
| Energy profile or energy level diagram (ΔH, activation energy, with a catalyst) | Every year | New `energy-profile` type: the server checks exo/endo and ΔH |
| Atoms as shells and nuclei; dot-and-cross diagrams (ionic and covalent) | Every year | New `atom` and `bonding` types: the server checks configurations and full outer shells |
| Particle arrangements (solid/liquid/gas; element/compound/mixture; alloy) | Most Paper 1s | New `particles` type |
| Periodic Table outline or grid with letters | Every year | New `periodic` type: the server names each letter's element, group, period and configuration, and the formula of the compound two letters form |
| Heating and cooling curves; rate graphs (volume or mass against time); bar charts of a property across a period | Most years | Existing `graph` / `curve` / `chart` |
| Structural formulae and polymer repeat units | Every Paper 1 | Existing `molecule` (PubChem) |
| Flow charts (copper compounds P → U; S → SO₂ → SO₃ → H₂SO₄) | Most Paper 2s | Existing Mermaid flowchart |

## Plan

1. **Teaching guide** (`chemistryGuide.ts`, like the Physics one): an entry for every sub-topic, with the practical (using improvised materials where a school has little apparatus), safety, common mistakes, how ECZ asks about it, and a Zambian context (Copperbelt mining and smelting, Nitrogen Chemicals of Zambia at Kafue, Chilanga cement and lime, water treatment, charcoal and fuels). It feeds lesson plans, schemes of work, homework, remedial work, learner notes and tests. A dedicated Chemistry ECZ style replaces the shared "science" style.
2. **Figures** in the order above, each checked by the server and answered in the marking key.

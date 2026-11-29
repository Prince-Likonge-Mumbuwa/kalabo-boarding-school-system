# Physics: syllabus, ECZ papers, and what the AI tools now do

Studied on 25 November 2026 to make the AI tools write good Physics lesson
plans, schemes of work, homework, remedial work, learner notes and tests.

- **Syllabus:** O Level Physics, Forms 1–4 (CDC 2024): 19 topics, 55
  sub-topics.
- **Papers:** all 29 ECZ Physics 5054 papers in `Desktop\paspapers`:
  - Paper 1: 14 papers, 531 questions;
  - Paper 2: 15 papers, 177 questions, 2016–2026.
- **How the papers were read:** the questions in these copies are scans, so
  they were read by OCR and by eye. The typed solutions gave each question's
  topic.

## 1. The syllabus would not load (fixed)

Uploading `PHYSICS-SYLLABUS-O-LEVEL-FORM-1-4.pdf` gave a map with **no
topics at all**.

**Why it failed.** The PDF mixes two kinds of page:

- The four "FORM 1 … FORM 4" divider pages were made in CorelDRAW. Their
  text is scrambled (letters stored 29 places lower, spaces as control
  characters).
- Every other page is normal.

Because a few pages were scrambled, the reader "repaired" the whole document.
That turned the normal codes "1.1.1" into "NKNKN", "(" into "E" and "(PPE)"
into "EmmbF". The parser then never saw a topic code.

| File | Change |
|---|---|
| `ai-server/src/services/rag/textRepair.ts` | A code stored as plain digits and dots, a lone bracket or dots, or a bracketed abbreviation is left alone: on a truly scrambled page those are stored as control characters. |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Handles two misprints in the syllabus itself: Electric Cells' competence printed as "3.2.1.1" (read as 3.3.2.1), and Renewable Energy printed as sub-topic "4.2.1" under topic 4.4 (read as 4.4.1). Each gives a warning for the reviewer. Also removes stray spaces inside brackets. |

**Result:** 19 topics, 55 sub-topics, every competence with its learning
activities and expected standard, and 2 warnings (the misprints above).

**Checked against the old parser:** the ICT, Mathematics (both), Art and
Design, and Design and Technology syllabi parse **exactly as before**
(byte-for-byte the same).

**When you review the Physics map, fix one name by hand:** topic 3.5 is
printed "LECTROMAGNETISM" (the E is missing in the PDF itself), so it reads
"Lectromagnetism". Rename it "Electromagnetism".

## 2. How ECZ sets Physics (5054)

### Paper 1

- 40 multiple-choice questions.
- **More than half have a figure:** a graph, a circuit, a ray diagram,
  apparatus or a table of readings.
- The options are often a **table** (Ammeter | Voltmeter: Increases /
  Decreases) or **four small diagrams** (four water levels, four magnets).

### Paper 2

- 80 marks.
- **Section A (50):** eight compulsory structured questions.
- **Section B (30):** four 10-mark questions; answer any three.
- **The question order has been the same since about 2020:**

| Question | What it is about |
|---|---|
| 1 | A measuring instrument: a vernier caliper or micrometer drawn with its scales, then a volume or density |
| 2 | Motion or a graph (speed–time, distance–time, force–time) |
| 3–4 | Forces, moments, machines, pressure, energy |
| 5 | Heat (latent heat, specific heat capacity, kinetic theory) |
| 6 | Waves, sound or light |
| 7–8 | Electricity, electromagnetism, logic gates |
| 9 (B) | Mechanics: machines, hydraulics, pressure, levers |
| 10 (B) | Heat, optics or electricity, often "plot a graph from Table 10.1" |
| 11 (B) | Electromagnetic induction, generators, rectification, electronics |
| 12 (B) | **Radioactivity: every year from 2020 to 2026** |

**How a structured question builds up:**

- It opens with "Figure n.1 shows …" or a short real situation that gives
  every number with its unit.
- It then goes: State / Define [1] → Calculate [2–3] → Explain [1–2] →
  Suggest [1].
- Answer lines name the quantity: "Speed = ………… [2]".
- Constants are given (g = 10 m/s², c = 4 200 J/kg °C).
- Learners complete figures: draw the ray, label the wavelength, add the
  ammeter symbol.

**Command words in Paper 2 (all 15 papers):**

| Command word | Times |
|---|---|
| Calculate | 72 |
| State | 68 |
| Explain | 66 |
| Describe | 21 |
| Name | 20 |
| Give | 17 |
| Determine | 17 |
| Define | 15 |
| Draw | 10 |
| Complete | 8 |
| Suggest | 6 |
| Plot | 3 |

### Topics tested

These figures are approximate (sorted by keywords).

**Paper 1 (531 questions):**

| Topic | Share | Papers it appears in |
|---|---|---|
| Current electricity | 10% | 14 / 14 |
| Motion | 10% | 14 / 14 |
| Forces and moments | 9% | 13 / 14 |
| Heat | 9% | 14 / 14 |
| Waves | 9% | 14 / 14 |
| Measurement | 8% | 14 / 14 |
| Light | 8% | 14 / 14 |
| Energy | 8% | 14 / 14 |
| Magnetism | 6% | 14 / 14 |
| Atomic physics | 6% | 14 / 14 |

Pressure, static electricity, sound, electronics and machines take 1–3% each.

**Paper 2 (177 questions):** motion 13%, then forces, heat, current
electricity and measurement at about 10% each.

**Hardly examined:** astronomy, geophysics, waste management and renewable
energy. These are new in the 2024 syllabus, so they suit CBC projects.

## 3. What the AI tools now do for Physics

### The new file

`ai-server/src/services/generation/physicsGuide.ts` holds:

- **One entry for each of the 55 sub-topics,** with:
  - the formulae and units;
  - a practical that works with improvised apparatus (a pendulum from string
    and a stone, a lemon cell, a ripple tank from a glass dish);
  - safety points;
  - the mistakes learners commonly make;
  - how ECZ examines it, citing real questions;
  - a Zambian context (Kariba, ZESCO tariffs, Lake Kariba echo-sounding, the
    Mongu road).
- **How ECZ sets the two papers** (from section 2).
- **Rules for each kind of document.**

### What each document now gets

| Document | What changes |
|---|---|
| Lesson plan | A hook from daily life; one worked example set out the way ECZ marks it; at least one Activity is the sub-topic's practical (with improvised apparatus and safety points); an Exercise with a calculation, an explain question and a figure question; the teacher watches for the common mistakes. |
| Homework | A short ECZ-style question in parts with marks (state, calculate, explain, diagram), then **"Answers (for the teacher)"** for quick marking. |
| Scheme of work | A practical every week, with the apparatus and an improvised alternative; more weeks for the most-examined sub-topics. |
| Remedial work | The sub-topic's common mistakes and a hands-on practical, so the idea is re-taught a different way. |
| Learner notes | Formula → worked example, a "Try it yourself" practical, "Watch out" (common mistakes) and "In the exam" boxes. |
| Tests | The ECZ layout and question styles above. A longer paper starts with a measuring instrument and ends with radioactivity when those topics are included. |

### How the guide reaches each document

| File | Change |
|---|---|
| `generation/prompts.ts` | `buildUserMessage` adds the PHYSICS GUIDE block to Physics prompts, after the syllabus and the teaching module. The lesson plan's Homework section follows the Physics homework rules. Other subjects are unchanged. |
| `generation/remedialWork.ts` | Adds the sub-topic's mistakes and practical to a Physics remedial plan. |
| `generation/eczStyle.ts` | The Physics question style rewritten from the 29 papers. |

**How the guide finds the sub-topic:**

1. by its code (`subTopicCode` for lessons, `topicCodes` for tests);
2. if there is no code, by its name ("Lenses");
3. for a scheme of work, every sub-topic of that Form.

**To improve the guide:** edit the wording in `physicsGuide.ts` and restart
the AI server.

## 4. What you need to do

1. **Restart the AI server.** The changes are in the code files above.
2. **Super Admin → Syllabus:** upload `PHYSICS-SYLLABUS-O-LEVEL-FORM-1-4.pdf`
   with the subject **Physics**.
3. **Review the map before approving it:**
   - rename 3.5 to "Electromagnetism";
   - check the two flagged codes (3.3.2.1 and 4.4.1).
4. **Optional:** upload a few recent Physics papers with the type "Past
   paper", so the generator also sees live examples.

## 5. Next: Physics diagrams

The generator still cannot draw Physics figures, and they are in more than
half of the Paper 1 questions and almost every Paper 2 question. These are
the figures needed, in order of how often ECZ uses them:

| Priority | Figures |
|---|---|
| 1 | **Circuits:** cells, lamps, resistors, ammeter, voltmeter, switch, fuse, rheostat, diode, LED, thermistor, LDR, transformer; series and parallel. The server can work out every current and p.d. for the marking key. |
| 2 | **Rays:** plane mirror, glass block, semicircular block, prism, converging lens ray diagrams. Exact angles from Snell's law; the image position from the lens formula. |
| 3 | **Instruments:** vernier caliper and micrometer scales showing a given reading; thermometer; meters. |
| 4 | **Graphs:** speed–time, distance–time, heating and cooling curves, decay curves, I–V (the existing `graph` and `curve` types, with Physics presets). |
| 5 | **Waves:** transverse wave with wavelength and amplitude labels; wavefronts through a gap; reflection in a pool. |
| 6 | **Magnetism:** bar-magnet fields, solenoid, electromagnet, coil and magnet on a spring, a.c. generator. |
| 7 | **Logic gates:** symbols, gate combinations, truth tables. |
| 8 | **Machines and pressure:** pulleys, block and tackle, levers and beams, inclined plane, hydraulic press, manometer, barometer. |

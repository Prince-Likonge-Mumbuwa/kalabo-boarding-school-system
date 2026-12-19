# Examiner-level figures, round 1 (Dec 2026)

Goal: every test gets diagrams learners have never seen, drawn cleanly and correctly. The questions
and marking key must agree exactly with the diagram, the way ECZ sets papers.

## What the evidence showed

Studied: the 48 assessments teachers generated (in `ai-server/storage/efile`) and the 31 Biology
past papers in `Desktop\paspapers` (760 questions, 187 with a figure).

| Problem | Evidence |
|---|---|
| The AI copies the example in its instructions | 15 of 30 circle-theorem figures were the instruction's own example (points 210°, −70°, 30°, 146°; angles 40° and 32°). 11 of 26 graphs, 7 of 16 constructions, 5 of 8 climate graphs and 3 of 3 population pyramids were copied too. The maps reused the example's towns (Lusaka, Mongu, Kasama, Kitwe, Lake Kariba). |
| Too many letters | Biology diagrams had 6 to 10 lettered parts but the questions used 3 or 4 (the potometer had P to W; the questions asked only about P, Q and R). In ECZ Paper 2, a figure carries 2 to 4 letters and every one is used. |
| Every figure question had the same shape | "(a) Identify A, B, C [3] (b) State the function of D [1] (c) Explain… [2]", again and again. The instructions actually prescribed this. ECZ varies it: the learner labels with X; reading a graph; a stem in dye; cells at stages; tables; family trees. |
| Weak drawings | The heart's vessels were floating straight pipes with crossing pointers. The microscope was boxy with a floating mirror. |

## What changed

### 1. Fresh figure kits for every paper: `ai-server/src/services/generation/variety.ts` (new)

For every test paper the server makes new, valid figures from random numbers and gives them to the AI
as this paper's FIGURE KITS. It also replaces the fixed examples in the instructions with fresh ones, so
there is nothing left to copy.

- **Circle theorems**: points at random positions (multiples of 2°, so every angle is a whole number),
  sometimes a diameter, a tangent or two crossing chords. The kit lists the given angles, and only angles
  that can really be worked out from them. To check this, each angle is written in terms of the arcs
  between the points, and a find is kept only if it follows from the givens, the 360° round the circle
  and the 180° of a diameter. Every value is measured from the figure. 400 test kits gave 400 different
  layouts, with 0 checker problems and 0 wrong answers.
- Constructions (a constructible triangle; loci whose region is neither empty nor the whole triangle),
  Venn word problems (with answers), Earth geometry, cubic graphs with a table blank, inequality regions
  with whole-number corners where every line matters, Zambian sketch maps (towns from different provinces,
  lakes, rivers), climate graphs (six climate types) and population pyramids (four shapes).
- Wired in `figures.ts` (`figureGuide(…, { fresh: true })`) for test papers and CBC tasks only. The
  key-check and repair prompts are unchanged.

### 2. Only the asked parts carry letters: `ai-server/src/services/figures/letters.ts` (new)

After a paper is written, each figure in the question paper keeps only the letters its question uses
("the parts labelled P, Q and R", ranges like "P to S", letter options). The rest come off the drawing.
It also reads "A learner…" as the word, not a label. If a question mentions none of its figure's letters,
the figure is left alone, and the marking key is never changed. On the teachers' real tests it would have
removed 2 to 6 stray letters from most Biology diagrams.

### 3. ECZ-style Biology questions: `figures.ts`

The Biology guidance now follows the past papers: 2 to 4 letters, all used, and a different pattern in
each question (learner labels with X, processes and experiments, graphs, sets and sequences, tables and
family trees, then application). It explicitly bans the repeated "identify A, B, C" template, and bans a
later part giving away an earlier answer.

### 4. Redrawn heart and microscope: `client/components/ai/figures/render/scenes/`

- `human1.ts` heart: front view of a section, as ECZ draws it. The aortic arch curves over to the body's
  left, with branches to the head and arms. The pulmonary trunk sits in front of the aorta and passes
  behind the superior vena cava. The left ventricle wall is clearly thicker, the septum is thick, and the
  valves have tendons to the papillary muscles. New variant `flow` shows blood flow: deoxygenated dashed,
  oxygenated solid.
- `practicals.ts` microscope: three-quarter view like ECZ's, with a horseshoe base and pillar. The arm,
  body tube, stage and mirror tilt together on the inclination joint.
- `sceneCatalog.ts` (both copies): the heart's `section` and `flow` variants.

## Tests

`variety.spec.ts` (kits pass the checker; answers match what it measures; papers differ; fixed examples
gone) and `letters.spec.ts`. All 199 server tests pass, the earlier ones included.

## Still to do (next rounds)

1. **Biology drawings**: redraw the other organs and cells to this standard (flower, eye, kidney, leaf,
   ear, brain, alimentary canal). Add the ECZ figures we have no drawing for yet: grass and maize flowers,
   a mammal's jaw and teeth, forelimb bones, a grasshopper limb, Rhizopus, fish gills, the spinal cord in
   section, and the stages from fertilisation to foetus.
2. **Geography**: study the 36 Geography papers (map work and topographical extracts, sketch maps of
   Africa and the world), add those map kinds and redraw the landforms.
3. **Mathematics**: study the 27 Mathematics papers question by question. Add kits for bearings,
   trigonometry, mensuration, transformations, vectors and statistics.
4. **A server check that a later part doesn't give away an earlier answer.**
5. Then Physics, Chemistry and the other subjects the same way.

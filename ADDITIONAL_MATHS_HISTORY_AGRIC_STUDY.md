# Additional Mathematics, History and Agricultural Science

Study of 28 November 2026. It covers the three CDC syllabi (2024) and 49 ECZ
past papers from `Desktop\paspapers`, and what the app now does with them.

The papers are all study-site answer sets (eskulu, ZEDPastPapers). Each one
prints the questions and worked answers but **not the marks**. So the mark
values below come from the way answers are split in those sets ("Causes
(14) … Skills (6)") and from what is known of ECZ papers. Where a value is
uncertain, the app is told to use the teacher's total.

## What the app does now

| Subject | Before | Now |
|---|---|---|
| **Additional Mathematics** (also "Add Maths", "Mathematics II", "Maths 2") | Treated as ordinary Mathematics: a multiple-choice section, no Additional Mathematics topics | Its own guide (44 entries) and its own ECZ style. Tests have no multiple choice, number the questions straight through and may end with an EITHER/OR question. Keys are worked solutions with M1/A1 marks. |
| **History** | The shared "humanities" style, with no guide | Its own guide (74 entries) and its own style. Tests have stimulus questions in Sections A and B and essays with a choice in Section C. |
| **Agricultural Science** | The Biology style, with no guide | Its own guide (45 entries) and its own style. Section A is built on figures; Section B has longer questions with a choice. Lesson plans are planned as 80-minute double periods, as the syllabus requires. |

The guides work the same way as those for English, Accounts and the rest:

- **Lesson plans, schemes of work, homework, learner notes and tests** each
  get the entry for their sub-topic: what to know, a lesson activity, the
  usual mistakes, and how ECZ asks it.
- **Remedial work** gets the mistakes and a different way to teach the
  sub-topic.
- **Individual Work Plans** name teaching methods that suit each subject.
  Agriculture also gets farm risks in its assumptions (dry spells, livestock
  disease, late inputs).

## What the past papers show

### Additional Mathematics: 16 papers, 2016–2026 (Papers 1 and 2)

The most predictable paper of any subject so far. Each paper has about 12
questions, and candidates answer all of them. There is no multiple choice
and no sections. The questions come **in the same order every year**:

**Paper 1**

1. A straight line.
2. Linear-and-quadratic simultaneous equations.
3. The discriminant (tangents, lines that do not meet a curve).
4. Functions.
5. Radians: sector and segment.
6. A trigonometric identity to prove.
7. The binomial expansion.
8. Differentiation, normals, small changes.
9. A trigonometric equation with a modulus.
10. Vectors.
11. Integration and area.
12. A coordinate-geometry figure (rectangle, trapezium, parallelogram).

**Paper 2**

1. Three equations in three unknowns.
2. A quadratic inequality and completing the square.
3. Exponential and logarithmic equations.
4. The factor and remainder theorems.
5. Permutations and combinations.
6. Trigonometric equations and R cos(x − α).
7. Arithmetic and geometric progressions.
8. Grouped data: median class, mean, standard deviation.
9. Area or volume between curves.
10. Kinematics.
11. Stationary points and log graphs.
12. Optimisation (cylinder, box, cone), or an EITHER/OR question.

**One thing to decide.** The CDC syllabus is **Mathematics II**. It contains
the ordinary O Level work (Forms 1–2) and the old Additional Mathematics work
(Forms 3–4). It does **not** list three topics that every ECZ paper tests:

- the binomial expansion;
- permutations and combinations;
- radians.

The guide adds them as entries AM.1 to AM.3. They are found by name only, so
they reach:

- GCE candidates;
- a map made from the old syllabus;
- any teacher who names them.

They never appear in a Mathematics II scheme of work unless the teacher adds them.

### History: 26 papers, 2016–2026 (Papers 1 and 2)

**The papers**

- **Paper 1** covers Central and Southern Africa. **Paper 2** covers world
  history from 1870 and international affairs since 1945.
- **Sections A and B** are compulsory **stimulus** questions. Each item opens
  with a map with lettered places, a passage, a picture, a table, an
  organisation chart, a graph or a timeline. Then come 6 to 9 short parts
  worth 1–2 marks.
- **Section C** has four to six essays, and candidates choose. An essay is
  worth about 20 marks, often split, as in "(a) causes [14] (b) skills they
  brought [6]".

**The papers and the syllabus do not match**

The papers follow the old syllabus, which had much more Southern African and
European history. The 2024 syllabus is centred on Zambia, from the Stone Age
to the UPND government. It covers the World Wars, the Cold War, the UN and
the AU only in Form 4.

The guide covers every 2024 sub-topic. It also adds entries H.1 to H.12 for
what the papers keep asking that the new syllabus drops:

- the San and Khoikhoi;
- the Mfecane, the Great Trek and the South African War;
- apartheid;
- the 1896 risings and Rhodes;
- the Portuguese;
- Bismarck and imperialism;
- the dictators and the New Deal;
- SADC, COMESA, the Commonwealth and NATO.

**Present-day politics**

These are sub-topics 3.6.5 to 3.6.7: the MMD, PF and UPND governments. The
guide writes them as facts about each government, in the same form for each:

- its presidents;
- its policies;
- its achievements;
- its challenges.

The app is told not to give opinions.

### Agricultural Science: 7 files, 2016–2019

**The papers**

- **Paper 1, Section A** has about five compulsory questions. Nearly every
  one is built on a figure:
  - maize and groundnut roots;
  - soil shaken with water;
  - a plough or cultivator with parts labelled A–E;
  - engine strokes;
  - a hen's digestive system;
  - a storage crib;
  - a supply curve.
- **Paper 1, Section B** has about five longer questions with a choice. Their
  topics include:
  - crop rotation and maize growing;
  - broiler management and the ruminant stomach;
  - conservation farming and mechanisation;
  - farm business: factors of production, budgets, gross margin,
    depreciation and cooperatives.
- The one file named "Agricultural Science Paper 2 2019" is really an **Art
  and Design** studio paper filed under the wrong name. So no Agricultural
  Science Paper 2 (practical) was available to study.

**The syllabus**

The syllabus is new in places: drones, climate-smart agriculture research,
bee keeping and fish farming. ECZ has not examined those parts yet. The guide
says how to assess them.

## Fixes to the syllabus reader (`SyllabusParser.ts`)

Reading these three syllabi showed four reading faults. Each is now fixed for
every syllabus. The run over all 27 PDFs changed only these lines:

| Fault | Where | Now |
|---|---|---|
| Codes printed with a space or a letter I: "3. 1.0", "2.4. 2", "2.3.I", "5.3.1. 2." | Agricultural Science, A-Level CS | Read as the codes they stand for. Agriculture's 2.3.1 and 2.4.2 now have their names; A-Level CS gains 2 competences (357). |
| A sub-topic printed without its code at the top of a new topic | History 3.1.1 | "The History of Copper mining in Zambia" was being added to sub-topic 2.6.1 on the page before. It now goes to 3.1.1. |
| A topic with no heading | History 3.6, Chemistry 1.5, Fashion and Fabrics 3.7 and 4.3, A-Level CS 5.19 | If the heading is printed anywhere else, as A-Level CS prints "5.19 Cloud Computing" in its contents, that name is used. Otherwise the topic takes the name of the topic it carries on. The map warns, so a reviewer can check. |
| Capital letters in the scrambled font ("=DPELD") | History, many names | Repaired to "Zambia", "Project", "Skills" and so on, only when the real word is used elsewhere in the syllabus. |

**Already-approved maps do not change by themselves.** For History and
Agricultural Science, click **Read again** in the Library to get the better
reading. Then review the map and approve it again.

## Files (where they are and what they do)

| File | What it is |
|---|---|
| `ai-server/src/services/generation/additionalMathsGuide.ts` | **New.** One entry per Mathematics II sub-topic plus AM.1–AM.3, how ECZ sets the two papers, and rules for each kind of document |
| `ai-server/src/services/generation/historyGuide.ts` | **New.** One entry per History sub-topic plus H.1–H.12, how ECZ sets the papers, and the rules |
| `ai-server/src/services/generation/agricultureGuide.ts` | **New.** One entry per Agricultural Science sub-topic, how ECZ sets Paper 1, and the rules (80-minute double periods, farming calendar) |
| `ai-server/src/services/generation/guideKit.ts` | The shared entry shape for these guides (`StudyEntry`). It also has a fix used by every guide: when a code from an older syllabus points at a different sub-topic, the sub-topic's name wins |
| `ai-server/src/services/generation/eczStyle.ts` | Three new ECZ styles and test layouts. Additional Mathematics is told apart from Mathematics; History and Agriculture leave the shared styles |
| `ai-server/src/services/generation/prompts.ts` | Adds the three guide blocks and homework lines to every prompt for these subjects |
| `ai-server/src/services/generation/remedialWork.ts` | Common mistakes for remedial plans |
| `ai-server/src/services/generation/workPlan.ts` | Teaching methods and farm risks in Individual Work Plans |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | The four reader fixes above |
| `ai-server/src/services/generation/studyGuides.spec.ts` | **New.** 21 tests: subjects told apart, entries found, styles, layouts, the reader fixes on a made-up syllabus |
| `SYLLABUS_READER.md` | The reader's notes, with the new fixes added |

All 93 tests pass, and the type check is clean.

## To improve a guide

1. Open the guide file.
2. Edit the wording of an entry (KNOW, ACTIVITY, MISTAKES or EXAM).
3. Restart the AI server.

There is no database to change.

## Gaps filled (second round, 28 November)

### Agricultural Science diagrams

There are 14 new scenes in `client/components/ai/figures/render/scenes/agric.ts`. Each one has the parts a question can letter:

| Scene | What it shows |
|---|---|
| `mouldboard-plough` | Hitch, beam, depth wheel, standard, frog, mouldboard, share, landside, handles |
| `cultivator` | Animal-drawn, with tines, sweeps and a depth-adjusting lever |
| `disc-plough` | Headstock and three-point linkage, discs, scrapers, furrow wheel |
| `four-stroke-engine` | All four strokes side by side (`cycle`, to letter P, Q, R, S), or one stroke at a time; `diesel` shows the injector |
| `ruminant-stomach` | Rumen, reticulum, omasum, abomasum |
| `hen-digestive` | Crop, proventriculus, gizzard, caeca, cloaca and the rest |
| `root-systems` | Maize fibrous roots beside groundnut tap root with nodules, or either one alone |
| `vegetative-propagation` | Layering, grafting, budding |
| `soil-sedimentation` | Soil shaken with water in a measuring cylinder |
| `soil-capillarity` | Three soils in tubes standing in water |
| `maize-crib` | Raised store with rat guards |
| `knapsack-sprayer` | Tank, pump, lever, hose, cut-off valve, lance, nozzle |
| `top-bar-hive` | End view of the hive |
| `fish-pond` | Inlet, screen, dykes, monk, outlet |

Who gets which scenes:

- **Agricultural Science** gets all of them, plus the Biology scenes and the hen's egg.
- **Biology** gets the six farm-biology ones: stomach, hen, roots, propagation and the two soil tests.

Agriculture tests also get their own "how ECZ uses figures" guidance (`AGRICULTURE_FIGURES` in `figures.ts`) in place of Biology's. Both copies of `sceneCatalog.ts` are updated and identical.

### Solid of revolution (Additional Mathematics)

A graph can now carry `"revolve": {"fn": 0, "from": 0, "to": 4}`. The app then draws the mirror curve, the circular ends and a 360° arrow. Adding `"axis": "y"` turns the curve about the y-axis instead.

The server works out the volume (π∫y² dx) for the marking key, so the drawing and the answer agree. The changes are in:

- `render/graph.ts`
- `figures/check.ts`
- both copies of `spec.ts`

### History map places

55 places were added to `public/geo/history-places.json`, so maps can name them:

- **Zambian sites and memorials:** Mumbwa Caves, Twin Rivers, Kapwirimbwe, Nsalu Cave, the Dag Hammarskjöld Memorial, the Livingstone Memorial at Chitambo, the Chambeshi Monument, Mulungushi.
- **Mines:** Kansanshi, Bwana Mkubwa.
- **Missions:** Chikuni, Rusangu, Cape Maclear, Livingstonia, Bandawe.
- **The Kololo kingdom.**
- **Colonial town names,** so "Abercorn", "Fort Jameson", "Broken Hill", "Fort Rosebery" and "Bancroft" all work.
- **Southern Africa:** Thaba Bosiu, Blood River, Isandlwana, Majuba, Ulundi, Kuruman, Sharpeville, Soweto, Rivonia, Robben Island, Vereeniging, the Matobo Hills.
- **Europe and the world (Paper 2):** Geneva, Munich, Yalta, Potsdam, Gallipoli, Danzig, the Rhineland, the Saar, the Ruhr, the Sudetenland, Alsace-Lorraine, Corfu, Manchuria, Ruijin, Yan'an, Panmunjom, the Bay of Pigs, the Suez Canal, Gaza, the Golan Heights, Sinai, Sirte.

The coordinates are approximate, good enough for sketch maps.

### A paper check for History, Agricultural Science and Additional Mathematics

**`ai-server/src/services/generation/studyCheck.ts`** (new) runs after the key check on every test in these subjects. The server measures the paper, and one repair call fixes what it finds. It checks again, up to two rounds, and tells the teacher anything still wrong.

**All three subjects:**

- no multiple choice unless the teacher's sections ask for it;
- every letter a question names is really on its figure;
- every "Figure n" mentioned is printed;
- a section with a choice says how many to answer;
- every EITHER has its OR.

**History:**

- every stimulus question opens with a source;
- passages are at least 40 words;
- essay keys list at least one point per 2 marks;
- no date after the current year.

**Agricultural Science:**

- every Section A question has a figure or data;
- every "Calculate" has working in the key.

**Additional Mathematics:**

- every solution ends with "**Answer:**".

To switch it off, put `STUDY_CHECK=off` in `.env`. There are 14 tests in `studyCheck.spec.ts`. All 107 tests pass and the type check is clean.

## Art and Design (third round, 28 November)

### What was studied

- **The CDC Art and Design syllabus (2024):** 47 topics, 125 sub-topics, 129 competences, once the reader fixes below were made.
- **The two Form 1 teaching modules (Terms 2 and 3).**
- **13 ECZ Art and Design papers, 2016–2025:**
  - Paper 1 theory: 2016, 2017, 2019, 2022 and 2025, school and GCE.
  - Paper 2 practical: 2016, 2017 and 2019.
  - The 2019 paper that was filed as "Agricultural Science Paper 2".

### How ECZ sets Art and Design

**Paper 1 (theory)**

- **Section A:** 15–20 short questions worth 1–2 marks each, for example "Define collage", "the tool for applying wax in batik" (tjanting), "the first firing of a pot" (biscuit), or "which province is famous for basketry".
- **Section B (2025):** a **picture study**. A drawn landscape has parts lettered A–E, and the questions ask about overlapping, hatching, foreground and background, and vanishing points.
- **Section C:** longer questions worth 10 marks, such as printmaking methods, making a coil pot, entrepreneurship in art and stitchery.

**Paper 2 (practical)**

- The candidate does **one subject chosen from five categories**:
  - still life (2017: a half pan of buns on a low table);
  - drawing from observation (a cow's tooth, a dry leaf, a dilapidated building);
  - drawing from a living person (a person on a traditional stool);
  - imaginative composition ("Waiting room");
  - design on paper (a repeated pattern for kitchen-party wrapping paper).
- It is marked against **criteria**, not answers: composition, drawing, tone, colour, medium, interpretation and finish.

### What the app does now

**`artDesignGuide.ts` (new)** has one entry for every one of the 125 sub-topics. The studio topics come back every Form (still life, observation, imagination, figure drawing, crafts, sculpture, graphic design). Each of those entries shares the theme's facts and adds what its own Form does. Lesson plans follow the teaching modules:

- the learning environment set-up;
- a demonstration, then experimenting, then making;
- tips and safety;
- assessment by criteria (technical skill, creativity, the theme, visual impact).

**Art's own ECZ style (`eczStyle.ts`).** Before this, Art and Design was falling through to the Computer Studies style. Now:

- **A theory test** follows the Paper 1 layout: short answers, a picture study, then structured questions.
- **A practical test** follows the Paper 2 form: a choice of subjects, with the time, paper size and media stated. Its key is a **marking grid**, with criteria whose marks add up to the total and mark bands under it.
- The app chooses a practical test when the type says "practical" or when every topic is a studio topic.

**Five Art figures (`client/components/ai/figures/render/scenes/art.ts`)** are offered to Art and Design only:

- the picture-study landscape, plus one-point and two-point perspective constructions;
- shading techniques, a tonal scale and a shaded sphere;
- the colour wheel;
- a frame loom showing warp and weft;
- pattern repeats.

**The paper check (`studyCheck.ts`)** now covers Art too:

- no multiple choice;
- a picture study must show a picture;
- a practical test must offer a choice and state the time and the paper;
- the marking grid must add up to the paper's total.

### Reader fixes found with this syllabus

These fixes help every syllabus. The check over all 28 PDFs changed only the lines listed:

- **Competences printed under the previous sub-topic's number** are moved to the sub-topic they sit beside. This happened in:
  - Art 1.2.3 and 1.2.4;
  - Civic Education 2.12.3–2.12.5 and 3.2.2;
  - Food and Nutrition 2.3.3.

  This only happens when that sub-topic has no competence of its own. Religious Education's deliberate 1.2.1.3 is left alone.
- **A sub-topic code printed twice** is read as the next sub-topic: Art 3.8.2 Filming, and Hospitality 2.3.3 Laundry.
- **Watermark lettering and stray page numbers** are dropped.
- **Broken and misprinted text is repaired:**
  - "DRA WING" becomes "Drawing";
  - "Man ± made" becomes "Man-made";
  - "SPECIFIC OMPETENCES" (a header broken in two) is dropped.

All the details are in `SYLLABUS_READER.md`. To use the fixed reading for **Art and Design, Civic Education, Food and Nutrition and Hospitality**, click **Read again** in the Library.

**Tests:** 11 new tests in `artDesign.spec.ts`. All 118 tests pass, and the type checks are clean.

## Still open (needs material we do not have)

- **Mark values:** the past papers in the folder have no marks. Real ECZ papers or marking schemes would let us set the marks exactly.
- **Agricultural Science Paper 2:** no practical paper is in the folder.
- **Newer Agriculture papers:** the six Agriculture papers are all from 2016–2019.
- **Live output:** generated papers still need checking on the live server after the push.
- **Art and Design modules:** only Form 1 Terms 2 and 3 were available. The other terms' modules would add more lesson detail.

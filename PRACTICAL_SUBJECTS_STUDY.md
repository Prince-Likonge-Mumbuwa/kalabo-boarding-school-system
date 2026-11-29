# Design and Technology, Food and Nutrition, Hospitality Management: syllabi, ECZ papers, and what the AI tools now do

Studied on 27 November 2026 so the AI tools write good lesson plans, schemes
of work, homework, remedial work, learner notes and tests for these three
practical subjects. Before this, all three had **no ECZ style of their own:
their tests were written in the Computer Studies style.**

## 1. Sources

| Subject | Syllabus (CDC 2024) | ECZ papers in `Desktop\paspapers` |
|---|---|---|
| Design and Technology | 33 topics, 70 sub-topics, 89 competences | 9: Paper 1 2020 specimen, 2021, 2022, 2022 GCE, 2023 GCE, 2024, 2024 GCE, 2025; Paper 2 2016 specimen |
| Food and Nutrition | 22 topics, 70 sub-topics, 71 competences | 5 readable: Paper 1 2017 GCE, 2026 GCE; Paper 2 (practical) 2016 GCE, 2016 specimen, 2017 GCE |
| Hospitality Management | 25 topics, about 70 sub-topics, 63 competences | **none**: the subject is new in the 2024 curriculum |

- **Two damaged files.** `grade-12-food-and-nutrition-paper-1-2016-gce-marking-scheme.pdf`
  and `…-2016-specimen-…` were cut off when downloaded (the end of each PDF is
  missing). They can't be opened, so download them again if you want them.
- **Common to all three subjects:**
  - 12 periods of 40 minutes a week;
  - school-based assessment by ECZ guidelines;
  - a TEVETA trade test: for D&T, in bricklaying, carpentry, electrical,
    plumbing, or metal fabrication; for Food and Nutrition, in Food
    Production; for Hospitality, not named.

## 2. How ECZ sets the papers

### Design and Technology, Paper 1

The current format runs from the 2020 specimen to 2025:

| Part | Marks | What it holds |
|---|---|---|
| Section A | 5 × 6 | Five compulsory questions, each in two or three parts on **different** topics and built on a figure. Typical tasks: name a tool, joint or fitting; give its use; give a safety rule; suggest a material or finish. |
| Part I (Q6) | 25 | **Compulsory design question.** It starts from a pictured situation (learners writing on their laps), then asks for: the situation and the problem; a design brief; an annotated pictorial sketch [12]; finishes; processes; areas of research. |
| Part II (Q7–9) | 25 each, to choose from | Mixed figure-based parts on materials, tools, joints, energy, circuits, mechanisms and business. |
| Part III (Q10–11) | 30 each, to choose from | Drawing on A3: blended-arc profiles, developments, intersections, orthographic views, lettering. |

The instruction page wasn't readable in these copies, so the exact number of
Part II and Part III questions candidates answer isn't confirmed.

### Food and Nutrition

- **Paper 1 (theory), 100 marks:**
  - Section A [40] is compulsory short structured items.
  - Section B has **six 15-mark questions; candidates answer any four**.
- **Paper 2 (practical):** ten "tests", and each candidate gets one. Each test
  is a situation with named people, the dishes to make, and nearly always a
  drink. For example: "a tray for a mother recovering from illness", "three
  traditional dishes… with a traditional drink", or "three dishes each using
  a different raising agent". A planning session comes first: choice of
  dishes with reasons, a time plan, and a shopping list.

### Hospitality Management

There is no paper yet. The guide assesses it the way the syllabus describes:

- **Practicals:** practical checklists and role plays.
- **Written tests:** these follow the Food and Nutrition Paper 1 pattern until
  ECZ publishes a specimen. They use scenarios at Zambian lodges, hotels and
  salons, procedures to put in order, and costing questions.

## 3. Syllabus reader fixes

These affect **all** syllabi. I compared all 26 syllabus PDFs before and
after, and nothing got worse.

| Fix | Where | Effect |
|---|---|---|
| "ffi" ligatures ൶ ৽, "ff" ৼ, "ffl" ൷ | `rag/textRepair.ts` | Many words were broken across 18 syllabi ("O൶ce", "tra൶c", "suৼocation", "a൶xes", "diৼerences" — 78 times for ৼ alone). They now read correctly. |
| Glyph-number runs (Calibri) | `rag/textRepair.ts`, `decodeGlyphs` | Some text was stored as glyph numbers, e.g. "ĐĂƌďŽŚǇĚƌĂƚĞƐ" → "carbohydrates" and "ϭ͘ϭϬ͘ϭ͘ϭ" → "1.10.1.1". This recovered one missed competence in History and one in Civic Education. A run is decoded only when every character in it is known, so French é and Zambian ŋ are never touched. |
| Column heading in a name | `curriculum/SyllabusParser.ts` | "Food Laboratory SUB ± TOPIC" → "Food Laboratory". The same fix applies in Physical Education. |
| A word printed twice | same | "Grains and Cereals cereals" → "Grains and Cereals" |
| A word broken over two lines (and misprinted) | same | D&T topic 3.8: "ENTREPRENUE / RSHIP" → "Entrepreneurship" |

## 4. Hand fixes when you review the maps

These are misprints in the CDC PDFs themselves, so the reader keeps what is
printed and warns. Make these corrections in **Super Admin → Syllabus →
review** before approving each map, so the map's codes match the guide's.

### Design and Technology

- Delete the empty **3.1.4**, and move its competence ("Identifying various
  types of fasteners…") to **3.1.1 Fastening/ Fixing**.

### Food and Nutrition

- **3.1.1:** rename it "Personal Hygiene".
- **3.1.2:** name it "Food Hygiene".
- **3.2.1:** rename it "Food Spoilage".
- **2.3.3 Beverages:** move the second competence of 2.3.2 (beverages) to 2.3.3.

### Hospitality Management

The PDF's numbering is badly misprinted. Here is the true structure, which is
what the guide uses:

| Map shows | Correct to |
|---|---|
| 1.1.2 (no name) | 1.1.2 Traditional and Modern Hospitality Practices in Zambia |
| 1.1.3 (no competence) | Move to it the competence about benefits (currently with 1.1.2 or 1.1.1) |
| 1.3.7 Basic Cookery 6NLOOV | 1.3.7 Basic Cookery Skills |
| 1.6.1 (printed 1.1.1) | 1.6.1 Ethics (under 1.6 Entrepreneurship) |
| 2.2 (no name), 2.21 | 2.2 Front Office, with 2.2.1 Front Office Operations; delete 2.21 |
| 2.3.1 Record Keeping 2.3.2.1 Cleaning areas… | 2.3.1 Record Keeping; 2.3.2 Cleaning Areas and Processes; 2.3.3 Laundry in Hospitality Facility |
| 3.1.1 Health Hazards in the :RUNSODFH Security Risks… | 3.1.1 Health Hazards in the Workplace |
| 3.2 Food Safety Entrepreneurship, 3.2.1 Food Safety Business Plan | 3.2 Food Safety, 3.2.1 Food Safety |
| 3.3.1 (no competence), 3.31 / 3.31.1 | Move the 3.31.1 competence (types of customers) to 3.3.1 Customers in Hospitality Facility; delete 3.31 |
| 3.6.1 Types of Communication Barriers to Communication | 3.6.1 Types of Communication; 3.6.2 Barriers to Communication |
| (missing) | 3.7.2 Security Risks in Hospitality Facility (printed as 3.1.1 on page 49) |
| (missing) | 3.8 Entrepreneurship, 3.8.1 Business Plan (printed 3.2 / 3.2.1 on page 49) |
| 4.1 Components of Hospitality Industry Gastronomy | 4.1 Components of Hospitality Industry, 4.1.1 Relationships Between Sub-Divisions in Hospitality Facility |
| 4.4.2–4.4.5 under Management | 4.3 Gastronomy: 4.3.1 Culinary Techniques and Methods, 4.3.2 Sous-Vide Cooking Technique, 4.3.3 Food and Culture, 4.3.4 Gastronomy and Innovation, 4.3.5 Food Preservation |
| 4.5.1 Events Management Barbering, 4.5.2 Banqueting Spa Services, 4.5.3 Cosmetology | 4.5.1 Events Management, 4.5.2 Banqueting; 4.6 Cosmetology: 4.6.1 Nail Care, 4.6.2 Barbering, 4.6.3 Spa Services |

Until a map is corrected, the guide still finds most entries **by name**. For
example, the misprinted "4.4.2 Sous-Vide…" still gets the Sous-Vide entry.

## 5. What the AI tools now do

### New files

All new files are in `ai-server/src/services/generation/`.

| File | What it holds |
|---|---|
| `designTechGuide.ts` | One entry for each of the 70 sub-topics. Each entry has the facts (with safety), a practical (workshop, drawing board or computer lab), common mistakes, and how ECZ examines it. The file also holds the ECZ paper pattern and rules for each document. |
| `foodNutritionGuide.ts` | One entry for each of the 70 sub-topics, with practicals (cooking, food tests, planning). It also holds the Paper 1 and Paper 2 patterns, including the planning-session routine. |
| `hospitalityGuide.ts` | One entry for each sub-topic, using the corrected codes, with role plays and practicals. It also holds how to assess the subject (checklists, scenario questions) while there is no paper. |
| `guideKit.ts` (extended) | A shared entry shape for practical subjects: facts, practical, mistakes, exam. |
| `practicalGuides.spec.ts` | 9 tests: finding entries by code and by name, schemes by Form, styles, and glyph decoding. |

### Changed files

| File | Change |
|---|---|
| `eczStyle.ts` | Adds a DESIGN_TECH, FOOD_NUTRITION and HOSPITALITY question style, so none of the three gets the Computer Studies style any more. |
| `prompts.ts` | Adds the three guide blocks and each subject's homework style. |
| `remedialWork.ts` | Remedial plans get the sub-topic's common mistakes and a different practical. |

### What each document now gets

- **Lesson plans:** a real object or situation as the hook, a teacher
  demonstration with safety or hygiene as its own step, the sub-topic's
  practical as an Activity, and measurable assessment criteria.
- **Schemes of work:** a practical every week, which suits the 12 periods.
  D&T runs a design-and-make project, and Food and Nutrition practises the
  Paper 2 planning routine.
- **Tests:** the ECZ pattern of each subject, with keys that list more points
  than needed. Drawings are marked by method and tolerance. Practicals get a
  checklist marking scheme.

## 6. What you need to do

1. Run `push-practical-subjects.bat` and restart the AI server. The push script
   also includes the Accounts and Commerce work if you haven't pushed it yet.
2. In **Super Admin → Syllabus**, upload the three PDFs, each labelled with its
   subject. Make the hand fixes in section 4 when you review each map, then
   approve.
3. Try it:
   - a Form 1 D&T lesson on 1.8.1 Design Process;
   - a Form 3 Food and Nutrition test on 3.5 Flour Mixtures;
   - a Form 1 Hospitality lesson on 1.2.1 Front Office Operations.

## 7. Gaps left

- **No D&T figures.** ECZ D&T questions are built on figures (tools,
  joints, circuits, drawings to complete). The figure system draws nothing
  for D&T yet, so the guide asks for objects described in words with their
  sizes. Possible next steps: let D&T use the Physics circuit figures and the
  Maths constructions, and give it a small library of tool and joint
  pictures.
- **Hospitality has no ECZ paper.** When ECZ publishes a specimen, update
  `HOSPITALITY_PAPERS` and the HOSPITALITY style.
- **Optional questions are counted as compulsory.** The test form still has no
  "candidates answer N of M" setting. Food and Nutrition Section B ("any four")
  and the D&T Part II and III choices hit the same marks-check problem noted
  for Commerce and Accounts.
- **Two Food and Nutrition 2016 Paper 1 files are damaged** and need to be
  downloaded again.

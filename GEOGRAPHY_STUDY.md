# Geography in the AI tools

Added on 28 November 2026. Before this, Geography had its exam diagrams and
figure advice, but it shared the general "humanities" exam style with other
subjects and had no sub-topic guide.

## What it was built from

| Source | What it gave |
|---|---|
| CDC Geography syllabus, Forms 1–4 (2024): 27 topics, 96 sub-topics | The sub-topics, competences and activities |
| CDC teaching modules, Form 1 Terms 2–3 and Form 2 Terms 1–3 (`Desktop\syllabi\teaching-modules\Geography`) | Content and activities |
| ECZ ECSEOL Assessment Schemes (April 2026), chapter 6: Geography 3014 | The Form 4 paper, with exemplar items and answers |
| 36 ECZ Grade 12 Geography papers, 2016–2026 | The papers Grade 12 and GCE candidates sit now |

## The papers

**Form classes (ECSEOL 3014).** School-based assessment in Forms 2 and 3 is
30%. It includes the **Geography field project**:

| When | Stage of the project |
|---|---|
| Form 2 Term 1 | Theory |
| Form 2 Term 2 | Proposal |
| Form 3 Term 1 | Data collection |
| Form 3 Term 2 | Analysis |
| Form 3 Term 3 | Report |

The Form 4 paper is the other 70%: 2 hours, 100 marks, in four sections:
- A: map reading
- B: natural processes
- C: population
- D: resources

Each section has two items of 25 marks, and candidates answer one item per
section. Every item opens with a real-life scenario and its figure. A fully
developed point earns 1 mark and an undeveloped point earns ½.

**Grade classes:**
- **Paper 1:** multiple choice, starting with a topographical map extract (grid
  references, distance, bearings, heights, land use), then physical and human
  geography.
- **Paper 2:** structured questions on Zambia and the sub-region, each built on
  a sketch map, table or graph.

The AI picks the layout from the class name.

## Files

| File | What it does |
|---|---|
| `ai-server/src/services/generation/geographyGuide.ts` | **New.** One entry for each of the 96 sub-topics, plus G.1 (tea in Malawi, from the Grade 12 papers), "How ECZ sets Geography", and the rules for each kind of document |
| `ai-server/src/services/generation/eczStyle.ts` | A `geography` style family with both layouts (Geography no longer uses the humanities style) |
| `ai-server/src/services/generation/studyCheck.ts` | The paper check covers Geography (details below) |
| `prompts.ts`, `remedialWork.ts`, `workPlan.ts` | Guide block, homework form, remedial mistakes, teaching methods |
| `ai-server/src/services/generation/geography.spec.ts` | **New.** 8 tests |

The paper check sends a paper back for any of these problems:
- multiple choice in a Form paper (Grade classes may have it, as Paper 1 does);
- a Form item that doesn't open with a scenario or figure;
- a section that doesn't say how many items to answer;
- a calculation whose key shows no working.

The working check also had a small bug, now fixed: a bulleted answer like
"- 12 °C" counted as working. That fix applies to Agricultural Science too.

The Geography figures in `figures.ts` (maps, climate graphs, population
pyramids and landform diagrams) were already in place, and the guide uses them.

## After pulling

Restart the AI server.

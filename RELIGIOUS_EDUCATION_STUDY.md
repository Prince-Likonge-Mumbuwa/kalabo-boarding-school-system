# Religious Education in the AI tools

Added on 28 November 2026. Before this, Religious Education shared the general
"humanities" exam style with Geography and had no guide of its own.

## What it was built from

| Source | What it gave |
|---|---|
| CDC Religious Education syllabus, Forms 1–4 (2024): 24 topics, 60 sub-topics | The sub-topics and competences, and the scripture references for each of the four religions |
| CDC teaching modules, Form 1 Terms 2–3 and Form 2 Terms 1–3 (`Desktop\syllabi\teaching-modules\Religious Education`) | Content and activities |
| ECZ ECSEOL Assessment Schemes (April 2026), chapter 4: Religious Education 3012 | The Form 4 paper, with exemplar items and answers |
| 22 ECZ Grade 12 papers, 2016–2026 (`Desktop\paspapers`): 2044 and 2046 | The papers Grade 12 and GCE candidates sit now |

## The papers

**Form classes (ECSEOL 3012).** School-based assessment in Forms 2 and 3 is 30%:
five tasks of 20 marks a year, one per Element. The Form 4 paper is the other
70%: 2 hours 30 minutes, 100 marks. It has five sections, one per **Element of
Construct**:

| Section | Element of Construct |
|---|---|
| A | Growth, friendship and family |
| B | Spirituality, faith and prayer |
| C | National values and principles |
| D | Attitudes to life and work |
| E | Order, leadership and freedom |

Each section has two items of 20 marks, and candidates answer one item per
section. Every item opens with a real-life scenario or a scripture passage,
followed by three or four tasks (4–8 marks each). There is no multiple choice.

**Grade classes:**
- **2044 (themes of Zambian life):** five sections, one question from each, 20 marks each.
  - (a) EITHER/OR: list or explain six points.
  - (b)(i) "Give the content of a passage from …".
  - (b)(ii) Advice in a modern case.
- **2046 (the life and teaching of Jesus):** answer four of twelve questions, 25 marks each.
  - (a) Tell the story.
  - (b) What it teaches.
  - (c) Advice, and modern Zambian society.
  - (d) A comparison with ZTR, Islam or Hinduism.

The AI picks the layout from the class name.

## Files

| File | What it does |
|---|---|
| `ai-server/src/services/generation/religiousEducationGuide.ts` | **New.** One entry per sub-topic, with each "religious teachings" sub-topic covering all four religions. Also R.1 (the 2046 Gospel stories) and R.2 (the 2044 passages), and "How ECZ sets Religious Education". |
| `ai-server/src/services/generation/eczStyle.ts` | A `religious` style family: the ECSEOL layout by Element, and the 2044 and 2046 layouts |
| `ai-server/src/services/generation/studyCheck.ts` | The check runs on RE tests (details below) |
| `prompts.ts`, `remedialWork.ts`, `workPlan.ts`, `figures.ts` | Guide block, homework form, remedial mistakes, teaching methods, figure advice |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Wealth 3.5.1's first competence, printed "3.4.3.2", is now read as 3.5.1.1 |
| `ai-server/src/services/generation/religiousEducation.spec.ts` | **New.** 13 tests |

The check in `studyCheck.ts` looks for three problems:
- multiple choice, which no RE paper has;
- for a Form class, an item that doesn't open with a scenario or a scripture passage with its reference;
- for a Form class, a section that doesn't say how many items to answer.

The four religions are written about respectfully, in their own terms, and the
same way for each. The guide never asks which religion is true or best.

## After pulling

Restart the AI server. In the Library, click **Read again** on the Religious
Education syllabus so Wealth 3.5.1 gets its first competence.

# Civic Education in the AI tools

Added on 28 November 2026. Before this, Civic Education had no guide of its
own: it shared the general "humanities" exam style with Geography and Religious
Education, and its syllabus lost 10 of its 96 competences to misprints.

## What it was built from

| Source | Where it is | What it gave |
|---|---|---|
| CDC Civic Education syllabus, Forms 1–4 (2024) | `Desktop\syllabi` | The 83 sub-topics (39 topics) and their competences |
| CDC teaching modules: Form 1 Terms 2–3, Form 2 Terms 1–2 and 3 (2026) | `Desktop\syllabi\teaching-modules\Civic Education` | Content, activities and topic summaries |
| **ECZ ECSEOL Assessment Schemes, 22 April 2026**, chapter 3 (Civic Education 3011) | `Downloads\ECSEOL_Assessment_Schemes_22_4_2026.pdf` | The paper Form 4 will sit, with exemplar items and model answers |
| 25 ECZ Grade 12 papers, 2016–2026 (2030/1 and 2030/2) | `Desktop\paspapers` | The paper Grade 12 and GCE candidates sit now |

The past-paper files are study-site answer sets (eskulu, ZEDPastPapers): the
left of each page is the scanned ECZ question paper, the right is their own
solution. The questions were used; the solutions were not trusted.

## Two papers, two layouts

**Form classes (Forms 1–4, ECSEOL 3011).** School-based assessment in Forms 2
and 3 (five 20-mark tasks a year, including a business-plan project from Form 2
into Form 3) is 30% of the grade. The Form 4 paper, 3011/2, is the other 70%:
2 hours 30 minutes, 100 marks, built on four **Elements of Construct**:

| | Element of Construct | Items | Marks |
|---|---|---|---|
| Section A | EoC 1 Patriotism and good citizenry | 2 | 30 (15 a task) |
| Section A | EoC 2 Using resources for personal and national development | 2 | 20 (10 a task) |
| Section B | EoC 3 Resolving conflict, local, regional and international cooperation | 1 | 25 (15 + 10) |
| Section B | EoC 4 Principles, morals and values | 1 | 25 (15 + 10) |

Every item is a **real-life scenario** (a story, a map, a graph, a table, a
picture) followed by tasks. In Section A candidates answer task (a)
(semi-structured parts) **or** task (b) (the same scenario in essay form). In
Section B both tasks are compulsory. More marks go to analysing and evaluating;
extended answers are written in paragraphs, not points.

**Grade 10–12 and GCE classes (Civic Education 2030/1, since 2023).** One
paper of 100 marks:
- Section A: 20 multiple-choice items.
- Section B: five structured questions of 8 marks, each on a stimulus.
- Section C: five 20-mark essays, of which candidates answer two.

Before 2023 there were two papers: Paper 1 had 50 multiple-choice items;
Paper 2 had short answers, structured questions and essays.

The AI picks the layout from the class name ("Form 3A" or "Grade 12B").

## Files

| File | What it does |
|---|---|
| `ai-server/src/services/generation/civicEducationGuide.ts` | **New.** One entry per sub-topic (KNOW, ACTIVITY, MISTAKES, EXAM), plus C.1–C.5 for what the Grade 12 papers test outside the 2024 syllabus (globalisation, foreign aid, the environment, refugees, the African Charter). Also "How ECZ sets Civic Education" and the rules for lesson plans, homework, schemes, tests and notes. |
| `ai-server/src/services/generation/eczStyle.ts` | A `civic` style family with its own ECZ style (scenario items for Forms, the 2030/1 paper for Grades) and both section layouts |
| `ai-server/src/services/generation/studyCheck.ts` | The paper check now covers Civic Education (details below) |
| `ai-server/src/services/generation/prompts.ts` | Adds the guide block and the homework form to Civic Education prompts |
| `ai-server/src/services/generation/remedialWork.ts` | Common mistakes for remedial plans |
| `ai-server/src/services/generation/workPlan.ts` | Teaching methods for Civic Education in Individual Work Plans |
| `ai-server/src/services/generation/figures.ts` | Civic figures: tree charts of types, a poverty cycle with lettered boxes, development indicators, output graphs, tables of human rights documents, maps of Africa |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Three reader fixes (see `SYLLABUS_READER.md`) |
| `ai-server/src/services/generation/civicEducation.spec.ts` | **New.** 15 tests |

The paper check (`studyCheck.ts`) looks for these problems:

- **Multiple choice:** allowed only for a Grade or GCE class, or when the teacher's sections ask for it.
- **Scenario:** for a Form class, every item opens with a scenario of at least 40 words, a figure or a table.
- **The choice of tasks:** a Section A item says to answer task (a) **or** task (b).
- **Essay keys:** every essay's key has at least one marking point for every 2 marks.
- **Dates:** no date later than this year.

## Facts checked for this guide (November 2026)

- **The death penalty:** abolished by the Penal Code (Amendment) Act No. 25 of 2022, signed on 23 December 2022, and replaced with life imprisonment.
- **Marriage:** the minimum age is 18 for every marriage, customary marriages included, under the Marriage (Amendment) Act No. 13 of 2023.
- **Citizenship by registration (Article 37):** open to people aged 18 or over in these cases:
  - born in Zambia and resident for at least 5 years;
  - born outside Zambia with a Zambian ancestor, and resident for at least 5 years;
  - resident for a continuous 10 years;
  - married to a citizen for at least 5 years.
- **The Eighth National Development Plan:** runs from 2022 to 2026 under Vision 2030.

## Worth knowing beyond Civic Education

The ECSEOL Assessment Schemes cover **every** subject, and they describe the
papers Forms 1–4 will sit. The guides built so far used the Grade 12 papers,
which follow the old syllabus. Each subject should be checked against its
chapter:
- History (3013)
- Geography (3014)
- Religious Education (3012)
- English (1021) and Literature (1025)
- Mathematics I and II (2021, 2025)
- the sciences and the practical subjects

The guides would then give Form classes the new format and Grade classes the old one, as Civic Education now does.

## After pulling

Restart the AI server. In the Library, click **Read again** on the Civic
Education syllabus so its map gains the 10 competences that were missing.

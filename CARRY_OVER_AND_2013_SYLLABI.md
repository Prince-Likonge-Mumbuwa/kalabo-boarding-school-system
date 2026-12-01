# Carry-over topics, the 2013 Grade 10–12 syllabi, and the AI Tools white gap

1 December 2026. Three changes to the AI tools.

## 1. The 2013 Grade 10–12 syllabi (Home Economics) now read

**The problem.** `HOME ECONOMICS - Grade 10 - 12.pdf` failed with "No syllabus
table was found". The reader only knew the 2023 table
(Topic | Sub-topic | Specific competences | Learning activities | Expected standards).
The 2013 books use another one:

| THEME | TOPIC | SPECIFIC OUTCOMES | KNOWLEDGE | SKILLS | VALUES |
|---|---|---|---|---|---|
| 10.1 | 10.1.1 | 10.1.1.1 | bullets | bullets | bullets |

**What reads it.** A new file, `ai-server/src/services/curriculum/OutcomeSyllabusParser.ts`.
It only runs when the normal reader finds no competence table, so the other
syllabi cannot change. Checked on 12 syllabi: every other map is identical.

In the map: theme → topic, topic → sub-topic, specific outcome → competence, and
each outcome keeps its **knowledge, skills and values** (new optional fields).
The first number is the Grade (10.1 → Grade 10).

**One PDF, three syllabi.** The Home Economics book holds Home Management,
Fashion and Fabrics, and Food and Nutrition, each numbered 10.x–12.x. The
document's **subject label picks the part** (as for Commerce / Principles of
Accounts):

| Label the upload | You get | Read |
|---|---|---|
| Home Economics (or Home Management) | Home Management | 99 outcomes, 26 sub-topics |
| Food & Nutrition, levels Grade 10–12 | Food and Nutrition 10–12 | clean, 1 misprint mended |
| Fashion & Fabrics, levels Grade 10–12 | Fashion and Fabrics 10–12 | read; Grade 11 is badly misnumbered in the book, so check the warnings |

**Misprints in the book** are mended and each one is listed in the map's warnings
for the reviewer, e.g. "10.4.2 Cleaning materials" printed a second time is read as
10.4.4; "12.2.2 2.Explain" as 12.2.1.2; a second "11.2.1.4" as 11.2.1.5.

**Grade classes now get topic dropdowns.** `formOf` (CurriculumMapService.ts)
used to read only "Form 3"; it now also reads "Grade 11" → 11.

**The prompt** (`syllabusContext.ts`) says "Specific outcome", gives the knowledge,
skills and values, and tells the AI to write learner activities and standards
from them (the 2013 books print none).

## 2. Food and Nutrition Forms 1–4: sub-topic 3.1.2

The book prints sub-topic 3.1.2 as "3.1.2.1 Food Hygiene" (a competence number),
so its name was glued onto 3.1.1 ("Personal Hygiene 3.1.2.1 Food Hygiene") and 3.1.2
had no name. Fixed in `SyllabusParser.ts`. The same fix mends Hospitality
Management's 2.3.2 "Cleaning areas and processes".

Still to do by hand in the Library: 3.2.1 is printed only as "Food" (rename it
"Food Spoilage"), and check the two warnings about 2.3.2.2 and 2.9.

## 3. Carry-over: topics from earlier Forms / Grades

A teacher who did not finish last year's work can now plan, teach and test it.

**Teachers see** (AI Tools → Scheme of work / Assessment):
under the topic checklist, **"Add work left over from Form 2"** opens last year's
topics (and earlier years') in an amber box. Tick them like any other topic.
For a lesson plan, the same link adds "Left over from Form 2" to the Topic dropdown.

**What the AI is told.** Each one is marked `(CARRIED OVER from Form 2)` and:
- scheme of work: plan them first in the term, then this year's topics (ticking only
  left-over topics still adds this term's own topics after them);
- test: set questions on them at their own year's level;
- lesson plan / notes: teach it at that year's level.

### Files

| File | What it does |
|---|---|
| `ai-server/src/services/curriculum/OutcomeSyllabusParser.ts` | **New.** Reads 2013 outcomes-based syllabi. |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Calls the new reader when no competence table is found; the 3.1.2 fix. |
| `ai-server/src/services/curriculum/CurriculumMapService.ts` | Grades understood; `topicsFor` also returns `earlier` topics. |
| `ai-server/src/services/curriculum/TeachingModuleService.ts` | Passes `earlier` on when a teaching module supplies the topics. |
| `ai-server/src/services/generation/syllabusContext.ts` | Finds carried-over topics, marks them, orders them first; outcomes wording. |
| `ai-server/src/services/generation/carryOver.spec.ts` | **New.** 9 tests for the above. |
| `ai-server/src/routes/superadmin.ts` | Saving a reviewed map keeps knowledge/skills/values and allows Grades 8–12. |
| `ai-server/src/services/rag/subjectGroups.ts` | "Home Economics" and "Home Management" count as one subject. |
| `client/components/ai/CurriculumFields.tsx` | The carry-over box (checklist) and dropdown groups (topic picker). Repeated theme names show their sub-topics so they can be told apart. |
| `client/pages/teacher/ai/AiFeature.tsx` | Passes `earlier` topics to those two. |
| `client/types/ai.ts` | `earlier`, `knowledge`, `skills`, `values`. |
| `client/components/ai/followWriting.ts` | The white-gap fix (below). |

## 4. The white gap in AI Tools

While a document was being written, `followWriting.ts` added **45% of a screen of
empty space** under it (so the newest line could sit higher up), then removed it
with a jump when the writing ended. That is gone: the page follows the writing to
the end of the document and nothing moves when it stops.

## After pulling

1. Run `push-carry-over-syllabi.bat` (type check, commit, push).
2. Restart the AI server.
3. Library → Syllabi → **Home Economics → Read topics**. Review and approve.
4. For Grade 10–12 Food and Nutrition: upload the same Home Economics PDF again,
   labelled **Food & Nutrition**, levels **Grade 10, 11, 12**; Read topics, approve.
5. Food & Nutrition Forms 1–4: **Read again**, rename 3.2.1, approve.
6. Check a syllabus folder any time: `npm run check-syllabi -- "C:\Users\MOGE\Desktop\syllabi"`.

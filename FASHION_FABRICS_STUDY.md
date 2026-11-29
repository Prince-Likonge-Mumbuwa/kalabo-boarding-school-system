# Fashion and Fabrics in the AI tools

Added on 28 November 2026. Before this, Fashion and Fabrics had no guide and
fell through to the **Computer Studies** exam style.

## What it was built from

| Source | What it gave |
|---|---|
| CDC Fashion and Fabrics syllabus, Forms 1–4 (2024): 82 sub-topics as the reader numbers them | The sub-topics, competences and activities |
| CDC teaching modules, Form 1 Terms 2–3 and Form 2 Terms 1–3 (`Desktop\syllabi\teaching-modules\Fashion and Fabrics`) | Content and practical work |
| ECZ ECSEOL Assessment Schemes (April 2026), chapter 20: Fashion and Fabrics 6012 | The Form 4 paper, with exemplar items |
| All 8 ECZ Grade 12 papers we hold (6050), each read page by page: Paper 1 2016 GCE, 2016 specimen, 2017 GCE, 2020 specimen; Paper 2 2016 GCE, 2016 specimen (with its advance instructions), 2017 GCE | The papers Grade 12 and GCE candidates sit |

## The papers

**Form classes (ECSEOL 6012).** School-based assessment in Forms 2 and 3 is 30%:
seven tasks a year (written, practical and projects), scored at each stage. The
Form 4 paper is the other 70%: 2 hours 30 minutes, 90 marks, in two sections.

- **Section A** (15 marks): pattern sketching. There are two items, and
  candidates answer one. Each gives a scenario with measurements or a size.
- **Section B** (75 marks): five compulsory items of 15 marks, one per Element
  of Construct. Each item is a scenario with three tasks of 5 marks: design or
  choose and give reasons, explain how, then analyse or evaluate.

The marks per Element of Construct are:

| EoC 1 | EoC 2 | EoC 3 | EoC 4 | EoC 5 | Total |
|---|---|---|---|---|---|
| 15 | 23 | 15 | 22 | 15 | 90 |

**Grade classes (6050)** sit three papers: Paper 1 theory (2 hours), Paper 2
practical (3 hours) and Paper 3, a project done over two years and marked by
ECZ. In 2016 the weights were 40%, 40% and 20%.

Paper 1 has had two layouts. The tools use the newer one, from the 2020
specimen:

| Section | Marks | What it holds |
|---|---|---|
| A | 30 | About ten short compulsory questions, answered on the paper ("What is a crossway strip? [2]") |
| B | 10 | Pattern drafting: measurements in cm are given, candidates draw a pattern piece (a front bodice) and show named markings (notches, stitching and cutting lines, place on fold, shortening and lengthening line, dart) |
| C | 60 | Five questions of 20 marks; candidates answer any three |

The earlier layout (2016–2017, 80 marks) had a Section A of 26 marks: one
compulsory question built on an insert showing a garment, sometimes with a
pattern envelope. Its Section B had six questions of 18 marks, and candidates
answered any three. The guide describes both layouts.

Paper 2 has four numbered parts:
1. Preparation.
2. Cutting out: candidates lay the pieces out as shown, cut out the right half
   and transfer the markings.
3. Making up, in stages A–H, each with pin, tack, machine and pressing steps.
4. Presentation: candidates sew on their label, then press and fold the work.

## Files

| File | What it does |
|---|---|
| `ai-server/src/services/generation/fashionFabricsGuide.ts` | **New.** One entry per sub-topic, "How ECZ sets Fashion and Fabrics", and the rules for each kind of document |
| `ai-server/src/services/generation/eczStyle.ts` | A `fashion` style family with the Form and Grade layouts (no longer the Computer Studies style) |
| `ai-server/src/services/generation/studyCheck.ts` | Form and Grade: a pattern-sketching or drafting question must give measurements or a size. Form: every other item opens with a scenario, and the sketching section says how many to answer. Grade: the structured section says "Answer any three". No multiple choice. |
| `prompts.ts`, `remedialWork.ts`, `workPlan.ts` | Guide block, homework form, remedial mistakes, teaching methods, and the materials and machines risk line in work plans |
| `ai-server/src/services/generation/fashionFabrics.spec.ts` | **New.** 9 tests |

## Known limits

**The syllabus PDF has misprints the reader does not fully untangle.** These
three sub-topics have mismatched names and competences in the topic map:

| Code | Name | Competence attached |
|---|---|---|
| 3.1.1 | Cosmetology | Knitting machines |
| 3.2.1 | Knitting Machine | None |
| 3.7.5 | Hem finishes | (a misnumbered code) |

The guide covers each one under its proper content and also finds them by name
(for example "manicure" or "hem finishes"), so lesson plans and tests get the
right material. The topic map in the Library still shows the PDF's version.

**There are no garment drawings among the figures yet.** Wherever a paper
needs a picture (a dress with parts lettered A–F, a drawn tool, care-label
symbols), the question describes it in words.

## After pulling

Restart the AI server.

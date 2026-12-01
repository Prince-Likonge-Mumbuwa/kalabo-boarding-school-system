# Syllabus reader: how topic maps are read, and how to trust them

Rewritten on 25 November 2026 so that **any** CDC syllabus reads into a topic
map, and so the reader **says exactly what it could not read** instead of
failing silently.

## Results on your 26 syllabi (`Desktop\syllabi`)

| | Before | Now |
|---|---|---|
| Syllabi read | 15 of 26 (10 gave nothing at all) | **26 of 26** |
| Competences read (25 O Level syllabi) | 826 | **1,898** |
| Learning activities | merged into one long paragraph in 11 syllabi | **split properly** (e.g. Biology 0 → 386) |
| Competences with text, activities and a standard | – | 1,894 of 1,898 |

**Matches with the 3 November extraction:**

- **Exact match:** Biology 83, Commerce 64, Principles of Accounts 52, Food
  and Nutrition 71, History 61, ICT 33, Literature 66, Physics 59.
- **Within one or two:** most of the others.

**Where they differ, the new reader is usually right:**

- **Mathematics:** 44 competences, all in sequence; the earlier extraction found 41.
- **French:** 125, every code printed.

**Not read in full:**

- **Hospitality Management:** 63 of 70 competences. Some of its pages can only
  be read by OCR, and the map's warnings name what to add by hand.

**Also reads (1 December 2026):** the 2013 outcomes-based Grade 10–12 syllabi
(THEME | TOPIC | SPECIFIC OUTCOMES | KNOWLEDGE | SKILLS | VALUES), with their own
reader, `OutcomeSyllabusParser.ts`: Home Economics 10–12 (Home Management 99
outcomes; Food and Nutrition and Fashion and Fabrics when the upload is labelled
with those subjects). See `CARRY_OVER_AND_2013_SYLLABI.md`.

**Also reads:** the A-Level Computer Science syllabus (357 competences since 28 November: two codes printed "5.3.1. 2." are now read).

## What the reader copes with now

| Problem in the PDFs | Syllabi | How it is handled |
|---|---|---|
| Table header split into pieces or over two lines ("SPECIFIC" / "COMPETENCES", "SUB" "–" "TOPIC") | Chemistry, French, A-Level CS | Loose header search: joins touching short pieces and accepts a header over two lines |
| Other header words ("CONCEPTS", "NOTION", "COMPETENCIES", "SUGGESTED ACTIVITIES", "SUB ± TOPIC") | Biology, French, Hospitality, Mathematics, Food and Nutrition | Synonyms in `LOOSE_HEADER_WORDS` |
| Header words centred over columns whose width changes from page to page | Religious Education | Column edges taken from the **codes themselves** (`anchorOnCodes`). Header positions are calibrated only when steady. |
| Topics numbered "1.1.0" | Biology, Agricultural Science, French | Read as topic 1.1 |
| One level deeper (competence 1.1.1.1.1) | Literature in English, Zambian Languages | Depth worked out per document (`codeDepth`) |
| Two syllabi in one PDF (codes start again) | Commerce and Principles of Accounts | Split into parts; the document's **subject** picks the part, and a warning names the other |
| Misprinted codes (a code printed twice, a code in the wrong column) | Physics, Food and Nutrition | Renumbered from the row, with a warning; one stray code cannot move a column edge |
| Bullets printed as letters ("x", "z", "Ɣ") or boxes ("❑") | Biology, History, French, Hospitality, A-Level CS | Treated as bullets, so activities split correctly |
| Scrambled fonts: "NKNKN" for "1.1.1", "OLIH" for "life", French accents | Physics, Mathematics, French, Food and Nutrition | `textRepair.ts` and `unscrambleWords`. The repair only applies where the PDF holds scrambled characters, and changes a word back only when its real form is common in the same syllabus. |
| Header row repeated half-way down a page; running header or footer inside the table | Travel and Tourism, French, Zambian Languages, Art and Design | Dropped (the footer only when it is the same text at the same height on 40% of pages) |
| Codes misprinted with a space or the letter I ("3. 1.0", "2.4. 2", "2.3.I", "5.3.1. 2.") (28 Nov) | Agricultural Science, A-Level CS | `mendCode` reads them as the codes they stand for |
| A sub-topic printed without its code at the top of a new topic (28 Nov) | History (3.1.1 The History of Copper mining) | Its name is no longer added to the last sub-topic of the page before; it goes to the new topic's first sub-topic, with a warning |
| A topic with no heading (28 Nov) | History 3.6, Chemistry 1.5, Fashion and Fabrics 3.7 and 4.3, A-Level CS 5.19 | If the heading is printed anywhere else (A-Level CS: "5.19 Cloud Computing" in the contents), that name is used; otherwise it takes the name of the topic it carries on, with a warning to check |
| Capitalised words in a scrambled font in topic and sub-topic names ("=DPELD") (28 Nov) | History | `unscrambleWords` now repairs them too ("Zambia"), only when the real word is used elsewhere in the syllabus |
| Competences numbered under the sub-topic before (28 Nov) | Art and Design (1.2.2.2–4), Civic Education (2.12.2.2–4, 3.2.1.2), Food and Nutrition (2.3.2.2) | A competence printed beside a LATER sub-topic that has none of its own is given to that sub-topic, with a warning. Religious Education's 1.2.1.3, printed lower on purpose, is left alone |
| A sub-topic code printed again for the next sub-topic (28 Nov) | Art and Design ("3.8.1 Filming" beside 3.8.2.1), Hospitality ("2.3.1 Laundry" beside 2.3.3.1) | Read as the sub-topic its competence belongs to |
| Watermark lettering and page numbers inside the table (28 Nov) | Art and Design ("/ȱ5" on every page, "… 26") | Text under 2 points high and bare page numbers at the foot of the page are dropped |
| A word always printed broken, and "±" for a dash (28 Nov) | Art and Design ("DRA WING", "Man ± made") | Joined ("Drawing") when the halves are only ever seen together; "±" between words read as a dash ("Man-made") |
| A header broken into "SPECIFIC" and "OMPETENCES" (28 Nov) | Art and Design | Dropped like the other header pieces |
| A competence printed with a sub-topic's code (28 Nov) | Civic Education (Child Abuse 3.4.1's competence printed "3.4.2"; also 3.4.4, 3.4.6, 3.5.3, 3.5.5, 3.5.8, 3.6.3, 3.6.4, 3.8.2) | A sub-topic-length code in the competence column, beside or below a sub-topic of the same topic with a lower code, is read as that sub-topic's next competence, with a warning; the printed code is not counted as a missing sub-topic. Civic Education now reads 96 competences instead of 86 |
| A competence printed with another topic's code (28 Nov) | Religious Education (Wealth 3.5.1's printed "3.4.3.2"), Civic Education (Electoral Systems 2.2.3's competence printed "2.3.1.1"), Hospitality (3.3.1's printed "3.31.1.1"), French (2.1.2's printed "2.2.1.2") | Given to the sub-topic beside it when that sub-topic has none yet. A later topic's code always moves; an earlier topic's code moves only when its own sub-topic already has another competence (Religious Education prints Wealth 3.5.1's first competence "3.4.3.2"), so an earlier sub-topic's only competence level with the next row stays (Fashion and Fabrics 3.1.1.1). Hospitality's phantom topic "3.31" is gone |
| A sub-topic printed with its competence's number (1 Dec) | Food and Nutrition ("3.1.2.1 Food Hygiene"), Hospitality ("2.3.2.1 Cleaning areas …") | Read as that sub-topic when it has no name yet, with a warning |
| A stray letter after a name, a last letter cut off (28 Nov) | Civic Education ("Zambia's Political Development  i", "Entrepreneuria l Activities") | Dropped or joined; no other syllabus's names change |

## The reader checks its own work

Every map now carries a **coverage** check (`checkCoverage` in
`SyllabusParser.ts`). Its findings come first in the map's warnings, in
Syllabus & modules:

- **Printed but not read:** competence codes in the PDF that are not in the
  map, with their page.
- **Numbers skipped:** for example 1.2.1 and 1.2.3 but no 1.2.2. These are
  usually misprints in the syllabus itself (checked: History 4.6.4–4.6.5,
  Design and Technology 3.1.3) or content on an unreadable page. A long jump
  is reported once ("2.21: numbering jumps from 2.6; misprinted?").
- **Pages with no readable text** (reported only when numbers are also
  missing).

The Library shows the same results on every syllabus row:

- a count of competences and how many to check;
- **Read topics** when there is no map, with the reason if reading failed;
- **Read again** for a draft map.

## When a map is read

| When | What happens |
|---|---|
| A syllabus is uploaded | Read in the background |
| A document's type is changed to Syllabus | Read, if it has no map yet |
| A syllabus is re-indexed and has no map | Read |
| **Read topics** or **Read again** in the Library | Read now (Read again replaces the draft) |

An existing map is **never** replaced automatically, so a reviewer's
corrections are safe. A failure is saved with its reason in
`ai-server/storage/curriculum-map-failures.json` and shown in the Library,
never lost.

## Files

| File | What changed |
|---|---|
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Everything in the tables above |
| `ai-server/src/services/rag/textRepair.ts` | Codes, brackets, mixed and accented scrambled text |
| `ai-server/src/services/curriculum/CurriculumMapService.ts` | Passes the subject to the reader, stores coverage, records failures |
| `ai-server/src/routes/superadmin.ts` | Reads maps on upload, on relabel and on re-index; overview includes `mapFailures` |
| `ai-server/scripts/check-syllabi.ts` | `npm run check-syllabi -- "C:\Users\MOGE\Desktop\syllabi"` checks a folder without changing anything |
| `client/components/superadmin/CurriculumTab.tsx` | Map status, coverage, failure reason, **Read topics** and **Read again** |
| `client/types/ai.ts`, `client/pages/superadmin/SuperAdminConsole.tsx` | The new fields passed through |

## After restarting the AI server

1. In the Library, open **Syllabi**. Every syllabus without topics shows
   **Read topics**. Click it for both Biology files: they now read fully.
2. To get the better reading of syllabi that already have an approved map,
   click **Read again**. The map goes back to draft, so review and approve it
   again. Do this one subject at a time.
3. Upload the other syllabi from `Desktop\syllabi` as needed. For the
   Commerce / Principles of Accounts book, upload the same PDF twice, once
   for each subject.
4. After any change to the reader, run `npm run check-syllabi` on the folder
   and compare the totals: they should only go up.

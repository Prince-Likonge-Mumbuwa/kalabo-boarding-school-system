# English Language and Literature in English

What the AI tools now know about these two subjects, where it came from,
and what to do in the app to finish switching them on.

## What it was built from

| Source | What it gave |
|---|---|
| CDC English Language syllabus, O Level Forms 1–4 (2024), `Desktop\syllabi\ENGLISH SYLABUS FORM 1-4 O LEVELCAMERA READY (1).pdf` | 135 topics, 219 sub-topics, 220 competences; 6 periods a week in five components |
| CDC Literature in English syllabus (2024), two copies in `Desktop\syllabi` | 8 topics, 24 sub-topics, 70 competences; 5 periods a week; a glossary of 116 literary terms |
| 25 English papers (2016–2026) and 20 Literature papers (2016–2024), `Desktop\paspapers` | The paper structure, question forms, mark values and set texts |

**About the past papers:** all 45 files are study-site answer sets
(eskulu.com, ZEDPastPapers), not ECZ's own marking schemes. Their question
summaries show the structure, the question types and the word limits
faithfully, and those are what the guides use. Their model answers were
not used as facts. For the Literature set texts they often admit guessing
("best-effort… not confidently verifiable").

## How ECZ sets the papers

**English Language 1121**
- **Paper 1** (1 h 45 min), writing.
  - **Section A, Composition:** one of six topics, 250–350 words. Words past 350 are not marked. The pattern almost every year:
    1. a story beginning or ending with given words;
    2. descriptive;
    3. explanatory;
    4. two proverb or idiom story titles;
    5. discursive ("Discuss");
    6. argumentative ("Argue for or against").
  - **Section B, Directed writing:** a compulsory task of 250–350 words from notes, "using the relevant points only". The notes always hide a few irrelevant points. Forms seen: report, speech, advisory letter, minutes, tour-guide talk.
- **Paper 2** (2 h).
  - **Q1 Structure:** vocabulary [10] (confusables, a word list, prepositions, cloze, or error correction), then ten transformations [10] with sentence B's opening words given.
  - **Q2 Comprehension [20]:** an unseen passage with numbered paragraphs; mostly four-option multiple choice at 2 marks, each naming its paragraph; ends with a vocabulary question.
  - **Q3 Summary [20]:** "In not more than 110–155 words, explain … Continue the given opening sentence."
- **The transformation structures that come back every year:** Not until, No sooner … than, Scarcely … when, Little do, Under no circumstances, Unless, In spite of, No matter how, *Poor as she was*, But for, It is high time, prefer … to, *the longer … the more*, reported speech, question tags, the passive, participial openings, neither … nor, as well as / along with.

**Literature in English 2011**
- **Paper 1** (1 h 30 min).
  - **Section A [20]:** devices on an unseen poem, fable or play speech. Seven or eight parts: define a term, the genre, count the stanzas, name a device in a quoted line, give examples of a device, the theme, the rhyme.
  - **Section B [20 each]:** context questions on extracts from set texts, recently Ijimere's *Woyengi* and Beti's *Mission to Kala*.
- **Paper 2** (1 h 45 min): essays, one EITHER/OR question per set text. Seven texts in 2022–2024: Achebe's *No Longer at Ease*, p'Bitek's *Song of Lawino*, Sinyangwe's *Quills of Desire*, Gogol's *The Government Inspector*, Shakespeare's *Romeo and Juliet*, Wyndham's *The Chrysalids* and Ngugi's *The River Between*.
- ECZ issues the prescribed texts for each exam cycle, so teachers should name the texts they teach.

## What was built (all in `ai-server\src\services`)

| File | What it does |
|---|---|
| `generation\englishGuide.ts` (new) | About 35 kinds of English lesson (each kind of letter, report, speech, tense family, summary skill and so on). Each entry has what learners must know, an activity, common mistakes and how ECZ examines it. Entries are found by the syllabus sub-topic name, so every one of the 219 English sub-topics gets its entry. The rules cover lesson plans, homework, schemes (the syllabus's 6-period weekly split), tests and notes. |
| `generation\literatureGuide.ts` (new) | One entry per Literature sub-topic (24), found by code, including the Forms 3–4 text study. The rules stop the AI inventing set-text quotations: it uses an extract the teacher gives, or writes its own unseen piece, or sets open essay questions marked "check against the text". |
| `generation\eczStyle.ts` | ECZ question styles for English 1121 and Literature 2011. New `defaultSectionsFor`: English tests use Composition / Directed Writing / Structure / Comprehension / Summary sections, and Literature tests use Devices / Context / Essays, instead of the multiple-choice layout. |
| `generation\prompts.ts`, `remedialWork.ts` | Wire in the two guides, the homework instructions and the default sections. |
| `generation\workPlan.ts` | The Individual Work Plan suggests language methods for English and Literature teachers, and lists "too few copies of the set texts" as a risk. |
| `generation\guideKit.ts` | Entries can have aliases and four-part codes; "3-4" codes count for Forms 3 and 4. |
| `curriculum\SyllabusParser.ts`, `rag\textRepair.ts`, `curriculum\CurriculumMapService.ts` | Syllabus-reading fixes (below). |
| `generation\languageGuides.spec.ts` (new) | 11 tests of the above. |

## Syllabus-reading fixes

1. **Literature Forms 3–4 were missing.** The syllabus prints its text-study codes as "3-4.1.1.1", and the reader turned them into nonsense ("PJQKNKNK"). That glued the Form 3–4 section onto Form 2 poetry. The reader now keeps a range code and gives the topic to both Form 3 and Form 4.
2. **"Adverb Particle" was "corrected" to "Adverb Article"** (English 3.4.6.2). The misprint check no longer drops a valid first letter.

**Before and after:** all 26 syllabus PDFs went through the reader both ways. The only changes are Literature (+1 topic, +4 competences in each copy) and the English correction above. The other 24 files read exactly as before.

## To do in the app after pushing

1. **Restart the AI server** so it loads the new guides.
2. **English Language:** in the console, upload the English syllabus PDF to the curriculum library. The reader takes all 220 competences. Check the one remaining correction it flags ("Emphantic" → "Emphatic", 2.4.1.1), then approve the map.
3. **Literature in English:** if a Literature map was already approved, **upload the syllabus again** so the map gets the Forms 3–4 topic, then approve it.
4. Ask Literature teachers to put the set text and, for context questions, the extract in the test's topics. Otherwise the AI will rightly not set context questions on a set text.

## The paper check (`generation\languageCheck.ts`)

Every English and Literature test is checked before the teacher sees it.
This runs after the usual check that re-solves every question in the
marking key.

1. **Measured by the server (no AI, so it is never wrong about these).**
   - Passages:
     - at least 450 words for Forms 3–4;
     - paragraphs numbered;
     - every "paragraph N" a question names exists;
     - words a question quotes are really in the passage.
   - Multiple choice:
     - exactly four options, A–D;
     - one answer letter in the key;
     - letters spread out, not bunched on one.
   - Transformations:
     - sentence A and B's opening words are given;
     - the key's answer starts with those words, is one sentence, and is not just A copied.
   - Summary:
     - word limit and opening words given;
     - the model summary starts with them and keeps to the limit;
     - enough content points listed.
   - Directed writing:
     - at least 6 notes;
     - the key names the irrelevant notes.
   - Composition: the word range is stated.
   - Literature:
     - every line the questions quote is really in the poem, on that line;
     - no set-text quotation the teacher did not give;
     - no context questions without the teacher's extract;
     - essay keys say "(check against the text)".
2. **Verified by a second, independent AI reading**, for what code can't measure:
   - does each sentence B really mean the same as sentence A, and is it correct English?
   - does each multiple-choice question have exactly one right answer according to the passage, and is it the key's letter?
3. **Fixed and checked again**, up to two rounds. A repair is kept only if it leaves fewer problems and the paper is still whole: the same questions, the figures kept, nothing cut short. Anything still wrong is named to the teacher in a notice, so nothing wrong passes silently.

The paper and key are written in a fixed layout so the server can read them
(see `LANGUAGE_LAYOUT` and `LANGUAGE_KEY_FORMAT` in `eczStyle.ts`):
- passages as `> **1** …`;
- transformations as `A:` / `B:` lines;
- options on their own lines;
- one `### Question n` per answer, with **Model summary:** and **Content points:** for a summary.

Tests: `languageCheck.spec.ts` (16 tests) proves a correct paper passes clean
and that each kind of mistake is caught and repaired. A correct, realistic
model-style paper (bold numbers, "(A)" options, a key written as a table)
raised no false alarms.

To switch the check off (for example to compare speed), set
`LANGUAGE_CHECK=off` in the AI server's environment.

**What it cannot promise:** it checks the questions and the key, not taste.
A comprehension passage can be correct and still dull, and a composition
topic can be right in form and still weak. Those still need the teacher's
eye. The first few real tests from the app are worth a careful look; send
any that disappoint and the instructions can be tightened.

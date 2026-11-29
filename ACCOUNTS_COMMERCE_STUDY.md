# Principles of Accounts and Commerce: syllabus, ECZ papers, and what the AI tools now do

Studied on 27 November 2026 so the AI tools write good Accounts and Commerce
lesson plans, schemes of work, homework, remedial work, learner notes and tests.

- **Syllabus:** `COMMERCE-AND-PRINCIPLES-OF-ACCOUNTS-SYLABUS-CAMERA-READY-O-LEVEL-FORM-1-4.pdf`
  (CDC 2024). One book holds both subjects:
  - Commerce: pages 1–38, 19 topics, 53 sub-topics, 64 competences;
  - Principles of Accounts: pages 39–65, 20 topics, 45 sub-topics, 52 competences.
  - Both subjects have 5 periods of 40 minutes a week.
- **Papers:** the ECZ papers in `Desktop\paspapers`:
  - Principles of Accounts: 9 Paper 1 and 12 Paper 2, 2016–2025;
  - Commerce: 12 papers, 2016–2024.
- **How the papers were read:** the ZEDPastPapers copies have the scanned ECZ
  paper and a typed solution. The typed text gave the questions, and the scans
  were read by OCR for the marks and the section instructions.

## 1. What was wrong before

| Problem | Effect |
|---|---|
| Neither subject had an ECZ style of its own. | Both fell through to the **Computer Studies** style, so tests were written like ICT papers. |
| Accounts marking keys used the general key layout. | A key could say "trial balance prepared" instead of showing it, and nothing checked that the figures added up. |
| The syllabus reader misread four names. | "CUSTOMS AND bu\`fpb AUTHORITY", "Zambia Revenue Authority Ewo^FK", "2consumer Protection", "Non- Profit … Organisations/club Accounts". |
| A teacher whose subject is "Accounts" or "POA" | did not find the "Principles of Accounts" syllabus or documents. |

## 2. The syllabus now reads cleanly (fixed)

| File | Change |
|---|---|
| `ai-server/src/services/rag/textRepair.ts` | A piece stored normally is no longer "repaired" when shifting it would produce `^ _ \` [ ]`, which real text never holds. This fixed "EXCISE" and "(ZRA)". |
| `ai-server/src/services/curriculum/SyllabusParser.ts` | Removes the Form number printed against a topic name ("2CONSUMER"). Joins a prefix split at its hyphen ("Non- Profit", "E- Commerce", "Socio- Economic"). Gives each part of a "/" or "-" word a capital ("Organisations/Club", "Pan-African"). Picks the right half of the shared book by any of the subject's names ("POA", "Accounts"). |
| `ai-server/src/services/rag/subjectGroups.ts` | Principles of Accounts, Accounts, POA, Accounting and Book-keeping count as one subject. |

**Checked against every other syllabus.** I read all 26 syllabus PDFs before
and after the change and compared them:

- nothing got worse;
- the textRepair fix also corrected text in other syllabi:
  - Biology: "(^I \_I AB and O)" → "(A, B, AB and O)", and "(\`lO)" → "(CO2)";
  - Physics: "\`ol E" → "CRO";
  - Fashion and Fabrics: the list of consumer bodies.
- the other changes are hyphen and capital fixes ("Non- Isometric" →
  "Non-Isometric", "Pre- Colonial" → "Pre-Colonial").

**Result:** Commerce reads 64 of 64 competences and Accounts 52 of 52, all of
them complete (text, activities, standard). Each subject still needs its own
upload of the same PDF (see section 6).

## 3. How ECZ sets Principles of Accounts

### Paper 1

- 40 multiple-choice questions, in syllabus order:
  - careers and concepts first;
  - then the books, ledger and trial balance;
  - then adjustments, errors and control accounts;
  - then clubs, partnerships, manufacturing, ethics and ratios.
- About a quarter are calculations.
- The options are amounts ("K57 500.00") or double entries ("Debit Bank,
  Credit Sales").

### Paper 2

Paper 2 is 100 marks, and its shape is the same every year:

| Question | Marks | What it always contains |
|---|---|---|
| 1 | 22 | (a) source document ↔ book of prime entry; (b) one book of prime entry, a cash book or journal entries; (c) a trial balance "with a correct heading"; (d) capital or revenue expenditure and receipts |
| 2 | 22 | (a) real, personal or nominal accounts, or which ledger; (b) a personal account, a rent account, or the allowance for doubtful debts over three years; (c) depreciation theory; (d) asset, provision for depreciation and **disposal** accounts |
| 3 | 22 | **Either** errors, journal corrections, the suspense account and a bank reconciliation, **or** a control account and ratios |
| 4 (Section B) | 34 | **Either/or**, two of: partnership, club, incomplete records, manufacturing, sole trader with adjustments |

ECZ gives a mark for each correct entry (the name and the amount on the
correct side). It also gives marks for the heading and for the balances, and
"own figure" marks that follow through from an earlier mistake.

## 4. How ECZ sets Commerce

### Current format (2020 specimen, 2023, 2024)

One paper, 2 hours 30 minutes, 100 marks:

| Section | Marks | What it is |
|---|---|---|
| A | 20 | 20 multiple-choice questions, in syllabus order |
| B | 40 | **Ten compulsory short questions** of 3–6 marks, one per syllabus area, in **varied forms**: true or false, match column A to B, a word list, "three statements are correct, write them", an invoice to complete, describe or explain, a short scenario ("Dabwitso is a farmer in Chisamba…") |
| C | 40 | **Five essays of 20 marks; answer only two.** Each is (a)[10] + (b)[10], and is often led by a scenario ("Mr Phiri is an importer of motor spares…") |

### Older format (2016–2020 GCE)

Ten 20-mark structured questions, one per area in syllabus order. Question 2
always held an invoice calculation (trade discount, returns, cash discount).

## 5. What the AI tools now do

### New files (all in `ai-server/src/services/generation/`)

| File | What it holds |
|---|---|
| `accountsGuide.ts` | One entry for each of the 45 sub-topics: the facts and double entry, a classroom activity with source documents, common mistakes, how ECZ examines it, and a Zambian context. Also the **layout of every format** as a Markdown table (ledger, three-column cash book, day book, journal, trial balance, statement of profit or loss, statement of financial position, bank reconciliation, suspense, control account, depreciation and disposal, partnership appropriation, club accounts, incomplete records, manufacturing account), how ECZ sets the two papers, and rules for each document. |
| `commerceGuide.ts` | One entry for each of the 53 sub-topics: facts, any calculation ECZ sets (invoices, wages, budgets, hire purchase, premiums), a CBC activity, common mistakes, ECZ use, and a Zambian context (PACRA, ZRA, LuSE, BoZ, ZICTA, PIA, CCPC, TAZARA, TAZAMA…). Also how ECZ sets the paper, and rules for each document. |
| `guideKit.ts` | The shared code the two guides use to find a document's sub-topics and build the guide block. Physics and Chemistry keep their own copies. |
| `accountsCheck.ts` | The **arithmetic check**. With no AI call, the server re-adds every ledger account, cash book, partners' current account, journal and trial balance in an Accounts document. It corrects wrong balances c/d, totals and balances b/d. Anything it cannot correct safely is reported to the teacher (for example, a trial balance that still does not agree). In a test it checks only the marking key, because a trial balance the learner must redraft is wrong on purpose. |
| `accountsCheck.spec.ts` | 11 tests for the check. |

### Changed files

| File | Change |
|---|---|
| `eczStyle.ts` | New ACCOUNTS and COMMERCE question styles, and an ACCOUNTS marking-key layout: every format written out in full as a table, a ✓ per marked entry, workings W1, W2 …, and "OF" follow-through. |
| `prompts.ts` | Adds the guide block to Accounts and Commerce prompts. Sets each subject's homework style. Uses the Accounts key layout. |
| `keyCheck.ts` | The chief-examiner check uses the subject's key layout. |
| `keyTasks.ts` | For Accounts and Commerce, a question that says "prepare / draw up / write up / journalise …" must have its format as a table in the key. If it is missing, the key is completed. |
| `remedialWork.ts` | Remedial plans get the sub-topic's common mistakes and a different activity. |
| `routes/teacher.ts` | Runs the arithmetic check after the key is checked, and tells the teacher what was corrected. |

### What each document now gets

| Document | Accounts | Commerce |
|---|---|---|
| Lesson plan | A hook from a real business. One worked example in the exact ECZ format. An activity with source documents. An exercise on a named trader's transactions. | A hook from Zambian trade. A worked example for any calculation. The sub-topic's CBC activity (role play, visit, documents). Section B style exercise. |
| Homework | 4–6 transactions with one format to prepare. The completed format is given as a table for the teacher. | Two Section B style questions (true/false, matching, word list, scenario), with answers. |
| Scheme of work | The format learners produce each week. More weeks for what ECZ tests most. | The activity each week. More weeks for what ECZ tests most. |
| Test | The Paper 1 and Paper 2 patterns above. The data is chosen so it works out exactly. The key shows every format in full, and its figures are re-added by the server. | The A/B/C pattern with the varied Section B forms and essay choice. The key lists more points than the marks need. |
| Learner notes | Rule → worked format → steps, plus "Watch out" and "In the exam" boxes. | Idea → why it matters → Zambian example, with comparison tables. |

## 6. What you need to do

1. **Restart the AI server.**
2. **Super Admin → Syllabus:** upload the Commerce and Principles of Accounts
   PDF **twice**:
   - once labelled **Commerce**;
   - once labelled **Principles of Accounts**.

   Each upload maps its own half of the book. The warning "This PDF holds 2
   syllabi…" is expected.
3. **Review both maps and approve them.** No names need fixing by hand.
4. **Optional:** upload a few recent papers of each subject with the type
   "Past paper", so the generator also sees live examples.
5. **Try it:** generate a Form 2 Accounts lesson on 2.2.1 Extracting the
   Trial Balance, and a Form 4 Commerce Week 8 test on Transport and
   Warehousing.

## 7. Next ideas

- **Check vertical statements too.** The arithmetic check covers two-sided
  accounts and Dr/Cr tables. A statement of profit or loss or financial
  position could also be checked if the generator marked its subtotal lines.
- **Blank answer formats in the question paper.** ECZ prints blank ruled
  formats for some Paper 2 parts. The generator could add an empty table for
  the learner to fill in.

# SBA for learners who change schools

A learner who **transfers in** must present their current SBA marks so the SBA
continues. A learner who **transfers out** is given their SBA marks, printed.
Both are done from one window: the learner's **SBA** button.

## Where to find it

| Who | Where | Button |
|---|---|---|
| Admin | Classes → open a class → learners list | the clipboard icon (**SBA**) on the learner's row |
| Form teacher | My Class → learners | the clipboard icon (**SBA**) on the learner's row |
| Admin / admissions officer | Admissions → after admitting a **Transfer from another school** learner into a Form class | **Record SBA from previous school** |

Grade (junior) classes have no SBA, so the button only shows for Form classes.

## Transfer in — "From previous school" tab

1. Type the previous school's name (required), EMIS/centre number (optional),
   the date the record was received, and a note if useful.
2. Tick the subjects that are on the learner's record. The list is the
   subjects taught in the learner's class (from teacher assignments).
3. For each subject, type the task marks for each form up to the learner's
   current form. Each box shows the task's full mark (e.g. `T1/17`).
   - blank = task not done, `x` = absent, `nc` = not conducted.
4. **Save marks from previous school.**

What happens: the marks are written into the learner's normal SBA record
(`sba_results`, one record per subject, the same record SBA Entry uses), and
form totals, SBA %, weighted score and level are worked out again. The record
also gets a `transferIn` note: which school, the date, who recorded it and
**exactly which task marks were carried**.

Rules:
- Marks this school already entered are **never replaced**; carried marks only
  fill empty tasks.
- Saving again **corrects** the carried marks (the earlier carried marks are
  taken out first).
- A mark above the task's full mark, or a form above the learner's form, is
  refused and nothing is saved.

In **SBA Entry** the subject teacher sees the carried marks already filled in,
and under the learner's name: *Transferred in from …*. When the teacher saves
the sheet, the transfer note stays.

## Transfer out — "Transfer record (print)" tab

Shows every subject with Form 1–3 totals, SBA %, and level. Type the school the
learner is going to (optional) and **Download SBA record (PDF)**:

- *SBA by subject*: form totals, SBA %, weighted score, level.
- *Task marks*: every task mark in order, so the next school can continue.
- † marks marks this school itself received from an earlier school.
- Signature lines (form teacher, head teacher, date) and a stamp box.

Print it **before archiving** the learner (the archive warning reminds you).
Archiving does not delete the SBA records, so the record can still be
printed later from the data, but the learner is no longer in the class list.

## Files

| File | What it does |
|---|---|
| `client/types/sba.ts` | `SbaTransferIn` type; optional `transferIn` on `SbaResult` |
| `client/services/sbaTransfer.ts` | Pure rules: reading typed cells, which forms are allowed, checking marks, merging (own marks win), rows for the printout |
| `client/services/sbaService.ts` | `getSbaResultsForStudent`, `getSbaSubjectsForClass`, `getClassInfo`, `saveTransferInSba` |
| `client/services/pdf/sbaPDF.ts` | `generateSbaTransferRecord` — the A4 record, same style as the other SBA sheets |
| `client/components/sba/LearnerSbaDialog.tsx` | The two-tab window |
| `client/components/LearnersListView.tsx` | `onSba` prop → SBA button; archive warning |
| `client/pages/admin/ClassManagement.tsx` | Opens the window from the admin learners list |
| `client/pages/teacher/MyClass.tsx` | SBA button for the form teacher; archive warning |
| `client/components/admissions/AdmissionsWorkspace.tsx` | "Record SBA from previous school" after a transfer-in admission |
| `client/pages/teacher/SbaEntry.tsx` | "Transferred in from …" under the learner's name |
| `client/services/sbaTransfer.spec.ts` | Tests (11) |

No Firestore rules change: admins and teachers can already write `sba_results`.

## Note on Mathematics

The subject list matches SBA Entry exactly (so the carried marks land on the
same record). In the current subject list, "Mathematics" is matched to the
**Mathematics II** SBA set-up, as it already is in SBA Entry.

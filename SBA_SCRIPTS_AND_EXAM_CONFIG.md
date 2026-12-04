# SBA sample scripts and one exam configuration per term

## 1. Sample learner scripts in SBA

In **SBA entry**, under the marks table, a teacher keeps the marked script of
the learner with the **highest**, an **average** and the **lowest** mark of
the task being entered (Form, Task). The scripts are scanned with the phone
camera (or chosen from photos) exactly as for assessments in the eFile, and
are saved to **eFile → 11 (v) Scripts Samples**, where they are listed with the
assessments' scripts and printed in the eFile PDF.

- The panel suggests the three learners from the marks entered (absent `X` and
  not-conducted `NC` are left out). The teacher may type any learner.
- A task's scripts are filed under one name, `SBA <subject> <class> · Form N Task N (year)`,
  so each task has its own three slots. Scanning again in a slot replaces it.
- The panel only appears when the AI server is set up **and** the teacher has
  access to the AI tools (the eFile lives there). Otherwise SBA entry is exactly as before.
- No server change: SBA scripts are scripts without an AI assessment id, like
  the teacher's own question papers.

| File | What |
|---|---|
| `client/services/sbaScripts.ts` | Task name, suggested learners, SBA tasks listed in the eFile (`sbaScripts.spec.ts`) |
| `client/components/sba/SbaScriptSamples.tsx` | The panel (`SbaScriptSamples.spec.tsx`) |
| `client/pages/teacher/SbaEntry.tsx` | Shows the panel under the table |
| `client/pages/teacher/ai/EFile.tsx` | Lists SBA tasks that have scripts in 11 (v) |

## 2. One exam configuration per term

A term and year has **one** exam configuration. Saving a term that already has
one **edits it** (same record, nothing added); the admin page shows one card per
term, and the header button reads *Edit Term N Configuration* when the term has one.

- `examConfigService.createConfig` updates the term's configuration when it exists.
  The one it uses is the same one every results screen uses: the newest that is not
  switched off (`pickTermConfig`).
- *Copy from Previous* replaces the target term's configuration (it asks first) and
  copies only the source term's one configuration. Deadlines and "not written by"
  are still never copied.
- While editing, the term and year cannot be changed.
- **Older saved versions** (from before this change) are not deleted and are not
  used. The term card says how many there are, with **Remove older versions**, which only
  switches them off (`isActive: false`). The configuration in use is never touched.
- Results, deadlines and the dashboard read the configuration as before, so no marks
  or windows change when this is deployed.

| File | What |
|---|---|
| `client/services/examConfigService.ts` | `createConfig`, `copyConfigs`, `retireOlderVersions` (`examConfigService.spec.ts`) |
| `client/hooks/useExamConfig.ts` | `retireOlderVersions` |
| `client/pages/admin/ExamManagement.tsx` | One card per term (`ExamManagement.spec.tsx`) |

No Firestore rules or indexes change.

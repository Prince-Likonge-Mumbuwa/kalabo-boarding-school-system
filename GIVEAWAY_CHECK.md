# Answers-given-away check (round 8)

## Why
A question paper sometimes showed the answer it asked for, because the AI drew the finished answer into the question's own figure:
- "Locate the image by drawing on Figure 1.1", over a lens diagram that already showed the image and rays.
- "Complete the truth table", with every column already filled in.
- "State the value of ΔH", with −92 kJ/mol printed on the energy profile.
- "Find angle ABC", with 64° written in that angle.
- A part labelled "aorta" in words, when the question asks which vessel carries blood to the body and the key's answer is "the aorta".

## What it does
`ai-server/src/services/figures/giveaways.ts` reads each figure in the question paper with its question, plus the marking key's text for that question:

| Case | Fix in the question paper |
|---|---|
| Ray diagrams | Image and rays hidden (`showImage` / `showRays` off) when the learner must locate the image or draw the rays. |
| Logic gates | The truth-table columns to be completed are left blank. |
| Energy profiles | A printed ΔH or activation energy that the question asks for becomes a letter. |
| Angles (geometry, circle) | A value written in an angle the question asks for becomes x (then y, z…); given angles keep their values. |
| Word labels (scenes, food webs) | A word that is the key's answer for that question becomes a letter. Words that aren't the answer stay. |

The marking key is never changed: it keeps the complete figure. The check runs in `processFigures` straight after the unused-letter pruning. When it changes something, the teacher sees a status line: "N diagram(s) showed the answer the question asks for; that part is now hidden or lettered (the marking key keeps the full figure)."

## Files
| File | Change |
|---|---|
| `ai-server/src/services/figures/giveaways.ts` (new) | `hideGiveaways`. |
| `ai-server/src/services/figures/giveaways.spec.ts` (new) | 6 tests: one for each case, the key left complete, and nothing changed when nothing is given away. |
| `ai-server/src/services/figures/process.ts` | Runs it, and reports `giveaways` in the figure report. |
| `ai-server/src/routes/teacher.ts` | The status line. |

## Checks
All 25 test files (224 tests) pass. Server TypeScript is clean.

## To push
Run `push-giveaway-check.bat`, or `push-all-changes.bat` (which now includes this round). Then restart the AI server.

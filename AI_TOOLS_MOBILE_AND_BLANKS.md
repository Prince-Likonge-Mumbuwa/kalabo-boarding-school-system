# AI Tools: blank learning activities, the white-screen jump, and phone layout

1 December 2026. Found by generating a real Form 3E Mathematics scheme on
kalaboboarding.com and by testing every AI page at 320, 360, 390, 768 and
1280 px wide in Chrome.

## 1. Why Learning Activities were blank (weeks 9–12)

**Cause: the approved Mathematics syllabus map, not the AI.** The map for
`Final-O-LEVEL-MATH-1-4-final.pdf` was read on 17 November, before the syllabus
reader was rewritten (25 November). For **all Form 3 topics (3.1–3.10)** it
holds no specific competences, no learning activities and no expected
standards, and its sub-topic names are garbled ("Symmetry of 3.3.1.1Apply the
concept of 2 Dimensional Shapes"). Its 24 warnings say so. The scheme prompt
tells the AI to copy Learning Activities exactly from the syllabus; for Form 3
it had nothing to copy, so it made some up in places and left others blank. In
a test scheme it also mixed up the order (3.2 and 3.3 three times, 3.1, 3.4 and
3.5 never).

Today's reader reads the same PDF correctly (every Form 3 competence, with its
activities and standard).

**What you do (this is the real fix):** SuperAdmin → Library → Syllabi →
*Final-O-LEVEL-MATH-1-4-final.pdf* → **Read again** → check → **Approve**. Do the
same for any other syllabus approved before 25 November that shows warnings.

**What the code now does so it can never happen silently again:**

| File | Change |
|---|---|
| `ai-server/src/services/generation/syllabusContext.ts` | A sub-topic with nothing in the map, or a competence without activities, is named in the prompt with an instruction to write those cells from the curriculum documents, never blank. `mapGaps()` finds them. |
| `ai-server/src/services/generation/prompts.ts` | Scheme of work: every teaching week fills every column except Remarks; only test and exam weeks may use "________". |
| `ai-server/src/services/generation/GenerationService.ts` | The teacher sees a notice: "The approved Mathematics syllabus map for Form 3 is incomplete … ask the administrator to click Read again". |
| `ai-server/src/services/generation/carryOver.spec.ts` | 2 more tests. |

## 2. Ticking a topic jumped to a white screen

**Cause:** each topic's tick box is a hidden 1×1 px checkbox (`sr-only`,
absolutely positioned). Nothing around it was positioned, so the browser placed
it against the whole page instead of the panel that scrolls, about 1,300 px down,
below the app's frame. That made the page itself scrollable (1,954 px tall on a
726 px screen). Tapping a topic focuses the hidden box, and the browser scrolled
the *page* to it, leaving white space. Reproduced on the live site.

**Fix:**

- `client/components/DashboardLayout.tsx`: the app frame is `relative overflow-hidden`
  and `<main>` is `relative`, so nothing inside a page can sit outside the
  scrolling panel any more. This covers every page of the app.
- `CurriculumFields.tsx` and `LessonImport.tsx`: each tick row is positioned too, and
  the visible box shows a focus ring for keyboard users.

## 3. Phone layout

| Problem (measured) | Fix |
|---|---|
| After Generate, on a 320 px phone the toolbar, tabs and document were **648 px wide** and cut off: the page's grid had no column rule on phones, so its column grew to the one-line summary of a long topic list | `AiFeature.tsx`: `grid-cols-[minmax(0,1fr)]` and `min-w-0` on the summary and form. The same rule on the eFile and AI Tools home grids. |
| The page could scroll as a whole (header sliding away) | Fixed by the containment in 2. |
| Progress steps overlapped while writing ("Writ…") | `GenerationStage.tsx`: tighter chips and connectors on phones; "Skip to the end" wraps to its own line. |
| Test sections: question type squeezed to "Multiple c…" | `CurriculumFields.tsx`: "Section A" and delete on one line, the type on its own full-width line (120 → 232 px at 320). |
| Number steppers wider than their column with phone-size buttons | They now fill and shrink with their column. |
| "Carried over · Form 2" tag split over two lines | Kept on one line. |
| Ticking the first carried-over topic nudged the list 8 px | One fixed-height carry-over button in every state. |

**Checked after the changes**, at 320, 360, 390, 768 and 1280 px: nothing wider
than the screen, the page never scrolls as a whole, and ticking a topic (or a
carried-over topic) does not move anything, on the scheme, test and eFile pages.

## Before pushing

Restart the AI server (`ai-server\restart-ai-server.bat`) so the prompt changes load.

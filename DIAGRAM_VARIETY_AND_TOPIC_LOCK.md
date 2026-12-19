# Diagram variety and topic lock (Dec 2026)

Two problems with AI assessments:

1. **The textbook diagrams repeated and looked pre-drawn.** Every "waterfall" question showed the same
   waterfall, every distillation question the same set-up, with only the letters moved.
2. **Tests drifted outside the selected topics.** A teacher picked Spreadsheets and got questions on
   networks, for example.

## Why the diagrams repeated

The AI never draws. It writes a small description, for example
`{"type":"scene","scene":"waterfall","labels":{"plunge-pool":"X"}}`, and the app draws it.
Each of the 180 "scenes" (listed in `sceneCatalog.ts`) is one fixed drawing in
`client/components/ai/figures/render/scenes/*.ts`. This keeps diagrams accurate, but the same name
always gave the same picture.

## What changed: diagram variety

A scene description can now carry two new things:

| Key | Who writes it | What it does |
|---|---|---|
| `values` | the AI | Writes the question's own numbers or conditions in a small box beside a part, e.g. `{"plunge-pool":"12 m deep"}`, `{"thermometer":"78 °C"}`. So the diagram matches what the question says. |
| `view` | the AI server | `{"flip":true,"seed":4821}`. `flip` draws a mirror image (only for diagrams where left and right mean nothing). `seed` changes where the letters go and reshapes natural features (e.g. drainage patterns). |

- The **server** picks a new random `view` for every scene in every new test (`assignSceneViews` in
  `ai-server/src/services/figures/process.ts`). A diagram that appears in the question and again in the
  marking key gets the **same** view, so the two match.
- The view is saved in the document, so a saved test always looks the same when reopened.
  **Older documents have no view and draw exactly as before.**
- **Never mirrored:** body organs (heart, reproductive systems), maps and plans (north), the Earth and Sun
  (direction of spin), anything read left to right (stages, cycles, profiles), a laid table (fork left,
  knife right), screw threads, orthographic projection and symbols. The allowed list is `MIRROR_SAFE` in
  `client/components/ai/figures/render/scene.ts`. To allow another diagram, add its name there.

### Files (diagrams)

| File | Change |
|---|---|
| `client/components/ai/figures/render/scene.ts` | `MIRROR_SAFE` list, `mirror()` (flips the drawing, flips every word back so it reads normally, swaps label sides), passes `seed` and `values` on |
| `client/components/ai/figures/render/scenes/kit.ts` | `SceneInput.seed`; `withLabels` turns the letter positions by the seed and draws the boxed value tags |
| `client/components/ai/figures/render/scenes/water.ts` | drainage patterns grow from the seed |
| `client/components/ai/figures/spec.ts` | `values` and `view` on `SceneSpec` |
| `ai-server/src/services/figures/spec.ts` | the same two keys in the server's checked format (without them the server would strip them) |
| `ai-server/src/services/figures/check.ts` | a value on a part that does not exist is reported, like a wrong label |
| `ai-server/src/services/figures/process.ts` | `assignSceneViews` |
| `ai-server/src/services/generation/figures.ts` | tells the AI about `values`, and to vary scenes and lettered parts across the paper |

## What changed: topic lock

Why it drifted: the subject guides, ECZ style notes and figure examples in the prompt mention many
topics (genetics, climate graphs, circle theorems…) as examples of how ECZ asks. The curriculum excerpts
found for the chosen topics also often include neighbouring topics.

Two layers:

1. **Prompt** (`ai-server/src/services/generation/prompts.ts`, `topicLock`): a TOPIC LOCK block is now
   the **last** thing in every test prompt (normal papers and CBC tasks). It names the selected topics and
   says the examples above are only about style.
2. **Server check** (`ai-server/src/services/generation/topicCheck.ts`). It runs after the marks check
   and before the marking-key check (`routes/teacher.ts`):
   - `readQuestions` splits the paper into its numbered questions.
   - `findOffTopic` asks the **light model** (job `topicCheck`: no thinking, 800 tokens) which questions
     need knowledge from outside the selected topics and sub-topics.
   - `checkTopics` asks the writer (job `topicRepair`) for a new question for **only those**, with the same
     number, the same marks and the same kind (multiple choice stays multiple choice). It updates the
     Specification Grid row. The key check that follows answers the new question.
   - **Safety:** a replacement with different marks or of another kind is not used. If the checker flags
     most of the paper, nothing is changed. If the AI is unreachable, the paper passes through untouched.
     In every case the teacher sees a notice listing any question still in doubt.

The teacher sees status lines while generating: "Checking that every question is on the selected
topics…", then "Replaced 2 questions that went outside the selected topics: Question 5 (networks)…".

### Settings (ai-server `.env`, optional)

- `TOPIC_CHECK=off` turns the server check off (the prompt lock stays).
- `AI_EFFORT` / `AI_MAX_TOKENS` accept `topicCheck=` and `topicRepair=` like the other jobs.
- If `KEY_CHECK=off`, the marking-key entry of a replaced question is not rewritten. Check it by hand.

### Cost

On a clean paper: one short light-model call. On a drifting paper: one more call that writes only the
replaced questions, never the whole paper.

## Tests

- `ai-server/src/services/generation/topicCheck.spec.ts`: reading questions, replacing, the safety rules
- `ai-server/src/services/figures/sceneViews.spec.ts`: views per test, shared with the key, never changed once saved
- `client/components/ai/figures/render/sceneVariety.spec.ts`: classic drawing without a view, mirroring,
  the heart never mirrored, value tags

## After pushing

1. The site (Hostinger) rebuilds from GitHub as usual.
2. **Restart the AI server** (`ai-server/restart-ai-server.bat`, or `deploy/update.sh` on a VPS) so it
   loads the new checks.
3. Generate a test twice on the same topic: the diagrams should look different, and the status lines
   should show the topic check.

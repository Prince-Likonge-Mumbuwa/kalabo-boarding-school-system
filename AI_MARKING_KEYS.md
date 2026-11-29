# Marking keys and the writing animation (21 November 2026)

## Why JSON appeared in marking keys
Sometimes the large Nemotron model "thought out loud" inside the document. It wrote a first draft, then notes to itself ("Wait: angle ADC = 55° … Let's recalc … We'll change the JSON …"), then the whole paper again. The teacher saw two copies, the notes, and the figure JSON quoted inside them.
- **AI server**: `ai-server/src/services/generation/cleanup.ts` (`cleanDocument`). Before a document is saved, it keeps the last complete copy and drops the lines where the model talks to itself. This runs for every tool, in `routes/teacher.ts`.
- **School app**: `client/components/ai/cleanStream.ts`. This is the same code (keep the two in step). It is used:
  - in the live view while a document arrives, so teachers never see a first draft or notes;
  - when older documents are shown;
  - in the eFile PDF (`services/pdf/efileParts.ts`).
- **Prompt** (`prompts.ts`, rule 12): plan silently and write the document once, with no notes and no second version.

## Worked marking keys (Mathematics, Physics)
- **Layout** (`WORKED_KEY_FORMAT` in `eczStyle.ts`). For each part, **(a)** on its own line, then one equation per line with its mark (M1 / A1 / B1). A short reason in brackets is allowed for geometry steps. Each part ends with **Answer:** and its total marks. No paragraphs of explanation. Physics has its own style (`PHYSICS`): formula in symbols, then substitution, then the answer with units.
- **On screen** (`Markdown.tsx`, `WorkingBlock`):
  - such a paragraph shows as a column of full-size equations;
  - the marks are badges on the right;
  - the answer sits in a green box.
  - It is a table, so Print and Word keep the layout. The styles are `.doc-work*` and `.doc-mark` in `DocumentPaper.tsx`.
- **Chief-examiner check** (`keyCheck.ts`). After a Mathematics or Physics test is written, a second AI call solves every question again from the question paper alone. It corrects wrong answers, writes the key in the layout above, and adds a complete figure to every construction, locus, graph, region, transformation or Venn diagram the learner must draw. The server then draws and measures those figures as before (`figures/process.ts`). If the check fails, the first key is kept.
  - It costs one extra AI call per Mathematics or Physics test. Set `KEY_CHECK=off` in `ai-server/.env` to skip it.
- **Diagrams set to "None"**: Mathematics and Physics questions then have no figures, but the marking key still draws the answers (`figureGuide`, `figures.ts`).

## The writing animation (`client/components/ai/GenerationStage.tsx`)
- **Reading**: pages with a scanning light, and what is being looked up (syllabus, competences, teaching module, ECZ style).
- **Planning**: the document's sections are pencilled in one by one, with what the AI is planning.
- **Writing**:
  - the text flows on at an even pace (`useSmoothText`) and never stops in the middle of a piece of maths;
  - each new paragraph, table or figure fades and rises into place;
  - a glowing pen marks where the writing is;
  - the page follows the writing until the teacher scrolls up.
- **Steps along the top**: Reading → Planning → Writing → Checking → Saved. While writing, they also show the section being written and how far the document has got.
- Movement is turned off for people who ask their device for reduced motion.

## Drawing the answers in the key (`ai-server/src/services/generation/answerFigures.ts`)
The model often forgot to draw the answer, for example a "shade (F ∪ N) ∩ B′" question with no shaded Venn diagram in the key. The server now draws these answers itself, after the chief-examiner check, for every Mathematics or Physics test (`routes/teacher.ts`, inside `/generate`):
- **Venn shading**: the set expression is read from the question (∪, ∩, ′, and the words union, intersection, complement) and the key gets the Venn diagram with that region shaded, placed just under the answer line.
- **Venn surveys** ("30 learners take Maths, 20 take Science…"): the region counts are solved and written into each region of the diagram, with the number outside all sets.
- **Constructions and loci**: the triangle (sides and angles), each locus asked for in (i), (ii)…, and the region to shade ("less than 4 cm from P", "nearer to XY than to YZ"…), at the question's scale.
- **Graphs** ("draw / plot the graph of y = … for −2 ≤ x ≤ 4"): the curve is drawn from the equation with its table points, and any other line asked for "on the same axes" too, so the solutions show where they cross. If the paper gave a graph with the curve or table hidden, the key gets the same graph complete.
- **Sketches** ("sketch y = x³ − 4x", "sketch y = (x − 1)(x + 2)(x − 3)"): with no range given, the curve is drawn around where it crosses the axes and turns, and those points are labelled with their coordinates, as the learner must show them.
- **Inequalities and linear programming**: every boundary line drawn and labelled, the unwanted side shaded (ECZ style), R left clear with its corners lettered. The inequalities come from the question or, for a word problem, from the key's answer to "write down the inequalities". When the question gives a profit or cost ("Maximise P = 3x + 2y", "K40 on a chair…"), the checker writes the value at every corner, the best one, and the best whole-number choice when the best corner is not whole.
- **Anything it cannot read**: one extra AI call draws only those answers (`drawMissingFigures`).
- **Transformations** (`answerReaders.ts`, `transformationFrom`): the shape from its coordinates ("A(1, 1), B(4, 1), C(1, 3)") and every image the question asks for: reflection in a line, rotation (clockwise or anticlockwise, about any centre), enlargement (any centre and scale factor, also negative), translation by a column vector, stretch, shear and matrix transformations. Each image keeps the question's name (A₁B₁C₁…), and the checker writes the image's coordinates in the key. If the question already shows a grid with the images hidden, the key shows the same grid with them drawn.
- **Statistics** (`statsFrom`), from the question's frequency table (read across or down):
  - histogram (equal classes as bars; unequal classes drawn as wide as the class and as tall as the frequency density);
  - bar chart and line graph;
  - frequency polygon at the mid-points;
  - cumulative frequency curve at the upper class boundaries (19.5, 29.5…), with the median and quartiles marked;
  - pie chart with each sector's angle.
- **Probability tree diagrams** (`treeFrom`): a bag of coloured items drawn with or without replacement (two or three draws), or two events with given probabilities ("passes Maths is 0.7 … Science is 0.6"). Every branch has its probability, and every outcome its product.
- **Arrow (mapping) diagrams** (`arrowFrom`): a function on a domain (f: x → 2x + 1, {1, 2, 3, 4}) or a relation between two sets ("is a factor of", "is less than", "is the square of"…).
- **Bearings and scale drawing** (`bearingsFrom`): each leg of the journey with its north line and bearing arc. The checker writes the distance and the bearings between the start and the end.
- **Travel graphs** (`travelFrom`): velocity–time from the story ("accelerates uniformly to 20 m/s in 10 s, … at this speed for 30 s, … to rest in 15 s"), with the distance (the area under the graph) in the title; distance–time from a story ("travels 30 km in 2 hours, rests 30 minutes, returns at 20 km/h") or from a table.
- **Solving graphically** (`linesFrom`): both lines (2x + y = 7, x − y = 2) and where they meet.
- **Trigonometric, exponential and log graphs**: y = 2 sin x for 0° ≤ x ≤ 360° (in degrees), y = 2ˣ, y = log x.
- **Plotting points** (`pointsFrom`): the points on a grid, joined when the question says so.
All of these figures go through the usual checks and drawing (`figures/process.ts`), so they are measured and correct before the teacher sees them. Because they come from the question's own numbers, the AI figure repair never rewrites them (the `keep` list).

## HTML spaces ("&nbsp;") in papers and keys
The AI sometimes laid out sub-parts and conditions with HTML spaces ("&nbsp;&nbsp;&nbsp;&nbsp;(i) …", "&nbsp;• T is at most 6 cm from Y"), which showed as raw text.
- `plainSpacing` in `ai-server/src/services/generation/cleanup.ts` (run before every document is saved) and in `client/components/ai/cleanStream.ts` (for documents already saved, on screen and in the PDF): a run of such spaces in the middle of a line becomes a new line (in a table cell, `<br>`); at the start of a line it is dropped; a single one becomes a plain space.
- `client/components/ai/Markdown.tsx` and `client/services/pdf/efilePDF.ts` (`joinLines`): a "•" condition, and any line after a line break, stay on their own line.
- Prompt rule 13 (`prompts.ts`): no HTML, each part and sub-part on its own line.

## Questions headed "### 16. Constructions and loci"
The AI writes question headings as "### Question 16" or "### 16. Title". The answer figures (`answerFigures.ts`) now read both. One question can also get more than one answer figure, for example a distance–time graph in (a) and a tree diagram in (b), in the order of its parts. The shaded region of a construction reads all the conditions listed before "shade", one per line. The distance–time graph's title gives the average speed.

## Separate marking keys, keys for every subject, mobile layout and the drawing pencil (27 November 2026)

### The marking key is its own document
A test is now two documents: the **question paper** (for learners) and the **marking key** (for the teacher, with the specification grid). A CBC task's rubric is treated the same way.
- **Where they are split**: `client/components/ai/paperParts.ts` (`splitPaper`). It splits at "## Marking Key" or "## Rubric", the same rule as the eFile's printed file (`services/pdf/efileParts.ts`).
- **The switch**: `client/components/ai/PaperTabs.tsx`. It sits on the AI Tools page (`pages/teacher/ai/AiFeature.tsx`) and on the eFile document page (`pages/teacher/ai/EFileDocument.tsx`).
- **Downloads**: Print / PDF, Word, Copy and the eFile's PDF button always act on the document on screen. Each part is its own file: "Form 4 … .doc" and "Marking key Form 4 … .doc". The key's letterhead says **Marking Key** (`DocHeader.kind` in `DocumentPaper.tsx`). The eFile PDF of one part comes from `downloadAssessmentPdf` in `services/pdf/efileExport.ts`.
- **While writing**: the page switches to the key as soon as the key starts, unless the teacher has picked a tab. A blue dot marks the part being written.

### An accurate key for every question, in every subject (`ai-server/src/services/generation/keyCheck.ts`)
- **The chief-examiner check now runs for every test, not only Mathematics and Physics.** A second AI call solves every question again from the question paper alone and rewrites the key.
  - Mathematics and Physics keep the worked layout (`WORKED_KEY_FORMAT`).
  - Every other subject uses `GENERAL_KEY_FORMAT` (`eczStyle.ts`). That means:
    - the multiple-choice answers in a table (Question | Answer | Why);
    - then "### Question n" for every question, with marking points and their marks;
    - "any two" lists with extra acceptable points;
    - Accept / Reject notes;
    - worked steps for any calculation (moles, percentages, rates).
- **Completeness check**:
  - `paperQuestions` reads every question number in the paper, ignoring the instructions list.
  - `keyQuestions` reads every number the key answers (headings, table rows, numbered lines).
  - Any question left out is written by one more short AI call (`fillMissing`) and put in its place.
- **Cost**: one extra AI call per test, plus one more only when a question was left out. `KEY_CHECK=off` in `ai-server/.env` still turns the check off.

### Following the writing (`client/components/ai/followWriting.ts`)
- **What was wrong**: the old code scrolled the browser window, but the app scrolls its `<main>` panel (`DashboardLayout.tsx`). So on the real page the writing ran off the bottom of the screen.
- **Now**:
  - the hook finds the panel that really scrolls;
  - every frame it keeps the pen about 70% of the way down the screen.
- **Scrolling up** (finger, mouse wheel, keys or scroll bar) stops it, and a **Jump to writing** button appears. Scrolling back down to the writing, or pressing the button, starts it again.

### The drawing pencil (`client/components/ai/figures/drawAnimation.ts`)
- **What happens**: a figure that arrives while a document is being written is drawn in front of the teacher.
  - The finished figure is hidden first.
  - A yellow pencil then traces every line along its length, follows the exact point, and writes the labels.
  - Fills fade in once their outline is done.
- **Timing**: at least 2.5 s for a small sketch, at most 10 s for a crowded figure.
- **The writing waits** while the pencil draws (`holdWriting` / `isDrawing`, used by `useRevealText` in `GenerationStage.tsx`).
- **Each figure is drawn once**: a figure already drawn is not drawn again when the finished document replaces the streamed one, or when you switch tabs.
- **Print and Word**: the pencil is screen-only, and every part of the figure gets its exact style back when the drawing ends, so print and Word see the finished figure.
- **Reduced motion**: nothing moves for people who ask their device for reduced motion.

### Phones and small screens
- **App frame** (`DashboardLayout.tsx`, every page):
  - the height is the phone's real visible height (`100dvh`), so the browser's address bar no longer hides the bottom of pages;
  - a compact top bar with a labelled menu button;
  - the content clears the iPhone home bar;
  - pulling at the top or bottom no longer drags the whole app.
- **Text boxes** use 16 px text on phones (`components/ai/ui.tsx`). iPhones zoom into any box with smaller text when it is tapped.
- **Generator page**:
  - the toolbar (progress, paper/key tabs, Print / Word / Copy / New) stays pinned at the top while reading;
  - it wraps as whole groups, so the buttons are never squashed;
  - the progress steps show the current step's name and icons for the rest.
- **Documents on phones** (`DocumentPaper.tsx`):
  - figures use the full width;
  - headings and tables are a little smaller;
  - multiple-choice options A–D each keep their own line (`Markdown.tsx`, and the same rule in `services/pdf/efilePDF.ts`).
- **Dialogs** (diagram library, scanning, lesson evaluation, eFile viewers) fit the visible screen with a margin. Cards and the section builder are tighter on 320 px phones.

### Watching a document being written (November 2026)
- **The form folds away** when you press Generate (`AiFeature.tsx`). A one-line summary (class, subject, kind, topic, marks) stays at the top with **Change details** to open the form again.
- **The writing is presented, not dumped** (`useRevealText` in `GenerationStage.tsx`). The AI often sends the whole paper faster than anyone can read; the page now shows it at a reading pace (70–240 characters a second, faster when far behind) and keeps going after the AI has finished until everything has been shown.
- **Every figure is drawn in front of you.** The writing stops while the pencil draws, and the screen keeps the whole figure in view (`followWriting.ts`).
- **The marking key comes last.** Only when the question paper, with all its figures, has been shown does a banner say "Question paper finished. Now the marking key…", and the marking key tab opens.
- **Skip to the end** shows the finished document at once, without drawing.

### Figures written as bare JSON
Sometimes the AI writes a figure's JSON without its ```figure fence, and the paper printed the raw JSON instead of the graph (the Form 2 Mathematics paper of 27 Nov 2026 had two such graphs). Now a line starting with `{` that reads as a known figure is fenced automatically:
- on the server before saving (`fenceBareFigures` in `ai-server/src/services/figures/process.ts`), so the figure is checked like any other;
- on screen and in the PDF for documents saved before the fix (`fenceBareFigures` in `client/components/ai/figures/spec.ts`, used by `Markdown.tsx` and `services/pdf/efilePDF.ts`).
The prompt also tells the AI to always use the fence (`prompts.ts`).

### Marks that add up (`ai-server/src/services/generation/marksCheck.ts`)
Before the key check, every non-CBC test is audited:
- each question's marks, from the [n] after its parts, are added up per section and for the whole paper;
- they are compared with the section headings ("Section A (15 marks)") and the total the teacher asked for.
If anything is off, one extra AI call rebalances the marks (and the key with them), and the audit runs again. Anything still wrong is shown to the teacher as a notice. The extra call is made only when the marks do not add up. The prompt also asks the AI to add the marks up before writing the key.

### eFile navigation (`client/components/ai/efileNav.ts`)
- **Back returns to where you were.** A document opened from the eFile goes back to the same section, with the same search and filters, scrolled to the card you opened (it lights up briefly). Opened from AI Tools, it goes back to AI Tools. Opened from a link or bookmark, it goes to its own eFile section (never the start of the file).
- **The phone's Back button** steps back through the sections you visited, because changing section now adds a history entry.
- **Search and filters** are in the address (`?q=&class=&subject=`), so they survive opening a document.
- **Marking Keys** open a test straight on its marking key (`?part=key`).
- After **Delete**, you return to the page you came from.


### Drawings in the marking key (November 2026)
A question that asks the learner to draw must show the finished drawing in the key. The Grade 11B Mathematics paper of 27 Nov 2026 had none: its Venn diagram (Q1), construction and loci (Q12) and cubic graph (Q13) were answered only with "Venn diagram with…", "Loci constructed" and "Graph drawn".
- **Why**: the paper was written as a numbered list ("1. In a class of 50 learners…") instead of "### Question 1" headings. The server's answer-drawing step (`ai-server/src/services/generation/answerFigures.ts`) only recognised headings, so it found no questions and drew nothing. It now reads numbered-list papers too (`questionsOf`).
- **Venn surveys without set letters** ("30 study Mathematics, 25 study Science and 15 study both") are now read: the sets are lettered M and S, and every region's number is worked out (`vennTotalsFrom`).
- **Every subject, last check**: see "The key answers what the question asks" below.
- **The prompts** (`eczStyle.ts`, `keyCheck.ts`) now ask for the finished drawing in every subject, never only "diagram drawn".

### Tables of values (`ai-server/src/services/generation/valueTables.ts`)
"Complete the table" for y = … (Mathematics and Physics):
- **In the paper**: every value is worked out from the equation. A wrong value is blanked for the learner to find; if the AI filled in every cell, three are blanked so there is something to complete.
- **In the key**: the whole completed table is written out.

### The key answers what the question asks (`ai-server/src/services/generation/keyTasks.ts`)
Every test, every subject. After the key check and the server's own drawings and tables, each question is read for its command words, and its key entry must hold the matching kind of answer:

| The question asks the learner to… | The key must show |
|---|---|
| draw, construct, illustrate, sketch, plot, shade | the finished drawing (a figure) |
| complete the table | the completed table, every value |
| measure | the value with its unit and tolerance (± 0.2 cm, ± 2°) |
| name the parts labelled A, B, C | each letter with its name |

- Missing drawings are drawn first by one short AI call that only draws (`drawMissingFigures`).
- Any other gap: one short AI call rewrites only those key entries, keeping every drawing and correct step (`completeKeyEntries`).
- Anything still missing: the teacher gets a notice naming the question and what to add.
- No extra call is made when the key already answers every task.

### Measured answers follow the construction (`alignMeasurements` in `ai-server/src/services/figures/process.ts`)
The checker measures every construction in the key. Where the key's text gives another length or angle (the Grade 11B paper said XZ = 9.2 cm; the triangle gives 8.9 cm), the text is corrected to the measurement.

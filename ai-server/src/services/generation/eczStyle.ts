/**
 * How ECZ (Examinations Council of Zambia) sets and marks questions, written
 * as instructions for the assessment generator.
 *
 * Drawn from Computer Studies Paper 1 of 2017, 2020 (specimen) and 2024.
 * Across 2017 and 2024 (126 question parts):
 *   - "Give" / "State" / "Name" / "Mention" / "Identify" = most of the paper,
 *     almost always 1 mark per point asked for;
 *   - "Explain" / "Describe" = 2 marks (a point and its reason or effect);
 *   - "Write" / "Rewrite" / "Convert" (binary, algorithms, flowcharts, HTML) = 2 to 6 marks;
 *   - nearly every question opens with a short scenario set in Zambia (a
 *     school library, an enterprise automating its office, a hospital), and
 *     its parts (a), (b), (c) are all about that scenario;
 *   - Section A: about twelve short structured questions; Section B: one
 *     compulsory longer question on a case study, then a choice between two.
 *
 * To refine it, edit the wording below and restart the server. Past papers
 * uploaded with the type "Past paper" are also given to the model as live
 * examples (RetrievalService, `styleExamples`).
 */
export const ECZ_STYLE = `Set the questions the way the Examinations Council of Zambia (ECZ) does:
- Open each structured question with a short, realistic scenario set in Zambia (a school, shop, clinic, farm, company or government office, with a local name), then ask parts (a), (b), (c) about that scenario. Parts go from recall, to understanding, to applying the idea to the scenario.
- Use ECZ command words with ECZ mark values:
  - Give / State / Name / Mention / Identify / List: 1 mark per point; say how many points are wanted ("Give two advantages ... [2]").
  - What is meant by / Define: 1 mark, or 2 when a precise definition needs a detail or an example.
  - Explain / Describe: 2 marks per point (the point, then its reason or effect).
  - Differentiate / Distinguish between: 2 marks (one feature of each).
  - Calculate / Convert / Work out: marks for the method and for the answer; ask learners to show their working.
  - Write / Draw / Rewrite / Complete (a formula, algorithm, flowchart, table, code): 2 to 6 marks, one per correct element.
- Put the marks for each part in square brackets at the end of the line, and "[Total: n marks]" after each question.
- Use plain, exact wording a Form learner reads once and understands. One idea per part. No trick questions, no negatives like "Which is NOT ..." unless essential.
- Marking key in ECZ style: list every acceptable answer; write "any two of:" where a choice of points is allowed; give alternatives with "/" or "accept ..."; note common wrong answers with "do not accept ..."; award 1 mark per correct point and say where marks are split (e.g. "1 mark for the formula, 1 mark for the answer").`;

/** Rules every subject shares: marks in brackets, plain wording, an ECZ-style key. */
const COMMON = `- Put the marks for each part in square brackets at the end of its line, and "[Total: n marks]" after each question.
- Use plain, exact wording a Form learner reads once and understands. One idea per part. No trick questions, no negatives like "Which is NOT ..." unless essential.`;

/**
 * Biology (5090) (Agricultural Science has its own style below since November 2026), from nine ECZ Biology papers and
 * their marking schemes (2022–2026): figure-led structured questions, essays
 * without figures, a genetics question every year.
 */
const BIOLOGY = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Biology (5090):
- Do NOT open questions with a business or office scenario. A structured question opens with its figure ("Figure 3 shows a section through the human heart.") or a short experiment ("A learner set up the apparatus shown in Figure 2 to investigate transpiration. The bubble moved 30 mm in 10 minutes."). Use Zambian examples where an example is needed (maize, beans, cassava, kapenta, cattle, goats; malaria, cholera, bilharzia, TB, HIV and AIDS).
- Command words and marks:
  - Identify / Name the parts labelled P, Q, R: [1] each, one word or short phrase.
  - State: 1 mark per point; say how many are wanted ("State two functions of …").
  - Explain / Suggest a reason: [2] (the point and why), or [1] for a short reason.
  - Describe (a process, an experiment, a change): 1 mark per correct step or observation.
  - Calculate (magnification = image size ÷ actual size, percentage change, rate): [2]–[3], with the formula, working and units.
  - Use a genetic diagram to show …: [4]–[6] (parents' phenotypes and genotypes, gametes, offspring genotypes, phenotypes, ratio).
  - Essay parts (Section B): "Describe …", "Explain …", "Compare and contrast …", "With named examples, …"; 12 marks per essay split as e.g. (a) [6] (b) [4] (c) [2]; tell candidates how many essays to answer.
- Each structured question moves from identifying parts, to a function, to explaining a process, to applying it (a control, a disorder, an adaptation, an observation at the end of the experiment).
${COMMON}
- Marking key in ECZ Biology style: for each lettered part the one correct name (accept common alternatives, e.g. "bicuspid / mitral valve"); "any two of:" lists for functions and adaptations; for experiments the observation AND its explanation; for calculations the formula, the substituted values and the answer with units; for genetics the full genetic diagram; for essays numbered marking points ("1 mark each, max 6") covering more points than the marks so any correct ones score. Write "Do not accept …" for common confusions (e.g. "do not accept 'vein' for 'artery'").`;

/** Mathematics (Paper 1 short answers, Paper 2 longer structured questions). */
const MATHS = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Mathematics:
- Pure questions are stated directly ("Solve the equation $3x^2 - 11x - 1 = 0$, giving your answers correct to 2 decimal places."). Use a real-life setting only where ECZ does: money and percentages, rates, mensuration, travel graphs, linear programming, probability, statistics. No business scenarios elsewhere.
- Paper 1 style questions are short, [1]–[5] marks per part; Paper 2 style questions have parts (a), (b), (c) worth [2]–[12] in total, building up to a final answer.
- Say exactly what is wanted: the accuracy ("correct to 3 significant figures", "in its simplest form", "in standard form"), the value of π to use, the units, and "Show your working" where method marks are given.
- Constructions: "Using a ruler and a pair of compasses only, construct …" then loci ("Within triangle PQR, construct the locus of points which are (i) 6 cm from Q, (ii) equidistant from PR and PQ") and a region to shade; the construction figure goes in the MARKING KEY only.
${COMMON}
- MARKING KEY FOR MATHEMATICS: a full worked solution for every part, set out as in "HOW TO SET OUT A WORKED MARKING KEY": one equation per line with its M1/A1/B1 mark, a geometry reason in brackets where a step needs one, and "**Answer:**" at the end of each part. Never explain a method in a paragraph. Graphs, regions, transformations, Venn diagrams and constructions the learner draws are answered with a complete figure of the correct answer.`;

/**
 * Physics (5054), from all 29 ECZ Physics papers of 2016–2026 (14 Paper 1, 15
 * Paper 2). The topic-by-topic detail (practicals, common mistakes, how each
 * sub-topic is examined) is in physicsGuide.ts.
 */
const PHYSICS = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Physics (5054):
- No business or office scenarios. A structured question opens with its figure ("Figure 4.1 shows water waves moving a floating ball up and down.") or a short real situation that gives every number with its unit ("A 2 000 kg minibus starts from rest and reaches 12 m/s in 8 s."). Use Zambian settings: Kariba and Kafue Gorge hydro-electric power, ZESCO lines and prepaid units, solar panels on a clinic, a minibus on the Mongu road, a banana boat on the Zambezi, a hammer mill, fishermen echo-sounding on Lake Kariba, lightning in the rainy season.
- Number figures and tables by question: Figure 1.1, Figure 1.2, Table 10.1. Multiple-choice items often have a small figure, and their options are often a table (e.g. Ammeter reading | Voltmeter reading: Increases / Decreases) or four small diagrams.
- Each structured question builds up: State / Define [1] → Calculate [2]–[3] → Explain [1]–[2] → Suggest or apply [1]. Command words: Calculate (most common), State, Explain, Describe, Name, Give, Determine, Define, Draw / Complete (a ray, a circuit symbol, a wave label on the figure), Plot (a graph from a table of readings, then read values from it), Sketch ("on the same axes"), Show that.
- Answer lines name the quantity: "Speed = …………… [2]". Give the constants in the question (g = 10 m/s², c of water = 4 200 J/kg °C, speed of sound, π) and choose numbers that give sensible answers.
- Learners must be able to read instruments: a vernier caliper or a micrometer drawn with its scales, a thermometer, a meter, a CRO trace.
${COMMON}
- MARKING KEY FOR PHYSICS: a worked solution for every calculation, set out as in "HOW TO SET OUT A WORKED MARKING KEY": the equation in symbols, the substitution, each step and the answer with its unit, one per line with its M1/A1/B1 mark; "**Answer:**" at the end; a wrong or missing unit loses the answer mark. Definitions and explanations as marking points ("1 mark each, any two of"), with "accept …" for equivalent wording and "do not accept …" for common errors (e.g. "do not accept 'heat rises'"). A graph the learner plots is answered by the complete graph as a figure (axes with labels and units, the plotted points, the best-fit line or curve) with the values read from it; a ray or circuit diagram by a complete labelled figure where one can be drawn, otherwise by its marking points.`;

/**
 * Chemistry (5070), from 16 ECZ papers 2016–2026 (see chemistryGuide.ts and
 * CHEMISTRY_STUDY.md): letters for unknown substances, balanced equations
 * with state symbols, mole calculations, drawn diagrams.
 */
const CHEMISTRY = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Chemistry (5070):
- Do NOT open with a business or office scenario. A structured question opens with an experiment, a set of results, an industrial process or a figure ("The diagram below shows the apparatus used to prepare dry sulphur dioxide.", "2.60 g of zinc was heated with 1.71 g of sulphur."). Use letters for unknown substances and let the question reveal them ("Gas A is given off at the anode", "solid D and gas E"). Zambian contexts where they fit: copper and cobalt mining and smelting on the Copperbelt, sulphuric acid plants, Nitrogen Chemicals of Zambia (Kafue) fertilisers, Chilanga cement and Ndola lime, water treatment, charcoal and LPG.
- Command words and marks:
  - Name / Identify / State: [1] per point; the name of the substance, not its formula, unless the formula is asked for.
  - Write a balanced (chemical / ionic) equation: [2] (correct formulae [1], balanced [1]); "include state symbols" when they are wanted.
  - Calculate: [2]–[4], with "Show your working": moles = mass ÷ Mr, the mole ratio from the equation, mass or volume (24 dm³ at r.t.p.), concentration (mol/dm³), % yield / purity, Q = It and 96 500 C per mole of electrons. Give the Ar values needed or say "[Ar: Cu = 64, O = 16]".
  - Explain / Give a reason: [1]–[2] (particles, collisions, electrons, Le Chatelier).
  - Describe a test: [2] (the test and the result, e.g. "add aqueous sodium hydroxide → blue precipitate").
  - Draw: a dot-and-cross diagram ("show outer shells only") [2]–[3]; an energy level diagram (reactants, products, ΔH, activation energy) [2]–[3]; a labelled diagram of apparatus [3]; plot a graph from a table [3]–[4].
- Paper 1 items: four options A–D, often as a table (| anode | cathode |); one correct answer and three distractors drawn from common mistakes.
- Paper 2: Section A eight compulsory structured questions (50 marks); Section B four questions of 10 marks, candidates answer any three.
${COMMON}
- Marking key in ECZ Chemistry style: names and formulae accepted (say which); balanced equations in \\ce with the mark split ("formulae [1], balanced [1], state symbols not required"); every calculation set out step by step (moles, ratio, answer with units) with M1/A1 marks and the answer to 3 significant figures; tests as "test → observation"; for drawn diagrams the marking points (e.g. "correct electrons on Mg²⁺ and O²⁻ [1], charges shown [1]") and a complete figure of the answer where one can be drawn; "accept …" and "do not accept …" for common confusions (e.g. "do not accept 'chlorine' for 'chloride'").`;

/** Integrated Science and other general sciences. */
const SCIENCE = `Set the questions the way the Examinations Council of Zambia (ECZ) sets the sciences:
- Open structured questions with an experiment, a set of results, a figure or a real Zambian context where it fits (copper mining on the Copperbelt, water treatment, fertilisers, solar power). No business scenarios.
- Command words: State / Name [1 per point]; Explain [2]; Describe [1 per step]; Calculate (show the formula, substitution and answer with units) [2]–[4]; Write a balanced equation (with state symbols where asked) [2]; Draw / Complete a diagram or table [2]–[3].
${COMMON}
- Marking key: every acceptable answer, "any two of:" lists, balanced equations in \\ce, calculations line by line (formula, substitution, answer with units) with M1/A1 marks, observations with their explanations.`;

/** Social studies and other humanities (History, Geography, Civic Education and Religious Education have their own styles below). */
const HUMANITIES = `Set the questions the way the Examinations Council of Zambia (ECZ) sets the humanities:
- Structured questions open with a stimulus where it fits ("Study Figure 2 which shows …", a map, a photograph description, a table of data, a short source); otherwise ask directly. Use real Zambian places, people and events.
- Command words: Name / State / Identify / Give [1 per point]; Describe [1–2 per point]; Explain / Account for [2 per point: the point and its development]; Discuss / Assess [2 per point, both sides]; Calculate from data (show working) [2]; essays [10]–[15] marked by points.
${COMMON}
- Marking key: numbered marking points ("any four of: …, 2 marks each: 1 for the point, 1 for the explanation"), more points than the marks so any correct ones score; figures read from data worked out with the values.`;

/**
 * Principles of Accounts, from 21 ECZ papers (2016–2025): Paper 1 of 40
 * multiple-choice items, Paper 2 of formats (books, accounts, statements).
 * Until November 2026 Accounts and Commerce fell through to the Computer
 * Studies style below the switch.
 */
const ACCOUNTS = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Principles of Accounts:
- Build each structured question on one named Zambian trader, club or partnership (T. Mulenga, D. Makwaza, Kaluwe Stars Football Club, Tamara and Bina) with dates and kwacha amounts: a list of dated transactions, a list of balances, or a trial balance, with numbered notes (adjustments) under it.
- Ask for formats in ECZ words: "Prepare … with a correct heading", "Show the journal entries (narrations are not required)", "Write up the cash book and balance it", "Balance the account and bring down the balance on 1 June", "Draw up the suspense account, determining its opening balance", "Show your workings".
- Short theory parts sit beside the formats: match source documents to books of prime entry, classify accounts (real, personal, nominal) or items (capital or revenue), name a type of error, state a cause of depreciation [1 per item].
- Give every figure needed and choose them so the answer works out EXACTLY: accounts balance, the trial balance agrees, the statement of financial position balances. Work the answer out before writing the question.
- Data the learner works from is a Markdown table (| Details | K |, or | Date | Details | K |) or a dated list; amounts written with a space between thousands (K12 000).
${COMMON}
- Multiple choice: options are amounts (K57 500) or double entries ("Debit Bank account, Credit Sales account"); wrong options are the usual mistakes (the wrong side, the amount before trade discount, the full allowance instead of the change).`;

/** Commerce, from 12 ECZ papers (2016–2024): the one-paper format of 2020 onwards. */
const COMMERCE = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Commerce:
- Section B style short questions take VARIED forms, and a paper uses several of them: five statements to mark True or False; match column A with column B; complete sentences from a word list in a box (more words than blanks); "Three of the statements below are correct and two incorrect. Write the correct statements"; complete or calculate a document (an invoice with trade discount); describe, explain or write brief notes; a one-line scenario with a Zambian name and place ("Dabwitso is a fruit and vegetable farmer in Chisamba. Explain briefly why he should use road transport for his produce. [3]").
- Essay questions [20] are split (a) [10] + (b) [10] (or four parts of [5]), often led by a scenario about a Zambian trader ("Mr Phiri is an importer of motor spares. Explain the difficulties he experiences as he buys spares from other countries. [10]"). A 10-mark part wants about five developed points.
- Command words: Name / State / List / Give [1 per point]; Define / What is meant by [2–3]; Describe / Explain [2 per point: the point and its development]; Distinguish / Differentiate [2 per difference: one feature of each]; Outline [1–2 per point]; Calculate (show working) [method and answer, in kwacha].
- Use real Zambian institutions and places: LuSE, PACRA, ZRA, ZABS, CCPC, the Bank of Zambia, Zampost, ZICTA, PIA, TAZARA, TAZAMA, Kasumbalesa and Chirundu border posts, Mongu and Kalabo markets.
${COMMON}
- Marking key: every acceptable point, more points than the marks ("any five points, 2 marks each: 1 for the point, 1 for the development"); the answer to every true-or-false, matching and word-list item; calculations step by step in kwacha.`;

/** Design and Technology, from 9 ECZ papers (2016 specimen to 2025). */
const DESIGN_TECH = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Design and Technology:
- Short questions [6] in two or three parts on DIFFERENT topics: name a tool, joint, fitting, material or component; state its use; give a safety precaution; suggest a suitable material or finish with a reason.
- A design question [25] starts from a situation at school or in the community ("Learners at a rural school sit on low stools and write on their laps."): (a) state the situation and the problem; (b) write a design brief and make an annotated pictorial sketch of one solution [12] showing materials, sizes, joints and finish; (c) suggest finishes; (d) name the processes; (e) list areas of research (users and ergonomics, materials and cost, existing products, safety).
- Drawing questions [30] give every dimension and say the scale and projection ("Draw, full size, in first-angle projection, the front elevation and plan of …"): plane geometry with blended arcs, surface developments, intersections, isometric or orthographic views, lettering.
- When figures are allowed, open Section A and Part II parts with a figure of a tool, joint, fitting, mechanism or circuit ("Figure 2 shows a tool used for marking out."). Describe in words, with sizes and materials, anything there is no figure for; never write "study the figure" for a figure that is not there.
- Use Zambian timbers (mukwa, mukusi, pine), local products and situations.
${COMMON}
- Marking key: every acceptable answer per part ("any two"); for a sketch, the marking points (solves the problem, sizes, materials, joints, annotation, quality); for a drawing, the method step by step with marks per stage and the key measurements with a tolerance (±1 mm, ±1°).`;

/** Food and Nutrition, from the ECZ papers of 2016–2026 (Paper 1 theory, Paper 2 practical). */
const FOOD_NUTRITION = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Food and Nutrition:
- Paper 1 style: Section A short compulsory structured items [1–3 each] across the syllabus (a deficiency disease, an enzyme and its end product, a function of water, why dough is kneaded); Section B questions of 15 marks on one area, in parts (a)–(d) with marks, with a choice ("Answer any four").
- Paper 2 (practical) style: a situation with named people and what to make, nearly always with a drink ("Your uncle and his wife are visiting for a day. Using the hob only, prepare an attractive two-course meal for them, and a hot beverage."), then the planning tasks: the choice of dishes with reasons, a time plan and a shopping list with quantities.
- Use Zambian foods and occasions (nshima, kapenta, village chicken, rape, pumpkin leaves, chikanda, munkoyo, maheu; matebeto, Kuomboka).
${COMMON}
- Marking key: every acceptable point with its mark, more points than needed; for a practical, marks for the plan, hygiene and safety, skills, results, presentation and clearing up.`;

/** Hospitality Management: no ECZ paper yet; built on the Food and Nutrition pattern and the syllabus. */
const HOSPITALITY = `Set the questions for Hospitality Management (new in the 2024 curriculum; ECZ has not yet set a paper) in the ECZ practical-subject style:
- Short compulsory structured items [1–3 each], then 15-mark questions in parts (a)–(d) with a choice ("Answer any four").
- Build questions on scenarios at Zambian hospitality facilities (a lodge in Livingstone, a hotel in Lusaka, a restaurant in Mongu, a salon) with named guests and staff: what to do, in what order, and why; procedures to put in order (the guest cycle, the sequence of service, room cleaning, laundry); terms to match to meanings; a dish, menu or banquet to cost in kwacha; a menu or event to plan.
- A practical task has a checklist of observable steps with marks (preparation and grooming, hygiene and safety, sequence and skill, result, customer care, clearing up).
${COMMON}
- Marking key: every acceptable point with its mark, more points than needed; the correct order of every procedure; every costing step.`;


/**
 * The layout of an English or Literature paper that languageCheck.ts reads to
 * check it: passages as blockquotes with numbered paragraphs, transformations
 * as "A:" and "B:" lines, options on their own lines.
 */
const LANGUAGE_LAYOUT = `- LAYOUT (the server checks the paper by it):
  - Every passage, poem, fable or extract is a Markdown blockquote: every line starts with "> ". A passage's paragraphs each start with their number in bold ("> **1** The camel …", "> **2** …"); a poem's lines each start with their line number ("> 1 Take this kiss upon the brow!").
  - Questions are numbered continuously through the paper: "1.", "2.", "3." at the start of the line.
  - A multiple-choice question: the stem, then four options on their own lines, "A. …", "B. …", "C. …", "D. …".
  - A transformation: the number, then two lines, "A: <sentence A>" and "B: <opening words of B> ……………… [1]".
  - A summary question says "In not more than N words, …" and gives the opening words in quotation marks: Continue: "The camel is well suited to desert areas because …".`;

/**
 * English Language 1121, from 25 ECZ papers (2016–2026): Paper 1 writing
 * (composition, directed writing), Paper 2 language and reading (structure,
 * comprehension, summary). englishGuide.ts has the full pattern.
 */
const ENGLISH = `Set the questions the way the Examinations Council of Zambia (ECZ) sets English Language (1121):
- Every reading text is ORIGINAL, written by you for this test: a factual or social passage set in Zambia or Africa (health, farming, technology, work, the environment, a person's life), with NUMBERED paragraphs. Never copy a published text.
- Composition: offer a choice of topics of the ECZ kinds (a story beginning or ending with given words; "Describe …"; "Explain how/why …"; two story titles that are proverbs or idioms; "… Discuss."; "Argue for or against …"), state the word range (250–350 words for Forms 3–4) and say that one topic is to be chosen. Topics are real issues for Zambian teenagers.
- Directed writing: a situation (who writes, to whom, why), the form (report, speech, formal or advisory letter, minutes, article), the word range, and NOTES as a bulleted list that includes two or three irrelevant points; the instruction "Use the relevant points only, and add some of your own."
- Vocabulary: sentences with a blank and three or four options, or a word list (more words than blanks), or a cloze passage, or a sentence with one underlined wrong word to correct. Test confusable words, collocations, prepositions and phrasal verbs.
- Transformations: "Complete sentence B so that it means the same as sentence A. Write it as one sentence." Give A in full and the OPENING WORDS of B; 1 mark each, the whole sentence correct. Use the structures ECZ uses (Not until, No sooner … than, Scarcely … when, Little do, Under no circumstances, Unless, In spite of, No matter how, Adjective + as + subject, But for, with a view to, It is high time, prefer … to, the + comparative … the + comparative, reported speech both ways, question tags, the passive, participial openings, neither … nor, as well as / along with).
- Comprehension: about ten questions on the passage, most of them multiple choice with four options A–D [2 each], each naming its paragraph ("According to paragraph 3, …"), testing detail, reference ("'it' in paragraph 4 refers to …"), meaning in context, inference, a NOT-true statement, the best title, a figure worked out from the passage; end with a vocabulary question (match four words from the passage to meanings, or give antonyms of underlined words).
- Summary: "In not more than N words, explain … . Continue the given opening sentence." on ONE aspect of a passage (N between 110 and 155 for Forms 3–4, fewer for lower Forms), with the opening words given.
${LANGUAGE_LAYOUT}
${COMMON}
- Marking key: keep the paper's section headings (the comprehension multiple-choice answers go in a table under the Comprehension section, not under a "Multiple Choice" heading); the letter for every multiple-choice item with the paragraph that proves it; the full correct sentence for every transformation with acceptable alternatives ("accept …") and the usual wrong answers ("reject …"); for a summary, the numbered content points (more than the content marks, 1 each) and the marks for expression (own words, linking, within the limit); for composition and directed writing, the marks by criterion (content and relevance; organisation and format; language) with what earns full marks, and for directed writing the relevant points to include and the irrelevant ones to leave out.`;

/**
 * Literature in English 2011, from 20 ECZ papers (2016–2024): Paper 1
 * devices on an unseen piece and context questions on set-text extracts;
 * Paper 2 essays on the set texts. literatureGuide.ts has the full pattern.
 */
const LITERATURE = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Literature in English (2011):
- Unseen piece (literary terminology and devices): print a short poem (with line numbers), fable, folktale or speech from a play IN FULL, written by you (or a poem written before 1929, quoted exactly; never a modern copyrighted poem). Then 7–8 parts: define a term; name the genre and the other genres; count the stanzas; name the device in a quoted line; give two or three examples of a device from the piece; explain a line or image; the theme or message; the rhyme scheme with examples. Every device you ask about must really be in the piece.
- Context questions: only on an extract the teacher has given; print it, then ask who is speaking and to whom, where and when, what happened before or after, why something is said or done, what it shows about a character (with evidence), the meaning of a phrase as used, a device in a quoted line, a theme.
- Essays on set texts: one question per text, EITHER (i) OR (ii), in ECZ forms ("Discuss …", "With close reference to the text, show …", "Trace …", "Describe the character of …", "What lessons …?"). Never quote a set text in a question unless the teacher gave the words; never invent a page or scene detail.
${LANGUAGE_LAYOUT}
${COMMON}
- Marking key: device answers with the exact words from the piece; for context questions, the answer from the extract; for essays, the points a good answer makes (more than the marks), the evidence expected for each, marked "(check against the text)" for set texts, and the marks for points supported by evidence, organisation and expression.`;

/**
 * Additional Mathematics (Mathematics II), from 16 ECZ papers 2016–2026
 * (additionalMathsGuide.ts has the question-by-question pattern): no
 * multiple choice, about 12 structured questions per paper, all compulsory.
 */
const ADDITIONAL_MATHS = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Additional Mathematics:
- NO multiple choice and no scenarios: every question is pure mathematics stated directly ("Find the equation of the normal to the curve $y = \\dfrac{5x^2 - 2}{4}$ at the point where $x = 1$."), except progressions (salaries, savings), statistics (a frequency table), kinematics (a particle moving in a straight line) and optimisation (a closed cylinder, an open box, a conical tent).
- Each question has parts (a), (b) or (i), (ii); later parts use earlier answers ("Hence …", "Show that … Hence find …"); part marks [2]–[6], a question [5]–[12]. A "Show that" part gives the result, so later parts can still be done.
- Ask for exact answers where they exist (surds, fractions, π, ln 2) and otherwise state the accuracy (3 significant figures; angles to 1 decimal place); state the range for trigonometric equations ($0^\\circ \\le x \\le 360^\\circ$ or $0 \\le x \\le \\pi$) and whether radians are used.
- Choose numbers that work out cleanly (integer or simple rational roots, a cubic with a whole-number factor, a system with whole-number solutions) and check every answer before writing it.
- The last question may be EITHER/OR: two complete questions of equal marks, candidates answer one.
${COMMON}
- MARKING KEY FOR ADDITIONAL MATHEMATICS: a full worked solution for every part, set out as in "HOW TO SET OUT A WORKED MARKING KEY": one equation per line with its M1/A1/B1 mark, every root and every angle in the range found, follow-through ("ft") where a later part uses an earlier answer, and "**Answer:**" at the end of each part. Graphs and sketches the learner draws are answered with a complete figure.`;

/**
 * History, from 26 ECZ papers 2016–2026 (historyGuide.ts has the topics):
 * stimulus questions in Sections A and B, essays with a choice in Section C.
 */
const HISTORY = `Set the questions the way the Examinations Council of Zambia (ECZ) sets History:
- STIMULUS questions (Sections A and B): each opens with a source you write: "Study the map below and answer the questions that follow." (a sketch map as a figure, with lettered kingdoms, routes, towns or countries), "Read the passage below …" (a short passage in your own words, 60–120 words, factually correct), "Study the picture …" (describe what it shows in one line, as a photo figure or in words), a table, a chart of an organisation's structure, a timeline with blanks, or a graph. Then 6 to 9 short parts (a), (b), (c) … worth [1] or [2]: identify what is marked X; suggest a title; who, when, where; give two reasons; explain why; what happened next; its importance.
- ESSAY questions (Section C): four to six questions, candidates answer the number stated; each worth [20], often split into parts with marks ("(a) What caused the Bantu to migrate into Central Africa? [12] (b) Describe the effects of their settlement. [8]"). Command words: Describe, Explain, Account for, Trace, Outline, Discuss, Show how/why, Compare and contrast, Write on any two of the following.
- Paper 1 is Central and Southern African history (Section A Central Africa and Zambia, Section B Southern Africa); Paper 2 is world history from 1870 (Section A Europe to 1945, Section B the world since 1945). Choose the sections from the topics the test covers.
- Every name, date and place in a source or a question must be correct; never invent an event or a quotation from a real person.
${COMMON}
- Marking key in ECZ History style: for stimulus parts, the answer and acceptable alternatives with their marks; for essays, numbered marking points (more than the marks), each a fact with its explanation, dates and names; say how the marks are given (e.g. "2 marks for each well-explained point, max 12") and "Reject: …" for common confusions.`;

/**
 * Civic Education (civicEducationGuide.ts has the topics), from the ECSEOL
 * Assessment Schemes (April 2026) and 25 Grade 12 papers 2016–2026: scenario
 * items for Form classes, the 2030/1 paper for Grade classes.
 */
const CIVIC = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Civic Education, in the layout for the class:
- A FORM class (Forms 1–4, the 2024 syllabus; ECSEOL 3011): every question is an ITEM built on a real-life SCENARIO you write: a story of 80–150 words with Zambian names, places and kwacha figures (a learner who moves to Lusaka, a fast-growing town's council, a family budget, a community conflict), or a figure (a diagram with lettered blanks, a chart, a graph, a map, a table) with a line of context. Then the tasks: "Now do the following tasks:" (a) semi-structured parts that refer to the scenario ("From the scenario, explain how …", "How can the council in Greenfield …", "Suggest two ways Chalowa …"), each [1]–[6]; OR (b) the same scenario answered in essay form, two parts such as [7] and [8]. Candidates answer task (a) OR task (b) of a Section A item; Section B items are compulsory, task (a) [15] and task (b) [10]. No multiple choice unless the teacher asks for it.
- A GRADE 10–12 or GCE class (Civic Education 2030/1): Section A multiple choice (four options A–D, one correct; some items open with a short case or a shared figure); Section B structured questions of 8 marks on a stimulus (a picture, a diagram with lettered blanks, a graph, a table, a short case, or named laws: "Explain how corruption is addressed by the following acts"), parts worth [1]–[2]; Section C essays of 20 marks split into parts ("(a) Describe … [12] (b) Analyse … [8]"), candidates answer two.
- Command words and marks: State / Name / Identify / Mention [1 a point]; Define / Explain the concept [2]; Describe / Explain [2 a point: the point and its development]; Discuss / Analyse / Assess / Examine / Evaluate / Justify [2 a point, with both sides or a judgement]; Suggest / Recommend [2]. Put more of the marks on analysing and evaluating, and in every item ask the learner to apply knowledge to the scenario and suggest a solution.
- Laws, dates and institutions must be correct Zambian fact (the Constitution as amended in 2016, the Electoral Process Act 2016, the Anti-Corruption Act 2012, the Children's Code Act 2022, the Marriage (Amendment) Act 2023, the death penalty abolished in December 2022). Ask about the law, institutions and processes, never for an opinion of a party or a leader.
${COMMON}
- Marking key in ECZ Civic Education style: for short parts, every acceptable answer with its mark; for essay tasks, numbered marking points (at least half as many as the marks), each a point developed or applied to the scenario, how the marks are given ("2 marks for each well-explained point, max 8"), and "Mark any other correct response."`;

/**
 * Religious Education (religiousEducationGuide.ts has the topics), from the
 * ECSEOL Assessment Schemes (April 2026) and 22 Grade 12 papers 2016–2026:
 * scenario items by Element for Form classes, the 2044 and 2046 papers for Grades.
 */
const RELIGIOUS = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Religious Education, in the layout for the class:
- A FORM class (Forms 1–4, the 2024 syllabus; ECSEOL 3012): one section per Element of Construct (A growth, friendship and family; B spirituality, faith and prayer; C national values and principles; D attitudes to life and work; E order, leadership and freedom), each with TWO items of 20 marks, candidates answer ONE item from each section. Every item opens with a real-life SCENARIO you write (a story of 60–150 words with Zambian names and places and a problem or dilemma: a polygamous family in a village, a learner who sees a friend cheat, a man planning to consult a diviner after deaths in the family) or a scripture passage quoted exactly with its reference (Deuteronomy 24:14-15); then three or four tasks that refer to it, [4]–[8] each: explain the values the scenario teaches, how a teaching could solve its problem, analyse consequences, examine what a religion teaches. No multiple choice.
- A GRADE 10–12 or GCE class: the 2044 paper (five themed sections, answer one question from each, 20 marks: (a) EITHER/OR "List / Explain six …" [6]; (b)(i) "Give the content of a passage from … which teaches …" [8]–[10]; (b)(ii) a modern case, "Give six pieces of advice …" [4]–[6]) or the 2046 paper (Gospel stories, answer four of twelve, 25 marks: (a) tell the story [5]; (b) what it teaches, two points [4]; (c)(i) a modern case, three pieces of Christian advice [6]; (c)(ii) modern Zambian society, three points [6]; (d) two ways Christian teaching is similar to or different from ZTR, Islam or Hinduism [4]).
- Draw on the teachings of all four religions in Zambia (Christianity, Islam, Hinduism, Zambian Traditional Religion) across the paper; scripture references must be real and fit the point; present each religion respectfully in its own terms; never ask which religion is true or best.
- Command words and marks: Identify / List / State [1 a point]; Describe / Explain [2 a point]; Give the content of a passage [1 an event or teaching]; Analyse / Examine / Evaluate [2 a point with its reason]; Advise [1 a practical, relevant piece of advice].
${COMMON}
- Marking key in ECZ RE style: the acceptable points for each task with marks, more points than the marks, the scripture reference where a passage is asked for, and "Accept any other relevant answer."`;

/**
 * Geography (geographyGuide.ts has the topics), from the ECSEOL Assessment
 * Schemes (April 2026) and 36 Grade 12 papers 2016–2026: scenario items by
 * section for Form classes, Papers 1 and 2 for Grade classes.
 */
const GEOGRAPHY = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Geography, in the layout for the class:
- A FORM class (Forms 1–4, the 2024 syllabus; ECSEOL 3014): four sections (A map reading in real-life situations; B the Earth's natural processes and their effects; C population and the environment; D resource use and sustainability), each with TWO items of 25 marks, candidates answer ONE item from each section. Every item opens with a real-life SCENARIO you write (a story with real Zambian places and people: falling dam levels and rising heat in Siavonga, a village swollen by a new industrial hub, tourists who see fewer animals) with its figure where the tasks need one (a sketch map with lettered features, a contour map with scale and grid, a climate graph, a population pyramid, a data table, a picture described), then three or four tasks [5]–[10] that refer to it, rising from identify and explain to analyse and suggest solutions ("As an official in the Ministry of Green Economy, suggest practical solutions … [10]"). No multiple choice.
- A GRADE 10–12 or GCE class: Paper 1 style multiple choice (four options A–D; map-extract items first: six-figure grid references, distance at the map's scale, bearings, heights, vegetation, land use, relief; then physical and human geography) or Paper 2 style structured questions on Zambia and the sub-region, each on a sketch map with lettered places, a table or a graph, parts worth [2]–[6].
- Map work must be answerable from the figure: give the scale (1:50 000), the contour interval, grid numbers and a key; calculations (gradient, distance, area, time and longitude, density, temperature range) are set so the answer works out cleanly.
- Command words and marks: Identify / Name / State [1 a point]; Describe / Explain [a developed point: 1 in ECSEOL papers (½ if undeveloped), 2 in the old papers]; Calculate [2]–[3] with working and units; Suggest [1 a practical point]; Draw / Label [1 a correct feature].
${COMMON}
- Marking key in ECZ Geography style: every acceptable point (more than the marks) with alternatives, worked answers to calculations with units, and how the marks are given.`;

/**
 * Fashion and Fabrics (fashionFabricsGuide.ts has the topics), from the ECSEOL
 * Assessment Schemes (April 2026) and 8 Grade 12 papers 2016–2020: pattern
 * sketching and scenario items for Form classes; for Grades, Paper 1 as in the
 * 2020 specimen (short answers, pattern drafting, three of five) and Paper 2.
 * Until November 2026 it fell through to the Computer Studies style.
 */
const FASHION = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Fashion and Fabrics, in the layout for the class:
- A FORM class (Forms 1–4, the 2024 syllabus; ECSEOL 6012): Section A [15]: two pattern-sketching items, candidates answer ONE: a scenario with the measurements or size ("Your client, a girl aged eight, wants a gathered skirt with a waistband. Her waist is 58 cm and the skirt length 45 cm.") and the task to sketch the style and draft the pattern pieces with their markings. Section B [75]: five compulsory items of 15 marks, one per Element of Construct (fashion choices and careers; technical skills and safety; grooming and hygiene; tools, materials and care; entrepreneurship and consumer education), each a real-life scenario (a client, an occasion, a fault in a garment, a small business) with three tasks of [5]: design or choose and give reasons, explain how (steps, stitches, pressing, care), and analyse causes or evaluate. No multiple choice.
- A GRADE 10–12 or GCE class (6050): Paper 1 theory, 100 marks, as in the 2020 specimen: Section A [30]: about ten short compulsory questions across the syllabus, [1]–[2] each ("What is a crossway strip? [2]", "Give two uses of a bodkin. [2]", "Explain why putting pins in the mouth is a bad habit. [1]"); Section B [10]: pattern drafting: the measurements given in cm ("shoulder 2.5 cm, bust 12 cm, waist 11 cm, neck to waist 8 cm"), draw a pattern piece (a front bodice, a skirt) and show named markings on it (notches, stitching line, cutting line, place on fold, shortening and lengthening line, dart); Section C [60]: five questions of 20 marks, candidates answer any three, each on one area in parts (a)–(f) of [2]–[6] ("Draw and name four types of sleeves. [4]", "What would cause the following faults in machine stitching? … [4]", "Interpret the following care labels: …", "Study the front of the dress described below and label parts A to F. [6]"). Or a Paper 2 practical test: Materials provided (a pattern of pieces lettered A–G, a sketch, fabric with its size in cm, threads), then 1 Preparation, 2 Cutting out (lay out as in the layout, cut the right half, transfer the markings), 3 Making up ("It is important that pressing is done at all stages. Make up the right half of the … as follows:" stages A, B, C … each with pin, tack, machine or hand steps and measurements), 4 Presentation (remove pins, sew on the label, press, fold, envelope).
- Command words and marks: Identify / Name / Mention [1 a point]; Define [1–2]; Describe / Outline the steps [1 a correct step in order]; Explain how or why [1–2]; Design / Sketch with labels [marks for the style, features and labels]; Give reasons for your choice [1 each].
- Facts must be correct: fibre properties and burning tests, care temperatures, names of seams, stitches, fastenings and finishes; use Zambian contexts (chitenge outfits, school uniforms, a tailor at the market, a boutique in Lusaka).
${COMMON}
- Marking key: the acceptable points for each task with marks (more than needed); for sketches, what earns the marks (style, proportions, labels, pattern markings, seam allowances); for practical tests, a checklist of stages with marks for accuracy, neatness, finishing and pressing.`;

/**
 * Agricultural Science, from 6 ECZ Paper 1 papers 2016–2019
 * (agricultureGuide.ts has the topics): figure-led Section A, Section B with a choice.
 */
const AGRICULTURE = `Set the questions the way the Examinations Council of Zambia (ECZ) sets Agricultural Science:
- No office or business scenarios except in farm management (a named farmer's enterprise with kwacha costs). A Section A question opens with its figure or data: "Figure 1 shows the root systems of a maize plant (1A) and a groundnut plant (1B).", "Figure 4 shows an animal-drawn cultivator. Name the parts labelled A to E.", a soil experiment, a graph of crop growth, a supply curve.
- Command words and marks: Name / Identify the parts labelled [1 each]; State / List [1 per point, say how many]; Give the function of [1]; Explain / Give a reason [2] (the point and why); Describe a practice or process [1 per step]; Calculate (gross margin, depreciation, plant population, germination %, feed by Pearson square) [2]–[4] with working; Suggest [1–2].
- Section B questions: two or three parts on one area of farming ("(a) State the advantages of crop rotation. [4] (b) Explain how … [6] (c) Describe … [5]"); tell candidates how many to answer.
- Use Zambian farming: maize, groundnuts, soya, cassava, cotton, vegetables; Tonga, Barotse and Angoni cattle, goats, village chickens and broilers, pigs, tilapia, bees; agro-ecological regions; FISP, FRA, camp extension officers; the farming calendar of the rainy season.
${COMMON}
- Marking key in ECZ Agricultural Science style: the one correct name for each labelled part (accept common alternatives); "any two of:" lists with more points than needed; practices as steps in order; calculations set out step by step with the answer in kwacha or units; "Reject: …" for common confusions (e.g. "do not accept 'stomach' for 'gizzard'").`;

/**
 * Art and Design (6010), from 13 ECZ papers 2016–2025 (artDesignGuide.ts has
 * the details): Paper 1 theory, Paper 2 studio practical marked by criteria.
 */
const ART = `Set the paper the way the Examinations Council of Zambia (ECZ) sets Art and Design. First decide which paper this test is:
- a PRACTICAL test (Paper 2 form) when the teacher's type or sections say practical, studio or Paper 2, or when every topic is a studio topic (still life, observation, imaginative composition, figure drawing, a craft, sculpture or a design task to make);
- otherwise a THEORY test (Paper 1 form).

THEORY (Paper 1 form):
- Section A: short questions [1] or [2], each with ONE clear answer: "Define a sketch in drawing.", "Mention the tool used for applying wax in batik.", "A special image representing a business or company is known as …", "Give two techniques used in making tie-dye.", "Which colour is complementary to blue on the colour wheel?". Cover the topics, Zambian examples first (artists, crafts, rock-art sites, the Freedom Statue).
- A PICTURE STUDY: one figure (drawn with the app's figures, e.g. a scene or a simple landscape, or a picture described exactly in words) with parts lettered A–E; 5 or 6 parts about what it shows: the type of perspective or shading, which letter is the foreground or background, elements of art seen, terms to define. Ask only about what the picture really shows.
- Longer structured questions [8]–[10] with a choice: "Describe how to make a coil pot.", "Briefly define the following methods of printmaking.", "Write the characteristics of …", entrepreneurship in art; parts with their marks.
THEORY marking key: every short answer with acceptable alternatives ("accept …"); "any two of:" lists with more points than needed; for longer questions, numbered points with their marks.

PRACTICAL (Paper 2 form):
- Instructions: the time (e.g. 2 hours 30 minutes for a class test; ECZ allows a full session), the paper (A3 or A2 cartridge, one side only), media (pencil, charcoal, pastel, poster or water colour; any suitable medium), "Choose ONE subject.", and that work may be larger than life size for observation.
- Subjects: three to five, one per category the topics cover: (1) still life: a named arrangement of local objects ("A clay pot, two sweet potatoes and a reed basket on a stool"), (2) drawing from observation: a named object or scene the school can provide ("A study of a dry maize cob", "The school's water tank from a sheltered position"), (3) drawing from a living person: a pose ("A person seated on a traditional stool"), (4) imaginative composition: a short theme title ("Market day", "Waiting room"), (5) design on paper: a brief with its purpose and limits ("Design a poster warning against cholera, with the words 'Wash your hands'", "Design a repeated pattern for wrapping paper for a kitchen party; show the repeat at least four times"). Each subject is set so the school can really provide it.
- No written questions in a practical test.
PRACTICAL marking key: a "## Marking Key" with a MARKING GRID table (Criterion | Marks | What earns full marks) whose marks add up to the total: composition and use of the sheet; drawing (observation, proportion, perspective); tone and light (or colour); handling of the medium; interpretation of the subject or brief (design: the message, the repeat, the lettering); finish and overall impression. Under it, mark bands for the whole piece (e.g. Excellent 80–100%, Good 60–79%, Fair 40–59%, Weak below 40%) with what each band looks like, and for each subject one line on what the examiner looks for.
${COMMON}`;

type StyleFamily = "art" | "addMaths" | "history" | "civic" | "religious" | "geography" | "fashion" | "agriculture" | "english" | "literature" | "biology" | "maths" | "physics" | "chemistry" | "science" | "humanities" | "accounts" | "commerce" | "designTech" | "food" | "hospitality" | "cs";
const familyFor = (subject: string): StyleFamily => {
  const s = subject.toLowerCase();
  if (/literature/.test(s)) return "literature";
  if (/\benglish\b/.test(s)) return "english";
  if (/account|\bpoa\b|book[- ]?keeping/.test(s)) return "accounts";
  if (/commerce/.test(s)) return "commerce";
  if (/design\s*(and|&)\s*tech|design tech/.test(s)) return "designTech";
  if (/food\s*(and|&)\s*nutrition|home economics/.test(s)) return "food";
  if (/hospitality/.test(s)) return "hospitality";
  if (/agric/.test(s)) return "agriculture";
  if (/\bart\b|art\s*(?:and|&)\s*design|fine\s*art/.test(s) && !/musical|language|martial/.test(s)) return "art";
  if (/additional\s*math|\badd\.?\s*maths?\b|math(?:ematic)?s?\s*(?:ii|2)\b/.test(s)) return "addMaths";
  if (/histor/.test(s)) return "history";
  if (/civic/.test(s)) return "civic";
  if (/religious|bible knowledge/.test(s)) return "religious";
  if (/geograph/.test(s)) return "geography";
  if (/fashion|fabric|needlework|clothing\s*(and|&)\s*textiles/.test(s)) return "fashion";
  if (/biolog|life science/.test(s)) return "biology";
  if (/math/.test(s)) return "maths";
  if (/physic/.test(s)) return "physics";
  if (/chemi/.test(s)) return "chemistry";
  if (/science/.test(s)) return "science";
  if (/geograph|history|civic|social studies|religious/.test(s)) return "humanities";
  return "cs";
};

/** The ECZ question and marking style for a subject (Computer Studies' style for the rest). */
export function eczStyleFor(subject: string): string {
  switch (familyFor(subject)) {
    case "biology": return BIOLOGY;
    case "maths": return MATHS;
    case "physics": return PHYSICS;
    case "chemistry": return CHEMISTRY;
    case "science": return SCIENCE;
    case "humanities": return HUMANITIES;
    case "accounts": return ACCOUNTS;
    case "commerce": return COMMERCE;
    case "designTech": return DESIGN_TECH;
    case "food": return FOOD_NUTRITION;
    case "hospitality": return HOSPITALITY;
    case "english": return ENGLISH;
    case "literature": return LITERATURE;
    case "addMaths": return ADDITIONAL_MATHS;
    case "history": return HISTORY;
    case "civic": return CIVIC;
    case "religious": return RELIGIOUS;
    case "geography": return GEOGRAPHY;
    case "fashion": return FASHION;
    case "agriculture": return AGRICULTURE;
    case "art": return ART;
    default: return ECZ_STYLE;
  }
}

/** Subjects whose marking keys are worked solutions. */
export const isWorkedSubject = (subject: string) => /math|physic/i.test(subject);

/** How every other marking key is laid out: marking points, alternatives and the multiple-choice answers. */
export const GENERAL_KEY_FORMAT = `HOW TO SET OUT THE MARKING KEY:
- Multiple choice first, under "### Section A: Multiple Choice", as a table: Question | Answer | Why. One row for EVERY multiple-choice question, the letter of the one correct option, and a few words on why it is right.
- Then one "### Question n" heading for every other question, in order, never skipping one. Each part on its own line in bold: **(a)**, **(b)**, **(i)**.
- Under each part, the marking points as a short list, each point ending with its mark: "- Chlorophyll absorbs light energy ✓ (1)". The marks of a part add up to the marks the paper gives it; put the part's total at the end of its last point, e.g. [2].
- Where the paper says "any two" or "state three", list MORE acceptable points than needed and write "any two" (or three) above them.
- Give acceptable alternatives ("Accept: …") and common wrong answers that earn no mark ("Reject: …") where they help a marker.
- Explanations and descriptions: the key points a learner must make, in the words an ECZ marker would accept, not a model essay.
- Drawing or labelling: show the expected drawing itself as a \`\`\`figure block (the labelled diagram, the apparatus set-up, the sketch map, the graph, the completed Venn diagram) and under it say exactly what earns each mark (each correct label (1), correct shape (1), title (1)). Never only "diagram drawn".
- Match each answer to what the question asks the learner to do: "complete the table" → the whole completed table; "measure" → the value with its unit and tolerance (± 0.2 cm, ± 2°); "name the parts labelled" → every letter with its name.
- Calculations (moles, concentration, rate, percentage, ratio, profit, scale): set out as worked steps, one step per line: the formula, the substitution, the answer with its unit, each with its mark (M1 method, A1 answer), then "**Answer:** …".
- Every answer must be correct: work each question out fully before writing it.`;

/** How a worked marking key is laid out (used when the paper is written, prompts.ts, and by the key check, keyCheck.ts). */
export const WORKED_KEY_FORMAT = `HOW TO SET OUT A WORKED MARKING KEY (Mathematics and Physics):
- One "### Question n" heading per question, then each part on its own line in bold: **(a)**, **(b)**, **(i)**.
- Under each part, the solution as a column of steps, ONE step per line, each line one TeX expression between single dollar signs, then its marks: M1 (method), A1 (accurate value that follows), B1 (independent mark). Nothing else on the line except, where a geometry step needs it, a short reason in brackets after the maths: "(angles in the same segment)".
- Start from the formula or the rule, then the substitution, then each simplification, then the value: never skip from the question to the answer.
- Keep the units inside the maths: $v = 12\\ \\text{m s}^{-1}$, $A = 41.4\\ \\text{cm}^2$.
- End each part with a line "**Answer:** $…$ " and its total marks in brackets, e.g. **Answer:** $x = 3.76$ or $x = -0.09$ [3]
- No sentences that explain the method: show the method as maths. Words only for a geometry reason, an "accept …" alternative (at the end, in italics: *accept 9.3*), or "ft" (follow through).
- Physics: write the equation in symbols first ($P = \\dfrac{W}{t}$), then the numbers ($P = \\dfrac{1800}{60}$), then the answer with units ($P = 30\\ \\text{W}$). State the quantity being found.
- A construction, locus, graph, region (inequalities, linear programming), transformation or Venn diagram that the learner must draw is answered by a FIGURE of the complete, correct answer (a \`\`\`figure block), with every construction arc, every locus labelled, the required region hatched and labelled, the plotted curve and the values read from it. A table the learner completes is written out in full, every value. Under the figure, the marks as short lines: "B1 base $PQ = 10\\ \\text{cm}$", "B1 locus (i): arc centre $Q$, radius $6\\ \\text{cm}$", "B1 region $T$ shaded"; and any measured value as maths with its tolerance: $PR = 8.9\\ \\text{cm} \\pm 0.2$ B1.
- Example:
### Question 3
**(a)**
$PR^2 = PQ^2 + QR^2 - 2(PQ)(QR)\\cos Q$ M1
$PR^2 = 12^2 + 9^2 - 2(12)(9)\\cos 50^\\circ$ M1
$PR^2 = 225 - 138.84 = 86.16$
$PR = \\sqrt{86.16} = 9.28\\ \\text{cm}$ A1
**Answer:** $PR = 9.28\\ \\text{cm}$ [3]`;


/** Subjects whose marking keys are accounting formats (accountsCheck.ts re-adds their tables). */
export const isAccountsSubject = (subject: string) => /account|\bpoa\b|book[- ]?keeping/i.test(subject);

/** How a Principles of Accounts marking key is laid out (prompts.ts, keyCheck.ts). */
export const ACCOUNTS_KEY_FORMAT = `HOW TO SET OUT A PRINCIPLES OF ACCOUNTS MARKING KEY:
- Multiple choice first, under "### Section A: Multiple Choice", as a table: Question | Answer | Why, with the working for a calculation in the Why cell ("Dr 57 500 = Cr 57 500").
- Then one "### Question n" heading for every other question, in order; each part on its own line in bold: **(a)**, **(b)**, **(i)**.
- Every account, book of prime entry, journal, trial balance, statement or reconciliation the learner prepares is written out IN FULL as a Markdown table in the ECZ layout, never described in words:
  - a ledger account: a bold title "**Dr  <Name> Account  Cr**", then | Date | Details | K | Date | Details | K |, "Balance c/d" on the smaller side, both totals in bold on the SAME row, "Balance b/d" on the next row on the opposite side;
  - a cash book: | Date | Details | Disc. | Cash | Bank | Date | Details | Disc. | Cash | Bank | (drop Disc. for two columns);
  - a journal: | Date | Details | Dr K | Cr K |, the debit line first, then the credit line;
  - a trial balance: its heading, then | Details | Dr K | Cr K | and a "**Totals**" row; both totals equal;
  - a statement (profit or loss, financial position, appropriation, income and expenditure, manufacturing, bank reconciliation, statement of affairs): its heading, then | Details | K | K | with workings in the first money column and results in the second, deductions in brackets, totals in bold.
- Amounts: digits with a space between thousands (12 000), no K inside a money column, the same figure written the same way each time.
- Marks: after the name in the Details cell of each entry that earns a mark, write ✓ (1 mark each); after the table, one line: "Heading (1); entries n × 1; balance c/d and b/d (2); total [n]". The marks of a part add up to the marks the paper gives it.
- Workings, numbered W1, W2 … under the table, one line each: "W1 Depreciation: 20% × 80 000 = 16 000". Where a later figure depends on an earlier one, say "OF" (own figure: follow-through marks).
- Theory parts (classify, match, define, name the error): a short list or a table, one mark per item, "accept …" where another answer is right.
- Every figure must be correct: work each answer out fully, check that every account balances, that the trial balance and the statement of financial position agree, then write it.`;

/** How an English Language or Literature marking key is laid out (prompts.ts, keyCheck.ts; read by languageCheck.ts). */
export const LANGUAGE_KEY_FORMAT = `HOW TO SET OUT THE MARKING KEY (English Language, Literature in English):
- One "### Question n" heading for EVERY question, in order, never skipping one (multiple choice included). Keep the paper's section headings above them.
- Multiple choice: the line "**Answer:** C" then one line on why, naming the paragraph ("Paragraph 3 says the hump stores fat").
- Transformation: the ONE complete correct sentence B on its own line, beginning with the given opening words, then "(1)"; then "Accept: …" for any other fully correct sentence and "Reject: …" for the usual wrong one.
- Summary: a line "**Model summary:**", then the model summary as one paragraph that begins with the given opening words and keeps to the word limit (count it); then "**Content points:**" and the points as a numbered list, one per line (more points than the content marks, 1 mark each); then the marks for expression.
- Composition and directed writing: the marks by criterion (content and relevance; organisation and format; language) with what earns full marks; for directed writing, "**Relevant points:**" as a list and "**Irrelevant notes to leave out:**" as a list.
- Literature: device answers quote the exact words of the piece; essay points end "(check against the text)" for set texts.
- Every other part: the marking points as a short list, each ending with its mark "(1)".`;

/** The marking-key layout for a subject. */
export const keyFormatFor = (subject: string) =>
  isWorkedSubject(subject) ? WORKED_KEY_FORMAT : isAccountsSubject(subject) ? ACCOUNTS_KEY_FORMAT : /english|literature/i.test(subject) ? LANGUAGE_KEY_FORMAT : GENERAL_KEY_FORMAT;

/**
 * The sections a test uses when the teacher has not set them, for subjects whose
 * ECZ papers are not "multiple choice, short answer, structured" (prompts.ts,
 * testPaper). null = the usual three sections.
 */
export function defaultSectionsFor(subject: string): string | null {
  switch (familyFor(subject)) {
    case "english":
      return `Choose the sections that suit the topics and the total marks, from the ECZ English papers, in this order (leave out any the topics do not cover; a short class test may have only one or two; letter the sections you keep A, B, C … in order):
## Section A: Composition
(one topic to be chosen from four to six, with the word range)
## Section B: Directed Writing
(the situation, the form and the notes)
## Section C: Structure
(vocabulary items, then transformations)
## Section D: Comprehension
(an original passage with numbered paragraphs, then the questions)
## Section E: Summary
(an original passage, or the comprehension passage, then the summary question with its word limit and opening words)`;
    case "literature":
      return `Choose the sections that suit the topics and the total marks, from the ECZ Literature papers, in this order (leave out any the topics do not cover, and letter the sections you keep A, B, C … in order):
## Section A: Literary Terminology and Devices
(an unseen poem, fable or scene printed in full, then 7–8 parts)
## Section B: Context Questions
(only on an extract the teacher has given, printed in full; otherwise leave this section out)
## Section C: Essay Questions
(one question per text studied, each EITHER (i) OR (ii); state how many questions to answer)`;
    case "addMaths":
      return `No multiple choice and no lettered sections unless the teacher set them: number the questions 1, 2, 3 … straight through, as ECZ does, and say "Answer ALL questions." Short questions in the style of Paper 1 first, then longer ones in the style of Paper 2; the last question may be EITHER/OR (two complete questions of equal marks; candidates answer one).`;
    case "history":
      return `Choose the sections that suit the topics and the total marks, from the ECZ History papers, in this order (leave out any the topics do not cover, and letter the sections you keep A, B, C … in order):
## Section A: Stimulus Questions
(compulsory: each item a source you write (a sketch map, a passage, a picture, a table, a chart or a timeline), then short parts; Central Africa and Zambia, or Europe to 1945)
## Section B: Stimulus Questions
(compulsory: as Section A; Southern Africa, or the world since 1945)
## Section C: Essays
(four to six essay questions on the topics, each with its marks split into parts; state how many to answer)`;
    case "civic":
      return `Use the layout for the class (letter the sections you keep A, B … in order; a short class test may have only one section):
FOR A FORM CLASS (Forms 1–4; the ECSEOL paper):
## Section A: Scenario Items
(each item a scenario you write, then "Now do the following tasks:" task (a) semi-structured parts OR task (b) essay form on the same scenario; "Answer either task (a) or task (b) of each item.")
## Section B: Scenario Items
(compulsory: each item a scenario, then task (a) and task (b), essay tasks; "Answer all the items in this section.")
FOR A GRADE 10–12 OR GCE CLASS (the 2030/1 paper):
## Section A: Multiple Choice
## Section B: Structured Questions
(compulsory: each on a stimulus, 8 marks)
## Section C: Essay Questions
(20 marks each, split into parts; state how many to answer)`;
    case "religious":
      return `Use the layout for the class (a short class test may keep only the sections its topics cover, lettered A, B … in order):
FOR A FORM CLASS (Forms 1–4; the ECSEOL paper), one section per Element of Construct:
## Section A: Growth, Friendship and Family
## Section B: Spirituality, Faith and Prayer
## Section C: National Values and Principles
## Section D: Attitudes to Life and Work
## Section E: Order, Leadership and Freedom
(each section: two scenario items of 20 marks; "Answer ONE item from this section.")
FOR A GRADE 10–12 OR GCE CLASS: the 2044 layout (themed sections, "Answer one question from this section.", questions of 20 marks) or the 2046 layout (Sections A, B and C of Gospel questions of 25 marks; "Answer four questions: one from each section and one more.").`;
    case "geography":
      return `Use the layout for the class (a short class test may keep only the sections its topics cover, lettered A, B … in order):
FOR A FORM CLASS (Forms 1–4; the ECSEOL paper), one section per Element of Construct:
## Section A: Map Reading
## Section B: Natural Processes and their Effects
## Section C: Population and the Environment
## Section D: Resource Use and Sustainability
(each section: two scenario items of 25 marks; "Answer ONE item from this section.")
FOR A GRADE 10–12 OR GCE CLASS:
## Section A: Multiple Choice
(map-extract items first, then physical and human geography)
## Section B: Structured Questions
(on Zambia and the sub-region, each on a sketch map, table or graph; state how many to answer)`;
    case "fashion":
      return `Use the layout for the class:
FOR A FORM CLASS (Forms 1–4; the ECSEOL paper):
## Section A: Pattern Sketching
(two items with a scenario and measurements; "Answer ONE item from this section.")
## Section B: Scenario Items
(five compulsory items of 15 marks, one per Element of Construct, each with three tasks of 5 marks; "Answer ALL the items in this section.")
FOR A GRADE 10–12 OR GCE CLASS (Paper 1 theory):
## Section A: Short Answer Questions
(about ten short compulsory questions, 30 marks; "Answer ALL questions.")
## Section B: Pattern Drafting
(one compulsory question, 10 marks: the measurements in cm, the pattern piece to draw and the markings to show)
## Section C: Structured Questions
(five questions of 20 marks; "Answer any three questions.")
For a PRACTICAL test use instead:
## Section A: Practical
(materials provided, then 1 Preparation, 2 Cutting out, 3 Making up in stages lettered A, B, C … with marks, 4 Presentation)`;
    case "art":
      return `For a THEORY test use the ECZ Paper 1 layout (letter the sections you keep in order):
## Section A: Short Answer Questions
(fifteen to twenty short questions, 1–2 marks each)
## Section B: Picture Study
(one figure with parts lettered, then short parts about it)
## Section C: Structured Questions
(longer questions, 8–10 marks each; state how many to answer)
For a PRACTICAL test (see the ECZ style) use instead:
## Section A: Practical
(the instructions, then the subjects numbered 1 to 5; "Choose ONE subject.")`;
    case "agriculture":
      return `Use the ECZ Agricultural Science layout (letter the sections A and B; a short class test may have only Section A):
## Section A: Structured Questions
(compulsory: each question opens with a figure or data, then short parts)
## Section B: Longer Questions
(each question in two or three parts on one area of farming; state how many to answer)`;
    default:
      return null;
  }
}

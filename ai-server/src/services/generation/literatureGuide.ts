/**
 * Literature in English teaching guide: what the generator needs to know
 * about each sub-topic of the O Level Literature in English syllabus (CDC
 * 2024, Forms 1–4) to write a good lesson plan, scheme of work, homework,
 * remedial work, learner notes or test, and to set questions the way ECZ
 * sets Literature in English 2011.
 *
 * Built in November 2026 from the syllabus (5 periods a week; Forms 1–2
 * introduce literature: oral and written forms, Zambian literature, prose,
 * drama, poetry; Forms 3–4 are one block of text study, "3-4.1.1.1 Novel /
 * Play / Poetry", on the prescribed texts) and 20 ECZ papers of 2016–2024
 * (Paper 1: literary devices on an unseen piece and context questions on
 * extracts; Paper 2: essays on the set texts), read from study-site answer
 * sets. ENGLISH_LITERATURE_STUDY.md has the details.
 *
 * Sub-topic codes have four numbers here ("2.2.2.2 Elements of Drama"), one
 * more than most syllabi, hence `codeParts: 4`.
 *
 * THE RISK this guide guards against: the AI does not know the set texts
 * well enough to quote them. Study-site answers to ECZ context questions
 * openly guessed at plot details. So the rules forbid invented quotations,
 * page numbers and scene details: an extract the teacher gives is used as
 * given; otherwise the AI writes its own passage (unseen work) or asks
 * open essay questions whose key points the teacher checks against the book.
 *
 * How it is used: buildUserMessage (prompts.ts) adds a "LITERATURE IN
 * ENGLISH GUIDE" block to every Literature prompt; remedialWork.ts adds the
 * sub-topic's common mistakes. Shared code: guideKit.ts.
 */
import { makeGuide, type GuideEntry } from "./guideKit.js";

export interface LiteratureEntry extends GuideEntry {
  facts: string;
  activity: string;
  mistakes: string;
  exam: string;
}

const e = (code: string, name: string, facts: string, activity: string, mistakes: string, exam: string, aliases: string[] = []): LiteratureEntry =>
  ({ code, name, facts, activity, mistakes, exam, aliases });

export const LITERATURE_ENTRIES: LiteratureEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  e("1.1.1.1", "The Meaning of Literature", "Literature: oral and written works valued as art, which study society and human experience; how it differs from English Language (purpose: appreciation and interpretation, not language rules; content: stories, plays, poems; approach: analysis and response).", "Learners compare a news report and a short poem on the same event, and list how they differ.", "Defining literature as 'any book'; confusing it with English grammar.", "Short definitions in class tests; the basis of the Paper 1 terminology questions."),
  e("1.1.1.2", "Functions of Literature", "Entertainment, education, moral guidance, preserving culture, national integration, sharpening language and critical thinking; it builds empathy and insight into other lives.", "Groups link each function to a story or song they know (a Lozi folktale that teaches respect).", "Listing functions without an example.", "Short-answer items: state and explain functions [2 each]."),
  e("1.2.1.1", "Forms of Oral Literature", "Oral literature is passed on by word of mouth: folktales, myths, legends, proverbs, riddles, idioms, songs, praises; performed with a teller and an audience (call and response, gestures).", "Learners collect one example of each form from home and classify the class collection.", "Treating oral literature as less important than written; mixing proverbs with idioms.", "Identification and classification items; Paper 1 Section A unseen pieces are sometimes folktales or fables."),
  e("1.2.1.2", "Folktales", "Types: fairy tales, fables, trickster tales (Kalulu the hare), animal tales, legends, hero tales, myths. Functions: entertain, teach morals, preserve culture. Elements: characters, setting, plot, theme, moral; opening and closing formulas.", "Learners tell, analyse and act out folktales; a chart of character, setting, plot, theme and moral for each tale.", "Giving the moral as a retelling of the story; confusing a myth (gods, creation) with a legend (a hero of the past).", "Paper 1 Section A on an unseen folktale or fable ('The Gourd Full of Wisdom' 2023; Aesop's 'The Fox and the…' 2020): the genre, devices, the moral, a character trait with evidence."),
  e("1.2.1.3", "Riddles", "A riddle: a puzzle question or statement with a clever answer; types (descriptive, logic, enigma); functions: entertain, sharpen thinking and observation, train memory.", "A riddle contest in class, then learners write their own riddles.", "Giving an answer that does not fit every clue.", "Short items: explain a riddle, state functions."),
  e("1.2.1.4", "Proverbs", "Short sayings that express a truth or advice; interpreting the literal and the deeper meaning; using them in speech and writing.", "Learners interpret proverbs (a rolling stone gathers no moss) and use them in dialogues and short stories.", "Literal explanations only.", "Interpretation items; a proverb as an essay or story title."),
  e("1.2.1.5", "Songs", "Types: lullabies, work, love, praise, wedding, funeral, political and worship songs; analysis of message, language, structure (refrain, call and response), occasion.", "Learners perform a song, analyse its message and devices, and compose one on a cross-cutting issue.", "Describing the tune instead of the words.", "Analysis items on a song text."),
  e("1.2.1.6", "Praises", "Praise poetry for God, chiefs, heroes, parents, nature and oneself; features: names and titles, repetition, hyperbole, imagery.", "Learners recite, analyse and compose praises (for the Litunga, a parent, a hero).", "Analysis without quoting the words.", "Analysis items on a praise text."),
  e("1.2.1.7", "Idioms", "Expressions whose meaning differs from the literal words; using them correctly.", "Learners act out idioms literally, then explain the real meaning.", "Taking idioms literally.", "Meaning items."),
  e("1.2.2.1", "Forms of Written Literature", "Prose (chapters and paragraphs; fiction and non-fiction), drama (a script to perform: acts, scenes, stage directions, dialogue), poetry (lines and stanzas, aesthetic language).", "Learners sort extracts into prose, drama and poetry and give the features that decided it.", "Calling any rhyming text a poem; missing stage directions as a sign of drama.", "Paper 1 Section A asks the genre of the unseen piece and the other two genres (2019 GCE: drama; the others are poetry and prose)."),
  e("1.2.2.2", "Prose", "Prose structure: exposition, rising action, climax, falling action, resolution; elements of a short story: plot, character, theme, conflict, setting.", "Learners map a short story on a plot diagram, then write a short story on a cross-cutting theme.", "A plot diagram that only lists events.", "Short items on the elements; a story-writing task."),
  e("1.2.2.3", "Drama", "Elements: plot, characters, dialogue, setting, conflict, staging, theme, symbolism, irony.", "Learners read and perform a short play on a cross-cutting theme.", "Ignoring stage directions.", "Short items; performance assessment."),
  e("1.2.2.4", "Poetry", "Basic elements: line, verse, stanza; performing poems with expression.", "Learners perform poems and review the performance (content, devices, structure).", "Counting stanzas wrongly; confusing a line with a sentence.", "Paper 1 Section A asks the number of stanzas, a term's meaning and devices in an unseen poem."),
  // ── Form 2 ─────────────────────────────────────────────────────────────
  e("2.1.1.1", "Development of Zambian Literature", "From oral traditions to written literature before and after independence; historical, cultural and social contexts; literary works by Zambians.", "Learners make a timeline of Zambian literature and share oral traditions from their homes.", "Ignoring oral literature as part of Zambian literature.", "Short-answer items; a project."),
  e("2.1.1.2", "Themes in Zambian Literature", "Social issues, identity and culture, colonialism and independence, urban and rural life, corruption, gender, education.", "Learners relate themes from a Zambian story to life today.", "Naming a theme as one word with no explanation.", "Theme items with evidence."),
  e("2.1.1.3", "Zambian Authors", "Prominent Zambian writers, playwrights and poets (Dominic Mulaisho, Binwell Sinyangwe, Fwanyanga Mulikita, Andrea Masiye, Kenneth Kaunda, Vernon Mwaanga and others) and their works.", "Learners research one author and present the background of a work.", "Listing names without works.", "Short items; Sinyangwe's Quills of Desire is a Paper 2 set text."),
  e("2.2.1.1", "Fiction and Non-Fiction", "Fiction: imaginary people and events (novels, short stories, folktales, epics); non-fiction: real people and events (biography, autobiography, essays); drawing lessons and inferences from reading.", "Learners read short stories, draw lessons and compose a fictional and a non-fictional piece.", "Calling a story 'true' because it is realistic.", "Classification and inference items."),
  e("2.2.1.2", "Elements of Prose", "Setting (time, place, social background), plot (exposition, rising action, climax, falling action, resolution), character (protagonist, antagonist, major, minor, flat, round, dynamic, static, hero, villain), theme, point of view (first, second, third person; omniscient), conflict, mood.", "Learners identify each element in a short story, create their own settings and plots, and role-play characters.", "Describing a character's looks instead of traits shown by actions and words; confusing the narrator with the author.", "Paper 1 context questions and Paper 2 essays: character with evidence, theme, setting, point of view."),
  e("2.2.2.1", "Types of Drama", "Tragedy (a hero's fall through a flaw), comedy (humour, a happy ending), tragicomedy; satire and farce.", "Learners classify plays they know and explain why.", "Calling every sad play a tragedy without the hero's fall.", "Identification items; Gogol's The Government Inspector (comedy, satire) is a set text."),
  e("2.2.2.2", "Elements of Drama", "Plot, character, theme, dialogue, setting, act and scene, stage directions, staging (props, costume, lighting), soliloquy, aside, monologue, dramatic irony.", "Learners mark acts, scenes and stage directions in a play, and stage a scene.", "Confusing a soliloquy (alone) with an aside (others present but do not hear).", "Paper 1 Section A on a drama extract (2019 GCE: a soliloquy; 'Exeunt' and its singular 'Exit'); Section B context questions on a set play."),
  e("2.2.2.3", "Analysis of Drama", "Analysing mood, dialogue, theme, staging and character in a play; dramatising plays on cross-cutting themes.", "Groups analyse a scene and present it.", "Retelling the plot instead of analysing it.", "Paper 2 essay questions on a set play."),
  e("2.2.3.1", "Types of Poetry", "Lyric, ode, elegy, epic, ballad, pastoral, sonnet, blank and free verse, praise poetry.", "Learners read short examples of each type and identify the features.", "Calling any sad poem an elegy.", "Identification items on an unseen poem."),
  e("2.2.3.2", "Elements of Poetry", "Imagery (sight, sound, touch, smell, taste), figures of speech (simile, metaphor, personification, apostrophe, hyperbole, paradox, oxymoron, irony), sound devices (rhyme and rhyme scheme, alliteration, assonance, onomatopoeia, repetition, rhythm), structure (stanza, verse, line), theme, tone, mood, persona.", "Learners find each device in a poem, explain its effect, write stanzas and verses, recite and compose poems.", "Naming a device without quoting it or saying its effect; calling every comparison a simile.", "Paper 1 Section A [20] on an unseen poem: the number of stanzas, a term's definition, name the device in a quoted line, give two or three examples of a device (images of sight, alliteration), the theme, explain a line, the rhyme with examples (2022: Poe; 2024 GCE: Ransom)."),
  // ── Forms 3 and 4 ──────────────────────────────────────────────────────
  e("3-4.1.1.1", "Novel/Play/Poetry",
    "Text study of the PRESCRIBED texts (the school's list from ECZ). Four competences: (1) background of the text: historical, cultural and literary context, the author's life and works, title, cover, prediction; synopsis (plot, characters, setting, conflict); reading by chapter, act, scene or stanza; (2) analysis: plot, character and characterisation, setting, themes, literary devices, mood and tone, diction and style, didactic lessons, relevance to society today; follow-up (retelling, oral questions, note-making, debating, inference, role play, summarising, films of the text); (3) dramatising the text (staging, costume, voice projection, gestures, stage directions); (4) writing a story, play or poem (plot, characters, themes, devices, diction). Texts in recent ECZ papers: Paper 1 extracts from Ijimere's Woyengi (play) and Beti's Mission to Kala (novel) (earlier Soyinka's Kongi's Harvest, Amadi's The Concubine); Paper 2 essays on Achebe (No Longer at Ease; earlier Arrow of God, Things Fall Apart), p'Bitek's Song of Lawino, Sinyangwe's Quills of Desire, Gogol's The Government Inspector, Shakespeare's Romeo and Juliet (earlier Julius Caesar), Wyndham's The Chrysalids (or Golding's Lord of the Flies), Ngugi's The River Between.",
    "Chapter or scene study with a reading log; character profiles with evidence (what they say, do, and what others say about them); theme charts with incidents; dramatising key scenes; debates on issues the text raises; essay plans from past-paper questions.",
    "Retelling the story instead of answering the question; points with no evidence from the text; mixing up characters or events; quotations from memory that are wrong; writing about the film instead of the book.",
    "Paper 1 Section B: context questions on an extract from a set text [20]. Paper 2: one question per set text, EITHER (i) OR (ii), essay answers: 'Discuss', 'With close reference to the text, show…', 'Trace…', 'Describe the character of…', a quotation followed by 'Discuss this assertion in relation to…', 'What lessons…'.",
    ["selected prescribed text", "prescribed text", "text study", "novel", "play", "set text", "set book"]),
];

export const HOW_ECZ_SETS_LITERATURE = `HOW ECZ SETS LITERATURE IN ENGLISH (2011), from 20 papers of 2016–2024:
- Paper 1 (1 hour 30 minutes):
  - Section A [20], LITERARY TERMINOLOGY AND DEVICES on an UNSEEN piece printed in full: a short poem (Poe's 'A Dream within a Dream', 2022; Ransom's 'Here Lies a Lady', 2024 GCE), a fable or folktale ('The Gourd Full of Wisdom', 2023), or a speech from a play (Antony's soliloquy, 2019 GCE). About 7–8 parts: define a term ("What is a stanza / soliloquy?"); name the genre and the other two genres; how many stanzas; name the device in a quoted line ("Line 6: 'Yet if hope has flown away' — name the figure of speech"); give two or three examples of a device from the piece (images of sight, alliteration, personification); explain the meaning of a line or image; the theme or the poet's message; the rhyme or rhyme scheme with examples; a stage term ("Exeunt": meaning and singular).
  - Section B [20 each], CONTEXT QUESTIONS on an extract from a set text (recently Ijimere's Woyengi and Beti's Mission to Kala): who is speaking and to whom; where and when this happens; what happened just before or just after; why a character says or does something; what the extract shows about a character (with evidence); the meaning of a word or phrase as used; a device in a quoted line; a theme the extract shows; a numbered detail from the story ("How many…").
- Paper 2 (1 hour 45 minutes): ESSAYS on the set texts, one question per text (seven texts), each EITHER (i) OR (ii). Question forms: "Discuss …", "With close reference to the text, show how …", "Trace the steps that lead to …", "Describe the character of … and show how …", "'quotation.' Discuss this assertion in relation to …", "Narrate the events leading to …, and say what they show about …", "What lessons can be learnt from …?". A good answer: an introduction that answers the question, developed points each supported by evidence from the text (incidents, close reference, short quotations), a conclusion; narration without analysis scores low.
- ECZ issues the prescribed texts for each examination cycle: use the texts the teacher names; the ones in recent papers are in the 3-4.1.1.1 entry.`;

const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN A LITERATURE IN ENGLISH LESSON (follow these inside the lesson plan layout):
- 5 periods a week: lessons of 80 minutes (doubles) and 40 minutes (single).
- Introduction: a short text the learners meet first-hand (a folktale told aloud, a proverb, a song, a short poem written for the lesson, a scene read in parts), with a question that leads into the lesson.
- Lesson Development: read or perform the text; then guided analysis with the terms of the lesson (theme, character, device, structure), always pointing to the words of the text as evidence; then learners apply it to a new piece or produce their own (compose a poem, act a scene, write a story).
- Forms 3–4 text study: name the chapter, act, scene or poem being studied; activities are close reading, character and theme charts with evidence, dramatising scenes, debating issues, and answering context and essay questions.
- Never quote a set text, give page numbers or describe a scene's details unless the teacher gave the passage: say "the scene where …" only for events you are sure of, and point the teacher to the text ("Read Chapter 5 aloud").
- Assessment Criteria: observable ("Learners name three images of sight in the poem and quote them"; "Learners support two character traits of Okonkwo with an incident each").`,
  homework: `LITERATURE IN ENGLISH HOMEWORK (the ## Homework section of the lesson plan):
- A short ECZ-style task: a short poem, fable or passage you write yourself (or the extract the teacher gave) with 4–6 questions on terms and devices; or one essay question on the text studied, EITHER/OR style.
- End with "**Answers (for the teacher):**": the answers to the device questions, or the points a good essay makes (each with the kind of evidence expected, marked "check against the text" for set texts).`,
  schemeOfWork: `LITERATURE IN ENGLISH SCHEME OF WORK:
- 5 periods a week (two doubles and a single). Forms 1–2: take the sub-topics in syllabus order, with performance and composition activities every week (tell, act, recite, compose).
- Forms 3–4: plan the year around the PRESCRIBED TEXTS (the teacher names them): for each text, background and synopsis, then chapter, act or poem study in sequence, then analysis by character, theme, devices and style, then revision with past-paper context and essay questions. Plan practice on unseen poems and fables for Paper 1 Section A throughout.`,
  assessment: `LITERATURE IN ENGLISH TESTS:
- Follow HOW ECZ SETS LITERATURE IN ENGLISH above and the section layout in the ECZ style.
- UNSEEN pieces (Section A style): write the poem, fable or short scene YOURSELF (original, 12–30 lines for a poem), or use a poem written before 1929 quoted exactly; never reproduce a modern copyrighted poem. Number the lines of a poem so questions can name them, and make sure every device the questions ask about is really in the piece.
- SET TEXTS: never invent a quotation, page number or scene detail. When the teacher has given an extract (in the topics or notes), print it and set context questions on it. Otherwise set questions that do not depend on exact wording: open essay questions (EITHER/OR) on characters, themes, conflicts and lessons; and in the marking key give the points a good answer makes, each marked "(check against the text)".
- Marking key: device answers with the quoted words; for essays, the expected points (more than the marks), the kind of evidence for each, and how marks are given (points supported by evidence; organisation; expression).`,
  learnerNotes: `LITERATURE IN ENGLISH LEARNER NOTES:
- Each term with a one-line definition and an example the learner can see (from a short piece you write, or a well-known public-domain line).
- Analysis as a worked example: a short poem or fable written for the notes, with the devices quoted and their effect explained.
- For set texts: headings (background, synopsis, characters, themes, devices, lessons) with points the learner completes from the book; never invented quotations.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box from its EXAM line, without naming years.`,
  recordOfWork: "",
};

export const isLiterature = (subject?: string) => /literature/i.test(subject ?? "");

export const LITERATURE_GUIDE = makeGuide<LiteratureEntry>({
  label: "LITERATURE IN ENGLISH",
  forWhat: "O Level Literature in English",
  entries: LITERATURE_ENTRIES,
  is: isLiterature,
  papers: HOW_ECZ_SETS_LITERATURE,
  rules: RULES,
  codeParts: 4,
  full: (x) => [`### ${x.code} ${x.name}`, `KNOW: ${x.facts}`, `ACTIVITY: ${x.activity}`, `MISTAKES: ${x.mistakes}`, `EXAM: ${x.exam}`].join("\n"),
  brief: (x) => `- ${x.code} ${x.name}: ACTIVITY: ${x.activity} EXAM: ${x.exam}`,
  remedial: (x) => `${x.code} ${x.name}\nCommon mistakes: ${x.mistakes}\nA different way to teach it: ${x.activity}\nKey facts: ${x.facts}`,
});

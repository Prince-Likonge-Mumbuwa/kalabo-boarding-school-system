/**
 * English Language teaching guide: what the generator needs to know to write
 * a good English lesson plan, scheme of work, homework, remedial work,
 * learner notes or test, and to set questions the way ECZ sets English
 * Language 1121.
 *
 * Built in November 2026 from:
 *   - the CDC English Language syllabus, O Level Forms 1–4 (2024): 6 periods
 *     a week in five components, numbered by the second digit of every code:
 *     x.1 Listening and Speaking, x.2 Comprehension, x.3 Composition,
 *     x.4 Structure, x.5 Summary ("3.4.4.2 Indirect (Reported) Speech" is
 *     Form 3, Structure);
 *   - 25 ECZ English papers, 2016–2026 (Paper 1: composition and directed
 *     writing; Paper 2: structure, comprehension and summary), read from
 *     study-site answer sets (eskulu, ZEDPastPapers) since the originals were
 *     not in Desktop\paspapers. ENGLISH_LITERATURE_STUDY.md has the details.
 *
 * The syllabus has about 190 sub-topics, but they are many lessons of a
 * few kinds (a letter, a tense, a summary skill). So an entry here is one
 * KIND of lesson, found by the names of the sub-topics it covers (`aliases`)
 * and by the component of its code; the official syllabus block (from the
 * school's curriculum map) still gives each lesson its own code, competence
 * and expected standard word for word.
 *
 * How it is used: buildUserMessage (prompts.ts) adds an "ENGLISH LANGUAGE
 * GUIDE" block to every English prompt; remedialWork.ts adds the entry's
 * common mistakes to a remedial plan; eczStyle.ts holds the test layout.
 *
 * To improve it: edit the wording below and restart the AI server.
 */
import type { SubjectGuide } from "./guideKit.js";

type Inputs = Record<string, string | undefined>;

export interface EnglishEntry {
  /** A short key ("report"), used in tests. */
  code: string;
  name: string;
  /** 1 Listening and Speaking, 2 Comprehension, 3 Composition, 4 Structure, 5 Summary. */
  component: 1 | 2 | 3 | 4 | 5;
  /** Words in a syllabus topic or sub-topic name that mean this kind of lesson. */
  aliases: string[];
  /** What learners must know: forms, rules, layouts, examples. */
  facts: string;
  /** What learners do in the lesson. */
  activity: string;
  /** Mistakes learners commonly make. */
  mistakes: string;
  /** How ECZ examines it. */
  exam: string;
}

const COMPONENTS = ["", "Listening and Speaking", "Comprehension", "Composition", "Structure", "Summary"];

const e = (code: string, name: string, component: EnglishEntry["component"], aliases: string[], facts: string, activity: string, mistakes: string, exam: string): EnglishEntry =>
  ({ code, name, component, aliases, facts, activity, mistakes, exam });

export const ENGLISH_ENTRIES: EnglishEntry[] = [
  // ── 1 Listening and Speaking ───────────────────────────────────────────
  e("social", "Social and functional language", 1,
    ["greetings", "requests", "personal introduction", "invitations", "inviting people", "apologies", "compliments", "complimenting", "phone", "offer", "initiating conversations", "clarification", "clarifications", "sympathy", "emotions", "language in social settings", "social settings", "register", "addressing people", "responses", "accepting an offer", "options", "alternatives and priorities", "beliefs and opinions", "interrupting", "interjecting", "discussion", "directions", "instructions", "announcements", "verbal reports", "oral messages", "inquiry", "interview", "interviews"],
    "The exact expressions for each function and their register: formal ('Good afternoon, ladies and gentlemen'; 'Would you be so kind as to…'; 'I regret that I am unable to…') and informal ('Hi'; 'Can you…?'); polite refusals ('I'm afraid I can't…'); taking turns, interrupting politely ('Sorry to interrupt, but…'); giving directions with landmarks and sequence words; telephone language ('May I speak to…', 'Hold on, please'); interview etiquette.",
    "Role plays and dialogues in Zambian situations (greeting the headteacher, phoning a clinic, inviting a guest of honour, asking the way to Kalabo market); pairs perform, the class gives feedback against a checklist (right expression, register, tone, body language).",
    "Mixing registers (greeting an elder with 'Hi'); direct commands where a polite request is needed; translating idioms word for word from a Zambian language; long silences or interruptions without polite phrases.",
    "School-based oral assessment (role play, presentation) marked with a checklist or rubric. In the written papers it appears as register and tone in directed writing (a speech, a letter to an official) and as vocabulary items."),
  e("public", "Public speaking and debate", 1,
    ["public speaking", "debate", "presentation", "drama", "short plays", "describing a process", "process", "stress and rhythm", "poetry", "reciting poems"],
    "Debate procedure: the motion, proposers and opposers, speaker of the house, time-keeper, points of order and information, rebuttal, the vote. A speech: salutation by rank, a clear position, three or four developed points with examples, a strong close. Voice: projection, pace, pauses, stress and rhythm, eye contact.",
    "A class debate on a Zambian motion ('Rural life is better than town life'), with roles assigned; or groups present a process (making nshima, planting maize) with sequence words; recitation of a poem with attention to stress.",
    "Reading the speech word for word; points without examples; ignoring the other side's arguments; wrong salutation order.",
    "Oral assessment with a rubric (content, organisation, delivery, language). In Paper 1 directed writing: a debate speech for or against a motion 'using the relevant points given and some of your own' (2022)."),
  e("figurative", "Figurative language: proverbs, idioms, riddles, figures of speech", 1,
    ["figurative language", "proverbs", "riddles", "idiomatic expressions", "idioms", "figures of speech"],
    "Proverbs and their meanings ('A rolling stone gathers no moss', 'Every dog has its day', 'The first cut is the deepest'); idioms ('put the cat among the pigeons', 'make a mountain out of a molehill', 'take the bull by the horns'); figures of speech (simile, metaphor, personification, hyperbole, irony, euphemism, onomatopoeia, alliteration) with examples.",
    "Learners match proverbs to situations, explain idioms in their own words, and use them in sentences and short dialogues; Zambian-language proverbs compared with English ones.",
    "Taking an idiom literally; misquoting a proverb; using a proverb that does not fit the situation.",
    "Paper 1 Section A topic 4 is nearly always two story titles that are proverbs or idioms ('A Drowning Man Catches at Straws', 'Put the Cat among the Pigeons'): the story must illustrate the meaning. Vocabulary and comprehension items ask the meaning of an expression in context."),

  // ── 2 Comprehension ────────────────────────────────────────────────────
  e("listening", "Listening comprehension", 2,
    ["listening comprehension"],
    "Listening for gist, specific details, speaker's attitude and implied meaning; note-taking while listening; predicting from the title.",
    "The teacher reads a short passage twice (a news item, a radio announcement, a dialogue); learners answer questions after the second reading.",
    "Writing down everything instead of key points; answering from general knowledge instead of the passage.",
    "School-based assessment: a passage read aloud, then short-answer or multiple-choice questions."),
  e("reading", "Reading comprehension", 2,
    ["reading comprehension", "intensive reading", "efficient reading", "extensive reading", "reading passages", "unabridged materials"],
    "Reading for gist and detail; skimming and scanning; finding what a pronoun refers to; working out a word's meaning from context; inference (what the writer implies); fact and opinion; the writer's purpose and tone; a title for a passage.",
    "Learners read a passage of 600–800 words with numbered paragraphs (on health, the environment, work, technology, a Zambian issue) and answer questions that name the paragraph; they justify each answer with the words of the passage. Extensive reading: class readers and newspapers, with reading logs.",
    "Choosing an option because it repeats words from the passage although it changes the meaning; answering from general knowledge; mixing up what a pronoun refers to; giving the dictionary meaning instead of the meaning in context.",
    "Paper 2 Question 2 [20]: one passage with numbered paragraphs, then about 10 questions. Most are multiple choice with four options (A–D), 2 marks each, each naming its paragraph: a detail ('According to paragraph 2, …'), a reference ('In paragraph 4, \"it\" refers to …'), meaning in context, an inference ('We can infer from paragraph 3 that …'), 'Which statement is NOT true?', the best title, a calculation from dates or figures in the passage. The last question tests vocabulary: match words in the passage to meanings, give antonyms of underlined words, or fill blanks [usually 4 items]."),

  // ── 3 Composition ──────────────────────────────────────────────────────
  e("basic", "Basic writing skills", 3,
    ["basic writing skills", "the sentence", "spelling", "punctuation", "paragraphing"],
    "Sentence types (simple, compound, complex) and sentence variety; topic sentence and supporting sentences; one main idea per paragraph; linking words between paragraphs; capital letters, full stops, commas, apostrophes, quotation marks; commonly confused spellings (their/there, its/it's, loose/lose).",
    "Learners rewrite an unparagraphed text into paragraphs with topic sentences; correct a passage full of punctuation and spelling errors; expand notes into sentences of different types.",
    "Run-on sentences joined by commas; one-sentence paragraphs; no topic sentence; 'alot', 'there' for 'their'.",
    "Marked in every piece of writing under language and organisation; the error-correction exercise in Paper 2 Question 1 (2020: an underlined word in each sentence is wrong)."),
  e("narrative", "Narrative writing (stories)", 3,
    ["narrative writing", "narrative", "narratives", "story writing", "features and techniques of narratives", "short story"],
    "Plot (exposition, rising action, climax, falling action, resolution); first or third person kept throughout; past tenses; setting in a few vivid details; dialogue punctuated correctly; suspense; an ending that answers the title or uses the given words exactly.",
    "Learners plan a story on a flow chart (beginning, problem, climax, resolution) before writing; write a story that begins or ends with given words; peer-mark with the ECZ criteria (content, organisation, language).",
    "A story that does not lead to the given ending, or changes its words; a long build-up and a rushed climax; switching between present and past tenses; a proverb title the plot does not illustrate.",
    "Paper 1 Section A (choose one of six, 250–350 words): topic 1 is a story beginning or ending with given words ('…the value of one's life is…'; 'Last Friday, the whole community came to a standstill.'); topic 4 is two story titles, usually proverbs or idioms. Words beyond the limit are not marked."),
  e("descriptive", "Descriptive writing", 3,
    ["descriptive writing", "describing a person", "describing a place", "describing events", "describing careers", "description"],
    "Describing a person, place, object, event or occupation by the senses (sight, sound, smell, touch, taste) and feelings; spatial or chronological order; precise adjectives and adverbs; figures of speech; little plot.",
    "Learners observe a real place (the school market, the Zambezi floodplain in the rainy season) and list sense details before writing; compare a flat and a vivid description.",
    "Writing a story instead of a description (too much plot); lists of adjectives without a picture; no feelings.",
    "Paper 1 Section A topic 2 is descriptive ('Describe the longest distance you have walked'; 'Describe an occasion that made you…'; 'Describe the way people dress nowadays')."),
  e("expository", "Expository (explanatory) writing", 3,
    ["expository writing", "expository", "expository essays", "features of expository writing", "compare and contrast", "explanatory"],
    "Explaining how or why: an introduction that states what will be explained, one cause, step or reason per paragraph with an example, logical connectors (firstly, as a result, consequently, in addition), a conclusion; compare and contrast by points or by subjects.",
    "Learners plan 'Explain how your community can prevent…' as a spider diagram, then write; compare two things in a table before writing a compare-and-contrast essay.",
    "Narrating a story instead of explaining; points without examples; arguing for one side when the task only asks to explain.",
    "Paper 1 Section A topic 3 is explanatory ('Explain why some parents are strict with their children'; 'Explain how laziness is like a disease')."),
  e("persuasive", "Argumentative and discursive writing", 3,
    ["persuasive writing", "argumentative", "argumentative composition", "argumentative writing", "argumenta tive", "discursive", "discursive composition"],
    "Argumentative: take ONE side ('Argue for or against') and keep to it, three or four developed points with evidence, answer the other side briefly, a firm conclusion. Discursive: discuss both sides fairly ('Discuss'), then a balanced conclusion with your view. Linking words: furthermore, however, on the other hand, nevertheless, in conclusion.",
    "Learners brainstorm points for and against on a Zambian issue (bride price, social media, early marriage, the dependency syndrome), sort them in a table, then write one argumentative and one discursive plan.",
    "Changing sides halfway; 'discussing' only one side; emotional statements without reasons; ignoring the exact wording of the motion.",
    "Paper 1 Section A topic 5 is usually discursive ('Social media has brought about a lot of … Discuss.') and topic 6 argumentative ('Argue for or against: female teachers are better than male teachers')."),
  e("letters", "Letter writing", 3,
    ["letter writing", "informal letter", "semi-formal letter", "formal letter", "formal letters", "letter to the editor"],
    "Informal: writer's address and date top right, 'Dear Mwila,', friendly opening, body in paragraphs, 'Yours sincerely' or 'Your friend', first name. Formal: writer's address and date, the recipient's title and address on the left, 'Dear Sir/Madam,', a heading (RE: …) underlined, a first paragraph stating the purpose, one point per paragraph, 'Yours faithfully' (with Sir/Madam) or 'Yours sincerely' (with a name), signature and full name. Semi-formal sits between (to a teacher, a pastor). Letter to the editor: 'The Editor, Times of Zambia, …', a heading, the opinion with reasons.",
    "Learners label the parts of a model letter, then write letters for real purposes: advising a friend, complaining to the council about a broken borehole, applying for a job, writing to the editor about litter in town.",
    "'Yours faithfully' after a name; no heading in a formal letter; informal language ('Hi, how are you?') to an official; addresses in the wrong place; no purpose stated.",
    "Paper 1 Section A sometimes offers a letter as one of the six topics ('Write a letter to a friend seeking advice on a problem'); Section B directed writing is often an advisory letter from notes (2019, 2023). Marked for format, content and language."),
  e("report", "Report writing", 3,
    ["report writing", "introduction to report writing", "detailed or major reports", "detailed major reports", "major reports", "report"],
    "Formal report: To, From, Date, Subject (or a title); Introduction (terms of reference: who asked, why, how the information was gathered); Findings under sub-headings; Conclusion; Recommendations; name, signature and position. Formal, impersonal language; past tense for what was found; relevant points only.",
    "Learners turn a set of notes (a meeting about drug abuse, a visit to a business that wants a loan) into a report: first cross out the irrelevant notes, group the rest under headings, then write.",
    "Writing a letter or a story instead of a report; copying every note including the irrelevant ones; no recommendations; personal language ('I think').",
    "Paper 1 Section B directed writing [20], 250–350 words, from given notes: a report to the headteacher on why the team arrived late (2017 GCE), on a business applying for a loan (2024 GCE), on drug and alcohol abuse for the MP (2024), on wild animals attacking people (2025). The notes include points to leave out."),
  e("speech", "Speech writing", 3,
    ["speech writing", "speech of introduction", "main speech", "keynote", "vote of thanks"],
    "Salutation in order of rank (Guest of Honour, the Headteacher, members of staff, fellow pupils…), introduction of the speaker and purpose, developed points, a call to action or wishes, closing ('Thank you for your attention'). A vote of thanks names who is thanked and why; a speech of introduction presents a speaker's name, position and achievements.",
    "Learners write and deliver a speech on a real occasion (prize-giving day, an anti-drugs campaign, introducing a guest speaker), using given notes and their own ideas.",
    "Salutations in the wrong order or missing; writing an essay with no audience; copying irrelevant notes; no closing.",
    "Paper 1 Section B directed writing: a motivational speech to school leavers on career choice (2016 GCE), a speech on the dangers of drug abuse (2018), a debate speech (2022), an MP's speech on a mosquito outbreak (2026 GCE)."),
  e("minutes", "Minutes of a meeting", 3,
    ["minutes", "writing minutes", "introduction to writing minutes"],
    "Heading (name of the body, type of meeting, date, time, venue); members present, absent with apology, in attendance; numbered items in the agenda order: opening, adoption of the agenda, minutes of the last meeting, matters arising, each item, any other business, date of next meeting, closing; reported speech in the past tense; who proposed and seconded; signatures of chairperson and secretary.",
    "From an agenda and jumbled notes, learners sort the notes under the agenda items and write the minutes.",
    "Writing in direct speech or the present tense; items out of agenda order; leaving out attendance or the closing time.",
    "Paper 1 Section B: the minutes of a Debating Society AGM from an agenda and jumbled notes (2021)."),
  e("articles", "Articles and editorials", 3,
    ["article writing", "news article", "feature article", "editorial"],
    "News article: headline, by-line, the 5Ws in the first paragraph, facts in order of importance, quotations. Feature article: a catchy title, an engaging opening, the writer's view with examples. Editorial: the newspaper's opinion on an issue, a recommendation.",
    "Learners write a school newspaper page: a news report of sports day, a feature on a local craft, an editorial on school cleanliness.",
    "No headline; opinion in a news report; no clear issue in an editorial.",
    "A possible Section B directed-writing task or a Section A choice; marked for format, content and language."),
  e("lifewriting", "Biography, autobiography, diary, profile and CV", 3,
    ["biography writing", "biography", "auto biography", "autobiography", "diary writing", "diary entries", "writing diary entries", "introduction to writing diary entries", "profile", "professional profile", "curriculum vitae", "resume", "memorandum"],
    "Autobiography (first person) and biography (third person) in time order with key events and their effect; diary: date, informal first person, feelings; professional profile: a short summary of skills and goals; CV and résumé: personal details, education, experience, skills, referees, in a set layout; memorandum: To, From, Date, Subject, short body, initials.",
    "Learners interview a family member to write a biography; keep a diary for a week; write their own CV for a holiday job.",
    "Mixing first and third person; a CV in paragraphs; no dates.",
    "Mainly school-based assessment; a memo or a CV may be set as directed writing."),

  // ── 4 Structure ────────────────────────────────────────────────────────
  e("tenses", "Tenses and verb forms", 4,
    ["tenses", "present simple", "present continuous", "past simple", "past continuous", "future simple", "future continuous", "present perfect", "past perfect", "future perfect", "the future tense", "the unreal past", "unreal past", "linking verbs", "verb expressions", "followed by ing", "infinitive", "object infinitive", "the gerund and present participle", "gerund", "ability", "expressing ability", "emphatic form"],
    "Form and use of each tense, with time words (already, yet, since, for, by the time); sequence of tenses; the unreal past ('It is high time you settled…', 'I wish I knew', 'I'd rather you went'); verbs followed by -ing (enjoy, avoid, prefer … to …) or the infinitive (want, decide, agree); gerund and present participle; can, could, be able to.",
    "Learners complete timelines, correct tense errors in a passage, and transform sentences ('It is time…' → 'It is high time you…'; 'He likes bananas more than oranges' → 'He prefers eating bananas to eating oranges').",
    "'I am knowing'; 'It is high time you settle'; 'prefer … than'; 'enjoy to swim'; wrong past participles (drunk/drank, lain/laid).",
    "Paper 2 Question 1 transformations (1 mark each, the whole sentence correct): 'It is high time you settled the outstanding debts' (2024 GCE), 'He prefers eating bananas to eating oranges' (2025 GCE), 'I prefer keeping quiet to chatting with you' (2026 GCE)."),
  e("words", "Parts of speech, nouns, determiners and adjectives", 4,
    ["parts of speech", "introduction to parts of speech", "possessive nouns", "irregular nouns", "countable nouns", "uncountable nouns", "collective nouns", "definite and indefinite articles", "intensifiers", "adjectives", "order of adjectives", "determiners", "adjectives of quantity", "possessive adjectives", "demonstrative adjectives"],
    "The eight parts of speech and how a word's function decides its class; plurals and possessives (the learners' books, the children's toys); countable and uncountable nouns (much/many, few/little, a piece of advice); collective nouns; a/an/the; intensifiers (very, too, so, such); the order of adjectives (opinion-size-age-shape-colour-origin-material-purpose).",
    "Sorting words from a passage by part of speech; correcting 'advices', 'furnitures', 'informations'; ordering adjectives in phrases ('a beautiful old wooden chair').",
    "Uncountable nouns made plural; 'the' before general nouns; wrong adjective order; 'so' and 'such' mixed up.",
    "Paper 2 Question 1 vocabulary and error-correction items; transformations with 'so … that' / 'such … that' ('He is so experienced a goalkeeper that…', 2022 GCE)."),
  e("concord", "Subject–verb agreement (concord)", 4,
    ["agreement", "concord", "subject verb agreement", "subject agreement", "indefinite pronouns", "compound subject", "correlative conjunctions", "agreement with relative clauses", "agreement with modal verbs", "agreement in inverted sentences", "agreement in the passive voice"],
    "A singular subject takes a singular verb; 'as well as', 'together with', 'along with' do not make a subject plural ('The chief, along with his headmen, IS attending'); 'neither … nor' and 'either … or' agree with the nearer subject; indefinite pronouns (everyone, each, nobody) are singular; collective nouns; agreement after relative pronouns and in inverted sentences.",
    "Learners choose the verb in sentences from Zambian contexts, then explain why; spot agreement errors in a passage.",
    "'The chief, along with his headmen, are…'; 'Neither Mwiza nor Mwaka are…'; 'Each of the learners have…'.",
    "Paper 2 transformations: 'Sichula, as well as Yelesani, is good at Mathematics' (2017 GCE); 'Neither Mwape nor Chalwe knows their rights' (2024 GCE); 'The chief, along with his headmen, is attending…' (2025 GCE); 'Kalunga, together with his friends, has…' (2026 GCE)."),
  e("adverbial", "Reason, purpose, result, contrast, time and condition", 4,
    ["reason", "expressing reason", "purpose", "result", "expressing result", "contrast", "expression of contrast", "time", "expressions of time", "now that", "seeing that", "participial phrases", "condition", "types of condition", "other ways of expressing condition", "conditional sentences", "likely probable conditional sentences", "unlikely improbable", "impossible conditional sentences", "even if condition"],
    "Reason: because, since, as, now that, seeing that, owing to, due to; a participial phrase ('Being new, the manager was introduced…'). Purpose: so that, in order to, with a view to + -ing. Result: so … that, such … that, too … to, consequently. Contrast: although, though, even though, despite / in spite of + noun or -ing, however, no matter how, adjective + as + subject ('Poor as she was, …'). Time: no sooner … than, hardly/scarcely … when, as soon as, by the time. Condition: the three types (if + present / will; if + past / would; if + past perfect / would have), unless (= if not), provided that, but for, even if.",
    "Learners join pairs of sentences in several ways; turn 'If you do not train harder, you will not win' into 'Unless you train harder, you will not win'; a game matching beginnings to correct endings.",
    "'Despite of'; 'Although … but'; 'Unless you do not…' (double negative); wrong tense in the if-clause ('If I would have known'); 'No sooner … when'.",
    "The most tested family in Paper 2 transformations, every year: 'Unless you remain focused, you will not emerge victorious'; 'In spite of being very tall, Betty…'; 'Poor as Mrs Milimo was, she managed…'; 'We came here with a view to seeing…'; 'No matter how well Mabvuto played, he failed…'; 'But for the huge crowd, my niece would have seen me'; 'Now that the farmers have harvested their crops, they…'; 'Hungry as my uncle was, he did not eat anything'."),
  e("inversion", "Inversion and emphasis", 4,
    ["inversion in adverbs", "inversion", "position of adverbs", "viewpoint adverbs", "disjuncts", "linking adverbs", "adverbs of degree", "modal adverbs"],
    "After a negative or limiting adverbial at the start of a sentence, the auxiliary comes before the subject: Not until…, No sooner had … than…, Scarcely/Hardly had … when…, Little do…, Under no circumstances are…, At no time had…, By no means must…, So + adjective/adverb + auxiliary + subject + that… ('So tired was Grace that…'). Position of adverbs; disjuncts (fortunately, frankly); linking adverbs (however, therefore).",
    "Learners rewrite ordinary sentences beginning with Not until, No sooner, Scarcely, Little, Under no circumstances; then explain the word order rule.",
    "'Not until the bridge is repaired we can access…' (no inversion); 'No sooner had she left when…'; 'Hardly had … than…'.",
    "In Paper 2 transformations almost every year: 'Not until next Thursday will you manage to find him'; 'No sooner had Andy won the race than he fainted'; 'Scarcely had they brought the issue to my attention when they left'; 'Little do criminals realise that…'; 'Under no circumstances are learners allowed out of bounds'; 'So fluently did Mr Mwansa speak that…'; 'At no time had the prisoners been subjected to…'."),
  e("relative", "Relative clauses and comparison", 4,
    ["relative clauses", "relative pronouns", "defining and non defining relative clauses", "adverbs as relatives", "comparison", "formation of the comparative and superlative", "other ways of expressing comparison", "comparatives", "superlatives", "the comparative"],
    "Who, whom, whose, which, that, where, when; defining clauses (no commas) and non-defining (commas, never 'that'); preposition + whom/which. Comparison: -er/-est and more/most; as … as, not as/so … as; the + comparative, the + comparative ('The longer we waited, the more anxious we became'); the least…; prefer … to….",
    "Learners combine two sentences with a relative pronoun ('Chewe is my friend. His sister has a scholarship.' → 'Chewe, whose sister…, is my friend'); compare items from a table of prices or heights.",
    "'Chewe who's sister'; 'that' in a non-defining clause; 'more better'; 'the most cleanest'.",
    "Paper 2 transformations: 'Chewe, whose sister has been awarded a scholarship…, is my friend' (2023); 'Chanda is not as good a singer as Dabwitso' (2023); 'That knife is not as blunt as this one' (2022 GCE); 'Mumbi is the least intelligent member…'; 'The longer we waited outside the courtroom, the more our anxiety increased' (2024 GCE)."),
  e("voice", "Active and passive voice", 4,
    ["voice", "active and passive voice", "passive"],
    "The passive: the object becomes the subject, be (in the tense of the active verb) + past participle, by + agent when it matters; passive with modals and continuous tenses ('Pumpkins are being eaten'); 'It is said that… / He is said to…' ('She was reported to have died of…').",
    "Learners change news headlines and notices between active and passive and decide when the agent can be left out.",
    "Wrong tense of 'be'; 'was being eat'; leaving out 'by' when the agent is needed; changing the meaning.",
    "Paper 2 transformations: 'Cassava was being roasted and given to their parents by the children'; 'He will be made President of the country by the Members of Parliament' (2022 GCE); 'They were reported not to have renewed their trading licences' (2026 GCE)."),
  e("speechreport", "Direct and indirect (reported) speech and question tags", 4,
    ["direct and indirect speech", "direct speech", "indirect reported speech", "reported speech", "indirect speech", "question tags", "question tags and short answers", "positive negative and imperative question tags"],
    "Reporting verbs (said, told, asked, advised, commanded); tense back-shift (will → would, have done → had done); pronoun and time/place changes (today → that day, tomorrow → the following day, here → there); reported questions and commands. Question tags: positive sentence, negative tag and the reverse; same auxiliary; imperatives ('…, will you?'); 'Let's…, shall we?'; 'I am…, aren't I?'; somebody/everyone takes 'they'.",
    "Learners report a dialogue between a teacher and a learner; then add tags to sentences and say them with rising or falling intonation.",
    "No back-shift; 'He said that he will…'; keeping 'tomorrow'; question order in reported questions ('He asked where was I'); 'isn't it?' on every sentence.",
    "Paper 2 transformations every year: 'The goalkeeper said that he was not responsible for the loss'; 'My mother told me to keep my money in that tin until the following day'; 'She said, \"I will meet all the concerned parties today.\"' (reverse, 2024 GCE); 'Stay away from the fence, will you?'; 'There is an adage that states that \"Health is wealth\", isn't there?'; 'Somebody has stolen my apple, haven't they?' (2026 GCE)."),
  e("prepositions", "Prepositions and phrasal verbs", 4,
    ["prepositions", "types of prepositions", "phrasal verbs", "verb preposition", "verb adverb particle", "the form structure phrasal verb"],
    "Prepositions of time, place and movement; fixed prepositions (interested in, good at, responsible for, prefer … to, accuse of, look down on); phrasal verbs and their meanings (put out a fire, put off a meeting, call off, look into, turn down, give up).",
    "Gap-fill passages; learners write sentences with phrasal verbs from a word wall; a matching game of verbs and meanings.",
    "'Discuss about'; 'married with'; 'put off' for 'put out'; 'look down to'.",
    "Paper 2 Question 1 vocabulary items (2022 GCE: preposition choice; 2016 GCE: prepositions); transformations ('Felix looks down on elderly people', 2025 GCE; 'The monitor is responsible for collecting the books')."),
  e("vocabulary", "Vocabulary: sense relations and word building", 4,
    ["sense relations", "synonyms", "antonyms", "homonyms", "homophones", "word building", "affixation", "prefixes and suffixes"],
    "Synonyms and antonyms; homophones and confusable words (sow/sew, hare/hair, lose/loose, precede/proceed, proscribed/prescribed, troupe/troop, boarders/borders, eligible/illegible, wage war, next of kin); prefixes and suffixes that change meaning or word class (honest → dishonest → dishonesty); collocations (in droves, implicated in).",
    "Word families on charts; choosing the right word in context sentences; a 'confusables' quiz.",
    "Choosing a word because it sounds right; the wrong word class ('He spoke confident'); spelling the wrong homophone.",
    "Paper 2 Question 1 Section 1 [10]: 20 sentences each with three or four options to choose from (2016, 2017, 2024 GCE: faulty, sow, implicated, proscribed, troupe, kin), or a word list to fill blanks (2023: urge, exquisite, avert, monotony), or a cloze passage (2019), or an underlined wrong word to correct (2020). Comprehension's last question tests vocabulary in context."),

  // ── 5 Summary ──────────────────────────────────────────────────────────
  e("summary", "Summary writing", 5,
    ["summary writing", "introduction to summary", "types of summaries", "title summary", "sentence summary", "paragraph summary", "prose summary", "prose summaries", "writing prose summaries", "writing a prose summary", "verbal summary", "verbal summaries", "short texts and conversations"],
    "Read for the exact question (only the points it asks for), underline the relevant points, write them in note form, then join them into continuous prose in your own words; leave out examples, figures, repetition and quotations; begin with the given opening words; count the words and stay within the limit. Title, sentence and paragraph summaries build up to the prose summary.",
    "Learners underline the relevant points in a passage for a given question, compare their list with a partner's, then write the summary and count the words.",
    "Summarising the whole passage instead of the aspect asked; copying sentences word for word; adding examples or opinions; writing notes instead of prose; ignoring the opening words; going over the word limit.",
    "Paper 2 Question 3 [20]: 'In not more than N words (110–155), explain/describe… Continue the given opening sentence' on one aspect of a passage ('how the camel is well suited for desert areas', 2024 GCE; 'the negative consequences of impatience', 2023; 'the health benefits of wheatgrass', 2022 GCE). Marked for content points and expression; words beyond the limit are not credited."),
  e("notes", "Note-making, tabulation and abbreviations", 5,
    ["note summary", "note summaries", "types of note summaries", "note making", "note taking", "tabulation", "tabulation skills", "tabulating information", "abbreviations", "types of abbreviation", "short messages", "short message system", "sms", "advertisements", "types of advertisements"],
    "Notes with headings, numbered points and abbreviations; tables with headed columns; standard abbreviations (e.g., i.e., etc., approx., govt., NB) and acronyms; SMS: short, clear, polite; advertisements: product, features, price, contact, persuasive language.",
    "Learners make notes from a talk or a passage, then turn a paragraph of figures into a table; write an SMS reminder and a classified advertisement for the school tuck shop.",
    "Full sentences instead of notes; a table without headings; text-speak in formal messages.",
    "School-based tasks; note-making is the first step of the Paper 2 summary."),
];

export const HOW_ECZ_SETS_ENGLISH = `HOW ECZ SETS ENGLISH LANGUAGE (1121), from 25 papers of 2016–2026:
- Paper 1 (1 hour 45 minutes), writing:
  - Section A, Composition: SIX topics, candidates write on ONE in 250–350 words (words past 350 are not marked). The pattern almost every year: 1 a story beginning or ending with given words; 2 descriptive ("Describe …"); 3 explanatory ("Explain how/why …"); 4 two story titles, (a) and (b), usually proverbs or idioms ("Every Dog has its Day"; "Put the Cat among the Pigeons"); 5 discursive ("… Discuss."); 6 argumentative ("Argue for or against: …"). Sometimes a letter replaces one. Topics are Zambian social issues: teenage pregnancy, early marriage, drug abuse, bride price, social media, career and subject choice, the dependency syndrome, money, relatives, honesty.
  - Section B, Directed (functional) writing: ONE compulsory task in 250–350 words from given notes, "using the relevant points only" and often "adding some of your own": a report (to a headteacher, an MP, a Permanent Secretary), a speech (motivational, debate, an MP's), an advisory letter, minutes of a meeting from an agenda and jumbled notes, a tour guide's explanation. The notes always include a few IRRELEVANT points that must be left out ("allow poaching").
  - Both sections are marked for content and relevance, organisation and format, and language (accuracy, variety, vocabulary, spelling, punctuation).
- Paper 2 (2 hours), language and reading:
  - Question 1, Structure: Section 1 [10], vocabulary in one form: 20 sentences with a choice of three or four words (confusables: sow/sew, proscribed/prescribed, troupe/troop, kin), a word list to fill blanks, prepositions, a cloze passage, or error correction; Section 2 [10], TEN transformations, 1 mark each: "Complete sentence B so that it means the same as sentence A, as one sentence", with B's opening words given.
  - Question 2, Comprehension [20]: one passage (600–900 words, numbered paragraphs, a factual or social topic), about ten questions, mostly four-option multiple choice of 2 marks naming the paragraph, ending with a vocabulary question (match words to meanings, antonyms, or blanks).
  - Question 3, Summary [20]: "In not more than N words (110–155), explain …. Continue the given opening sentence", on ONE aspect of a passage, in continuous prose and in the candidate's own words.
- The transformation structures ECZ returns to: Not until / No sooner … than / Scarcely … when / Little do / Under no circumstances / So + adjective + inversion; Unless; In spite of / Despite / No matter how / Adjective + as + subject; But for; with a view to + -ing; It is high time + past; prefer … to …; the + comparative, the + comparative; not as … as; reported speech (both ways); question tags; the passive (including "He was reported to have …"); participial openings ("Having written …", "Alighting from the taxi, …", "Being new, …"); neither … nor / as well as / along with (agreement); relative clauses with whose; noun clauses ("That the criminal escaped surprised me").`;

const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN AN ENGLISH LANGUAGE LESSON (follow these inside the lesson plan layout):
- Say which component the lesson is (Listening and Speaking, Comprehension, Composition, Structure or Summary): the second number of the sub-topic code (3.4.4.2 = Form 3, Structure). Use the component's usual length: Listening and Speaking and Structure are single periods (40 minutes); Comprehension, Composition and Summary are doubles (80 minutes).
- Introduction: a real text or situation (a short dialogue, a newspaper headline, a letter, a radio announcement, a learner's sentence with an error) that makes the language point needed.
- Lesson Development: present the language with MODEL examples (a model letter, a model report, sentences showing the structure), let learners find the pattern or rule themselves, then controlled practice, then free use in speech or writing. Writing lessons go plan → draft → peer check against the ECZ criteria → final copy.
- Activities are things learners SAY or WRITE in Zambian contexts (Kalabo, the Kuomboka, a clinic, the school tuck shop), in pairs and groups, not copying notes.
- Assessment Criteria: observable ("Learners rewrite five sentences beginning with 'Not until' with the auxiliary before the subject"; "Learners write a formal letter with both addresses, a heading and 'Yours faithfully'").
- Exercise: items in the ECZ format of the component (transformations with B's opening words, a short passage with questions naming the paragraph, a summary with a word limit and opening words); in the teacher's role, the entry's MISTAKES to watch for.`,
  homework: `ENGLISH LANGUAGE HOMEWORK (the ## Homework section of the lesson plan):
- In ECZ form: for Structure, 5–10 transformations ("Complete sentence B …", with B's opening words) or vocabulary items; for Composition, ONE writing task with the word range (250–350 words for Forms 3–4; 150–250 for Forms 1–2) or a plan to complete; for Comprehension or Summary, a short passage you write yourself (300–450 words, numbered paragraphs) with questions or a summary task with a word limit and opening words.
- End with "**Answers (for the teacher):**": every completed sentence (with acceptable alternatives), or the content points and marking criteria for a writing task.`,
  schemeOfWork: `ENGLISH LANGUAGE SCHEME OF WORK:
- ONE ROW PER LESSON, four lessons a week (6 periods: two single periods and two double periods), in a two-week cycle:
  - Week A (odd teaching weeks): Listening and Speaking (single), Comprehension (double), Composition (double), Structure (single).
  - Week B (even teaching weeks): Listening and Speaking (single), Structure (single), Structure (double), Summary (double).
  So Listening and Speaking and Structure come every week, Structure twice in Week B, and Comprehension, Composition and Summary once a fortnight. After an assessment week, carry on with the cycle where it stopped.
- Take each component's sub-topics in syllabus order. A sub-topic may take two or more lessons: then each lesson does the next activities of that sub-topic (first lesson: discussing and identifying; next lesson: constructing, writing or role-playing), with the same code, competence and standard. Pair components where they help each other (a reported speech Structure lesson in the week of minutes writing; descriptive writing with figurative language).
- Teaching and Learning Materials, by component (choose 2–4 that suit the activity):
  - Listening and Speaking: dialogue cards, flip charts, sentence strips, role-play materials, audio/visual recordings, online tools.
  - Comprehension: passages, audio/visual and audio books, a class reader, charts of new vocabulary, highlighters.
  - Composition: model compositions, flip charts, flash cards, graphic organisers, picture cards.
  - Structure: flip charts, flash cards, sentence strips, picture cards, real objects, timelines.
  - Summary: model summaries, charts/posters, graphic organisers.
- Assessment / Strategies: 3–6 that fit the lesson, mixing how it is taught and how learning is checked, not the same list every row:
  - Listening and Speaking: role play, dialogue practice, pair work, simulation, oral presentation, peer review.
  - Comprehension: question and answer, group discussion, quiz, paper-based assessment.
  - Composition: exposition, group work, drafting and peer review, written assignment.
  - Structure: exposition, pair work, sentence construction exercise, quiz, assignment.
  - Summary: group work, task-based activity, paper-based assessment, peer review.
- Forms 3 and 4: practise the ECZ papers' tasks regularly (composition types, directed writing from notes, transformations, comprehension, summary within a word limit) and plan one timed practice paper each term.`,
  assessment: `ENGLISH LANGUAGE TESTS:
- Follow HOW ECZ SETS ENGLISH LANGUAGE above and the section layout in the ECZ style. Write every passage YOURSELF (original, 600–800 words for comprehension, 450–650 words for summary, numbered paragraphs, a factual or social topic set in Zambia or Africa); never copy a published text.
- Composition and directed writing: give the word range; for directed writing give the NOTES as a bulleted list that includes two or three irrelevant points; the marking key gives the content points expected, the format, and the marks by criterion.
- Transformations: give sentence A and the opening words of sentence B; each tests ONE structure from the list in HOW ECZ SETS ENGLISH LANGUAGE; one correct answer (accept true alternatives in the key).
- Comprehension multiple choice: each question names its paragraph; one option is correct by the passage, the others are plausible (they repeat passage words but change the meaning).
- Summary: the question asks for ONE aspect of the passage; the key lists every content point (more than the marks) and the marks for expression.`,
  learnerNotes: `ENGLISH LANGUAGE LEARNER NOTES:
- Structure: the rule in one or two plain sentences, a table of forms where it helps (tenses, reported-speech changes, question tags), five or more example sentences in Zambian contexts, and a "Common mistakes" box with corrections.
- Writing: the layout as a labelled model (a short model letter, report, speech or set of minutes in full), a checklist the learner can tick, and useful phrases.
- Comprehension and summary: the steps as a numbered list, with a short worked example.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box from its EXAM line, without naming years.`,
  recordOfWork: "",
};

/**
 * The topics an English scheme of work covers in one term, when nothing is ticked.
 *
 * The English syllabus does not say which term a topic belongs to, and its five
 * components (the second digit of a code: 2.1 Listening and Speaking, 2.2
 * Comprehension, 2.3 Composition, 2.4 Structure, 2.5 Summary) are taught side
 * by side all year. So each component's sub-topics, in syllabus order, are
 * shared out across the three terms by TERM_SHARES; Term 1 gets half
 * (as in the Languages Department's own Form 2 scheme), Term 3 the least
 * because of end-of-year examinations. Comprehension is reading skill
 * practised all year, so every term gets all of its sub-topics.
 * A teacher who ticks topics on the form overrides this.
 */
export const TERM_SHARES = [0.5, 0.3, 0.2] as const;
const ALL_YEAR = new Set([2]); // components repeated every term: Comprehension

export function englishTermTopics<T extends { code: string; subTopics: { code: string }[] }>(topics: T[], term: number): T[] {
  if (term < 1 || term > 3) return [];
  // The sub-topics of each component, in order.
  const byComponent = new Map<number, string[]>();
  for (const t of topics) {
    const c = componentOf(t.code + ".");
    if (!c) continue;
    for (const s of t.subTopics) byComponent.set(c, [...(byComponent.get(c) ?? []), s.code]);
  }
  // This term's slice of each component: from the end of the previous terms' shares to the end of this one's.
  const keep = new Set<string>();
  for (const [component, codes] of byComponent) {
    if (ALL_YEAR.has(component)) { codes.forEach((c) => keep.add(c)); continue; }
    const upTo = (n: number) => Math.min(codes.length, Math.ceil(codes.length * TERM_SHARES.slice(0, n).reduce((a, b) => a + b, 0) - 1e-9));
    codes.slice(upTo(term - 1), upTo(term)).forEach((c) => keep.add(c));
  }
  return topics
    .map((t) => ({ ...t, subTopics: t.subTopics.filter((s) => keep.has(s.code)) }))
    .filter((t) => t.subTopics.length > 0);
}

export const isEnglish = (subject?: string) => /\benglish\b/i.test(subject ?? "") && !/literature/i.test(subject ?? "");

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
/** The component of a syllabus code: "3.4.4.2" → 4 (Structure). */
const componentOf = (code?: string) => {
  const m = /^\d\.([1-5])\./.exec((code ?? "").trim());
  return m ? Number(m[1]) : 0;
};

/** The entries whose name or an alias appears in a piece of text. */
const named = (text: string) => {
  const t = ` ${norm(text)} `;
  return ENGLISH_ENTRIES.filter((x) => [x.name, ...x.aliases].some((a) => t.includes(` ${norm(a)} `)));
};

function entriesFor(inputs: Inputs, feature: string): EnglishEntry[] {
  // The sub-topic's own name first ("Tabulation Skills" under the topic "Summary Writing" is note-making,
  // not prose summary); the topic and the test's topic list only when that finds nothing.
  let found = named(inputs.subTopic ?? "");
  if (!found.length) found = named([inputs.topic, inputs.topics, inputs.taught].filter(Boolean).join(" "));
  // No name matched: the component of the code gives the kind of lesson.
  if (!found.length) {
    const comps = new Set([inputs.subTopicCode, ...(inputs.topicCodes ?? "").split(/[,;\s]+/)].map(componentOf).filter(Boolean));
    found = ENGLISH_ENTRIES.filter((x) => comps.has(x.component));
    if (feature === "lessonPlan" && found.length > 3) found = found.slice(0, 3);
  }
  if (!found.length && feature === "schemeOfWork") found = ENGLISH_ENTRIES;
  return found;
}

const full = (x: EnglishEntry) =>
  [`### ${x.name} (${COMPONENTS[x.component]})`, `KNOW: ${x.facts}`, `ACTIVITY: ${x.activity}`, `MISTAKES: ${x.mistakes}`, `EXAM: ${x.exam}`].join("\n");
const brief = (x: EnglishEntry) => `- ${x.name} (${COMPONENTS[x.component]}): ACTIVITY: ${x.activity} EXAM: ${x.exam}`;

export const ENGLISH_GUIDE: SubjectGuide<EnglishEntry> = {
  is: isEnglish,
  entriesFor,
  block(feature, inputs) {
    if (!isEnglish(inputs.subject)) return "";
    const entries = entriesFor(inputs, feature);
    const short = feature === "schemeOfWork" || entries.length > 6;
    const rules = feature === "lessonPlan" ? [RULES.lessonPlan, RULES.homework].join("\n\n") : RULES[feature] ?? "";
    const papers = feature === "assessment" || feature === "learnerNotes" ? HOW_ECZ_SETS_ENGLISH : "";
    const list = entries.length ? `LESSON-KIND ENTRIES:\n${entries.map(short ? brief : full).join(short ? "\n" : "\n\n")}` : "";
    return `ENGLISH LANGUAGE GUIDE (for teaching and assessing O Level English Language in Zambia, to use with the OFFICIAL SYLLABUS: follow its rules inside the required layout; use the entries as reference material and write in your own words, never copying them out):

${[papers, rules, list].filter(Boolean).join("\n\n")}`.trim();
  },
  mistakesFor(inputs) {
    if (!isEnglish(inputs.subject)) return "";
    return entriesFor(inputs, "remedial")
      .map((x) => `${x.name}\nCommon mistakes: ${x.mistakes}\nA different way to teach it: ${x.activity}\nKey facts: ${x.facts}`)
      .join("\n\n");
  },
};

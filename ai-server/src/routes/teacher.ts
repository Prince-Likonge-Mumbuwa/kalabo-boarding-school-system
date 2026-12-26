/**
 * /api/teacher — what the school app's AI Tools pages call. Every request
 * carries the teacher's sign-in token (checked by `requireTeacher`).
 *
 *   POST   /session      "I have opened AI Tools": which tools are on, may I use them,
 *                        which subjects/levels have material, how many generations are left today
 *   POST   /usage        "I opened this tool" (for the superAdmin's usage view)
 *   POST   /generate     write a document; the reply is a stream of JSON lines (see below)
 *   GET    /curriculum-map?subject=&level=   the topics and sub-topics for one class (for dropdowns), from an
 *                        approved syllabus map or a teaching module, plus each sub-topic's module activities
 *   (POST /generate with a lesson plan's inputs.followUpOf + followUpKind writes a remedial or continuation lesson)
 *   POST   /efile/:id/evaluation/draft   after the lesson: the teacher's answers -> an evaluation statement (not saved)
 *   PUT    /efile/:id/evaluation         save the (edited) statement into the lesson plan; if the lesson did not go
 *                                       well, the AI writes its remedial work into the Remedial Work Plan section
 *   GET    /efile        the teacher's saved documents (without their text)
 *   GET    /efile/:id    one saved document
 *   PUT    /efile/:id    the teacher's edits to a saved document: { title?, content? }
 *   DELETE /efile/:id    remove a saved document
 *   GET    /efile-file                  the rest of the Teacher's File: Teacher's Details and the teacher's own entries
 *   PUT    /efile-file/profile          save the Teacher's Details
 *   POST   /efile-file/entries          add an entry to a section (CPD record, observation report…)
 *   PUT    /efile-file/entries/:id      change an entry;  DELETE /efile-file/entries/:id  remove it
 *   POST   /efile-file/work-plan        the AI writes the Individual Work Plan (section 3, Ministry format) from
 *                                       the timetable's classes, the calendar, the schemes and the curriculum
 *   POST   /efile-file/syllabus-grid    the AI writes the Lesson Grid (Syllabus Analysis Grid, section 7) for one class and term
 *   (both with ?background=1: the reply is 202 { jobId } at once and the writing goes on here; the app asks
 *    GET /efile-file/jobs/:id until it is done. A long grid takes minutes, longer than the Cloudflare tunnel
 *    waits for a reply (100 seconds), so the app's request would fail although the grid was being written.)
 *   POST   /efile-file/scans            a scanned paper (multipart: "pages" pictures + "details" JSON): a marked
 *                                       script (highest/average/lowest) or the teacher's own question paper
 *   GET    /efile-file/scans/:id/pages/:n   one page (JPEG);  DELETE /efile-file/scans/:id  remove the scan
 *   GET    /figures?subject=&level=   the teacher's diagram library (own pictures and shared ones)
 *   POST   /figures      upload a picture (multipart: "image" + "details" JSON); it is cleaned up and saved
 *   GET    /figures/:id  one picture's details;  GET /figures/:id/image  the cleaned picture (PNG)
 *   PUT    /figures/:id  change its details (owner only);  DELETE /figures/:id  remove it (owner only)
 *   POST   /figures/:id/suggest   the vision model suggests a title, tags and labels (nothing saved)
 *
 * /generate replies with one JSON object per line, in this order:
 *   { "type": "meta", "title", "sources", "model" }   the curriculum search finished
 *   { "type": "text", "text" }                        a piece of the document (many)
 *   { "type": "status", "message" }                   assessments with figures: "Checking diagrams…"
 *                                                     (the saved document then has the checked figures)
 *   { "type": "done", "document" }                    saved to the eFile
 *   { "type": "error", "message", "code" }            something failed (instead of "done")
 *   { "type": "queue", "ahead" }                      waiting for a free writer (0 = writing starts now)
 *   { "type": "ping" }                                every 15 s, only to keep the connection open
 */
import { randomUUID } from "node:crypto";
import { Router, type Response } from "express";
import multer from "multer";
import sharp from "sharp";
import { z } from "zod";
import type { Services } from "../container.js";
import { requireTeacher, teacherOf } from "../middleware/auth.js";
import { toClientError } from "../middleware/errorHandler.js";
import { hasAccess } from "../services/AccessService.js";
import { followUpContext, followUpFor, followUpTitle, type FollowUpKind } from "../services/generation/followUp.js";
import { resolveCurriculum } from "../services/curriculum/TeachingModuleService.js";
import { EVALUATION_SYSTEM, GENERATORS, type EvaluationAnswers, type GeneratorKey, buildEvaluationMessage, cbcKindOf, trimNotesPart } from "../services/generation/prompts.js";
import { parseSections } from "../services/generation/syllabusContext.js";
import { WORK_PLAN_SYSTEM, buildWorkPlanMessage, termNumberOf } from "../services/generation/workPlan.js";
import { GRID_SYSTEM, buildGridMessage } from "../services/generation/syllabusGrid.js";
import { cleanDocument } from "../services/generation/cleanup.js";
import { checkMarkingKey, isWorkedSubject, needsKeyCheck, splitKey } from "../services/generation/keyCheck.js";
import { auditMarks, fixMarks } from "../services/generation/marksCheck.js";
import { allowedTopics, checkTopics } from "../services/generation/topicCheck.js";
import { addAnswerFigures, drawMissingFigures } from "../services/generation/answerFigures.js";
import { completeKeyEntries, describeGaps, keyGaps } from "../services/generation/keyTasks.js";
import { fixPaperTables, keyTables } from "../services/generation/valueTables.js";
import { checkAccountsTables } from "../services/generation/accountsCheck.js";
import { checkLanguagePaper, needsLanguageCheck } from "../services/generation/languageCheck.js";
import { checkStudyPaper, needsStudyCheck } from "../services/generation/studyCheck.js";
import { isAccountsSubject } from "../services/generation/eczStyle.js";
import { REMEDIAL_SYSTEM, buildRemedialMessage, remedialTitle } from "../services/generation/remedialWork.js";
import { loadGeoNames } from "../services/figures/geoNames.js";
import { hasFigures, normaliseFigureFences, processFigures } from "../services/figures/process.js";
import { findCommonsPicture } from "../services/figures/commons.js";
import { hasPhotos, resolvePhotos } from "../services/figures/webPictures.js";
import type { GenerateRequest } from "../services/ai/NemotronProvider.js";
import type { PreparedGeneration } from "../services/generation/GenerationService.js";
import type { FigureDetails } from "../services/figures/FigureLibrary.js";
import { EFILE_AI_SECTIONS, EFILE_SECTION_IDS, FEATURE_KEYS, type EFileDocument, type FeatureKey, type Source } from "../types.js";
import { AppError, isAbortError, logError } from "../utils/errors.js";

const sessionSchema = z.object({ name: z.string().trim().max(120).optional() });
const usageSchema = z.object({ feature: z.enum(FEATURE_KEYS) });
const generateSchema = z.object({
  feature: z.enum(Object.keys(GENERATORS) as [GeneratorKey, ...GeneratorKey[]]),
  inputs: z.record(z.string(), z.string().trim().max(4000)),
});
const idSchema = z.uuid();
const mapQuerySchema = z.object({ subject: z.string().trim().min(1).max(80), level: z.string().trim().min(1).max(40) });
const note = z.string().trim().max(1500).default("");
const choices = z.array(z.string().trim().min(1).max(200)).max(20).default([]);
const answersSchema = z.object({
  achieved: z.enum(["fully", "mostly", "partly", "not"]),
  reached: z.enum(["all", "most", "half", "few"]),
  evidence: note,
  engaging: choices,
  engagingNote: note,
  coverage: z.enum(["all", "most", "part"]),
  notCovered: note,
  challenges: choices,
  challengesNote: note,
  support: note,
  nextSteps: choices,
  nextNote: note,
});
const labelSchema = z.object({ letter: z.string().trim().min(1).max(3), x: z.number().min(0).max(1), y: z.number().min(0).max(1), meaning: z.string().trim().max(160).optional() });
const figureDetailsSchema = z.object({
  title: z.string().trim().min(1, "Give the picture a title.").max(120),
  description: z.string().trim().max(400).default(""),
  subject: z.string().trim().max(80).default(""),
  level: z.string().trim().max(40).default(""),
  topic: z.string().trim().max(160).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  labels: z.array(labelSchema).max(26).default([]),
  shared: z.boolean().default(false),
});
const uploadSchema = z.object({
  details: figureDetailsSchema,
  crop: z.object({ x: z.number(), y: z.number(), w: z.number().positive(), h: z.number().positive() }).optional(),
  threshold: z.boolean().optional(),
});
const figureQuerySchema = z.object({ subject: z.string().trim().max(80).optional(), level: z.string().trim().max(40).optional() });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 } });
// Scanned papers: up to 12 pages, each already made small in the browser (~150–300 KB).
const scanUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 12 } });

const saveEvaluationSchema = z.object({ answers: answersSchema, statement: z.string().trim().min(20, "The evaluation is too short.").max(4000) });

export function teacherRoutes({ config, teacherVerifier, settings, access, usage, curriculum, maps, modules, generation, efile, figures, vision, finance }: Services): Router {
  const router = Router();
  router.use(requireTeacher(teacherVerifier));
  // Only one document at a time per teacher, so a double click cannot be billed twice.
  const busy = new Set<string>();

  /** Refuses unless the tool is on, the teacher has access and (for generation) is under the daily limit. */
  const check = async (res: Response, feature: FeatureKey, generating: boolean) => {
    const teacher = teacherOf(res);
    const current = await settings.get();
    const record = await access.touch(teacher, "");
    if (!current.features[feature].enabled || !hasAccess(record.access, current.accessMode))
      throw new AppError(403, "This AI tool is not available to you.", "forbidden");
    if (generating && current.dailyLimit > 0 && (await usage.generatedToday(teacher.uid)) >= current.dailyLimit)
      throw new AppError(429, `You have reached today's limit of ${current.dailyLimit} documents. Try again tomorrow.`, "daily_limit");
    return teacher;
  };

  /** Library pictures appear in assessments and in learner notes: either tool lets a teacher see them. */
  const checkPictures = async (res: Response) => {
    try { return await check(res, "assessment", false); } catch { return check(res, "learnerNotes", false); }
  };

  /**
   * A lesson plan with followUpOf / followUpKind is a remedial or continuation
   * lesson: the earlier plan must be the teacher's own, evaluated, and not
   * already followed up.
   */
  const checkFollowUp = async (uid: string, feature: GeneratorKey, inputs: Record<string, string>): Promise<FollowUpKind | null> => {
    if (!inputs.followUpOf && !inputs.followUpKind) return null;
    const kind = inputs.followUpKind;
    if (feature !== "lessonPlan" || (kind !== "remedial" && kind !== "continuation") || !idSchema.safeParse(inputs.followUpOf).success)
      throw new AppError(400, "A follow-up lesson needs the earlier lesson plan and whether it is remedial or a continuation.", "bad_follow_up");
    const original = await efile.get(uid, inputs.followUpOf!);
    if (original.feature !== "lessonPlan" || !original.evaluation)
      throw new AppError(400, "Evaluate the lesson first: the follow-up lesson is written from its evaluation.", "not_evaluated");
    if (original.followUp) throw new AppError(409, "A follow-up lesson has already been written for this lesson. Open it from the eFile.", "already_followed_up");
    return kind;
  };

  router.post("/session", async (req, res) => {
    const { name } = sessionSchema.parse(req.body ?? {});
    const teacher = teacherOf(res);
    const record = await access.touch(teacher, name ?? "");
    const current = await settings.get();
    const used = await usage.generatedToday(teacher.uid);
    res.json({
      features: current.features,
      accessState: record.access,
      hasAccess: hasAccess(record.access, current.accessMode),
      catalog: await curriculum.catalog(),
      // Subjects with topic dropdowns: an approved syllabus map or a teaching module.
      maps: mergeCoverage([...(await maps.approvedCoverage()), ...(await modules.coverage())]),
      dailyLimit: current.dailyLimit,
      remainingToday: current.dailyLimit > 0 ? Math.max(0, current.dailyLimit - used) : null,
      // What the teacher pays and what their payments cover (Catalyst AI's Settings page).
      fees: await finance.fees(finance.appOf(teacher.project)),
      payment: await finance.coverFor(teacher.uid),
    });
  });

  router.post("/usage", async (req, res) => {
    const { feature } = usageSchema.parse(req.body);
    const teacher = await check(res, feature, false);
    await usage.record(teacher.uid, feature, "opened");
    res.status(204).end();
  });

  router.post("/generate", async (req, res) => {
    // Anything that fails up to the first line is an ordinary JSON error reply.
    const { feature, inputs } = generateSchema.parse(req.body);
    // A sub-topic picked from the dropdown always has its code, even when the syllabus gave it no name.
    if (!inputs.subTopic?.trim() && inputs.subTopicCode) inputs.subTopic = inputs.subTopicCode;
    for (const field of ["subject", "level", ...GENERATORS[feature].fields])
      if (!inputs[field]) throw new AppError(400, `Fill in every box before generating (missing: ${field}).`, "missing_field");
    if (feature === "assessment") parseSections(inputs); // a wrong section plan is refused before anything starts
    const teacher = await check(res, feature, true);
    const followUpKind = await checkFollowUp(teacher.uid, feature, inputs);
    if (busy.has(teacher.uid)) throw new AppError(409, "Your previous document is still being written. Wait for it to finish.", "busy");
    busy.add(teacher.uid);

    res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
    const send = (data: unknown) => {
      if (!res.writableEnded && !res.destroyed) res.write(`${JSON.stringify(data)}\n`);
    };

    // If the browser disconnects (Stop button, closed tab), cancel the NVIDIA call.
    const controller = new AbortController();
    let finished = false;
    // A line every 15 s keeps proxies and phone networks from closing a quiet
    // connection (while waiting in the queue, thinking, or checking the key).
    const heartbeat = setInterval(() => send({ type: "ping" }), 15_000);
    res.on("close", () => {
      clearInterval(heartbeat);
      if (!finished) controller.abort();
    });

    try {
      // Pictures the teacher picked from the diagram library, described for the AI.
      const picked = feature === "assessment" && inputs.figureIds
        ? (await Promise.all(inputs.figureIds.split(",").map((id) => figures.find(teacher.uid, id.trim())))).filter((f) => f !== null)
        : [];
      const geo = feature === "assessment" && inputs.diagrams && inputs.diagrams !== "none" ? await loadGeoNames(config.geoDir) : null;
      // A remedial or continuation lesson is written from the earlier plan and its evaluation.
      const original = followUpKind ? await efile.get(teacher.uid, inputs.followUpOf!) : null;
      // Many teachers at once: tell this one their place in the queue.
      let lastAhead = -1;
      const onQueue = (ahead: number) => { if (ahead !== lastAhead) { lastAhead = ahead; send({ type: "queue", ahead }); } };
      /** Streams one request to the browser and returns its text. */
      const write = async (request: GenerateRequest): Promise<string> => {
        request.job = feature;
        request.onQueue = onQueue;
        let out = "";
        for await (const text of generation.stream(request)) {
          if (controller.signal.aborted) break;
          out += text;
          send({ type: "text", text });
        }
        return out;
      };

      let prepared: PreparedGeneration;
      let content = "";
      // Learner notes on a whole topic: one part per sub-topic, then the closing part.
      const plan = feature === "learnerNotes" ? await generation.notesPlan(inputs) : null;
      if (plan) {
        const total = plan.subTopics.length + 1;
        const title = GENERATORS.learnerNotes.title(inputs);
        const sources: Source[] = [];
        let first: PreparedGeneration | null = null;
        for (const [k, s] of plan.subTopics.entries()) {
          send({ type: "status", message: `Writing part ${k + 1} of ${total}: ${s.code} ${s.name}…` });
          const part = await generation.prepare("learnerNotes", {
            ...inputs, subTopic: s.name, subTopicCode: s.code, notesPart: "body",
            partNo: String(k + 1), partsTotal: String(total), topicOutcomes: k === 0 ? plan.outcomes : "",
          }, controller.signal);
          for (const src of part.sources)
            if (!sources.some((x) => x.documentName === src.documentName && x.pageNumber === src.pageNumber)) sources.push({ ...src, index: sources.length + 1 });
          first ??= part;
          send({ type: "meta", title, sources, model: generation.writer.model });
          if (part.notice && k === 0) send({ type: "notice", message: part.notice });
          if (k > 0) { content += "\n\n"; send({ type: "text", text: "\n\n" }); }
          content += trimNotesPart(await write(part.request)); // a part never keeps a Key Terms or Answers of its own
          if (controller.signal.aborted) return;
        }
        send({ type: "status", message: `Writing part ${total} of ${total}: key terms, summary, practice exercise and answers…` });
        content += "\n\n";
        send({ type: "text", text: "\n\n" });
        content += await write(generation.notesClosing(inputs, content, controller.signal));
        prepared = { ...first!, title, sources };
      } else {
        prepared = await generation.prepare(feature, inputs, controller.signal, {
          library: picked.map((f) => ({ id: f.id, title: f.title, description: f.description, labels: f.labels.map((l) => ({ letter: l.letter, meaning: l.meaning ?? "" })) })),
          historyPlaces: geo?.historyPlaces.map((p) => p.name) ?? [],
        }, original ? followUpContext(original) : "");
        if (original && followUpKind) prepared.title = followUpTitle(followUpKind, original.title);
        send({ type: "meta", title: prepared.title, sources: prepared.sources, model: generation.writer.model });
        if (prepared.notice) send({ type: "notice", message: prepared.notice });
        content = await write(prepared.request);
      }
      if (controller.signal.aborted) return; // stopped: nothing is saved or counted

      // The model's notes to itself and a first draft it started again from are left out.
      // Figures fenced as ```json are renamed first, or the tidy-up below would drop them as stray code.
      const cleaned = cleanDocument(feature === "assessment" || feature === "learnerNotes" ? normaliseFigureFences(content) : content);
      content = cleaned.content;
      if (!content) throw new AppError(502, "NVIDIA Nemotron returned an empty document. Try again.", "empty_answer");
      if (cleaned.restarted || cleaned.removed) send({ type: "status", message: "Tidying the document…" });
      // Tables of values ("complete the table" for y = …): wrong values in the paper are blanked for the
      // learner to work out, and something is always left to complete (valueTables.ts).
      if (feature === "assessment" && isWorkedSubject(inputs.subject ?? "")) {
        const tables = fixPaperTables(content);
        if (tables.fixed.length) {
          content = tables.content;
          send({ type: "status", message: `Table of values corrected: ${tables.fixed.join("; ")}.` });
        }
      }
      // Test papers: the marks must add up (parts, questions, sections, the paper) before the key is checked against them.
      if (feature === "assessment" && !cbcKindOf(inputs)) {
        const parts = splitKey(content);
        const paper = parts ? parts.paper : content;
        let plan = null;
        try { plan = parseSections(inputs); } catch { plan = null; }
        const report = auditMarks(paper, { total: Number(inputs.marks) || undefined, plan });
        if (report.problems.length) {
          send({ type: "status", message: "Checking that the marks add up…" });
          let fixed = await fixMarks(generation.writer, paper, report, inputs, plan, controller.signal);
          if (controller.signal.aborted) return;
          // Still not adding up: one more try on the best paper so far, with what is left to correct.
          if (fixed.left.length) {
            const base = fixed.fixed ? fixed.paper : paper;
            const again = await fixMarks(generation.writer, base, auditMarks(base, { total: Number(inputs.marks) || undefined, plan }), inputs, plan, controller.signal);
            if (controller.signal.aborted) return;
            if (again.fixed) fixed = again;
          }
          if (fixed.fixed) content = parts ? [fixed.paper, parts.key, parts.rest].filter(Boolean).join("\n\n") : fixed.paper;
          if (fixed.left.length) send({ type: "notice", message: `Check the marks before using this paper: ${fixed.left.join(" ")}` });
          else send({ type: "status", message: "Marks corrected: every question and section adds up." });
        }
      }
      // Test papers: every question must stay inside the topics the teacher picked. The light model lists the
      // ones that wander off; only those are written again (same number, marks and kind), before the key check
      // answers them (topicCheck.ts). TOPIC_CHECK=off in .env turns this off.
      if (feature === "assessment" && !cbcKindOf(inputs) && process.env.TOPIC_CHECK !== "off") {
        send({ type: "status", message: "Checking that every question is on the selected topics…" });
        const curriculum = await resolveCurriculum(maps, modules, inputs.subject ?? "", inputs.level ?? "").catch(() => null);
        const topics = allowedTopics(inputs, curriculum);
        const report = await checkTopics(generation.writer, content, inputs, topics, controller.signal, (message) => send({ type: "status", message }));
        if (controller.signal.aborted) return;
        content = report.content;
        const list = (items: { n: number; why: string }[]) => items.map((o) => `Question ${o.n}${o.why ? ` (${o.why})` : ""}`).join("; ");
        if (report.replaced.length) send({ type: "status", message: `Replaced ${report.replaced.length} question${report.replaced.length === 1 ? "" : "s"} that went outside the selected topics: ${list(report.replaced)}.` });
        if (report.left.length) send({ type: "notice", message: `These questions may be outside the topics you selected; check or replace them before using this paper: ${list(report.left)}.` });
        else if (report.checked && !report.replaced.length) send({ type: "status", message: "Every question is on the selected topics." });
      }
      // Every test: the chief-examiner check re-solves every question and rewrites the key (worked steps for Mathematics and Physics).
      if (needsKeyCheck(feature, inputs)) {
        send({ type: "status", message: "Checking every answer in the marking key…" });
        const checked = await checkMarkingKey(generation.writer, content, inputs, controller.signal);
        if (controller.signal.aborted) return;
        content = checked.content;
        send({ type: "status", message: checked.changed ? "Marking key checked and set out step by step." : "Marking key kept as written." });
      }
      // English Language and Literature in English: passages, transformations, multiple choice, summary
      // and set-text quotations are measured by the server, the meaning of every transformation and the
      // single right answer of every multiple-choice question are verified by an independent reading,
      // and what is wrong is fixed and checked again (languageCheck.ts). What is left is told to the teacher.
      if (needsLanguageCheck(feature, inputs)) {
        send({ type: "status", message: "Checking every passage, question and answer against the ECZ standard…" });
        const checked = await checkLanguagePaper(generation.writer, content, inputs, controller.signal, (message) => send({ type: "status", message }));
        if (controller.signal.aborted) return;
        content = checked.content;
        if (checked.left.length) send({ type: "notice", message: `Check these before using this paper: ${checked.left.join(" ")}` });
        else send({ type: "status", message: checked.fixed ? `Paper checked: ${checked.fixed} problem${checked.fixed === 1 ? "" : "s"} found and corrected.` : "Paper checked: no problems found." });
      }
      // History, Agricultural Science and Additional Mathematics: sources, figure letters, essay points,
      // working and the ECZ form of the paper are measured by the server, fixed and checked again
      // (studyCheck.ts). What is left is told to the teacher.
      if (needsStudyCheck(feature, inputs)) {
        send({ type: "status", message: "Checking the paper against the ECZ form for this subject…" });
        const checked = await checkStudyPaper(generation.writer, content, inputs, controller.signal, (message) => send({ type: "status", message }));
        if (controller.signal.aborted) return;
        content = checked.content;
        if (checked.left.length) send({ type: "notice", message: `Check these before using this paper: ${checked.left.join(" ")}` });
        else send({ type: "status", message: checked.fixed ? `Paper checked: ${checked.fixed} problem${checked.fixed === 1 ? "" : "s"} found and corrected.` : "Paper checked: no problems found." });
      }
      // Mathematics and Physics: the answers to drawing questions (Venn diagrams, constructions and loci,
      // graphs) are drawn into the key by the server from the question's own numbers; anything it cannot
      // read is drawn by one short AI call.
      const keep: string[] = [];
      if (feature === "assessment" && isWorkedSubject(inputs.subject ?? "")) {
        const drawn = addAnswerFigures(content);
        content = drawn.content;
        keep.push(...drawn.made);
        // Every table of values the learner completes is written out in full in the key.
        content = keyTables(content).content;
        if (drawn.unreadable.length) {
          send({ type: "status", message: "Drawing the answers to the drawing questions…" });
          const more = await drawMissingFigures(generation.writer, content, drawn.unreadable, inputs.subject, controller.signal);
          if (controller.signal.aborted) return;
          content = more.content;
        }
      }
      // Every subject: the key shows what each question asks the learner to produce (keyTasks.ts):
      // a drawing for draw/construct/illustrate/shade, the full table for "complete the table", the
      // value with its tolerance for "measure", every label for "label the parts". Drawings first
      // (one short call that only draws), then one short call that completes the other entries;
      // anything still missing is told to the teacher.
      if (feature === "assessment") {
        const subject = inputs.subject ?? "";
        const drawings = keyGaps(content, subject).filter((g) => g.kind === "drawing").map((g) => g.question);
        if (drawings.length) {
          send({ type: "status", message: "Drawing the answers to the drawing questions…" });
          const more = await drawMissingFigures(generation.writer, content, drawings, subject, controller.signal);
          if (controller.signal.aborted) return;
          content = more.content;
        }
        const gaps = keyGaps(content, subject);
        if (gaps.length) {
          send({ type: "status", message: "Completing the marking key for what each question asks learners to do…" });
          const done = await completeKeyEntries(generation.writer, content, gaps, subject, controller.signal);
          if (controller.signal.aborted) return;
          content = done.content;
          if (isWorkedSubject(subject)) content = keyTables(content).content; // a rewritten entry keeps the exact table
        }
        const still = keyGaps(content, subject);
        if (still.length) send({ type: "notice", message: `Check the marking key before marking: it does not yet show ${describeGaps(still)}.` });
      }
      // Principles of Accounts: every ledger account, cash book, journal and trial balance is added up again
      // by the server; wrong totals and balances are corrected, anything that cannot be is told to the teacher
      // (accountsCheck.ts). In a test only the marking key is checked: a trial balance the learner must
      // redraft is wrong on purpose.
      if (isAccountsSubject(inputs.subject ?? "") && ["assessment", "learnerNotes", "lessonPlan"].includes(feature)) {
        const parts = feature === "assessment" ? splitKey(content) : null;
        if (feature !== "assessment" || parts) {
          const checked = checkAccountsTables(parts ? parts.key : content);
          content = parts ? [parts.paper, checked.content, parts.rest].filter(Boolean).join("\n\n") : checked.content;
          if (checked.fixed.length) send({ type: "status", message: `Figures re-added: ${checked.fixed.length} total${checked.fixed.length === 1 ? "" : "s"} or balance${checked.fixed.length === 1 ? "" : "s"} corrected (${checked.fixed.slice(0, 3).join("; ")}${checked.fixed.length > 3 ? "; …" : ""}).` });
          if (checked.problems.length) send({ type: "notice", message: `Check these figures before using this document: ${checked.problems.join("; ")}.` });
        }
      }
      // Learner notes: pictures asked for online become library pictures with their credit (or are left out).
      if (feature === "learnerNotes" && hasPhotos(content)) {
        send({ type: "status", message: "Finding freely licensed pictures on Wikimedia Commons…" });
        const owner = { uid: teacher.uid, name: (await access.touch(teacher, "")).name };
        const pictures = await resolvePhotos(content, async ({ search, title }) => {
          const got = await findCommonsPicture(search, controller.signal);
          if (!got) return null;
          const fig = await figures.addFromWeb(owner, got.png, { width: got.width, height: got.height },
            { title, description: `${got.picture.fileTitle}. Found online for: ${search}`, subject: inputs.subject ?? "", level: inputs.level ?? "", topic: inputs.topic ?? "" },
            { site: "Wikimedia Commons", url: got.picture.pageUrl, author: got.picture.author, license: got.picture.license, licenseUrl: got.picture.licenseUrl, credit: got.picture.credit });
          return fig.id;
        });
        if (controller.signal.aborted) return;
        content = pictures.content;
        send({ type: "status", message: pictures.missing.length
          ? `Added ${pictures.found} picture${pictures.found === 1 ? "" : "s"} from Wikimedia Commons; no free picture found for: ${pictures.missing.join("; ")}.`
          : `Added ${pictures.found} picture${pictures.found === 1 ? "" : "s"} from Wikimedia Commons, with credits.` });
      }
      if ((feature === "assessment" || feature === "learnerNotes") && hasFigures(content)) {
        send({ type: "status", message: "Checking diagrams…" });
        const report = await processFigures(content, {
          geo: await loadGeoNames(config.geoDir),
          picture: async (id) => figures.find(teacher.uid, id),
          pubchem: true,
        }, { writer: generation.writer, signal: controller.signal, keep, onStatus: (message) => send({ type: "status", message }) });
        if (controller.signal.aborted) return;
        content = report.content;
        if (report.keyFixes?.length) send({ type: "status", message: `Corrected ${report.keyFixes.length} marking-key answer${report.keyFixes.length === 1 ? "" : "s"} to match the diagrams.` });
        if (report.lettersRemoved) send({ type: "status", message: `Took ${report.lettersRemoved} unused letter${report.lettersRemoved === 1 ? "" : "s"} off the diagrams: only the parts the questions ask about are labelled.` });
        if (report.giveaways) send({ type: "status", message: `${report.giveaways} diagram${report.giveaways === 1 ? "" : "s"} showed the answer the question asks for; that part is now hidden or lettered (the marking key keeps the full figure).` });
      }
      const document = await efile.add(teacher.uid, {
        feature,
        title: prepared.title,
        inputs,
        content,
        sources: prepared.sources,
        model: generation.writer.model,
      });
      if (original && followUpKind) await efile.setFollowUp(teacher.uid, original.id, { id: document.id, kind: followUpKind, createdAt: document.createdAt });
      await usage.record(teacher.uid, feature, "generated");
      send({ type: "done", document });
    } catch (err) {
      if (!(isAbortError(err) || controller.signal.aborted)) {
        const { message, code, status } = toClientError(err);
        if (status >= 500) logError("generate", err);
        send({ type: "error", message, code });
      }
    } finally {
      finished = true;
      clearInterval(heartbeat);
      busy.delete(teacher.uid);
      res.end();
    }
  });

  // The eFile needs only access, not the eFile switch: a teacher must always
  // be able to see documents they generated.
  const requireAccess = async (res: Response) => {
    const teacher = teacherOf(res);
    const record = await access.touch(teacher, "");
    if (!hasAccess(record.access, (await settings.get()).accessMode))
      throw new AppError(403, "The AI tools are not available to you.", "forbidden");
    return teacher;
  };
  const idOf = (raw: unknown) => {
    const id = idSchema.safeParse(raw);
    if (!id.success) throw new AppError(404, "Document not found in your eFile.", "not_found");
    return id.data;
  };

  router.get("/curriculum-map", async (req, res) => {
    await requireAccess(res);
    const { subject, level } = mapQuerySchema.parse(req.query);
    const map = await resolveCurriculum(maps, modules, subject, level);
    // For each sub-topic, the teaching module's activities (the lesson plan's activity checklist).
    const guides: Record<string, { documentName: string; subTopic: string; activities: { number: number; title: string; page: number }[] }> = {};
    if (map)
      for (const topic of map.topics)
        for (const sub of topic.subTopics) {
          const guide = await modules.guideFor(subject, level, sub, map.subject);
          if (guide)
            guides[sub.code] = {
              documentName: guide.documentName,
              subTopic: `${guide.sub.code} ${guide.sub.name}`,
              activities: guide.sub.activities.map((a) => ({ number: a.number, title: a.title, page: a.page })),
            };
        }
    res.json({ map: map ? { ...map, guides } : null });
  });

  // ── Lesson evaluation (after the lesson) ──
  const lessonPlanOf = async (res: Response, id: string) => {
    const teacher = await requireAccess(res);
    const current = await settings.get();
    if (!current.features.lessonPlan.enabled) throw new AppError(403, "The lesson plan tool is switched off.", "forbidden");
    const document = await efile.get(teacher.uid, id);
    if (document.feature !== "lessonPlan") throw new AppError(400, "Only lesson plans are evaluated.", "not_a_lesson_plan");
    return { teacher, document };
  };

  router.post("/efile/:id/evaluation/draft", async (req, res) => {
    const answers = answersSchema.parse(req.body?.answers) as EvaluationAnswers;
    const { teacher, document } = await lessonPlanOf(res, idOf(req.params.id));
    if (busy.has(teacher.uid)) throw new AppError(409, "Your previous document is still being written. Wait for it to finish.", "busy");
    busy.add(teacher.uid);
    try {
      const statement = (await generation.writer.generate({ system: EVALUATION_SYSTEM, user: buildEvaluationMessage(document, answers), job: "evaluation" })).trim();
      if (!statement) throw new AppError(502, "NVIDIA Nemotron returned an empty evaluation. Try again.", "empty_answer");
      res.json({ statement });
    } finally {
      busy.delete(teacher.uid);
    }
  });

  router.put("/efile/:id/evaluation", async (req, res) => {
    const { answers, statement } = saveEvaluationSchema.parse(req.body);
    const { teacher, document } = await lessonPlanOf(res, idOf(req.params.id));
    const saved = await efile.setEvaluation(teacher.uid, document.id, { answers, statement, evaluatedAt: new Date().toISOString() });
    res.json({ ...saved, remedialWork: await remedialWorkFor(teacher.uid, saved, answers as EvaluationAnswers, statement) });
  });

  /**
   * Remedial work is written only when the evaluation shows the lesson did not go
   * well (followUpFor: remedial, or continuation when it was not fully delivered),
   * and filed in the Remedial Work Plan section, one entry per lesson. A new
   * evaluation rewrites it, or removes it when the lesson went well after all.
   */
  const remedialWorkFor = async (uid: string, plan: EFileDocument, answers: EvaluationAnswers, statement: string) => {
    const advice = followUpFor(answers);
    const existing = (await efile.meta(uid)).entries.find((e) => e.section === "remedialPlan" && e.lessonId === plan.id);
    if (advice !== "remedial" && advice !== "continuation") {
      if (existing) await efile.removeEntry(uid, existing.id);
      return { status: existing ? "removed" : "none" } as const;
    }
    try {
      const raw = await generation.writer.generate({ system: REMEDIAL_SYSTEM, user: buildRemedialMessage(plan, answers, statement, advice), job: "remedialWork" });
      const content = cleanDocument(raw).content;
      if (!content) throw new AppError(502, "The AI returned empty remedial work.", "empty_answer");
      const entry = { title: remedialTitle(plan), content, date: new Date().toISOString().slice(0, 10) };
      const written = existing ? await efile.updateEntry(uid, existing.id, entry) : await efile.addEntry(uid, { ...entry, section: "remedialPlan", lessonId: plan.id });
      return { status: "written", entryId: written.id, kind: advice } as const;
    } catch (err) {
      logError("remedial-work", err);
      return { status: "failed", error: (err as Error).message || "The remedial work could not be written." } as const;
    }
  };

  // ── Diagram library ─────────────────────────────────────────────────────
  router.get("/figures", async (req, res) => {
    const teacher = await check(res, "assessment", false);
    const list = await figures.list(teacher.uid, figureQuerySchema.parse(req.query));
    res.json({ figures: list.map((f) => ({ ...f, mine: f.ownerUid === teacher.uid })) });
  });

  router.post("/figures", upload.single("image"), async (req, res) => {
    const teacher = await check(res, "assessment", false);
    if (!req.file) throw new AppError(400, "Choose a picture to upload.", "missing_file");
    let raw: unknown;
    try { raw = JSON.parse(String(req.body?.details ?? "{}")); } catch { throw new AppError(400, "The picture's details could not be read.", "bad_details"); }
    const { details, crop, threshold } = uploadSchema.parse(raw);
    const record = await access.touch(teacher, "");
    res.status(201).json({ ...(await figures.add({ uid: teacher.uid, name: record.name }, req.file.buffer, details as FigureDetails, { crop, threshold })), mine: true });
  });

  router.get("/figures/:id", async (req, res) => {
    const teacher = await checkPictures(res);
    res.json(await figures.get(teacher.uid, idSchema.parse(req.params.id)));
  });

  router.get("/figures/:id/image", async (req, res) => {
    const teacher = await checkPictures(res);
    const image = await figures.image(teacher.uid, idSchema.parse(req.params.id));
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.end(image);
  });

  router.put("/figures/:id", async (req, res) => {
    const teacher = await check(res, "assessment", false);
    res.json({ ...(await figures.update(teacher.uid, idSchema.parse(req.params.id), figureDetailsSchema.partial().parse(req.body) as Partial<FigureDetails>)), mine: true });
  });

  router.delete("/figures/:id", async (req, res) => {
    const teacher = await check(res, "assessment", false);
    await figures.remove(teacher.uid, idSchema.parse(req.params.id));
    res.status(204).end();
  });

  router.post("/figures/:id/suggest", async (req, res) => {
    const teacher = await check(res, "assessment", false);
    const f = await figures.get(teacher.uid, idSchema.parse(req.params.id));
    res.json(await vision.suggest(await figures.image(teacher.uid, f.id), { subject: f.subject, level: f.level }));
  });

  // ── The rest of the Teacher's File: personal record and the teacher's own entries ──
  router.get("/efile-file", async (_req, res) => {
    res.json(await efile.meta((await requireAccess(res)).uid));
  });

  router.put("/efile-file/profile", async (req, res) => {
    const profile = profileSchema.parse(req.body?.profile ?? {});
    res.json({ profile: await efile.setProfile((await requireAccess(res)).uid, profile) });
  });

  router.post("/efile-file/entries", async (req, res) => {
    const entry = entrySchema.parse(req.body);
    res.status(201).json(await efile.addEntry((await requireAccess(res)).uid, entry));
  });

  router.put("/efile-file/entries/:id", async (req, res) => {
    const change = entrySchema.partial().parse(req.body);
    res.json(await efile.updateEntry((await requireAccess(res)).uid, idOf(req.params.id), change));
  });

  router.delete("/efile-file/entries/:id", async (req, res) => {
    await efile.removeEntry((await requireAccess(res)).uid, idOf(req.params.id));
    res.status(204).end();
  });

  // ── 3 Individual Work Plan and 6 Syllabus Analysis Grid, written by the AI ──
  /** Runs one eFile writing job: daily limit, one job at a time per teacher, saved as an entry. */
  // Writing in the background (?background=1): the jobs of the last half hour, by id.
  type WriteJob = { uid: string; status: "running" | "done" | "failed"; startedAt: number; entry?: unknown; error?: { status: number; code: string; message: string } };
  const jobs = new Map<string, WriteJob>();
  const forgetOldJobs = () => { const old = Date.now() - 30 * 60_000; for (const [id, j] of jobs) if (j.startedAt < old && j.status !== "running") jobs.delete(id); };
  const writeEntry = async (res: Response, run: (uid: string) => Promise<{ section: "workPlan" | "lessonGrid"; title: string; content: string }>) => {
    const teacher = await check(res, "eFile", true);
    if (busy.has(teacher.uid)) throw new AppError(409, "Your previous document is still being written. Wait for it to finish.", "busy");
    busy.add(teacher.uid);
    const write = async () => {
      try {
        const made = await run(teacher.uid);
        const content = cleanDocument(made.content).content;
        if (!content) throw new AppError(502, "The AI returned an empty document. Try again.", "empty_answer");
        const entry = await efile.addEntry(teacher.uid, { ...made, content, date: new Date().toISOString().slice(0, 10) });
        await usage.record(teacher.uid, "eFile", "generated");
        return entry;
      } finally {
        busy.delete(teacher.uid);
      }
    };
    if (res.req.query.background !== "1") { res.status(201).json(await write()); return; }
    forgetOldJobs();
    const jobId = randomUUID();
    const job: WriteJob = { uid: teacher.uid, status: "running", startedAt: Date.now() };
    jobs.set(jobId, job);
    res.status(202).json({ jobId });
    write().then(
      (entry) => { job.status = "done"; job.entry = entry; },
      (err: unknown) => {
        const e = err instanceof AppError ? err : null;
        job.status = "failed";
        job.error = { status: e?.status ?? 500, code: e?.code ?? "error", message: e?.message ?? "The document could not be written. Try again." };
        logError(`efile-write ${jobId}`, err); // also the teacher-side refusals, so a failed grid shows in the log
      },
    );
  };

  router.get("/efile-file/jobs/:id", async (req, res) => {
    const teacher = teacherOf(res);
    const job = jobs.get(String(req.params.id));
    if (!job || job.uid !== teacher.uid) throw new AppError(404, "That document is not being written (the server may have restarted). Try again.", "no_job");
    res.json({ status: job.status, ...(job.entry ? { entry: job.entry } : {}), ...(job.error ? { error: job.error } : {}), seconds: Math.round((Date.now() - job.startedAt) / 1000) });
  });
  const curriculumOf = (subject: string, level: string) => resolveCurriculum(maps, modules, subject, level).catch(() => null);

  router.post("/efile-file/work-plan", async (req, res) => {
    const body = workPlanSchema.parse(req.body);
    await writeEntry(res, async (uid) => {
      const schemes = body.schemeIds.length ? await efile.getMany(uid, [...new Set(body.schemeIds)]) : [];
      if (schemes.some((d) => d.feature !== "schemeOfWork")) throw new AppError(400, "Choose schemes of work only.", "not_a_scheme");
      const profile = (await efile.meta(uid)).profile;
      const classes = await Promise.all(body.classes.map(async (c) => ({ ...c, curriculum: await curriculumOf(c.subject, c.level) })));
      const content = await generation.writer.generate({
        system: WORK_PLAN_SYSTEM,
        user: buildWorkPlanMessage({
          teacher: profile.fullName || body.teacherName || schemes[0]?.inputs.teacherName || "",
          tsNumber: profile.tsNumber, department: body.department || profile.department, school: body.school,
          periodLabel: body.periodLabel, terms: body.terms, weeksPerTerm: body.weeksPerTerm, term: termNumberOf(body.periodLabel),
          classes, schemes, coCurricular: body.coCurricular,
        }),
        job: "workPlan",
      });
      return { section: "workPlan", title: `Individual work plan: ${body.periodLabel}`, content };
    });
  });

  router.post("/efile-file/syllabus-grid", async (req, res) => {
    const body = gridSchema.parse(req.body);
    await writeEntry(res, async (uid) => {
      const curriculum = await curriculumOf(body.subject, body.level);
      if (!curriculum?.topics.length)
        throw new AppError(422, `There is no official curriculum for ${body.subject}, ${body.level} yet. Ask the system administrator to add the syllabus.`, "no_material");
      // The teacher's newest scheme of work for this class and term, so the weeks agree.
      const same = (a = "", b = "") => a.trim().toLowerCase() === b.trim().toLowerCase();
      const summaries = await efile.list(uid);
      const match = summaries.find((d) => d.feature === "schemeOfWork" && same(d.inputs.subject, body.subject)
        && (same(d.inputs.className, body.className) || same(d.inputs.level, body.level)) && same(d.inputs.term, body.termLabel));
      const scheme = match ? await efile.get(uid, match.id) : null;
      const content = await generation.writer.generate({
        system: GRID_SYSTEM,
        user: buildGridMessage({ ...body, term: termNumberOf(body.termLabel), curriculum, scheme }),
        job: "syllabusGrid",
      });
      return { section: "lessonGrid", title: `Lesson grid: ${body.subject}, ${body.className}, ${body.termLabel}`, content };
    });
  });

  // ── Scanned papers: marked scripts (highest, average, lowest) and own question papers ──
  router.post("/efile-file/scans", scanUpload.array("pages", 12), async (req, res) => {
    const teacher = await requireAccess(res);
    let raw: unknown;
    try { raw = JSON.parse(String(req.body?.details ?? "{}")); } catch { throw new AppError(400, "The scan's details could not be read.", "bad_details"); }
    const details = scanSchema.parse(raw);
    if (details.assessmentId) {
      const a = await efile.get(teacher.uid, details.assessmentId);
      if (a.feature !== "assessment") throw new AppError(400, "Scripts belong to an assessment.", "not_an_assessment");
    }
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    // Each page: turned upright, at most 1600 px, JPEG (keeps the red marking ink).
    const pages = await Promise.all(files.map(async (f) => {
      try { return await sharp(f.buffer).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 72, mozjpeg: true }).toBuffer(); }
      catch { throw new AppError(400, `"${f.originalname}" is not a picture that can be read.`, "bad_image"); }
    }));
    res.status(201).json(await efile.addScan(teacher.uid, details, pages));
  });

  router.get("/efile-file/scans/:id/pages/:n", async (req, res) => {
    const teacher = await requireAccess(res);
    const page = await efile.scanPage(teacher.uid, idOf(req.params.id), Number(req.params.n));
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.end(page);
  });

  router.delete("/efile-file/scans/:id", async (req, res) => {
    await efile.removeScan((await requireAccess(res)).uid, idOf(req.params.id));
    res.status(204).end();
  });

  router.get("/efile", async (_req, res) => {
    res.json({ documents: await efile.list((await requireAccess(res)).uid) });
  });

  router.get("/efile/:id", async (req, res) => {
    res.json(await efile.get((await requireAccess(res)).uid, idOf(req.params.id)));
  });

  // The teacher edits a document (its title or text) in the eFile.
  router.put("/efile/:id", async (req, res) => {
    const change = documentEditSchema.parse(req.body);
    if (change.title === undefined && change.content === undefined) throw new AppError(400, "Nothing to change.", "empty_change");
    res.json(await efile.updateDocument((await requireAccess(res)).uid, idOf(req.params.id), change));
  });

  router.delete("/efile/:id", async (req, res) => {
    await efile.remove((await requireAccess(res)).uid, idOf(req.params.id));
    res.status(204).end();
  });

  return router;
}

const profileSchema = z.record(z.string().max(40), z.string().max(400)).refine((p) => Object.keys(p).length <= 40, "Too many fields.");
const entrySchema = z.object({
  section: z.enum(EFILE_SECTION_IDS).refine((s) => !EFILE_AI_SECTIONS.includes(s), "That section is filled by your AI documents."),
  title: z.string().trim().min(1).max(200),
  content: z.string().max(60000),
  date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional(),
});

const workPlanSchema = z.object({
  /** "Term 1 2026" or "January to December 2026". */
  periodLabel: z.string().trim().min(1).max(60),
  terms: z.number().int().min(1).max(3),
  weeksPerTerm: z.number().int().min(1).max(16),
  classes: z.array(z.object({
    className: z.string().trim().min(1).max(60),
    subject: z.string().trim().min(1).max(80),
    level: z.string().trim().max(40).default(""),
    lessonsPerWeek: z.number().int().min(0).max(20),
    periodsPerWeek: z.number().int().min(0).max(40),
  })).min(1, "Add at least one class.").max(12),
  schemeIds: z.array(z.uuid()).max(8, "Choose at most 8 schemes of work.").default([]),
  coCurricular: z.string().max(600).default(""),
  department: z.string().max(120).default(""),
  teacherName: z.string().max(120).default(""),
  school: z.string().trim().max(120).default("Kalabo Boarding Secondary School"),
});

const documentEditSchema = z.object({
  title: z.string().trim().min(1, "Give the document a title.").max(200).optional(),
  content: z.string().max(200_000).optional(),
});

const gridSchema = z.object({
  subject: z.string().trim().min(1).max(80),
  className: z.string().trim().min(1).max(60),
  level: z.string().trim().min(1).max(40),
  termLabel: z.string().trim().min(1).max(40),
  weeks: z.number().int().min(1).max(16),
});

const scanSchema = z.object({
  section: z.enum(["scriptSamples", "questionSamples"]),
  assessmentId: z.uuid().optional(),
  title: z.string().trim().min(1).max(200),
  slot: z.enum(["highest", "average", "lowest"]).optional(),
  learner: z.string().trim().max(120).optional(),
  mark: z.number().min(0).max(1000).optional(),
  outOf: z.number().positive().max(1000).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).refine((s) => s.section !== "scriptSamples" || (s.slot && s.learner), "A marked script needs the learner and whether it is the highest, average or lowest mark.");

/** One entry per subject, with every Form any source covers. */
function mergeCoverage(entries: { subject: string; forms: number[] }[]): { subject: string; forms: number[] }[] {
  const bySubject = new Map<string, Set<number>>();
  for (const e of entries) {
    const set = bySubject.get(e.subject) ?? new Set<number>();
    for (const f of e.forms) set.add(f);
    bySubject.set(e.subject, set);
  }
  return [...bySubject].map(([subject, forms]) => ({ subject, forms: [...forms].sort((a, b) => a - b) }));
}

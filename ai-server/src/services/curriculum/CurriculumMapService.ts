/**
 * Curriculum maps: the topic → sub-topic → competence tree of each syllabus,
 * read straight from the syllabus PDF (SyllabusParser.ts), checked by the
 * superAdmin, then used by the teacher forms (topic and sub-topic dropdowns,
 * the assessment topic checklist) and by the prompts (the exact competences,
 * activities and expected standards).
 *
 *   storage/curriculum-maps.json           every map, one per syllabus document
 *   storage/curriculum-map-failures.json   syllabi whose map could not be read, and why
 *
 * A map starts as a "draft". Only "approved" maps reach teachers, so a reading
 * mistake is fixed in the console before anyone plans a lesson from it.
 */
import { tidyTopics } from "./tidyTopics.js";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { CurriculumDocument } from "../../types.js";
import { AppError } from "../../utils/errors.js";
import { JsonStore } from "../../utils/JsonStore.js";
import { labelKey } from "../rag/DocumentChunker.js";
import type { PageItems } from "../rag/PDFProcessor.js";
import { subjectKeysFor } from "../rag/subjectGroups.js";
import { type Coverage, type MapTopic, parseSyllabus } from "./SyllabusParser.js";

export type { MapCompetence, MapSubTopic, MapTopic } from "./SyllabusParser.js";

export interface CurriculumMap {
  id: string;
  /** The school subject, copied from the syllabus document's label. */
  subject: string;
  documentId: string;
  documentName: string;
  status: "draft" | "approved";
  topics: MapTopic[];
  /** What the reader was unsure about, for the reviewer. */
  warnings: string[];
  /** The reader's check of its own work (SyllabusParser checkCoverage). Missing on maps read before November 2026. */
  coverage?: Coverage;
  /**
   * Printed page = PDF page - pageOffset. The reader stores PDF page numbers
   * (page 71 of the file), but teachers cite the number printed at the foot of
   * the page (58), which is lower by the cover and front pages. Set by hand.
   */
  pageOffset?: number;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
}

/** What the console's list shows (without the whole tree). */
export interface CurriculumMapSummary {
  id: string;
  subject: string;
  documentId: string;
  documentName: string;
  status: CurriculumMap["status"];
  forms: number[];
  topics: number;
  subTopics: number;
  competences: number;
  warnings: number;
  /** How completely it was read: competences, complete ones, and what to add by hand. */
  coverage?: { competences: number; complete: number; printed: number; missed: number; gaps: number; unreadablePages: number };
  updatedAt: string;
  approvedAt?: string;
}

/** A syllabus whose map could not be read: shown in the library with a "Read topics" button. */
export interface MapFailure {
  message: string;
  at: string;
}

/**
 * "Form 3" / "Form 3A" → 3; "Grade 11" / "Grade 11B" → 11. The CDC O-level
 * syllabi number their topics by Form (1.1, 2.1 …); the 2013 Grade 10–12
 * syllabi by Grade (10.1, 11.1 …), so a Grade's number is its topics' first number.
 */
export function formOf(level: string): number | null {
  const form = level.match(/^\s*form\s*(\d)/i);
  if (form) return Number(form[1]);
  const grade = level.match(/^\s*grade\s*(1[0-2]|[89])(?!\d)/i);
  return grade ? Number(grade[1]) : null;
}

function summarize(map: CurriculumMap): CurriculumMapSummary {
  const subs = map.topics.flatMap((t) => t.subTopics);
  return {
    id: map.id,
    subject: map.subject,
    documentId: map.documentId,
    documentName: map.documentName,
    status: map.status,
    forms: formsOf(map.topics),
    topics: map.topics.length,
    subTopics: subs.length,
    competences: subs.reduce((n, s) => n + s.competences.length, 0),
    warnings: map.warnings.length,
    coverage: map.coverage && {
      competences: map.coverage.competences,
      complete: map.coverage.complete,
      printed: map.coverage.printed,
      missed: map.coverage.missed.length,
      gaps: map.coverage.gaps.length,
      unreadablePages: map.coverage.unreadablePages.length,
    },
    updatedAt: map.updatedAt,
    approvedAt: map.approvedAt,
  };
}

/** A topic is taught in its Form, or in every Form of its range ("3-4.1.1": Forms 3 and 4). */
const coversForm = (t: MapTopic, form: number) => t.form <= form && form <= (t.toForm ?? t.form);
/** Every Form a map's topics are taught in. */
const formsOf = (topics: MapTopic[]) =>
  [...new Set(topics.flatMap((t) => Array.from({ length: (t.toForm ?? t.form) - t.form + 1 }, (_, i) => t.form + i)))].sort((a, b) => a - b);

export class CurriculumMapService {
  private store: JsonStore<CurriculumMap[]>;
  private failed: JsonStore<Record<string, MapFailure>>;

  constructor(dataDir: string) {
    this.store = new JsonStore(path.join(dataDir, "curriculum-maps.json"), () => []);
    this.failed = new JsonStore(path.join(dataDir, "curriculum-map-failures.json"), () => ({}));
  }

  /** Syllabi whose map could not be read, by document ID. */
  async failures(): Promise<Record<string, MapFailure>> {
    return structuredClone(await this.failed.read());
  }

  /** Remembers why a syllabus could not be read, so the library can say so (never silently). */
  async recordFailure(documentId: string, message: string): Promise<void> {
    await this.failed.update((all) => void (all[documentId] = { message, at: new Date().toISOString() }));
  }

  private async clearFailure(documentId: string): Promise<void> {
    await this.failed.update((all) => void delete all[documentId]);
  }

  /** True when the document already has a map (draft or approved). */
  async hasMapFor(documentId: string): Promise<boolean> {
    return (await this.store.read()).some((m) => m.documentId === documentId);
  }

  async list(): Promise<CurriculumMapSummary[]> {
    return (await this.store.read()).map(summarize).sort((a, b) => a.subject.localeCompare(b.subject));
  }

  async get(id: string): Promise<CurriculumMap> {
    const map = (await this.store.read()).find((m) => m.id === id);
    if (!map) throw new AppError(404, "Curriculum map not found.", "not_found");
    return structuredClone(map);
  }

  /**
   * Reads a syllabus document into a map. Reading the same document again
   * replaces its map and puts it back to draft, so it is checked once more.
   */
  async buildFromDocument(document: CurriculumDocument, pages: PageItems[]): Promise<CurriculumMap> {
    // The subject picks the right syllabus when one PDF holds two (Commerce and Principles of Accounts).
    const parsed = parseSyllabus(pages, document.subject);
    if (parsed.topics.length === 0)
      throw new AppError(
        422,
        "No syllabus table was found in this PDF. Curriculum maps are read from CDC syllabi with the columns Topic, Sub-topic, Specific competences, Learning activities and Expected standards (2023 syllabi), or Theme, Topic, Specific outcomes, Knowledge, Skills and Values (2013 Grade 10–12 syllabi).",
        "no_syllabus_table",
      );
    const now = new Date().toISOString();
    return this.store.update((maps) => {
      const existing = maps.find((m) => m.documentId === document.id);
      const map: CurriculumMap = {
        id: existing?.id ?? randomUUID(),
        subject: document.subject,
        documentId: document.id,
        documentName: document.name,
        status: "draft",
        topics: parsed.topics,
        warnings: parsed.warnings,
        coverage: parsed.coverage,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      if (existing) maps.splice(maps.indexOf(existing), 1, map);
      else maps.push(map);
      return structuredClone(map);
    }).then(async (map) => {
      await this.clearFailure(document.id);
      return map;
    });
  }

  /** Saves the reviewer's corrections. The map keeps its status. */
  async saveTopics(id: string, topics: MapTopic[]): Promise<CurriculumMap> {
    await this.get(id);
    return this.store.update((maps) => {
      const map = maps.find((m) => m.id === id)!;
      map.topics = topics;
      map.warnings = []; // the reviewer has seen them
      map.updatedAt = new Date().toISOString();
      return structuredClone(map);
    });
  }

  async setApproved(id: string, approved: boolean): Promise<CurriculumMap> {
    await this.get(id);
    return this.store.update((maps) => {
      const map = maps.find((m) => m.id === id)!;
      map.status = approved ? "approved" : "draft";
      if (approved) map.approvedAt = new Date().toISOString();
      else delete map.approvedAt;
      map.updatedAt = new Date().toISOString();
      return structuredClone(map);
    });
  }

  /** Keeps a map's subject in step when its document is relabelled. */
  async relabel(documentId: string, subject: string): Promise<void> {
    await this.store.update((maps) => {
      for (const m of maps) if (m.documentId === documentId) m.subject = subject;
    });
  }

  async remove(id: string): Promise<void> {
    await this.get(id);
    await this.store.update((maps) => void maps.splice(maps.findIndex((m) => m.id === id), 1));
  }

  async removeForDocument(documentId: string): Promise<void> {
    await this.store.update((maps) => {
      for (let i = maps.length - 1; i >= 0; i--) if (maps[i].documentId === documentId) maps.splice(i, 1);
    });
    await this.clearFailure(documentId);
  }

  /** Which subjects have an approved map, for each Form: lets the teacher forms know when to show dropdowns. */
  async approvedCoverage(): Promise<{ subject: string; forms: number[] }[]> {
    return (await this.store.read())
      .filter((m) => m.status === "approved")
      .map((m) => ({ subject: m.subject, forms: formsOf(m.topics) }));
  }

  /**
   * The approved topics for one class: the teacher's own subject's map first;
   * if that subject has none, a map of a subject that shares material
   * (an ICT teacher can use a Computer Studies syllabus). Never a mix of two
   * syllabi, which would put two different topic numberings in one dropdown.
   */
  async topicsFor(subject: string, level: string): Promise<{
    subject: string; documentName: string; pageOffset?: number; topics: MapTopic[];
    /** The same syllabus's topics of EARLIER Forms / Grades: work left over from last year (carry-over). */
    earlier: MapTopic[];
  } | null> {
    const form = formOf(level);
    if (form === null) return null;
    const approved = (await this.store.read()).filter((m) => m.status === "approved" && m.topics.some((t) => coversForm(t, form)));
    const own = approved.find((m) => labelKey(m.subject) === labelKey(subject));
    const keys = subjectKeysFor(subject);
    const map = own ?? approved.find((m) => keys.includes(labelKey(m.subject)));
    if (!map) return null;
    return {
      subject: map.subject,
      documentName: map.documentName,
      pageOffset: map.pageOffset,
      topics: tidyTopics(structuredClone(map.topics.filter((t) => coversForm(t, form)))),
      // A teacher who did not finish last year's work teaches it (and tests it) this year.
      earlier: tidyTopics(structuredClone(map.topics.filter((t) => (t.toForm ?? t.form) < form))),
    };
  }
}

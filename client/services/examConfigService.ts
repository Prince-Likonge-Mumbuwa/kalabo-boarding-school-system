// @/services/examConfigService.ts
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  getDoc,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  DocumentData,
  limit,
} from '@/lib/auditedFirestore';
import { db } from '@/lib/firebase';
import type {
  ExamConfig,
  ExamConfigFilters,
  ExamConfigInput,
  ExamConfigUpdate,
  ResolvedExamConfig,
  TermName,
} from '@/types/exam';
import {
  getCurrentAcademicTerm,
  getTermByName,
  isCurrentTerm,
  formatTermLabel,
  type AcademicTermInfo,
} from '@/utils/academicTerm';

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Convert a Firestore timestamp (or Date, or { seconds }) to a Date.
 */
const toDate = (timestamp: any): Date | undefined => {
  if (!timestamp) return undefined;
  if (timestamp instanceof Date) return timestamp;
  if (typeof timestamp.toDate === 'function') return timestamp.toDate();
  if (typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000);
  }
  return undefined;
};

/** `notWrittenBy` as { exam: classId[] }, dropping anything malformed; null when empty. */
function cleanNotWritten(v: any): ExamConfig['notWrittenBy'] {
  if (!v || typeof v !== 'object') return null;
  const out: Record<string, string[]> = {};
  for (const k of ['week4', 'week8', 'endOfTerm']) {
    const ids = Array.isArray(v[k]) ? v[k].filter((x: unknown) => typeof x === 'string' && x) : [];
    if (ids.length) out[k] = ids;
  }
  return Object.keys(out).length ? (out as ExamConfig['notWrittenBy']) : null;
}

/** A Firestore timestamp, Date, { seconds } or date string as milliseconds (0 when unknown). */
const toMillis = (v: any): number => {
  const d = toDate(v) ?? (typeof v === 'string' ? new Date(v) : undefined);
  const t = d?.getTime();
  return typeof t === 'number' && !Number.isNaN(t) ? t : 0;
};

/**
 * The one configuration a term uses, out of whatever is saved for it: the
 * newest that is not switched off, else the newest. This is the same choice
 * `pickTermConfig` (services/resultsGrid.ts) makes for every results screen,
 * so editing it changes exactly what the school already sees.
 */
export function chooseTermDoc<T extends { id: string; data: () => DocumentData }>(docs: T[]): T | null {
  if (!docs.length) return null;
  const newestFirst = [...docs].sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt));
  return newestFirst.find(d => d.data().isActive !== false) ?? newestFirst[0];
}

/** The saved fields of a configuration, from what the admin entered (one place, so create and update agree). */
function configFields(data: ExamConfigInput) {
  return {
    term: data.term,
    year: data.year,
    examTypes: data.examTypes || { week4: true, week8: true, endOfTerm: true },
    week4Date: data.week4Date ?? null,
    week8Date: data.week8Date ?? null,
    endOfTermDate: data.endOfTermDate ?? null,
    week4Deadline: data.week4Deadline ?? null,
    week8Deadline: data.week8Deadline ?? null,
    endOfTermDeadline: data.endOfTermDeadline ?? null,
    notWrittenBy: cleanNotWritten(data.notWrittenBy),
    notWrittenReason: data.notWrittenReason ?? null,
    week4TotalMarks: data.week4TotalMarks ?? 100,
    week8TotalMarks: data.week8TotalMarks ?? 100,
    endOfTermTotalMarks: data.endOfTermTotalMarks ?? 100,
    isActive: true,
  };
}

/**
 * Resolve term metadata (start/end dates, labels, isCurrent flag) for a
 * given term/year pair. Falls back to a computed default if the term is
 * outside the current academic year range.
 */
function resolveTermMetadata(
  term: TermName,
  year: number
): {
  termStartDate: Date;
  termEndDate: Date;
  termLabel: string;
  termShortLabel: string;
  isCurrentTerm: boolean;
} {
  // Try to find the term within its academic year first
  const info: AcademicTermInfo | null = getTermByName(term, year);

  if (info) {
    return {
      termStartDate: info.startDate,
      termEndDate: info.endDate,
      termLabel: info.label,
      termShortLabel: info.shortLabel,
      isCurrentTerm: isCurrentTerm(term, year),
    };
  }

  // Fallback: build a best-effort window from term name + year.
  // This shouldn't normally happen because getTermByName validates the term.
  const fallbackStart = new Date(year, 0, 1);
  const fallbackEnd = new Date(year, 3, 30);

  return {
    termStartDate: fallbackStart,
    termEndDate: fallbackEnd,
    termLabel: formatTermLabel(term, year),
    termShortLabel: `${term.replace('Term ', 'T')} ${year}`,
    isCurrentTerm: false,
  };
}

/**
 * Enrich a raw Firestore config document with derived term metadata.
 * This is the single place where term window info gets attached.
 */
function enrichConfig(
  id: string,
  data: DocumentData
): ResolvedExamConfig {
  const term = (data.term ?? 'Term 1') as TermName;
  const year = data.year ?? new Date().getFullYear();
  const meta = resolveTermMetadata(term, year);

  return {
    id,
    term,
    year,
    examTypes: data.examTypes || { week4: true, week8: true, endOfTerm: true },
    week4Date: data.week4Date,
    week8Date: data.week8Date,
    endOfTermDate: data.endOfTermDate,
    week4Deadline: data.week4Deadline ?? null,
    week8Deadline: data.week8Deadline ?? null,
    endOfTermDeadline: data.endOfTermDeadline ?? null,
    notWrittenBy: cleanNotWritten(data.notWrittenBy),
    notWrittenReason: data.notWrittenReason && typeof data.notWrittenReason === 'object' ? data.notWrittenReason : null,
    week4TotalMarks: data.week4TotalMarks,
    week8TotalMarks: data.week8TotalMarks,
    endOfTermTotalMarks: data.endOfTermTotalMarks,
    isActive: data.isActive !== false,
    createdBy: data.createdBy,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    // ── Derived term metadata ──────────────────────────────────────────
    ...meta,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Service
// ─────────────────────────────────────────────────────────────────────────────

export const examConfigService = {
  // ═══════════════════════════════════════════════════════════════════════
  // READ
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Get exam configurations with optional filters.
   * Every returned config is enriched with its term window metadata.
   */
  getConfigs: async (
    filters?: ExamConfigFilters
  ): Promise<ResolvedExamConfig[]> => {
    try {
      const configsRef = collection(db, 'examConfigs');
      const constraints: any[] = [];

      if (filters?.year !== undefined) {
        constraints.push(where('year', '==', filters.year));
      }
      if (filters?.term) {
        constraints.push(where('term', '==', filters.term));
      }
      if (filters?.isActive !== undefined) {
        constraints.push(where('isActive', '==', filters.isActive));
      }

      let q;
      if (constraints.length > 0) {
        q = query(configsRef, ...constraints, orderBy('createdAt', 'desc'));
      } else {
        q = query(
          configsRef,
          orderBy('year', 'desc'),
          orderBy('term'),
          orderBy('createdAt', 'desc')
        );
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => enrichConfig(d.id, d.data()));
    } catch (error) {
      console.error('Error fetching exam configs:', error);
      throw error;
    }
  },

  /**
   * Get a single exam configuration by ID.
   * Returns `null` if it doesn't exist.
   */
  getConfigById: async (
    configId: string
  ): Promise<ResolvedExamConfig | null> => {
    try {
      const configRef = doc(db, 'examConfigs', configId);
      const configDoc = await getDoc(configRef);

      if (!configDoc.exists()) return null;

      return enrichConfig(configDoc.id, configDoc.data());
    } catch (error) {
      console.error('Error fetching exam config:', error);
      throw error;
    }
  },

  /**
   * Get the ACTIVE configuration for a specific term and year.
   * Returns the most recently created active config, or `null`.
   */
  getActiveConfigForTerm: async (
    term: TermName,
    year: number
  ): Promise<ResolvedExamConfig | null> => {
    try {
      const configsRef = collection(db, 'examConfigs');
      const q = query(
        configsRef,
        where('term', '==', term),
        where('year', '==', year),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;

      const docSnapshot = snapshot.docs[0];
      return enrichConfig(docSnapshot.id, docSnapshot.data());
    } catch (error) {
      console.error('Error fetching active exam config:', error);
      throw error;
    }
  },

  /**
   * NEW: Get the active configuration for the CURRENT academic term
   * (auto-detected from the real-time calendar).
   *
   * This is the preferred method for dashboards and warnings.
   */
  getCurrentTermConfig: async (): Promise<ResolvedExamConfig | null> => {
    const { term, year } = getCurrentAcademicTerm();
    return examConfigService.getActiveConfigForTerm(term, year);
  },

  // ═══════════════════════════════════════════════════════════════════════
  // WRITE
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Save the exam configuration of a term. There is ONE per term and year:
   * if the term already has one, that one is updated in place (nothing new
   * is added); otherwise it is created. Returns the id of the saved
   * configuration.
   *
   * Term-window metadata (termStartDate, termEndDate, termLabel, etc.)
   * is derived automatically — callers must NOT supply it.
   */
  createConfig: async (data: ExamConfigInput): Promise<string> => {
    try {
      if (!data.term || data.year === undefined) {
        throw new Error('createConfig requires both `term` and `year`.');
      }

      const configsRef = collection(db, 'examConfigs');
      const saved = await getDocs(
        query(configsRef, where('term', '==', data.term), where('year', '==', data.year))
      );
      const existing = chooseTermDoc(saved.docs);

      if (existing) {
        const { term: _t, year: _y, ...changes } = configFields(data);
        await examConfigService.updateConfig(existing.id, changes);
        return existing.id;
      }

      const docRef = await addDoc(configsRef, {
        ...configFields(data),
        createdBy: data.createdBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (error) {
      console.error('Error creating exam config:', error);
      throw error;
    }
  },

  /**
   * Update an existing exam configuration.
   * Derived term-metadata fields are NOT writable.
   */
  updateConfig: async (
    configId: string,
    updates: ExamConfigUpdate
  ): Promise<void> => {
    try {
      const configRef = doc(db, 'examConfigs', configId);
      // Firestore refuses `undefined`: a cleared field (date, deadline,
      // marks of a switched-off test) is stored as null.
      const clean = Object.fromEntries(
        Object.entries(updates).map(([k, v]) => [k, v === undefined ? null : v])
      );
      await updateDoc(configRef, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating exam config:', error);
      throw error;
    }
  },

  /**
   * Delete an exam configuration (hard delete).
   */
  deleteConfig: async (configId: string): Promise<void> => {
    try {
      const configRef = doc(db, 'examConfigs', configId);
      await deleteDoc(configRef);
    } catch (error) {
      console.error('Error deleting exam config:', error);
      throw error;
    }
  },

  /**
   * Deactivate a configuration (soft delete).
   * Preserves historical data while hiding it from active views.
   */
  deactivateConfig: async (configId: string): Promise<void> => {
    try {
      const configRef = doc(db, 'examConfigs', configId);
      await updateDoc(configRef, {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error deactivating exam config:', error);
      throw error;
    }
  },

  // ═══════════════════════════════════════════════════════════════════════
  // BULK OPERATIONS
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Copy a term's configuration to another term. The target term keeps ONE
   * configuration: if it already has one, it is replaced by the copy (the
   * same document, edited in place); otherwise the copy is created.
   * Term-window metadata is NOT copied — it's always derived at read-time.
   */
  copyConfigs: async (
    fromYear: number,
    fromTerm: TermName,
    toYear: number,
    toTerm: TermName
  ): Promise<void> => {
    try {
      const configsRef = collection(db, 'examConfigs');
      const snapshot = await getDocs(
        query(configsRef, where('year', '==', fromYear), where('term', '==', fromTerm))
      );
      const source = chooseTermDoc(snapshot.docs);

      if (!source) {
        throw new Error(
          `No configurations found for ${fromTerm} ${fromYear}.`
        );
      }

      const data = source.data();
      // Deadlines are dates of the source term, and which classes skip a test
      // is decided per term (e.g. Grade 12 only skips End of Term in Term 3):
      // neither is carried over. Derived fields are dropped defensively in
      // case an older version of this service persisted them.
      const {
        termStartDate: _ignoreTermStart,
        termEndDate: _ignoreTermEnd,
        termLabel: _ignoreTermLabel,
        termShortLabel: _ignoreTermShort,
        isCurrentTerm: _ignoreIsCurrent,
        id: _ignoreId,
        createdAt: _ignoreCreatedAt,
        updatedAt: _ignoreUpdatedAt,
        createdBy: _ignoreCreatedBy,
        week4Deadline: _ignoreW4Deadline,
        week8Deadline: _ignoreW8Deadline,
        endOfTermDeadline: _ignoreEotDeadline,
        notWrittenBy: _ignoreNotWritten,
        notWrittenReason: _ignoreNotWrittenReason,
        ...copyable
      } = data;
      const copied = {
        ...copyable,
        week4Deadline: null,
        week8Deadline: null,
        endOfTermDeadline: null,
        notWrittenBy: null,
        notWrittenReason: null,
        term: toTerm,
        year: toYear,
        isActive: true,
      };

      const target = chooseTermDoc(
        (await getDocs(query(configsRef, where('year', '==', toYear), where('term', '==', toTerm)))).docs
      );
      if (target) {
        await updateDoc(doc(db, 'examConfigs', target.id), { ...copied, updatedAt: serverTimestamp() });
      } else {
        await addDoc(configsRef, { ...copied, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }

      console.log(
        `✅ Copied the configuration of ${fromTerm} ${fromYear} → ${toTerm} ${toYear}`
      );
    } catch (error) {
      console.error('Error copying exam configs:', error);
      throw error;
    }
  },

  // ═══════════════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Check whether an active config exists for a given term/year.
   */
  hasActiveConfig: async (
    term: TermName,
    year: number
  ): Promise<boolean> => {
    const config = await examConfigService.getActiveConfigForTerm(term, year);
    return config !== null;
  },

  /**
   * Older saved versions of a term's configuration (from before there was one
   * per term): every active configuration of the term and year except the
   * one the school uses. They are no longer used by any screen.
   */
  olderVersionsOf: (configs: Array<{ id: string; term: string; year: number; isActive?: boolean; createdAt?: any }>, term: TermName, year: number) => {
    const mine = configs.filter(c => c.term === term && Number(c.year) === Number(year));
    const used = chooseTermDoc(mine.map(c => ({ id: c.id, data: () => c as DocumentData })));
    return mine.filter(c => c.id !== used?.id && c.isActive !== false);
  },

  /**
   * Switch off the older saved versions of a term's configuration (not
   * deleted: they are only marked inactive). Returns how many were switched
   * off. The configuration the school uses is never touched.
   */
  retireOlderVersions: async (term: TermName, year: number): Promise<number> => {
    try {
      const snapshot = await getDocs(
        query(collection(db, 'examConfigs'), where('term', '==', term), where('year', '==', year))
      );
      const used = chooseTermDoc(snapshot.docs);
      const older = snapshot.docs.filter(d => d.id !== used?.id && d.data().isActive !== false);
      for (const d of older) {
        await updateDoc(doc(db, 'examConfigs', d.id), { isActive: false, updatedAt: serverTimestamp() });
      }
      return older.length;
    } catch (error) {
      console.error('Error retiring older exam configs:', error);
      throw error;
    }
  },

  /**
   * Convenience: list all active configs for the current academic term.
   * (Normally there's just one, but this handles edge cases.)
   */
  getCurrentTermConfigs: async (): Promise<ResolvedExamConfig[]> => {
    const { term, year } = getCurrentAcademicTerm();
    return examConfigService.getConfigs({
      term,
      year,
      isActive: true,
    });
  },
};
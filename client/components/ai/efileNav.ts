// @/components/ai/efileNav.ts — moving between the eFile and its documents
// without losing your place.
//
// A link to a document carries where it was opened from (React Router's
// location.state: { back, backLabel }), so the document's "Back" link returns
// to that exact page: the same eFile section, with the same search and filters.
// The last document opened is kept in sessionStorage, so that when you come
// back, the eFile scrolls to its card and highlights it.
//
// Used by: pages/teacher/ai/EFile.tsx (the document cards), EFileDocument.tsx
// (the Back link), AiTools.tsx and AiFeature.tsx (links into a document),
// components/ai/FollowUpPanel.tsx (lesson to follow-up lesson).

export const EFILE_PATH = '/dashboard/teacher/ai/efile';

/** What a link into a document remembers about the page it came from. */
export interface BackState {
  /** The address to go back to, path and query: "/dashboard/teacher/ai/efile?section=lessonPlans". */
  back?: string;
  /** What to call it on the Back link: "Lesson Plan", "AI tools". */
  backLabel?: string;
}

/** The address of one document; `part: 'key'` opens a test on its marking key. */
export const documentPath = (id: string, part?: 'key') =>
  `${EFILE_PATH}/${id}${part === 'key' ? '?part=key' : ''}`;

/** Read a location.state as a BackState, ignoring anything else in it. */
export function backOf(state: unknown): BackState {
  const s = (state ?? {}) as BackState;
  return {
    back: typeof s.back === 'string' && s.back.startsWith('/') ? s.back : undefined,
    backLabel: typeof s.backLabel === 'string' ? s.backLabel : undefined,
  };
}

const LAST = 'efile:lastOpened';

/** Note the document being opened, so the list can find its card on return. */
export function rememberOpened(id: string) {
  try { sessionStorage.setItem(LAST, id); } catch { /* private mode: no highlight, nothing else lost */ }
}

/** The document opened last (and forget it, so the highlight shows once). */
export function takeLastOpened(): string | null {
  try {
    const id = sessionStorage.getItem(LAST);
    sessionStorage.removeItem(LAST);
    return id;
  } catch { return null; }
}

// lib/letterhead.ts: the top of every document. There are two:
//
//   'ministry'  the coat of arms, MINISTRY OF EDUCATION, then the school's name,
//               all in the middle of the page;
//   'school'    the school's own logo and name on the left.
//
// Which one a document gets (letterheadFor): what the teacher chose for it, else
// their usual choice, else the school's when there is a school logo. Without a
// school logo it is always the Ministry's, so no document goes out bare.
//
// The choice is made on the form before generating and can be changed on the
// document (components/ai/LetterheadSwitch.tsx). It is kept with the document
// (inputs.letterhead) and followed on screen, in print, in Word
// (DocumentPaper.tsx) and in the PDFs (efilePDF.ts).
import { useSyncExternalStore } from 'react';
import coatUrl from '@/assets/coat-of-arms-zambia.png';

export type Letterhead = 'ministry' | 'school';
export const MINISTRY = 'Ministry of Education';
/** The coat of arms of Zambia, 484 × 560 pixels. */
export const COAT_OF_ARMS_URL: string = coatUrl;
/** Its width for a height of 1. */
export const COAT_RATIO = 484 / 560;

const isLetterhead = (v: unknown): v is Letterhead => v === 'ministry' || v === 'school';

/** The letterhead to print, from the document's own choice (if any) and whether there is a school logo. */
export function letterheadFor(choice: string | undefined, hasLogo: boolean, usual: Letterhead | null = usualLetterhead()): Letterhead {
  if (!hasLogo) return 'ministry';
  return isLetterhead(choice) ? choice : usual ?? 'school';
}

// ── The teacher's usual choice, remembered in this browser ─────────────────

const KEY = 'letterhead';
const listeners = new Set<() => void>();
let memory: Letterhead | null = null; // when the browser blocks storage

export function usualLetterhead(): Letterhead | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return isLetterhead(v) ? v : memory;
  } catch {
    return memory;
  }
}

export function setUsualLetterhead(v: Letterhead) {
  memory = v;
  try { window.localStorage.setItem(KEY, v); } catch { /* private browsing: kept until the page closes */ }
  listeners.forEach((tell) => tell());
}

export const useUsualLetterhead = () =>
  useSyncExternalStore((tell) => { listeners.add(tell); return () => { listeners.delete(tell); }; }, usualLetterhead, () => null);

/** The coat of arms for a PDF. Null if it could not be loaded (the names are still printed). */
export async function loadCoatOfArms(): Promise<{ bytes: Uint8Array; kind: 'png' } | null> {
  try {
    const res = await fetch(COAT_OF_ARMS_URL);
    const bytes = new Uint8Array(await res.arrayBuffer());
    return res.ok && bytes[0] === 0x89 && bytes[1] === 0x50 ? { bytes, kind: 'png' } : null;
  } catch {
    return null;
  }
}

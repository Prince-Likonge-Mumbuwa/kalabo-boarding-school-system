// @/components/ai/paperParts.ts — a test is two documents: the question
// paper (for learners) and the marking key (for the teacher). The AI writes
// them one after the other; this splits them where "## Marking Key" (or a CBC
// task's "## Rubric") begins, so each is shown, printed and downloaded on its
// own (AI Tools → Assessment, and the eFile). The specification grid goes
// with the key: it is for the teacher too.
// The eFile's printed file splits tests the same way (services/pdf/efileParts.ts).
import type { DocHeader } from './DocumentPaper';

export type PaperPart = 'paper' | 'key';

/** Where the key starts. KEEP IN STEP with KEY_START in services/pdf/efileParts.ts. */
export const KEY_START = /^##\s+(Marking Key|Rubric)\b/im;

/** The question paper and the key (empty while the key has not been written yet). */
export function splitPaper(content: string): { paper: string; key: string } {
  const at = content.search(KEY_START);
  return at < 0 ? { paper: content, key: '' } : { paper: content.slice(0, at).trimEnd(), key: content.slice(at) };
}

/** "Marking key", or "Rubric" for a CBC task. */
export const keyName = (key: string) => (/^##\s+Rubric\b/im.test(key) ? 'Rubric' : 'Marking key');

/** The letterhead of the key: its own kind and title (and so its own file name). */
export function keyHeader(header: DocHeader, key: string): DocHeader {
  const name = keyName(key);
  return { ...header, kind: name === 'Rubric' ? 'Rubric' : 'Marking Key', title: `${name}: ${header.title}` };
}

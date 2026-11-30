/**
 * A saved scheme of work, cut down to what other documents need from it:
 * which sub-topic is taught in which week.
 *
 * Why: the Individual Work Plan (workPlan.ts) and the Syllabus Analysis Grid
 * (syllabusGrid.ts) paste the teacher's scheme into their prompts, clipped to
 * a few thousand characters. An English scheme has a row per lesson with long
 * activity, material and strategy cells, so clipping the whole text would keep
 * only the first two or three weeks. Keeping just the week, topic and
 * sub-topic columns fits a whole term.
 */

/** Header cells kept, by name: Wk/Week, Topic, Sub-topic, or the combined "Topic / Sub-topic". */
const KEEP = /^(wk|week|topic|sub-?topic|topic\s*\/\s*sub-?topic)$/i;

const cellsOf = (line: string) =>
  line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

export function schemeOutline(markdown: string): string {
  const lines = markdown.split("\n");
  const headerAt = lines.findIndex((l, n) => l.trim().startsWith("|") && /^\s*\|?\s*:?-{3,}/.test(lines[n + 1] ?? ""));
  if (headerAt < 0) return markdown; // not a table: leave it as it is
  const header = cellsOf(lines[headerAt]);
  const keep = header.map((h, n) => (KEEP.test(h.replace(/\*/g, "")) ? n : -1)).filter((n) => n >= 0);
  if (!keep.length) return markdown;

  const out = [`| ${keep.map((n) => header[n]).join(" | ")} |`, `| ${keep.map(() => "---").join(" | ")} |`];
  let last = "";
  for (const line of lines.slice(headerAt + 2)) {
    if (!line.trim().startsWith("|")) break; // the end of the table
    const cells = cellsOf(line);
    const row = `| ${keep.map((n) => (cells[n] ?? "").replace(/<br\s*\/?>/gi, " ")).join(" | ")} |`;
    if (row !== last) out.push(row); // a sub-topic taught over two lessons is listed once
    last = row;
  }
  // Whatever follows the table (an HOD line, a note of topics left over) is kept.
  const after = lines.slice(headerAt + 2).findIndex((l) => !l.trim().startsWith("|"));
  const tail = after >= 0 ? lines.slice(headerAt + 2 + after).join("\n").trim() : "";
  return [lines.slice(0, headerAt).join("\n").trim(), out.join("\n"), tail].filter(Boolean).join("\n\n");
}

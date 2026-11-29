/**
 * Checks how well the syllabus reader (SyllabusParser.ts) reads every PDF in a
 * folder, without changing anything in the app.
 *
 *   npm run check-syllabi -- "C:\Users\MOGE\Desktop\syllabi"
 *
 * For each PDF it prints how many topics, sub-topics and competences were read,
 * how many competences are complete (text, at least one activity, an expected
 * standard), and the reader's own checks: codes printed but not read, numbers
 * skipped, pages it could not read. Run it after changing the reader, and
 * compare with the last run: the numbers should only go up.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseSyllabus } from "../src/services/curriculum/SyllabusParser.js";
import { PDFProcessor } from "../src/services/rag/PDFProcessor.js";

const folder = process.argv[2];
if (!folder) {
  console.error('Give a folder of syllabus PDFs: npm run check-syllabi -- "C:\\path\\to\\syllabi"');
  process.exit(1);
}
const pdf = new PDFProcessor();
let total = 0;
for (const file of readdirSync(folder).filter((f) => f.toLowerCase().endsWith(".pdf")).sort()) {
  try {
    const result = parseSyllabus(await pdf.extractItems(readFileSync(path.join(folder, file))), path.basename(file, ".pdf"));
    const c = result.coverage;
    const subs = result.topics.reduce((n, t) => n + t.subTopics.length, 0);
    total += c.competences;
    const flag = c.competences === 0 ? "NOT READ" : c.missed.length || c.gaps.length || c.complete < c.competences ? "check" : "ok";
    console.log(`${flag.padEnd(8)} ${file}`);
    console.log(`         ${result.topics.length} topics, ${subs} sub-topics, ${c.competences} competences (${c.complete} complete); ${c.printed} codes printed in the PDF`);
    for (const w of result.warnings.slice(0, 3)) console.log(`         - ${w.length > 220 ? `${w.slice(0, 220)}…` : w}`);
  } catch (err) {
    console.log(`ERROR    ${file}: ${(err as Error).message}`);
  }
}
console.log(`\n${total} competences read in all.`);

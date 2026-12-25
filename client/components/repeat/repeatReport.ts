// @/components/repeat/repeatReport.ts — printed lists of learners recommended
// to repeat.
//   • repeatListHtml / repeatListCsv: the plain list (learner, class, reason,
//     outcome). Repeat Consultation → "Print list" / "Download (Excel)".
//   • repeatReportHtml: the list for parents' meetings (SMS, answer, outcome,
//     signature column). Repeat Consultation → "Print for parents' meetings".
// Both are opened from components/repeat/RepeatConsultationWorkspace.tsx.
import { SCHOOL_NAME } from '@/lib/school';
import { CONSENT_LABEL, OUTCOME_SHORT, byClassThenName, escapeHtml as esc, summarize, type RepeatNotice } from '@/services/repeatNotice';
import { PASS_MARK, MAX_FAILED_SUBJECTS, type RepeatFlag } from '@/services/repeatFlags';

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export function repeatReportHtml(year: number, notices: RepeatNotice[], now = new Date()): string {
  const list = notices.filter(n => !n.withdrawn).sort(byClassThenName);
  const s = summarize(list);
  const rows = list.map((n, i) => `
    <tr>
      <td>${i + 1}</td>
      <td class="name">${esc(n.learnerName)}</td>
      <td>${esc(n.className)}</td>
      <td>${n.failed.length} of ${n.subjectsWritten}<div class="subj">${n.failed.map(f => `${esc(f.subjectName)} ${f.average}%`).join(', ')}</div></td>
      <td>${esc(n.guardianName)}<div class="subj">${esc(n.guardianPhone) || '<b>no phone</b>'}</div></td>
      <td>${n.smsSentAt ? day(n.smsSentAt) : n.smsError ? 'Failed' : 'Not sent'}</td>
      <td>${CONSENT_LABEL[n.consent]}${n.consentVia ? `<div class="subj">${n.consentVia === 'portal' ? 'Parent Portal' : 'Office'}${n.consentAt ? ', ' + day(n.consentAt) : ''}</div>` : ''}${n.consent !== 'agreed' && !n.outcome ? '<div class="office">Come to office</div>' : ''}</td>
      <td>${n.outcome ? OUTCOME_SHORT[n.outcome] : '<i>Not concluded</i>'}</td>
      <td class="sign"></td>
      <td class="sign small"></td>
    </tr>`).join('');

  return `<!doctype html><html><head><meta charset="utf-8"><title>Learners recommended to repeat ${year}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; }
  h1 { font-size: 16px; margin: 0; } h2 { font-size: 13px; margin: 2px 0 8px; font-weight: normal; }
  .rule { font-size: 10.5px; margin: 0 0 8px; }
  .sum { display: flex; gap: 14px; font-size: 11px; margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #999; padding: 4px 5px; vertical-align: top; text-align: left; }
  th { background: #eee; font-size: 10.5px; }
  tr { page-break-inside: avoid; }
  .name { font-weight: bold; color: #b00; }
  .subj { font-size: 9.5px; color: #444; margin-top: 2px; }
  .office { font-size: 9.5px; color: #b00; font-weight: bold; margin-top: 2px; }
  .sign { width: 34mm; } .small { width: 20mm; }
  .foot { margin-top: 14px; display: flex; justify-content: space-between; font-size: 10.5px; }
  .line { display: inline-block; width: 60mm; border-bottom: 1px solid #111; }
</style></head><body>
<h1>${esc(SCHOOL_NAME)}</h1>
<h2>Learners recommended to repeat — results of ${year}</h2>
<p class="rule">Recommended to repeat: failed more than ${MAX_FAILED_SUBJECTS} subjects, i.e. a year average below ${PASS_MARK}% (Week 4, Week 8 and End of Term tests of Terms 1–3) in ${MAX_FAILED_SUBJECTS + 1} or more subjects.
Parents who have not agreed are asked to come to the admin office. Printed ${day(now.toISOString())}.</p>
<div class="sum"><span><b>${s.total}</b> learners</span><span><b>${s.smsSent}</b> SMS sent</span><span><b>${s.agreed}</b> agreed</span><span><b>${s.refused}</b> not agreed</span><span><b>${s.pending}</b> no answer yet</span>${s.noPhone ? `<span><b>${s.noPhone}</b> with no phone number</span>` : ''}</div>
<table>
  <thead><tr><th>#</th><th>Learner</th><th>Class</th><th>Subjects failed (year average)</th><th>Guardian / phone</th><th>SMS</th><th>Parent's answer</th><th>Outcome</th><th>Parent's signature</th><th>Date</th></tr></thead>
  <tbody>${rows || '<tr><td colspan="10">No learners.</td></tr>'}</tbody>
</table>
<div class="foot"><span>Head teacher: <span class="line"></span></span><span>Date: <span class="line" style="width:35mm"></span></span></div>
</body></html>`;
}

export interface RepeatListRow {
  fullName: string;
  className: string;
  flag: RepeatFlag;
  /** The outcome so far, e.g. "Repeats", "Transferring out", "Not concluded". */
  decision: string;
}

/** Notices → rows for the plain list (learners still flagged only). */
export function noticesToListRows(notices: RepeatNotice[]): RepeatListRow[] {
  return notices.filter(n => !n.withdrawn).map(n => ({
    fullName: n.learnerName,
    className: n.className,
    flag: { learnerId: n.learnerId, subjectsWritten: n.subjectsWritten, failed: n.failed, shouldRepeat: true },
    decision: n.outcome ? OUTCOME_SHORT[n.outcome] : 'Not concluded',
  }));
}

const ruleText = () =>
  `Recommended to repeat: failed more than ${MAX_FAILED_SUBJECTS} subjects, i.e. a year average below ${PASS_MARK}% (Week 4, Week 8 and End of Term tests of Terms 1–3) in ${MAX_FAILED_SUBJECTS + 1} or more subjects.`;

const byClassName = (a: RepeatListRow, b: RepeatListRow) =>
  a.className.localeCompare(b.className, undefined, { numeric: true }) || a.fullName.localeCompare(b.fullName);

/** The plain list: who is flagged and why, grouped by class. */
export function repeatListHtml(year: number, rows: RepeatListRow[], now = new Date()): string {
  const list = [...rows].sort(byClassName);
  const classes = new Map<string, RepeatListRow[]>();
  list.forEach(r => classes.set(r.className, [...(classes.get(r.className) ?? []), r]));
  let i = 0;
  const body = [...classes].map(([cls, rs]) => `
    <tr class="cls"><td colspan="5">${esc(cls)} — ${rs.length} learner${rs.length === 1 ? '' : 's'}</td></tr>
    ${rs.map(r => `<tr>
      <td>${++i}</td>
      <td class="name">${esc(r.fullName)}</td>
      <td>${r.flag.failed.length} of ${r.flag.subjectsWritten}</td>
      <td>${r.flag.failed.map(f => `${esc(f.subjectName)} <b>${f.average}%</b>`).join(', ')}</td>
      <td>${esc(r.decision)}</td>
    </tr>`).join('')}`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Learners flagged to repeat ${year}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; }
  h1 { font-size: 16px; margin: 0; } h2 { font-size: 13px; margin: 2px 0 8px; font-weight: normal; }
  .rule { font-size: 10.5px; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #999; padding: 4px 5px; vertical-align: top; text-align: left; }
  th { background: #eee; font-size: 10.5px; }
  tr { page-break-inside: avoid; }
  .cls td { background: #f6f6f6; font-weight: bold; }
  .name { font-weight: bold; color: #b00; }
  .foot { margin-top: 14px; display: flex; justify-content: space-between; font-size: 10.5px; }
  .line { display: inline-block; width: 60mm; border-bottom: 1px solid #111; }
</style></head><body>
<h1>${esc(SCHOOL_NAME)}</h1>
<h2>Learners flagged to repeat — results of ${year} (${list.length} learner${list.length === 1 ? '' : 's'})</h2>
<p class="rule">${ruleText()} Printed ${day(now.toISOString())}.</p>
<table>
  <thead><tr><th>#</th><th>Learner</th><th>Failed</th><th>Reason: subjects failed (year average)</th><th>Outcome</th></tr></thead>
  <tbody>${body || '<tr><td colspan="5">No learner is flagged.</td></tr>'}</tbody>
</table>
<div class="foot"><span>Head teacher: <span class="line"></span></span><span>Date: <span class="line" style="width:35mm"></span></span></div>
</body></html>`;
}

/** The same list as spreadsheet rows (opens in Excel). */
export function repeatListCsv(year: number, rows: RepeatListRow[]): string[][] {
  return [
    ['Year', 'Learner', 'Class', 'Subjects failed', 'Subjects written', 'Reason: subjects failed (year average)', 'Outcome'],
    ...[...rows].sort(byClassName).map(r => [
      String(year), r.fullName, r.className, String(r.flag.failed.length), String(r.flag.subjectsWritten),
      r.flag.failed.map(f => `${f.subjectName} ${f.average}%`).join('; '), r.decision,
    ]),
  ];
}

/** Print (or Save as PDF) without leaving the page. */
export function printHtml(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  Object.assign(iframe.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(iframe);
  const d = iframe.contentDocument!;
  d.open();
  d.write(html);
  d.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 60_000);
  }, 200);
}

export function printRepeatReport(year: number, notices: RepeatNotice[]): void {
  printHtml(repeatReportHtml(year, notices));
}

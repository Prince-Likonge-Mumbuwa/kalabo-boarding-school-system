// @/components/repeat/RepeatConsultationWorkspace.tsx — the repeat consultation
// for one year: start it once Term 3 is published, print the list, SMS the
// parents, record answers and outcomes, check the results again, conclude.
// Page: pages/admin/RepeatConsultation.tsx · Rules: services/repeatNotice.ts ·
// Firestore: services/repeatNoticeService.ts · Printouts: ./repeatReport.ts
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileCheck2, Loader2, Lock, MessageSquare, Printer, RefreshCw, Unlock } from '@/components/icons';
import { toast } from 'sonner';
import { SCHOOL_SMS_NAME } from '@/lib/school';
import { MAX_FAILED_SUBJECTS, PASS_MARK } from '@/services/repeatFlags';
import {
  CONSENT_LABEL, OUTCOME_LABEL, byClassThenName, concludeBlocker, consultationProgress, needsOfficeVisit, noticeSms, officeSms, summarize,
  type Consent, type Outcome, type RepeatNotice,
} from '@/services/repeatNotice';
import {
  concludeConsultation, loadConsultationState, loadFlaggedLearners, recheckConsultation, recordConsent, recordOutcome, reopenConsultation,
  sendNoticeSms, sendOfficeSms, startConsultation, type SmsRun,
} from '@/services/repeatNoticeService';
import { printHtml, printRepeatReport, repeatListCsv, repeatListHtml, noticesToListRows } from './repeatReport';

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const portalHost = () => (typeof window !== 'undefined' ? window.location.host : 'the school website');

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const consultationKey = (year: number) => ['repeatConsultation', year] as const;

export function RepeatConsultationWorkspace({ year, termPublished, user }: { year: number; termPublished: boolean; user: { uid: string; name: string } }) {
  const qc = useQueryClient();
  const key = consultationKey(year);
  const state = useQuery({ queryKey: key, queryFn: () => loadConsultationState(year) });
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const consultation = state.data?.consultation ?? null;
  const all = useMemo(() => [...(state.data?.notices ?? [])].sort(byClassThenName), [state.data]);
  const notices = all.filter(n => !n.withdrawn);
  const withdrawn = all.filter(n => n.withdrawn);
  const progress = consultationProgress(all);
  const sms = summarize(all);
  const closed = consultation?.status === 'concluded';
  const blocker = concludeBlocker(all);

  const [step, setStep] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | 'notice' | 'office'>(null);
  const [lastRun, setLastRun] = useState<SmsRun | null>(null);
  const [filter, setFilter] = useState<'all' | 'open' | 'office'>('all');

  const start = useMutation({
    mutationFn: async () => {
      setStep(`Reading all ${year} results… this can take a minute.`);
      const flagged = await loadFlaggedLearners(year);
      setStep(`Saving ${flagged.length} notice${flagged.length === 1 ? '' : 's'}…`);
      return startConsultation(year, flagged, user);
    },
    onSuccess: list => toast.success(list.length ? `${list.length} learner${list.length === 1 ? '' : 's'} flagged. The consultation has started.` : `No learner failed more than ${MAX_FAILED_SUBJECTS} subjects. You can conclude the consultation.`),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => { setStep(null); refresh(); },
  });

  const recheck = useMutation({
    mutationFn: async () => {
      setStep(`Reading all ${year} results again…`);
      return recheckConsultation(year, await loadFlaggedLearners(year));
    },
    onSuccess: r => toast.success(r.added || r.withdrawn ? `${r.added} newly flagged, ${r.withdrawn} no longer flagged.` : 'No change: the same learners are flagged.'),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => { setStep(null); refresh(); },
  });

  const toNotify = notices.filter(n => !n.smsSentAt && n.guardianPhone && !n.outcome);
  const toRemind = notices.filter(n => n.smsSentAt && needsOfficeVisit(n) && n.guardianPhone);

  const send = useMutation({
    mutationFn: async (kind: 'notice' | 'office') => {
      const list = kind === 'notice' ? toNotify : toRemind;
      const onProgress = (d: number, t: number) => setStep(`Sending ${d} of ${t}…`);
      return kind === 'notice' ? sendNoticeSms(list, user, SCHOOL_SMS_NAME, portalHost(), onProgress) : sendOfficeSms(list, user, SCHOOL_SMS_NAME, onProgress);
    },
    onSuccess: run => {
      setLastRun(run);
      run.failed.length ? toast.error(`${run.sent} sent, ${run.failed.length} not sent.`) : toast.success(`${run.sent} SMS sent.`);
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => { setStep(null); setConfirm(null); refresh(); },
  });

  const consent = useMutation({
    mutationFn: ({ n, c }: { n: RepeatNotice; c: Consent }) => recordConsent(n, c, user.name),
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const outcome = useMutation({
    mutationFn: ({ n, o, note }: { n: RepeatNotice; o: Outcome | null; note?: string }) => recordOutcome(n, o, user.name, note),
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const conclude = useMutation({
    mutationFn: () => concludeConsultation(year, user),
    onSuccess: () => toast.success(`The ${year} consultation is concluded. Year Transition can now run.`),
    onError: (e: Error) => toast.error(e.message),
    onSettled: refresh,
  });
  const reopen = useMutation({
    mutationFn: () => reopenConsultation(year, user),
    onSuccess: () => toast.success('The consultation is open again.'),
    onError: (e: Error) => toast.error(e.message),
    onSettled: refresh,
  });

  const busy = start.isPending || recheck.isPending || send.isPending;
  const sample = confirm === 'notice' ? toNotify[0] && noticeSms(toNotify[0], SCHOOL_SMS_NAME, portalHost())
    : confirm === 'office' ? toRemind[0] && officeSms(toRemind[0], SCHOOL_SMS_NAME) : null;
  const shown = notices.filter(n => filter === 'all' || (filter === 'open' ? !n.outcome : needsOfficeVisit(n)));

  if (state.isLoading) return <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" /> Loading…</p>;
  if (state.isError) return <p className="text-sm text-red-700">Could not load the consultation: {(state.error as Error).message}</p>;

  // ── Not started ──
  if (!consultation) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-label="Start the consultation">
        <h2 className="text-lg font-semibold text-gray-900">{year}: not started</h2>
        <p className="mt-1 text-sm text-slate-600">
          Learners who failed more than {MAX_FAILED_SUBJECTS} subjects in {year} (a year average below {PASS_MARK}% in {MAX_FAILED_SUBJECTS + 1} or more subjects,
          Week 4, Week 8 and End of Term tests of Terms 1–3) are flagged, and their parents are consulted before the year transition.
        </p>
        {termPublished ? (
          <button type="button" disabled={busy} onClick={() => start.mutate()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
            {start.isPending ? <Loader2 size={16} className="animate-spin" /> : <FileCheck2 size={16} />}
            Check {year} results and start the consultation
          </button>
        ) : (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            This starts once the <b>Term 3 {year}</b> results are published, so that every learner is judged on final marks.
            Publish them on the <Link to="/dashboard/admin" className="underline">Admin dashboard</Link> → Publish results.
          </p>
        )}
        {step && <p className="mt-2 text-sm text-slate-600">{step}</p>}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Status ── */}
      <section className={`rounded-xl border p-4 ${closed ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-white'}`} aria-label="Consultation status">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
              {closed ? <Lock size={18} className="text-emerald-700" /> : null}
              {year}: {closed ? 'concluded' : 'consultation open'}
            </h2>
            <p className="text-sm text-slate-600">
              Started {day(consultation.startedAt)} by {consultation.startedByName}
              {consultation.lastCheckedAt !== consultation.startedAt ? ` · results checked again ${day(consultation.lastCheckedAt)}` : ''}
              {closed ? ` · concluded ${day(consultation.concludedAt)} by ${consultation.concludedByName}` : ''}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded bg-slate-100 px-2 py-0.5">Concluded {progress.concluded}/{progress.learners}</span>
              <span className="rounded bg-red-100 px-2 py-0.5 text-red-800">Repeats {progress.repeat}</span>
              <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">Promoted {progress.promote}</span>
              <span className="rounded bg-slate-200 px-2 py-0.5">Transferring out {progress.transfer}</span>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">Open {progress.open}</span>
              <span className="rounded bg-slate-100 px-2 py-0.5">SMS sent {sms.smsSent}/{sms.total}</span>
              {sms.noPhone > 0 && <span className="rounded bg-slate-200 px-2 py-0.5">No phone {sms.noPhone}</span>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {closed ? (
              <>
                <Link to="/dashboard/admin/year-transition" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Go to Year Transition</Link>
                <button type="button" disabled={reopen.isPending} onClick={() => reopen.mutate()} className="inline-flex items-center gap-1.5 text-xs text-slate-600 underline">
                  <Unlock size={12} /> Reopen to make changes
                </button>
              </>
            ) : (
              <>
                <button type="button" disabled={!!blocker || conclude.isPending} onClick={() => conclude.mutate()}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {conclude.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Conclude consultation
                </button>
                {blocker && <span className="text-xs text-slate-600">{blocker}</span>}
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Lists and SMS ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4" aria-label="Tell parents">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => printHtml(repeatListHtml(year, noticesToListRows(notices)))} disabled={notices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50">
            <Printer size={14} /> Print list ({notices.length})
          </button>
          <button type="button" onClick={() => downloadCsv(`learners-to-repeat-${year}.csv`, repeatListCsv(year, noticesToListRows(notices)))} disabled={notices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50">
            <Download size={14} /> Download (Excel)
          </button>
          <button type="button" onClick={() => printRepeatReport(year, notices)} disabled={notices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50">
            <Printer size={14} /> Print for parents' meetings
          </button>
          {!closed && (
            <>
              <button type="button" disabled={toNotify.length === 0 || busy} onClick={() => setConfirm('notice')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
                <MessageSquare size={14} /> Send SMS to {toNotify.length} parent{toNotify.length === 1 ? '' : 's'}
              </button>
              <button type="button" disabled={toRemind.length === 0 || busy} onClick={() => setConfirm('office')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-800 hover:bg-red-50 disabled:opacity-50">
                <MessageSquare size={14} /> SMS: come to the office ({toRemind.length})
              </button>
              <button type="button" disabled={busy} onClick={() => recheck.mutate()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
                title="After marks were corrected: add newly flagged learners, take off those no longer flagged. Answers are kept.">
                {recheck.isPending ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Check results again
              </button>
            </>
          )}
        </div>
        {step && <p className="mt-2 text-sm text-slate-600">{step}</p>}

        {confirm && sample && (
          <div role="dialog" aria-label="Confirm SMS" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
            <p className="font-medium">Send {confirm === 'notice' ? toNotify.length : toRemind.length} SMS? Example:</p>
            <p className="mt-1 whitespace-pre-wrap rounded bg-white p-2 text-xs text-slate-800">{sample}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" disabled={send.isPending} onClick={() => send.mutate(confirm)} className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-60">
                {send.isPending ? step ?? 'Sending…' : 'Send now'}
              </button>
              <button type="button" disabled={send.isPending} onClick={() => setConfirm(null)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm">Cancel</button>
            </div>
          </div>
        )}
        {lastRun && lastRun.failed.length > 0 && (
          <ul className="mt-2 list-disc pl-5 text-xs text-red-700">{lastRun.failed.map((f, i) => <li key={i}>{f.learnerName}: {f.reason}</li>)}</ul>
        )}
      </section>

      {/* ── Learners ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4" aria-label="Flagged learners">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-gray-900">Learners flagged to repeat ({notices.length})</h3>
          <div className="flex gap-1 text-xs" role="group" aria-label="Show">
            {([['all', 'All'], ['open', `No outcome (${progress.open})`], ['office', 'To come to the office']] as const).map(([v, label]) => (
              <button key={v} type="button" aria-pressed={filter === v} onClick={() => setFilter(v)}
                className={`rounded-full border px-2.5 py-1 ${filter === v ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-200 text-slate-700'}`}>{label}</button>
            ))}
          </div>
        </div>
        {notices.length === 0 ? (
          <p className="text-sm text-slate-600">No learner failed more than {MAX_FAILED_SUBJECTS} subjects in {year}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr><th className="px-2 py-1.5">Learner</th><th className="px-2 py-1.5">Reason</th><th className="px-2 py-1.5">Guardian</th><th className="px-2 py-1.5">SMS</th><th className="px-2 py-1.5">Parent's answer</th><th className="px-2 py-1.5">Outcome</th></tr>
              </thead>
              <tbody>
                {shown.map(n => (
                  <tr key={n.id} className="border-t border-slate-100 align-top">
                    <td className="px-2 py-2"><div className="font-semibold text-red-700">{n.learnerName}</div><div className="text-slate-500">{n.className}</div></td>
                    <td className="px-2 py-2">
                      Failed {n.failed.length} of {n.subjectsWritten}
                      <div className="text-xs text-slate-500">{n.failed.map(f => `${f.subjectName} ${f.average}%`).join(', ')}</div>
                    </td>
                    <td className="px-2 py-2">{n.guardianName || '—'}<div className={n.guardianPhone ? 'text-slate-500' : 'font-medium text-red-700'}>{n.guardianPhone || 'no phone'}</div></td>
                    <td className="px-2 py-2">
                      {n.smsSentAt ? <span className="text-emerald-700">Sent {day(n.smsSentAt)}{n.smsCount > 1 ? ` (${n.smsCount})` : ''}</span>
                        : n.smsError ? <span className="text-red-700" title={n.smsError}>Failed</span> : <span className="text-slate-500">Not sent</span>}
                    </td>
                    <td className="px-2 py-2">
                      <select aria-label={`Parent's answer for ${n.learnerName}`} value={n.consent} disabled={closed || consent.isPending}
                        onChange={e => consent.mutate({ n, c: e.target.value as Consent })}
                        className={`rounded border px-1.5 py-0.5 ${n.consent === 'agreed' ? 'border-emerald-300 bg-emerald-50' : n.consent === 'refused' ? 'border-red-300 bg-red-50' : 'border-slate-200'}`}>
                        <option value="pending">{CONSENT_LABEL.pending}</option>
                        <option value="agreed">Agreed (signed)</option>
                        <option value="refused">{CONSENT_LABEL.refused}</option>
                      </select>
                      {n.consentVia && <div className="text-xs text-slate-500">{n.consentVia === 'portal' ? 'Parent Portal' : `Office · ${n.consentByName ?? ''}`} {day(n.consentAt)}</div>}
                      {needsOfficeVisit(n) && <div className="text-xs font-medium text-red-700">Parent to come to the office</div>}
                    </td>
                    <td className="px-2 py-2">
                      <select aria-label={`Outcome for ${n.learnerName}`} value={n.outcome ?? ''} disabled={closed || outcome.isPending}
                        onChange={e => outcome.mutate({ n, o: (e.target.value || null) as Outcome | null })}
                        className={`rounded border px-1.5 py-0.5 ${n.outcome ? 'border-slate-400 bg-slate-50 font-medium' : 'border-amber-300 bg-amber-50'}`}>
                        <option value="">Not concluded</option>
                        <option value="repeat">{OUTCOME_LABEL.repeat}</option>
                        <option value="promote">{OUTCOME_LABEL.promote}</option>
                        <option value="transfer">{OUTCOME_LABEL.transfer}</option>
                      </select>
                      {n.outcome && <div className="text-xs text-slate-500">{n.outcomeByName} {day(n.outcomeAt)}</div>}
                      <NoteField notice={n} disabled={closed} onSave={note => outcome.mutate({ n, o: n.outcome, note })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {withdrawn.length > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            No longer flagged after the results were checked again: {withdrawn.map(n => `${n.learnerName} (${n.className})`).join(', ')}.
          </p>
        )}
      </section>
    </div>
  );
}

function NoteField({ notice, disabled, onSave }: { notice: RepeatNotice; disabled: boolean; onSave: (note: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(notice.note);
  if (!editing) {
    return (
      <div className="mt-1 text-xs text-slate-600">
        {notice.note && <span className="italic">“{notice.note}” </span>}
        {!disabled && <button type="button" onClick={() => { setText(notice.note); setEditing(true); }} className="text-blue-700 underline">{notice.note ? 'Edit note' : 'Add note'}</button>}
      </div>
    );
  }
  return (
    <div className="mt-1 flex gap-1">
      <input aria-label={`Note for ${notice.learnerName}`} value={text} maxLength={500} onChange={e => setText(e.target.value)}
        placeholder="e.g. Met mother 5 Jan; moving to Mongu" className="w-44 rounded border border-slate-200 px-1.5 py-0.5 text-xs" />
      <button type="button" onClick={() => { onSave(text); setEditing(false); }} className="rounded bg-slate-800 px-2 text-xs text-white">Save</button>
    </div>
  );
}

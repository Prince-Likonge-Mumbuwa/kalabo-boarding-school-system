// @/components/repeat/RepeatNoticesPanel.tsx — Year Transition → "Tell parents".
// Before the transition is run: save a notice per flagged learner, print the
// class list, SMS the parents, and record their consent (signed at the office;
// parents who answer on the Parent Portal show up here by themselves).
// Rules: services/repeatNotice.ts · Firestore: services/repeatNoticeService.ts
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessageSquare, Printer, FileCheck2 } from 'lucide-react';
import { toast } from 'sonner';
import { SCHOOL_SMS_NAME } from '@/lib/school';
import type { RepeatFlag } from '@/services/repeatFlags';
import {
  CONSENT_LABEL, byClassThenName, needsOfficeVisit, noticeSms, officeSms, summarize, type Consent, type RepeatNotice,
} from '@/services/repeatNotice';
import { listNotices, prepareNotices, recordConsent, sendNoticeSms, sendOfficeSms, type SmsRun } from '@/services/repeatNoticeService';
import { printRepeatReport } from './repeatReport';

export interface FlaggedItem { learnerId: string; fullName: string; fromClassName: string }

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
const portalHost = () => (typeof window !== 'undefined' ? window.location.host : 'the school website');

export function RepeatNoticesPanel(props: {
  year: number;
  flagged: FlaggedItem[];
  flags: Map<string, RepeatFlag>;
  user: { uid: string; name: string };
}) {
  const { year, flagged, flags, user } = props;
  const qc = useQueryClient();
  const key = ['repeatNotices', year];
  const q = useQuery({ queryKey: key, queryFn: () => listNotices(year) });
  const notices = useMemo(() => {
    const ids = new Set(flagged.map(f => f.learnerId));
    return (q.data ?? []).filter(n => ids.has(n.learnerId)).sort(byClassThenName);
  }, [q.data, flagged]);
  const missing = flagged.filter(f => !notices.some(n => n.learnerId === f.learnerId));
  const s = summarize(notices);
  const [progress, setProgress] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | 'notice' | 'office'>(null);
  const [lastRun, setLastRun] = useState<SmsRun | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const prepare = useMutation({
    mutationFn: () => prepareNotices(year, flagged.map(f => ({ learnerId: f.learnerId, fullName: f.fullName, className: f.fromClassName, flag: flags.get(f.learnerId)! }))),
    onSuccess: list => { toast.success(`${list.length} parent notice${list.length === 1 ? '' : 's'} ready.`); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const toNotify = notices.filter(n => !n.smsSentAt && n.guardianPhone);
  const toRemind = notices.filter(n => n.smsSentAt && needsOfficeVisit(n) && n.guardianPhone);

  const send = useMutation({
    mutationFn: async (kind: 'notice' | 'office') => {
      const list = kind === 'notice' ? toNotify : toRemind;
      const onProgress = (d: number, t: number) => setProgress(`Sending ${d} of ${t}…`);
      return kind === 'notice'
        ? sendNoticeSms(list, user, SCHOOL_SMS_NAME, portalHost(), onProgress)
        : sendOfficeSms(list, user, SCHOOL_SMS_NAME, onProgress);
    },
    onSuccess: run => {
      setLastRun(run);
      run.failed.length ? toast.error(`${run.sent} sent, ${run.failed.length} not sent.`) : toast.success(`${run.sent} SMS sent.`);
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => { setProgress(null); setConfirm(null); refresh(); },
  });

  const consent = useMutation({
    mutationFn: ({ n, c }: { n: RepeatNotice; c: Consent }) => recordConsent(n, c, user.name),
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });

  const sample = confirm === 'notice' ? toNotify[0] && noticeSms(toNotify[0], SCHOOL_SMS_NAME, portalHost())
    : confirm === 'office' ? toRemind[0] && officeSms(toRemind[0], SCHOOL_SMS_NAME) : null;

  return (
    <div className="mt-3 rounded-lg border border-red-200 bg-white p-3" aria-label="Tell parents">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-medium text-gray-900">Tell parents before the transition</div>
          <div className="text-xs text-gray-600">Print the list, SMS the parents, and record who agreed. Parents who have not agreed are asked to come to the admin office.</div>
        </div>
        {(notices.length === 0 || missing.length > 0) && (
          <button type="button" disabled={prepare.isPending || q.isLoading} onClick={() => prepare.mutate()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
            {prepare.isPending ? <Loader2 size={14} className="animate-spin" /> : <FileCheck2 size={14} />}
            {notices.length === 0 ? `Prepare parent notices (${flagged.length})` : `Add ${missing.length} new learner${missing.length === 1 ? '' : 's'}`}
          </button>
        )}
      </div>

      {q.isLoading && <p className="mt-2 flex items-center gap-2 text-xs text-gray-600"><Loader2 size={14} className="animate-spin" /> Loading notices…</p>}
      {q.isError && <p className="mt-2 text-xs text-red-700">Could not load notices: {(q.error as Error).message}</p>}

      {notices.length > 0 && (
        <>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded bg-gray-100 px-2 py-0.5">SMS sent {s.smsSent}/{s.total}</span>
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">Agreed {s.agreed}</span>
            <span className="rounded bg-red-100 px-2 py-0.5 text-red-800">Not agreed {s.refused}</span>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">No answer {s.pending}</span>
            {s.noPhone > 0 && <span className="rounded bg-gray-200 px-2 py-0.5">No phone {s.noPhone}</span>}
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => printRepeatReport(year, notices)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50">
              <Printer size={14} /> Print report
            </button>
            <button type="button" disabled={toNotify.length === 0 || send.isPending} onClick={() => setConfirm('notice')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
              <MessageSquare size={14} /> Send SMS to {toNotify.length} parent{toNotify.length === 1 ? '' : 's'}
            </button>
            <button type="button" disabled={toRemind.length === 0 || send.isPending} onClick={() => setConfirm('office')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-800 hover:bg-red-50 disabled:opacity-50">
              <MessageSquare size={14} /> SMS: come to the office ({toRemind.length})
            </button>
          </div>

          {confirm && sample && (
            <div role="dialog" aria-label="Confirm SMS" className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
              <p className="font-medium">Send {confirm === 'notice' ? toNotify.length : toRemind.length} SMS? Example:</p>
              <p className="mt-1 whitespace-pre-wrap rounded bg-white p-2 text-xs text-gray-800">{sample}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" disabled={send.isPending} onClick={() => send.mutate(confirm)} className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700 disabled:opacity-60">
                  {progress ?? 'Send now'}
                </button>
                <button type="button" disabled={send.isPending} onClick={() => setConfirm(null)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm">Cancel</button>
              </div>
            </div>
          )}
          {lastRun && lastRun.failed.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-xs text-red-700">
              {lastRun.failed.map((f, i) => <li key={i}>{f.learnerName}: {f.reason}</li>)}
            </ul>
          )}

          <div className="mt-2 max-h-80 overflow-auto rounded border border-gray-100">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-gray-50 text-left text-gray-500">
                <tr><th className="px-2 py-1">Learner</th><th className="px-2 py-1">Failed</th><th className="px-2 py-1">Guardian</th><th className="px-2 py-1">SMS</th><th className="px-2 py-1">Parent's answer</th></tr>
              </thead>
              <tbody>
                {notices.map(n => (
                  <tr key={n.id} className="border-t border-gray-100 align-top">
                    <td className="px-2 py-1.5"><div className="font-semibold text-red-700">{n.learnerName}</div><div className="text-gray-500">{n.className}</div></td>
                    <td className="px-2 py-1.5" title={n.failed.map(f => `${f.subjectName} ${f.average}%`).join(', ')}>
                      {n.failed.length} of {n.subjectsWritten}
                      <div className="text-[11px] text-gray-500">{n.failed.slice(0, 3).map(f => `${f.subjectName} ${f.average}%`).join(', ')}{n.failed.length > 3 ? '…' : ''}</div>
                    </td>
                    <td className="px-2 py-1.5">{n.guardianName || '—'}<div className={n.guardianPhone ? 'text-gray-500' : 'font-medium text-red-700'}>{n.guardianPhone || 'no phone'}</div></td>
                    <td className="px-2 py-1.5">
                      {n.smsSentAt ? <span className="text-emerald-700">Sent {day(n.smsSentAt)}{n.smsCount > 1 ? ` (${n.smsCount})` : ''}</span>
                        : n.smsError ? <span className="text-red-700" title={n.smsError}>Failed</span> : <span className="text-gray-500">Not sent</span>}
                    </td>
                    <td className="px-2 py-1.5">
                      <select aria-label={`Parent's answer for ${n.learnerName}`} value={n.consent} disabled={consent.isPending}
                        onChange={e => consent.mutate({ n, c: e.target.value as Consent })}
                        className={`rounded border px-1.5 py-0.5 ${n.consent === 'agreed' ? 'border-emerald-300 bg-emerald-50' : n.consent === 'refused' ? 'border-red-300 bg-red-50' : 'border-gray-300'}`}>
                        <option value="pending">{CONSENT_LABEL.pending}</option>
                        <option value="agreed">Agreed (signed)</option>
                        <option value="refused">{CONSENT_LABEL.refused}</option>
                      </select>
                      {n.consentVia && <div className="text-[11px] text-gray-500">{n.consentVia === 'portal' ? 'Parent Portal' : `Office · ${n.consentByName ?? ''}`} {day(n.consentAt)}</div>}
                      {needsOfficeVisit(n) && <div className="text-[11px] font-medium text-red-700">Parent to come to the office</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

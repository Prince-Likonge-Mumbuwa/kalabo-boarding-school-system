// @/components/repeat/PortalRepeatNotices.tsx — Parent Portal: "Your child is
// recommended to repeat". Shows the reason (subjects failed, year averages)
// and lets the parent answer Agree / Do not agree with the code from the
// school's SMS. Shown under the children list in pages/ParentPortal.tsx.
// Server side: the `portal` function → portalDirect.repeatConsent →
// repeatNoticeService.portalConsent (checks the code).
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { portalApi, portalErrorMessage } from '@/services/portalApi';
import type { PortalRepeatNotice } from '@/services/repeatNotice';
import { levelName } from '@/services/repeatNotice';

const firstName = (name: string) => name.split(' ')[0];

/** What the parent is told, from the parent's answer and the school's outcome. */
export function statusText(n: PortalRepeatNotice): string {
  const who = firstName(n.learnerName);
  if (n.outcome === 'repeat') return n.consentVia === 'portal' && !n.closed ? `You agreed that ${who} repeats. Thank you. You can still change your answer until the school closes the consultation.` : `${who} will repeat ${levelName(n.className)}.`;
  if (n.outcome === 'promote') return `After your meeting with the school, ${who} will be promoted.`;
  if (n.outcome === 'transfer') return `The school has recorded that ${who} will transfer to another school.`;
  if (n.closed) return 'The school has closed this consultation. Please contact the school office.';
  if (n.consent === 'refused') return 'You did not agree. Please come to the school admin office so that we can agree on the way forward.';
  return 'Please come to the school office to discuss, or give your answer here with the code in the SMS from the school.';
}

const statusTone = (n: PortalRepeatNotice) =>
  n.outcome === 'repeat' ? 'text-emerald-200' : n.outcome ? 'text-gray-100' : n.consent === 'refused' || n.closed ? 'text-amber-200' : 'text-gray-200';

export function PortalRepeatNotices({ phone }: { phone: string }) {
  const [notices, setNotices] = useState<PortalRepeatNotice[]>([]);

  useEffect(() => {
    let live = true;
    setNotices([]);
    if (!phone) return;
    // A problem here must not stop the parent seeing report cards: show nothing.
    portalApi.repeatNotices(phone).then(n => { if (live) setNotices(n); }).catch(() => {});
    return () => { live = false; };
  }, [phone]);

  if (notices.length === 0) return null;
  return (
    <div className="mt-6 space-y-3">
      {notices.map(n => (
        <NoticeCard key={`${n.year}_${n.learnerId}`} phone={phone} notice={n} onChange={u => setNotices(list => list.map(x => (x.learnerId === u.learnerId && x.year === u.year ? u : x)))} />
      ))}
    </div>
  );
}

function NoticeCard({ phone, notice: n, onChange }: { phone: string; notice: PortalRepeatNotice; onChange: (n: PortalRepeatNotice) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<null | 'agreed' | 'refused'>(null);
  const [error, setError] = useState('');
  // Answers can be given online until the school records one at the office,
  // settles the outcome there, or closes the consultation.
  const settledAtOffice = n.consentVia === 'office' || (n.outcome !== null && n.consentVia !== 'portal');
  const canAnswer = !n.closed && !settledAtOffice;

  const answer = async (decision: 'agreed' | 'refused') => {
    setError('');
    if (!code.trim()) { setError('Please enter the code from the SMS the school sent you.'); return; }
    setBusy(decision);
    try { onChange(await portalApi.repeatConsent(phone, n.learnerId, n.year, code, decision)); setCode(''); }
    catch (e) { setError(portalErrorMessage(e)); }
    finally { setBusy(null); }
  };

  return (
    <section aria-label={`Repeat notice for ${n.learnerName}`} className="rounded-2xl border border-red-300/60 bg-red-500/15 p-5 text-white shadow-2xl backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 flex-shrink-0 text-red-300" size={20} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{n.learnerName} is recommended to repeat {levelName(n.className)}</h3>
          <p className="mt-1 text-sm text-gray-200">
            In {n.year}, {n.learnerName.split(' ')[0]} failed {n.failed.length} of {n.subjectsWritten} subjects (a year average below 40%):
          </p>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {n.failed.map(f => <li key={f.subjectName} className="flex justify-between rounded bg-white/10 px-2 py-1"><span>{f.subjectName}</span><b>{f.average}%</b></li>)}
          </ul>

          <p className={`mt-3 flex items-start gap-2 text-sm ${statusTone(n)}`}>
            {n.outcome === 'repeat' ? <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />}
            <span>{statusText(n)}</span>
          </p>

          {canAnswer && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="text-xs text-gray-200">
                Code from the SMS
                <input value={code} onChange={e => setCode(e.target.value)} maxLength={12} autoComplete="one-time-code"
                  className="mt-1 block w-32 rounded-lg border border-white/30 bg-white/10 px-3 py-2 font-mono uppercase tracking-widest text-white placeholder-gray-400" placeholder="K7MQ2D" />
              </label>
              <button type="button" disabled={!!busy} onClick={() => answer('agreed')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-700 disabled:opacity-60">
                {busy === 'agreed' ? <Loader2 size={16} className="animate-spin" /> : 'I agree'}
              </button>
              <button type="button" disabled={!!busy} onClick={() => answer('refused')} className="rounded-lg border border-white/40 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-60">
                {busy === 'refused' ? <Loader2 size={16} className="animate-spin" /> : 'I do not agree'}
              </button>
            </div>
          )}
          {error && <p role="alert" className="mt-2 text-sm text-red-200">{error}</p>}
        </div>
      </div>
    </section>
  );
}

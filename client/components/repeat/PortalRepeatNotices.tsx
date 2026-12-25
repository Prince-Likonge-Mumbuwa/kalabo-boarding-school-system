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
  const fromOffice = n.consentVia === 'office';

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

          {n.consent !== 'pending' ? (
            <p className={`mt-3 flex items-center gap-2 text-sm ${n.consent === 'agreed' ? 'text-emerald-200' : 'text-amber-200'}`}>
              {n.consent === 'agreed' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              {n.consent === 'agreed' ? 'You agreed that your child repeats.' : 'You did not agree. Please come to the school admin office so that we can agree on the way forward.'}
              {fromOffice ? ' (recorded at the school office)' : ''}
            </p>
          ) : (
            <p className="mt-3 text-sm text-gray-200">Please come to the school office to discuss, or give your answer here with the code in the SMS from the school.</p>
          )}

          {!fromOffice && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="text-xs text-gray-200">
                Code from the SMS
                <input value={code} onChange={e => setCode(e.target.value)} maxLength={12} autoComplete="one-time-code"
                  className="mt-1 block w-32 rounded-lg border border-white/30 bg-white/10 px-3 py-2 font-mono uppercase tracking-widest text-white placeholder-gray-400" placeholder="K7MQ2D" />
              </label>
              <button type="button" disabled={!!busy} onClick={() => answer('agreed')} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-700 disabled:opacity-60">
                {busy === 'agreed' ? <Loader2 size={16} className="animate-spin" /> : n.consent === 'agreed' ? 'Agree (again)' : 'I agree'}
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

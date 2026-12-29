// superadmin/FinanceTab.tsx: two states, set by the superAdmin.
//
//   Recording OFF (how it starts, and after a reset): only the list of teachers
//     who were granted access, and when. No fees, no totals, no amounts.
//   Recording ON: four tabs. Summary (totals, who has not paid), Fees received,
//     Costs (what the services cost), and Granted access.
//
// The switch, the fees teachers pay and "Start again from zero" are under
// "Settings". Nothing is deleted entry by entry: a wrong one is voided with a
// reason and stays listed. Starting again keeps a copy on the AI server first.
import { useState, type FormEvent, type ReactNode } from 'react';
import { IconArrowDownLeft, IconArrowUpRight, IconCoins, IconDownload, IconDeviceLaptop, IconHistoryOff, IconPlus, IconReceipt, IconScale, IconSchool, IconUserCheck, IconWallet } from '@tabler/icons-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Field, TextInput } from '@/components/ai/ui';
import { superAdminApi } from '@/services/aiApi';
import type { AiTeacher, FinanceView } from '@/types/ai';
import { cn } from '@/lib/utils';
import { Btn, day, Empty, ErrorNote, go, Initials, Panel, PanelHead, plural, SearchBox, Segmented, Stat, Tag } from './kit';
import { appOf, APP_NAME, ownFees, T } from './theme';
import { useOverviewAction } from './useOverviewAction';

/** K1,250 (whole kwacha) or K1,250.50. */
const kwacha = (n: number) => `${n < 0 ? '−' : ''}K${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const PROVIDERS = ['DeepInfra', 'Hostinger', 'Netlify', 'Cloudflare', 'Firebase (Google Cloud)', 'Domain name', 'Internet', 'Electricity'];

function saveCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}-${today()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

type Tab = 'summary' | 'fees' | 'costs' | 'granted' | 'settings';
const TAB_NAMES: Record<Tab, string> = { summary: 'Summary', fees: 'Fees received', costs: 'Costs', granted: 'Granted access', settings: 'Settings' };

export function FinanceTab({ finance, teachers, open }: { finance?: FinanceView | undefined; teachers: AiTeacher[]; open?: string | undefined }) {
  const action = useOverviewAction();
  if (!finance)
    return <Panel><Empty icon={<IconWallet size={22} />} title="Finances need the updated AI server">Restart the AI server on the computer it runs on, then reload this page.</Empty></Panel>;
  const recording = finance.recording === true;
  const tabs: Tab[] = recording ? ['summary', 'fees', 'costs', 'granted', 'settings'] : ['granted', 'settings'];
  const tab = tabs.find((t) => TAB_NAMES[t] === open) ?? tabs[0]!;
  return (
    <div className="space-y-5 sm:space-y-6">
      <Segmented label="Finances" value={tab} onChange={(t) => go('finances', ...(t === tabs[0] ? [] : [TAB_NAMES[t]]))} options={tabs.map((t) => ({ value: t, label: TAB_NAMES[t] }))} />
      <ErrorNote>{action.error}</ErrorNote>
      {tab === 'granted' && <Granted teachers={teachers} />}
      {tab === 'summary' && <Summary finance={finance} {...action} />}
      {tab === 'fees' && <Fees finance={finance} {...action} />}
      {tab === 'costs' && <Costs finance={finance} {...action} />}
      {tab === 'settings' && <Settings finance={finance} recording={recording} {...action} />}
    </div>
  );
}

type Action = ReturnType<typeof useOverviewAction>;

/** Who has access, and since when. No amounts. */
function Granted({ teachers }: { teachers: AiTeacher[] }) {
  const [search, setSearch] = useState('');
  const granted = teachers.filter((t) => t.access === 'granted').sort((a, b) => (b.grantedAt ?? '').localeCompare(a.grantedAt ?? '') || a.name.localeCompare(b.name));
  const q = search.trim().toLowerCase();
  const shown = granted.filter((t) => !q || `${t.name} ${t.email}`.toLowerCase().includes(q));
  const apps = (name: string) => granted.filter((t) => appOf(t.project) === name).length;
  return (
    <>
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Stat icon={<IconUserCheck size={21} />} label="Teachers granted" value={granted.length} />
        <Stat icon={<IconDeviceLaptop size={21} />} label="On Catalyst AI" value={apps('Catalyst AI')} />
        <Stat icon={<IconSchool size={21} />} label="On Kalabo Boarding" value={apps('Kalabo Boarding')} />
      </div>
      <Panel className="overflow-hidden">
        <PanelHead title="Granted access" hint="Newest first. Grant or withdraw access under Teachers."
          right={granted.length > 0 && <><SearchBox value={search} onChange={setSearch} placeholder="Search" className="w-full sm:w-52" /><Btn className="h-11 max-sm:w-full" onClick={() => saveCsv('granted-access', [['Teacher', 'Email', 'App', 'Granted on'], ...granted.map((t) => [t.name, t.email, appOf(t.project), t.grantedAt ? day(t.grantedAt) : 'Not recorded'])])}><IconDownload size={16} /> Download</Btn></>} />
        {granted.length === 0 ? (
          <div className="border-t border-slate-100"><Empty icon={<IconUserCheck size={22} />} title="No one has been granted access" action={<Btn tone="primary" onClick={() => go('teachers')}>Open Teachers</Btn>}>Each teacher you grant is listed here with the date.</Empty></div>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {shown.map((t) => (
              <li key={t.uid} className="flex items-center gap-4 px-4 py-3.5 sm:px-6">
                <Initials name={t.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="truncate text-[13px] text-slate-500">{t.email}</p>
                </div>
                <p className="hidden w-36 shrink-0 text-[13px] text-slate-600 sm:block">{appOf(t.project)}</p>
                <p className="w-24 shrink-0 text-right text-[13px] tabular-nums text-slate-600">{t.grantedAt ? day(t.grantedAt) : <span className="text-slate-400">No date kept</span>}</p>
              </li>
            ))}
            {shown.length === 0 && <li className="px-6 py-8 text-center text-sm text-slate-500">No teacher matches “{search}”.</li>}
          </ul>
        )}
      </Panel>
    </>
  );
}

function Summary({ finance, run, busy }: { finance: FinanceView } & Action) {
  const { summary } = finance;
  const { term, year } = summary.currentTerm;
  const now = summary.byTerm.find((t) => t.term === term && t.year === year);
  const record = (uid: string, period: 'term' | 'month') => void run(() => superAdminApi.recordFee({ teacherUid: uid, term, year, period }), 'Fee recorded');
  return (
    <>
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={<IconScale size={21} />} label="Balance" value={kwacha(summary.balance)} />
        <Stat icon={<IconArrowDownLeft size={21} />} label="Fees received" value={kwacha(summary.received)} />
        <Stat icon={<IconArrowUpRight size={21} />} label="Costs paid" value={kwacha(summary.paidOut)} />
        <Stat icon={<IconCoins size={21} />} label={`Received, ${term} ${year}`} value={kwacha(now?.received ?? 0)} hint={`${plural(now?.teachers ?? 0, 'teacher')} paid`} />
      </div>
      <Panel className="overflow-hidden">
        <PanelHead title={`Not paid for ${term} ${year}`} hint="They have access, but no fee covers today." right={<Tag tone={summary.unpaid.length ? 'amber' : 'green'}>{summary.unpaid.length || 'All paid'}</Tag>} />
        {summary.unpaid.length > 0 && (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {summary.unpaid.map((t) => (
              <li key={t.uid} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6">
                <Initials name={t.name} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="truncate text-[13px] text-slate-500">{t.lastMonthEnded ? `Month ended ${day(t.lastMonthEnded)}` : t.email}</p>
                </div>
                <div className="flex gap-2 max-sm:w-full max-sm:pl-14 max-sm:[&>button]:flex-1">
                  <Btn size="sm" tone="primary" disabled={busy} onClick={() => record(t.uid, 'term')}>Paid a term</Btn>
                  <Btn size="sm" disabled={busy} onClick={() => record(t.uid, 'month')}>Paid a month</Btn>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {(summary.monthly?.length ?? 0) > 0 && (
        <Panel className="overflow-hidden">
          <PanelHead title="Paying by the month" hint="The month that ends first is on top." />
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {summary.monthly!.map((t) => <li key={t.uid} className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-6"><span className="truncate font-medium text-slate-900">{t.name}</span><span className="shrink-0 text-slate-500">until {day(t.paidUntil)}</span></li>)}
          </ul>
        </Panel>
      )}
      <Panel className="overflow-hidden">
        <PanelHead title="Term by term" />
        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full min-w-[460px] text-sm">
            <thead><tr className="text-left text-xs font-semibold text-slate-500"><th className="px-4 py-3 sm:px-6">Term</th><th className="px-3 py-3 text-right">Teachers</th><th className="px-3 py-3 text-right">Received</th><th className="px-3 py-3 text-right">Costs</th><th className="px-4 py-3 text-right sm:px-6">Left</th></tr></thead>
            <tbody className="divide-y divide-slate-100 border-t border-slate-100">
              {summary.byTerm.map((t) => (
                <tr key={`${t.year}${t.term}`} className="tabular-nums text-slate-600">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 sm:px-6">{t.term} {t.year}</td>
                  <td className="px-3 py-3 text-right">{t.teachers}</td><td className="px-3 py-3 text-right">{kwacha(t.received)}</td><td className="px-3 py-3 text-right">{kwacha(t.paidOut)}</td>
                  <td className={cn('px-4 py-3 text-right font-semibold sm:px-6', t.received < t.paidOut ? 'text-red-700' : 'text-slate-900')}>{kwacha(t.received - t.paidOut)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

/** One line of the books. A voided entry stays, struck through, with its reason. */
function Entry({ title, detail, amount, voided, busy, onVoid }: { title: string; detail: string; amount: number; voided?: { at: string; reason: string } | undefined; busy: boolean; onVoid: (reason: string) => void }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  return (
    <li className="px-4 py-3.5 sm:px-6">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-sm font-semibold text-slate-900', voided && 'text-slate-400 line-through')}>{title}</p>
          <p className="truncate text-[13px] text-slate-500">{detail}</p>
          {voided && <p className="mt-0.5 text-[13px] text-red-700">Voided {day(voided.at)}: {voided.reason}</p>}
        </div>
        <p className={cn('shrink-0 text-sm font-semibold tabular-nums text-slate-900', voided && 'text-slate-400 line-through')}>{kwacha(amount)}</p>
        {!voided && <Btn size="sm" tone="ghost" onClick={() => setAsking(!asking)}>{asking ? 'Cancel' : 'Void'}</Btn>}
      </div>
      {asking && !voided && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); onVoid(reason.trim()); }}>
          <TextInput autoFocus aria-label="Why is it wrong?" placeholder="Why is it wrong? e.g. entered twice" value={reason} onChange={(e) => setReason(e.target.value)} className="h-10" />
          <Btn type="submit" tone="danger" disabled={busy || reason.trim().length < 3}>Void it</Btn>
        </form>
      )}
    </li>
  );
}

function Fees({ finance, run, busy }: { finance: FinanceView } & Action) {
  return (
    <Panel className="overflow-hidden">
      <PanelHead title="Fees received" hint="Granting access records the fee. Newest first."
        right={finance.payments.length > 0 && <Btn onClick={() => saveCsv('fees-received', [['Date', 'Teacher', 'Email', 'Covers', 'Amount (ZMW)', 'Reference', 'Status'], ...finance.payments.map((p) => [p.receivedOn, p.teacherName, p.teacherEmail, p.period === 'month' ? `Month to ${p.paidUntil ?? ''}` : `${p.term} ${p.year}`, p.amount.toFixed(2), p.reference ?? '', p.voided ? `Voided: ${p.voided.reason}` : 'OK'])])}><IconDownload size={16} /> Download</Btn>} />
      {finance.payments.length === 0
        ? <div className="border-t border-slate-100"><Empty icon={<IconArrowDownLeft size={22} />} title="No fees yet">The next teacher you grant is the first entry.</Empty></div>
        : <ul className="divide-y divide-slate-100 border-t border-slate-100">{finance.payments.map((p) => (
          <Entry key={p.id} title={p.teacherName} amount={p.amount} voided={p.voided} busy={busy}
            detail={[day(p.receivedOn), p.period === 'month' ? `one month${p.paidUntil ? `, to ${day(p.paidUntil)}` : ''}` : `${p.term} ${p.year}`, p.reference].filter(Boolean).join(' · ')}
            onVoid={(reason) => void run(() => superAdminApi.voidFinanceEntry('payment', p.id, reason), 'Fee voided')} />))}</ul>}
    </Panel>
  );
}

function Costs({ finance, run, busy }: { finance: FinanceView } & Action) {
  const blank = { paidOn: today(), provider: '', description: '', amount: '', reference: '' };
  const [form, setForm] = useState<typeof blank | null>(null);
  const put = (patch: Partial<typeof blank>) => setForm((f) => ({ ...(f ?? blank), ...patch }));
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !(Number(form.amount) > 0)) return;
    if (await run(() => superAdminApi.recordExpense({ ...form, amount: Number(form.amount), reference: form.reference.trim() || undefined }), 'Cost added')) setForm(null);
  };
  return (
    <Panel className="overflow-hidden">
      <PanelHead title="Costs" hint="What you paid to the services the platform runs on." right={!form && <Btn tone="primary" onClick={() => setForm(blank)}><IconPlus size={16} /> Add a cost</Btn>} />
      {form && (
        <form onSubmit={save} className="grid gap-4 border-t border-slate-100 bg-slate-50/60 px-4 py-5 sm:grid-cols-2 sm:px-6">
          <Field label="Paid to" htmlFor="cost-to"><TextInput id="cost-to" list="cost-providers" required autoFocus value={form.provider} onChange={(e) => put({ provider: e.target.value })} /><datalist id="cost-providers">{PROVIDERS.map((p) => <option key={p} value={p} />)}</datalist></Field>
          <Field label="What for" htmlFor="cost-for"><TextInput id="cost-for" required placeholder="e.g. AI credit" value={form.description} onChange={(e) => put({ description: e.target.value })} /></Field>
          <Field label="Amount (kwacha)" htmlFor="cost-amount"><TextInput id="cost-amount" type="number" inputMode="decimal" min="0.01" step="0.01" required value={form.amount} onChange={(e) => put({ amount: e.target.value })} /></Field>
          <Field label="Date paid" htmlFor="cost-date"><TextInput id="cost-date" type="date" required max={today()} value={form.paidOn} onChange={(e) => put({ paidOn: e.target.value })} /></Field>
          <Field label="Receipt number (optional)" htmlFor="cost-ref"><TextInput id="cost-ref" value={form.reference} onChange={(e) => put({ reference: e.target.value })} /></Field>
          <div className="flex items-end justify-end gap-2"><Btn tone="ghost" onClick={() => setForm(null)}>Cancel</Btn><Btn type="submit" tone="primary" busy={busy}>Save</Btn></div>
        </form>
      )}
      {finance.expenses.length === 0
        ? <div className="border-t border-slate-100"><Empty icon={<IconReceipt size={22} />} title="No costs yet" /></div>
        : <ul className="divide-y divide-slate-100 border-t border-slate-100">{finance.expenses.map((x) => (
          <Entry key={x.id} title={x.provider} amount={x.amount} voided={x.voided} busy={busy} detail={[day(x.paidOn), x.description, x.reference].filter(Boolean).join(' · ')}
            onVoid={(reason) => void run(() => superAdminApi.voidFinanceEntry('expense', x.id, reason), 'Cost voided')} />))}</ul>}
    </Panel>
  );
}

/** A setting: what it is on the left, the control on the right. */
function Setting({ icon, title, text, children }: { icon: ReactNode; title: string; text: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-5 sm:px-6">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', T.soft)}>{icon}</span>
      <div className="min-w-0 flex-1 basis-56"><p className="text-sm font-semibold text-slate-900">{title}</p><p className="mt-0.5 max-w-xl text-[13px] leading-snug text-slate-500">{text}</p></div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  );
}

function FeeForm({ label, now, busy, onSave }: { label: string; now: number; busy: boolean; onSave: (amount: number) => Promise<unknown> }) {
  const [value, setValue] = useState(String(now));
  const amount = Number(value);
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (amount > 0) void onSave(amount); }}>
      <Field label={label} htmlFor={`fee-${label}`}><TextInput id={`fee-${label}`} type="number" inputMode="decimal" min="1" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className="w-28" /></Field>
      <Btn type="submit" className="h-11" disabled={busy || !(amount > 0) || amount === now}>Save</Btn>
    </form>
  );
}

function Settings({ finance, recording, run, busy }: { finance: FinanceView; recording: boolean } & Action) {
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [done, setDone] = useState('');
  const fees = ownFees(finance);
  const reset = async (e: FormEvent) => {
    e.preventDefault();
    const result = await run(() => superAdminApi.resetRecords());
    setAsking(false); setWord('');
    if (result) setDone(`Done. The old records are kept on the AI server in storage/${result.archivedTo}.`);
  };
  return (
    <Panel className="overflow-hidden">
      <ul className="divide-y divide-slate-100">
        <Setting icon={<IconCoins size={19} />} title={recording ? 'Fees are being recorded' : 'Fees are not being recorded'}
          text={recording ? 'Each grant records a fee, and costs can be added. Switch it off to see only who was granted.' : 'Granting access only notes the teacher and the date. Switch it on when you are ready to record money.'}>
          <Btn tone={recording ? 'plain' : 'primary'} busy={busy} onClick={() => void run(() => superAdminApi.setRecording(!recording), recording ? 'Fees are no longer recorded' : 'Fees are now being recorded')}>{recording ? 'Stop recording' : 'Start recording fees'}</Btn>
        </Setting>
        {recording && (
          <Setting icon={<IconWallet size={19} />} title={`${APP_NAME} fees`} text="What one teacher pays, in kwacha. A change applies to new entries only.">
            <div className="flex flex-wrap gap-4">
              <FeeForm key={`t${fees.termFee}`} label="A term" now={fees.termFee} busy={busy} onSave={(n) => run(() => superAdminApi.setTermFee(n), 'Term fee saved')} />
              <FeeForm key={`m${fees.monthFee}`} label="A month" now={fees.monthFee} busy={busy} onSave={(n) => run(() => superAdminApi.setMonthFee(n), 'Month fee saved')} />
            </div>
          </Setting>
        )}
        <Setting icon={<IconHistoryOff size={19} />} title="Start again from zero" text="Empties the fees, the costs and the usage records, for both apps. Teachers keep their access. A copy of the old records stays on the AI server.">
          <Btn onClick={() => { setDone(''); setAsking(true); }}>Start again</Btn>
        </Setting>
      </ul>
      {done && <p role="status" className="border-t border-slate-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:px-6">{done}</p>}
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
          <DialogTitle className="pr-6 text-lg font-bold text-slate-900">Start again from zero?</DialogTitle>
          <DialogDescription className="text-sm text-slate-600">All fees, costs and usage records are emptied, on Catalyst AI and Kalabo Boarding. Access does not change.</DialogDescription>
          <form onSubmit={reset} className="space-y-4">
            <Field label="Type RESET to go on" htmlFor="reset-word"><TextInput id="reset-word" autoFocus autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} /></Field>
            <div className="flex justify-end gap-2"><Btn onClick={() => setAsking(false)}>Cancel</Btn><Btn type="submit" tone="danger" busy={busy} disabled={word.trim() !== 'RESET'}>Empty the records</Btn></div>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

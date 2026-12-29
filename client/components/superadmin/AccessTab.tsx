// superadmin/AccessTab.tsx (section "Teachers"): who may use the AI tools. A
// teacher appears here the first time they open the tools; the superAdmin
// grants or withdraws access. While fees are not being recorded (Finances),
// granting is one button. When they are, it asks whether the teacher paid for a
// term or a month, and offers test access without a fee.
import { useState } from 'react';
import { IconUserCheck, IconUsers, IconWorld } from '@tabler/icons-react';
import { superAdminApi } from '@/services/aiApi';
import type { AccessState, AiSettings, AiTeacher } from '@/types/ai';
import { cn } from '@/lib/utils';
import { ask } from './feedback';
import { Btn, day, Empty, ErrorNote, go, Initials, Panel, PanelHead, SearchBox, Segmented, Tag } from './kit';
import { appOf, T } from './theme';
import { useOverviewAction } from './useOverviewAction';

const STATE: Record<AccessState, { label: string; tone: 'amber' | 'green' | 'gray' }> = {
  pending: { label: 'Waiting', tone: 'amber' },
  granted: { label: 'Has access', tone: 'green' },
  revoked: { label: 'Withdrawn', tone: 'gray' },
};
type Filter = AccessState | 'all';
const FILTER_NAMES: Record<string, Filter> = { Waiting: 'pending', 'Has access': 'granted', Withdrawn: 'revoked' };
const ORDER: AccessState[] = ['pending', 'granted', 'revoked'];

export function AccessTab({ teachers, settings, recording, open }: { teachers: AiTeacher[]; settings: AiSettings; recording: boolean; open?: string | undefined }) {
  const { run, busy, error } = useOverviewAction();
  const filter: Filter = FILTER_NAMES[open ?? ''] ?? 'all';
  const [search, setSearch] = useState('');
  const count = (f: Filter) => (f === 'all' ? teachers.length : teachers.filter((t) => t.access === f).length);
  const q = search.trim().toLowerCase();
  // Those waiting first, then by name.
  const shown = teachers
    .filter((t) => (filter === 'all' || t.access === filter) && (!q || `${t.name} ${t.email}`.toLowerCase().includes(q)))
    .sort((a, b) => ORDER.indexOf(a.access) - ORDER.indexOf(b.access) || a.name.localeCompare(b.name));

  const setAccess = async (t: AiTeacher, access: AccessState, period?: 'term' | 'month') => {
    if (access === 'revoked' && !(await ask({ title: `Withdraw access from ${t.name}?`, text: 'They can no longer use the AI tools. Their documents stay in their eFile, and you can grant access again at any time.', yes: 'Withdraw', danger: true }))) return;
    void run(() => superAdminApi.setAccess(t.uid, access, period), access === 'revoked' ? `Access withdrawn from ${t.name}` : `${t.name} now has access`);
  };
  const modes = [
    { value: 'selected' as const, title: 'Only teachers I grant', text: 'New teachers wait until you say yes.', icon: IconUserCheck },
    { value: 'all' as const, title: 'Every teacher who signs in', text: 'Except those you withdraw. This includes sign-ups nobody has checked.', icon: IconWorld },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <ErrorNote>{error}</ErrorNote>
      <div role="radiogroup" aria-label="Who can use the AI tools" className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {modes.map((m) => {
          const on = settings.accessMode === m.value;
          return (
            <button key={m.value} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => { if (!on) void run(() => superAdminApi.updateSettings({ accessMode: m.value }), m.value === 'selected' ? 'Only teachers you grant can use the tools' : 'Every teacher who signs in can use the tools'); }}
              className={cn('flex items-center gap-4 rounded-2xl border p-4 text-left transition sm:p-5', on ? T.chosen : 'border-slate-200 bg-white hover:border-slate-300')}>
              <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', on ? T.primary : 'bg-slate-100 text-slate-500')}><m.icon size={21} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{m.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-slate-500">{m.text}</span>
              </span>
              <span aria-hidden className={cn('h-5 w-5 shrink-0 rounded-full border-2', on ? 'border-[6px] border-current ' + T.ink : 'border-slate-300')} />
            </button>
          );
        })}
      </div>

      <Panel className="overflow-hidden">
        <PanelHead title="Teachers" hint={recording ? 'Granting access records the fee for a term or a month.' : 'Granting access only records who was granted and when.'} />
        <div className="flex flex-col gap-3 px-4 pb-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Segmented label="Show" value={filter} onChange={(f) => go('teachers', ...(f === 'all' ? [] : [STATE[f].label]))}
            options={[{ value: 'all', label: 'All', count: count('all') }, ...ORDER.map((s) => ({ value: s, label: STATE[s].label, count: count(s) }))]} />
          <SearchBox value={search} onChange={setSearch} placeholder="Search name or email" className="md:w-72" />
        </div>
        {shown.length === 0 ? (
          <div className="border-t border-slate-100"><Empty icon={<IconUsers size={22} />} title={teachers.length ? 'No teachers here' : 'No teachers yet'}>{teachers.length ? 'Try another search or filter.' : 'Teachers appear the first time they open the AI tools.'}</Empty></div>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {shown.map((t) => (
              <li key={t.uid} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-6">
                <Initials name={t.name} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-sm font-semibold text-slate-900">{t.name}</p>
                  <p className="truncate text-[13px] text-slate-500">{t.email}</p>
                </div>
                <div className="hidden w-40 shrink-0 text-[13px] leading-snug text-slate-500 lg:block">
                  <p className="font-medium text-slate-700">{appOf(t.project)}</p>
                  <p>{t.access === 'granted' && t.grantedAt ? `Granted ${day(t.grantedAt)}` : `Last seen ${day(t.lastSeenAt)}`}</p>
                </div>
                <div className="flex w-24 shrink-0 max-sm:flex-1 max-sm:pl-14"><Tag tone={STATE[t.access].tone}>{t.testMode && recording ? 'Test access' : STATE[t.access].label}</Tag></div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2 sm:min-w-[116px]">
                  {recording && (t.access !== 'granted' || t.testMode) && (
                    <>
                      <Btn size="sm" tone="primary" disabled={busy} onClick={() => void setAccess(t, 'granted', 'term')}>Paid a term</Btn>
                      <Btn size="sm" disabled={busy} onClick={() => void setAccess(t, 'granted', 'month')}>Paid a month</Btn>
                      {t.access !== 'granted' && <Btn size="sm" tone="ghost" disabled={busy} title="Access without a fee, for testing" onClick={() => void run(() => superAdminApi.setTestMode(t.uid, true), `${t.name} has test access`)}>Test</Btn>}
                    </>
                  )}
                  {!recording && t.access !== 'granted' && <Btn size="sm" tone="primary" disabled={busy} onClick={() => void setAccess(t, 'granted')}>Grant access</Btn>}
                  {t.access === 'granted' && <Btn size="sm" disabled={busy} onClick={() => void setAccess(t, 'revoked')}>Withdraw</Btn>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

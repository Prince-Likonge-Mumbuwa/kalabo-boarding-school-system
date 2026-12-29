// superadmin/UsageTab.tsx: how much the AI tools are used. A "use" is a
// teacher opening a tool or making a document; documents are counted apart,
// because each one is a paid AI call. The log starts from zero after
// Finances → Start again from zero.
import { IconActivity, IconChartBar, IconFileText, IconUsers } from '@tabler/icons-react';
import { AI_FEATURES } from '@/components/ai/aiFeatures';
import type { AiTeacher, UsageSummary } from '@/types/ai';
import { cn } from '@/lib/utils';
import { Bar, day, Empty, Panel, PanelHead, Stat } from './kit';

export function UsageTab({ usage, teachers }: { usage: UsageSummary; teachers: AiTeacher[] }) {
  if (usage.total === 0)
    return <Panel><Empty icon={<IconChartBar size={22} />} title="No use recorded yet">Counting starts with the next teacher who opens a tool or makes a document.</Empty></Panel>;

  const nameOf = (uid: string) => teachers.find((t) => t.uid === uid)?.name ?? 'A teacher no longer listed';
  const tools = [...AI_FEATURES].map((f) => ({ f, n: usage.byFeature[f.key] ?? 0 })).sort((a, b) => b.n - a.n);
  const maxTool = Math.max(...tools.map((t) => t.n));
  const maxTeacher = Math.max(...usage.byTeacher.map((t) => t.count));
  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={<IconFileText size={21} />} label="Documents, 30 days" value={usage.generatedLast30Days.toLocaleString()} />
        <Stat icon={<IconFileText size={21} />} label="Documents, in all" value={usage.generated.toLocaleString()} />
        <Stat icon={<IconUsers size={21} />} label="Teachers using the tools" value={usage.byTeacher.length} />
        <Stat icon={<IconActivity size={21} />} label="All uses, 30 days" value={usage.last30Days.toLocaleString()} />
      </div>
      <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHead title="By tool" hint="Opening a tool and making a document." />
          <ul className="space-y-4 px-4 pb-5 sm:px-6 sm:pb-6">
            {tools.map(({ f, n }) => (
              <li key={f.key} className="flex items-center gap-3">
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', f.tone.icon)}><f.icon size={17} /></span>
                <div className="min-w-0 flex-1">
                  <p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="font-medium text-slate-800">{f.label}</span><span className="tabular-nums text-slate-500">{n.toLocaleString()}</span></p>
                  <Bar value={n} of={maxTool} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHead title="By teacher" hint={usage.byTeacher.length > 12 ? 'The 12 who use them most.' : 'Most active first.'} />
          <ul className="space-y-4 px-4 pb-5 sm:px-6 sm:pb-6">
            {usage.byTeacher.slice(0, 12).map((t) => (
              <li key={t.uid}>
                <p className="mb-1.5 flex justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-slate-800">{nameOf(t.uid)}</span>
                  <span className="shrink-0 whitespace-nowrap text-slate-500"><span className="tabular-nums">{t.count}</span> · {day(t.lastAt)}</span>
                </p>
                <Bar value={t.count} of={maxTeacher} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

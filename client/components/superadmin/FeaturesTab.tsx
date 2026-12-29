// superadmin/FeaturesTab.tsx (section "AI tools"): one line per tool with its
// switch, and the most documents one teacher can make in a day (each is a paid
// AI call). A tool that is off shows as "Coming soon" to teachers.
import { useState } from 'react';
import { IconMinus, IconPlus } from '@tabler/icons-react';
import { Switch } from '@/components/ui/switch';
import { AI_FEATURES } from '@/components/ai/aiFeatures';
import { superAdminApi } from '@/services/aiApi';
import type { AiSettings } from '@/types/ai';
import { cn } from '@/lib/utils';
import { Btn, ErrorNote, Panel, PanelHead } from './kit';
import { useOverviewAction } from './useOverviewAction';

export function FeaturesTab({ settings }: { settings: AiSettings }) {
  const { run, busy, error } = useOverviewAction();
  const [limit, setLimit] = useState(settings.dailyLimit);
  const set = (n: number) => setLimit(Math.min(1000, Math.max(0, n || 0)));
  const on = AI_FEATURES.filter((f) => settings.features[f.key]?.enabled).length;
  const step = 'flex h-11 w-11 items-center justify-center text-slate-500 transition hover:bg-slate-50 hover:text-slate-900';

  return (
    <div className="space-y-5 sm:space-y-6">
      <ErrorNote>{error}</ErrorNote>
      <Panel className="overflow-hidden">
        <PanelHead title="Tools" hint={`${on} of ${AI_FEATURES.length} switched on. A tool that is off shows as “Coming soon”.`} />
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {AI_FEATURES.map((f) => {
            const enabled = settings.features[f.key]?.enabled ?? false;
            const id = `sa-tool-${f.key}`;
            return (
              <li key={f.key} className="flex items-center gap-4 px-4 py-4 sm:px-6">
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition', enabled ? f.tone.icon : 'bg-slate-100 text-slate-400')}><f.icon size={21} /></span>
                <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                  <span className="block text-sm font-semibold text-slate-900">{f.label}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-slate-500">{f.description}</span>
                </label>
                <Switch id={id} checked={enabled} disabled={busy} aria-label={`${f.label} on or off`}
                  onCheckedChange={(value) => void run(() => superAdminApi.updateSettings({ features: { [f.key]: value } }), `${f.label} is ${value ? 'on' : 'off'}`)} />
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel>
        <PanelHead title="Daily limit" hint="The most documents one teacher can make in a day. 0 means no limit."
          right={
            <form className="flex items-center gap-3" onSubmit={(e) => { e.preventDefault(); void run(() => superAdminApi.updateSettings({ dailyLimit: limit }), limit ? `Each teacher can make ${limit} a day` : 'No daily limit'); }}>
              <div className="flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                <button type="button" aria-label="One fewer" onClick={() => set(limit - 1)} className={step}><IconMinus size={16} /></button>
                <input type="number" min={0} max={1000} aria-label="Documents per teacher per day" value={limit} onChange={(e) => set(Number(e.target.value))}
                  className="h-full w-14 border-x border-slate-200 text-center text-sm font-semibold tabular-nums text-slate-900 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                <button type="button" aria-label="One more" onClick={() => set(limit + 1)} className={step}><IconPlus size={16} /></button>
              </div>
              <Btn type="submit" tone="primary" className="h-11" disabled={busy || limit === settings.dailyLimit}>Save</Btn>
            </form>
          } />
      </Panel>
    </div>
  );
}

// superadmin/ConsoleSection.tsx: shows the section that is open, and what is
// shown while the data loads or when the AI server does not answer. All the
// data comes in one request (GET /api/superadmin/overview).
import { IconServerOff } from '@tabler/icons-react';
import { Skeleton } from '@/components/ai/ui';
import type { SuperAdminOverview } from '@/types/ai';
import { AccessTab } from './AccessTab';
import { CurriculumTab } from './CurriculumTab';
import { FeaturesTab } from './FeaturesTab';
import { FinanceTab } from './FinanceTab';
import { Btn, Empty, Panel, type Place, type SectionId } from './kit';
import { OverviewTab } from './OverviewTab';
import { UsageTab } from './UsageTab';

export function ConsoleSection({ place, data }: { place: Place; data: SuperAdminOverview }) {
  const first = place.path[0];
  switch (place.section) {
    case 'curriculum': return <CurriculumTab data={data} path={place.path} />;
    case 'teachers': return <AccessTab teachers={data.teachers} settings={data.settings} recording={data.finance?.recording === true} open={first} />;
    case 'usage': return <UsageTab usage={data.usage} teachers={data.teachers} />;
    case 'tools': return <FeaturesTab settings={data.settings} />;
    case 'finances': return <FinanceTab finance={data.finance} teachers={data.teachers} open={first} />;
    default: return <OverviewTab data={data} />;
  }
}

/** The counts in the menu: only things that wait for the superAdmin. */
export function badgesFor(data: SuperAdminOverview): Partial<Record<SectionId, number>> {
  return {
    teachers: data.teachers.filter((t) => t.access === 'pending').length,
    curriculum: (data.maps ?? []).filter((m) => m.status === 'draft').length + data.documents.filter((d) => d.status === 'failed').length,
    finances: data.finance?.recording ? data.finance.summary.unpaid.length : 0,
  };
}

export function ConsoleLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-40 w-full rounded-3xl" />
      <div className="grid grid-cols-3 gap-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export function ConsoleDown({ message, onRetry }: { message?: string | undefined; onRetry: () => void }) {
  return (
    <Panel>
      <Empty icon={<IconServerOff size={22} />} title="The AI server did not answer" action={<Btn tone="primary" onClick={onRetry}>Try again</Btn>}>
        {message || 'Check that the computer it runs on is switched on and online.'}
      </Empty>
    </Panel>
  );
}

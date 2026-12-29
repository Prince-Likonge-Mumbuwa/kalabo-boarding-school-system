// @/components/stores/StoresWorkspace.tsx
//
// School stores. One workspace, three ways to use it:
//   admin     (Head / Deputy)  sees everything and approves requests
//   officer   (teacher given the role by the admin)  keeps stock and issues
//   requester (any other teacher)  can only ask for stock and follow requests
// Used by /dashboard/admin/stores and /dashboard/teacher/stores.

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Package, ScrollText } from '@/components/icons';
import { listItems } from '@/services/storesService';
import { LedgerTab } from './LedgerTab';
import { RequestsTab, type StoresRole } from './RequestsTab';
import { StockTab } from './StockTab';

type TabId = 'stock' | 'requests' | 'ledger';

export function StoresWorkspace({ user, role }: { user: { uid: string; name: string }; role: StoresRole }) {
  const staff = role !== 'requester';
  const [tab, setTab] = useState<TabId>(staff ? 'stock' : 'requests');
  const items = useQuery({ queryKey: ['stores', 'items'], queryFn: listItems });
  const actor = { uid: user.uid, name: user.name };

  const tabs: { id: TabId; label: string; icon: typeof Package }[] = [
    ...(staff ? [{ id: 'stock' as const, label: 'Stock', icon: Package }] : []),
    { id: 'requests', label: role === 'requester' ? 'My requests' : 'Requests', icon: ClipboardList },
    ...(staff ? [{ id: 'ledger' as const, label: 'Ledger', icon: ScrollText }] : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-gray-900 sm:text-[28px]">{role === 'requester' ? 'Stores requests' : 'Stores'}</h1>
        <p className="text-sm text-slate-600 mt-1">
          {role === 'admin' ? 'Approve requests and watch stock, value and the ledger.'
            : role === 'officer' ? 'You keep the stores: record goods received and issue what the Head or Deputy approves.'
              : 'Ask for stock from the school stores.'}
        </p>
      </div>

      <div role="tablist" className="flex gap-1 border-b border-slate-200">
        {tabs.map(t => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium flex items-center gap-1.5 border-b-2 -mb-px ${tab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-gray-900'}`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {items.isError && <p role="alert" className="text-sm text-red-700">Could not load the stores. Check your connection and refresh.</p>}

      {tab === 'stock' && staff && <StockTab items={items.data ?? []} loading={items.isLoading} actor={actor} />}
      {tab === 'requests' && <RequestsTab role={role} items={items.data ?? []} actor={actor} />}
      {tab === 'ledger' && staff && <LedgerTab items={items.data ?? []} />}
    </div>
  );
}

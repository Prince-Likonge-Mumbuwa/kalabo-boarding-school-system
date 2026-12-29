// @/components/stores/storesUi.tsx — small shared pieces of the stores screens.
import type { ReactNode } from 'react';
import { AlertCircle } from '@/components/icons';
import { STATE_LABEL, type StockState } from '@/services/storesPlan';

export const inputCls = 'w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100';
export const btnPrimary = 'px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-1.5';
export const btnGhost = 'px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
    </label>
  );
}

export function ErrorLine({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}

const STATE_CLS: Record<StockState, string> = {
  out: 'bg-red-100 text-red-800',
  low: 'bg-amber-100 text-amber-800',
  ok: 'bg-emerald-100 text-emerald-800',
};

export function StateBadge({ state }: { state: StockState }) {
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${STATE_CLS[state]}`}>{STATE_LABEL[state]}</span>;
}

export const fmtK = (n: number) => `K${n.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const fmtDate = (d?: Date | null) => (d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

// @/components/fleet/fleetUi.tsx — small shared pieces of the log-book screens.
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { voidLine, type Actor, type FleetLine } from '@/services/fleetService';
import { btnGhost, ErrorLine, inputCls } from '@/components/stores/storesUi';

export { btnGhost, btnPrimary, ErrorLine, Field, fmtDate, fmtK, inputCls } from '@/components/stores/storesUi';

export type FleetRole = 'admin' | 'officer';

export const fmtDay = (iso: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

/** Head / Deputy crosses out a wrong line, with a reason. */
export function VoidControl({ line, id, assetId, actor }: { line: FleetLine; id: string; assetId: string; actor: Actor }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const m = useMutation({
    mutationFn: () => voidLine(line, id, reason, actor),
    onSuccess: () => { setOpen(false); setReason(''); qc.invalidateQueries({ queryKey: ['fleet', assetId] }); },
  });
  if (!open) return <button className={btnGhost} onClick={() => setOpen(true)}>Void</button>;
  return (
    <div className="space-y-1 min-w-[200px]">
      <input aria-label="Reason for voiding" className={inputCls} placeholder="Why is this wrong?" value={reason} onChange={e => setReason(e.target.value)} />
      <div className="flex gap-1">
        <button className={btnGhost} disabled={m.isPending} onClick={() => m.mutate()}>Confirm void</button>
        <button className={btnGhost} onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <ErrorLine message={m.error ? (m.error as Error).message : ''} />
    </div>
  );
}

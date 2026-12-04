// @/services/storesExport.ts — a ledger sheet as a CSV download or a printout.
import type { StoreItem } from '@/types/stores';
import { ledgerCsv, ledgerDate, type LedgerRow } from './storesPlan';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const fileSafe = (s: string) => s.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');

export function downloadLedgerCsv(item: Pick<StoreItem, 'name' | 'unit' | 'department'>, rows: LedgerRow[]) {
  // BOM so Excel reads it as UTF-8.
  const blob = new Blob(['﻿' + ledgerCsv(item, rows)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `stores-ledger-${fileSafe(item.department)}-${fileSafe(item.name)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const n = (v: number | null) => (v === null ? '' : String(v));

/** The sheet as HTML, in the order of the paper ledger. */
export function ledgerHtml(item: Pick<StoreItem, 'name' | 'unit' | 'department' | 'code' | 'location' | 'minLevel' | 'reorderLevel' | 'maxLevel'>, rows: LedgerRow[]) {
  const body = rows
    .map(
      r => `<tr><td>${esc(ledgerDate(r.date))}</td><td>${esc(r.grv)}</td><td>${esc(r.lpo)}</td><td class="n">${n(r.receipt)}</td><td class="n">${n(r.issue)}</td><td class="n">${r.balance}</td><td class="n">${r.price || ''}</td><td class="n">${n(r.value)}</td><td>${esc(r.note)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Stores ledger — ${esc(item.name)}</title>
<style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px}h1,h2{text-align:center;margin:2px 0}
table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #444;padding:4px 6px}th{background:#eee;font-size:11px}
.n{text-align:right}.meta{display:flex;gap:24px;margin-top:10px}</style></head><body>
<h1>REPUBLIC OF ZAMBIA</h1><h2>STORES LEDGER SHEET</h2>
<div class="meta"><span><b>Item:</b> ${esc(item.name)}</span><span><b>Unit:</b> ${esc(item.unit)}</span><span><b>Department:</b> ${esc(item.department)}</span>
<span><b>Code:</b> ${esc(item.code || '')}</span><span><b>Location:</b> ${esc(item.location || '')}</span></div>
<div class="meta"><span><b>Max:</b> ${item.maxLevel || ''}</span><span><b>Reorder:</b> ${item.reorderLevel || ''}</span><span><b>Min:</b> ${item.minLevel || ''}</span></div>
<table><thead><tr><th>DATE</th><th>GRV OR STORES REQUISITION</th><th>LPO NUMBER</th><th>RECEIPT</th><th>ISSUE</th><th>BALANCE</th><th>LATEST (K) ORDER PRICE</th><th>TOTAL VALUE (K)</th><th>DETAILS</th></tr></thead><tbody>${body}</tbody></table>
</body></html>`;
}

export function printLedger(item: Parameters<typeof ledgerHtml>[0], rows: LedgerRow[]): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(ledgerHtml(item, rows));
  w.document.close();
  w.focus();
  w.print();
  return true;
}

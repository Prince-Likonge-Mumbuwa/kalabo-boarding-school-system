// @/services/fleetExport.ts — the log book as a printout in the layout of the
// paper Ministry of Education log book, or as a CSV for Excel.
import { SCHOOL_NAME_CAPS } from '@/lib/school';
import type { FleetAsset } from '@/types/fleet';
import type { SheetRow } from './fleetPlan';
import { esc } from './storesExport';

const n = (v: number | null) => (v === null ? '' : String(v));
const fmt = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');

export function logBookHtml(asset: Pick<FleetAsset, 'name' | 'regNo' | 'kind' | 'meter'>, rows: SheetRow[]) {
  const genset = asset.kind === 'genset';
  const body = rows
    .map(r => `<tr${r.voided ? ' class="void"' : ''}><td>${esc(fmt(r.date))}</td><td>${esc(r.purpose)}</td><td>${esc(r.from)}</td><td>${esc(r.to)}</td><td>${esc(r.driver)}</td><td>${esc(r.authorisedBy)}</td><td class="n">${n(r.start)}</td><td class="n">${n(r.finish)}</td><td class="n">${n(r.km)}</td><td>${esc(r.fuel)}</td><td>${esc(r.service)}</td></tr>`)
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Log book — ${esc(asset.name)}</title>
<style>@page{size:A4 landscape;margin:12mm}body{font-family:"Times New Roman",serif;font-size:11px;margin:0}h1,h2,h3{text-align:center;margin:2px 0}
.meta{margin:10px 0}.meta div{margin:4px 0}table{border-collapse:collapse;width:100%}th,td{border:1px solid #222;padding:4px 5px;vertical-align:top}th{background:#eee;font-size:10px}
.n{text-align:right}.void td{text-decoration:line-through;color:#888}</style></head><body>
<h1>MINISTRY OF EDUCATION</h1><h2>{SCHOOL_NAME_CAPS}</h2>
<div class="meta"><div><b>NAME AND TYPE OF ${genset ? 'GENERATOR' : 'VEHICLE'}:</b> ${esc(asset.name)}</div>${genset ? '' : `<div><b>NO. OF VEHICLE GRZ:</b> ${esc(asset.regNo || '')}</div>`}</div>
<h3><u>LOG BOOK</u></h3>
<table><thead><tr><th colspan="6">${genset ? 'RUN' : 'JOURNEY'}</th><th colspan="3">${genset ? 'HOUR METER' : 'SPEEDO'}</th><th rowspan="2">Fuel Received<br>(Tank Full/Used)</th><th rowspan="2">Service Record<br>(Oil Used / Filter / Greaser / Date)</th></tr>
<tr><th>Date</th><th>Purpose</th><th>From</th><th>To</th><th>${genset ? "Operator's Name" : "Driver's Name"}</th><th>Authorizing<br>Officer</th><th>Start</th><th>Finish</th><th>${asset.meter === 'hours' ? 'Hours' : 'K/M'}</th></tr></thead>
<tbody>${body}</tbody></table></body></html>`;
}

export function printLogBook(asset: Parameters<typeof logBookHtml>[0], rows: SheetRow[]): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(logBookHtml(asset, rows));
  w.document.close();
  w.focus();
  w.print();
  return true;
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function logBookCsv(rows: SheetRow[]): string {
  const head = ['Date', 'Purpose', 'From', 'To', 'Driver', 'Authorising officer', 'Start', 'Finish', 'K/M or hours', 'Fuel received', 'Service record'];
  return [head, ...rows.map(r => [r.date, r.purpose, r.from, r.to, r.driver, r.authorisedBy, n(r.start), n(r.finish), n(r.km), r.fuel, r.service])]
    .map(l => l.map(csvCell).join(','))
    .join('\r\n');
}

export function downloadLogBookCsv(asset: Pick<FleetAsset, 'name'>, rows: SheetRow[]) {
  const blob = new Blob(['﻿' + logBookCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `log-book-${asset.name.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

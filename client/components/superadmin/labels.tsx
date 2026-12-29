// superadmin/labels.tsx: the two labels every upload needs, its subject and the
// class levels it covers. Used by the upload window and when correcting one.
import { useState } from 'react';
import { Field, Select, TextInput } from '@/components/ai/ui';
import { LEVELS, describeLevels } from '@/types/ai';
import { cn } from '@/lib/utils';
import { T } from './theme';
import { SUBJECT_LIST, subjectOf } from './zambianSubjects';

const OTHER = '__other__';
const AREAS = [...new Set(SUBJECT_LIST.map((s) => s.area))];

/** The subject list, by area, with "Another subject" to type one that is not on it. */
export function SubjectField({ value, onChange, id }: { value: string; onChange: (subject: string) => void; id: string }) {
  // A label such as "Computer Studies" belongs to a row but keeps its own name.
  const names = new Set(SUBJECT_LIST.map((s) => s.name));
  const alias = value && !names.has(value) && subjectOf(value) ? value : '';
  const [typing, setTyping] = useState(!!value && !names.has(value) && !alias);
  return (
    <Field label="Subject" htmlFor={id}>
      <Select id={id} value={typing ? OTHER : value} onChange={(e) => { const other = e.target.value === OTHER; setTyping(other); onChange(other ? '' : e.target.value); }}>
        <option value="" disabled>Choose a subject</option>
        {alias && <option value={alias}>{alias}</option>}
        {AREAS.map((a) => <optgroup key={a} label={a}>{SUBJECT_LIST.filter((s) => s.area === a).map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}</optgroup>)}
        <option value={OTHER}>Another subject…</option>
      </Select>
      {typing && <TextInput aria-label="Subject name" maxLength={80} className="mt-2" placeholder="Subject name" value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

const FORMS = LEVELS.filter((l) => l.startsWith('Form'));
const GRADES = LEVELS.filter((l) => l.startsWith('Grade'));

export function LevelPicker({ value, onChange }: { value: string[]; onChange: (levels: string[]) => void }) {
  const put = (levels: readonly string[]) => onChange(LEVELS.filter((l) => levels.includes(l)));
  const chip = (l: string) => {
    const on = value.includes(l);
    return (
      <button key={l} type="button" aria-pressed={on} onClick={() => put(on ? value.filter((x) => x !== l) : [...value, l])}
        className={cn('h-9 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition', on ? T.primary : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400')}>{l}</button>
    );
  };
  const quick = (label: string, set: readonly string[]) => <button type="button" onClick={() => put(set)} className={cn('text-[13px] font-semibold', T.link)}>{label}</button>;
  return (
    <div role="group" aria-label="Class levels" className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-sm font-medium text-gray-800">Class levels</span>
        {quick('Forms 1–4', FORMS)}{quick('Grades 10–12', GRADES.slice(2))}
        <span className="ml-auto text-[13px] text-slate-500">{value.length ? describeLevels(value) : 'None chosen'}</span>
      </div>
      <div className="flex flex-wrap gap-2">{FORMS.map(chip)}</div>
      <div className="flex flex-wrap gap-2">{GRADES.map(chip)}</div>
    </div>
  );
}

// superadmin/UploadDialog.tsx: adding PDFs to the curriculum. Opened from a gap
// in the subject list it already knows the subject and the kind; otherwise they
// are filled in from the first file's name (libraryNames.ts) for you to check.
// The AI server starts reading each file straight away.
import { useRef, useState, type FormEvent } from 'react';
import { IconAlertTriangle, IconCloudUpload, IconFileText, IconX } from '@tabler/icons-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { superAdminApi } from '@/services/aiApi';
import { describeLevels, type DocType } from '@/types/ai';
import { cn } from '@/lib/utils';
import { KIND } from './DocumentRow';
import { say } from './feedback';
import { Btn, ErrorNote, plural } from './kit';
import { LevelPicker, SubjectField } from './labels';
import { guessLevels, guessSubject, guessType, TYPE_ORDER } from './libraryNames';
import { T } from './theme';
import { useOverviewAction } from './useOverviewAction';
import { SUBJECT_LIST, subjectOf } from './zambianSubjects';

/** What is already known when the window opens. */
export interface UploadStart { subject?: string; docType?: DocType }

const FORMS_1_TO_4 = ['Form 1', 'Form 2', 'Form 3', 'Form 4'];
const NAMES = SUBJECT_LIST.flatMap((s) => [s.name, ...(s.also ?? [])]);
/** The subject a file name mentions, by its name on the list. */
const subjectIn = (file: string) => { const s = guessSubject(file, NAMES); return s ? subjectOf(s)?.name ?? s : ''; };
const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function UploadDialog({ start, onClose }: { start: UploadStart; onClose: () => void }) {
  const { run, busy, error } = useOverviewAction();
  const input = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<DocType | ''>(start.docType ?? '');
  const [subject, setSubject] = useState(start.subject ?? '');
  const [subjectKey, setSubjectKey] = useState(0);
  const [levels, setLevels] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<{ name: string; reason: string }[]>([]);

  const add = (list: FileList | File[]) => {
    const all = Array.from(list);
    const pdfs = all.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    setRefused(all.filter((f) => !pdfs.includes(f)).map((f) => ({ name: f.name, reason: 'only PDF files can be read' })));
    if (!pdfs.length) return;
    setFiles((now) => [...now, ...pdfs.filter((p) => !now.some((f) => f.name === p.name && f.size === p.size))]);
    // Fill in only what has not been chosen.
    const name = pdfs[0]!.name;
    const type = docType || guessType(name) || '';
    if (!docType && type) setDocType(type);
    if (!subject) { const s = subjectIn(name); if (s) { setSubject(s); setSubjectKey((k) => k + 1); } }
    if (!levels.length) { const l = guessLevels(name, type || null); setLevels(l.length ? l : type === 'syllabus' ? FORMS_1_TO_4 : []); }
  };
  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!docType) return;
    const result = await run(() => superAdminApi.uploadCurriculum(files, { subject: subject.trim(), levels, docType }));
    if (!result) return;
    if (!result.rejected.length) { say(`${plural(files.length, 'file')} uploaded. The AI is reading ${files.length === 1 ? 'it' : 'them'} now.`); return onClose(); }
    setRefused(result.rejected);
    setFiles(files.filter((f) => result.rejected.some((r) => r.name === f.name)));
  };
  const strangers = subject ? files.filter((f) => { const s = subjectIn(f.name); return s && s !== (subjectOf(subject)?.name ?? subject); }) : [];
  const ready = files.length > 0 && !!docType && !!subject.trim() && levels.length > 0;
  const missing = [!files.length && 'a file', !docType && 'the kind', !subject.trim() && 'the subject', !levels.length && 'the class levels'].filter(Boolean).join(', ');

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] max-w-[calc(100vw-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-2xl">
        <div className="shrink-0 border-b border-slate-100 px-5 py-4 pr-12 sm:px-6">
          <DialogTitle className="text-lg font-bold text-slate-900">{start.docType && start.subject ? `Add to ${start.subject}` : 'Upload documents'}</DialogTitle>
          <DialogDescription className="mt-1 text-[13px] text-slate-500">Files uploaded together get the same kind, subject and levels.</DialogDescription>
        </div>
        <form onSubmit={upload} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            <div>
              <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
                <button type="button" onClick={() => input.current?.click()}
                  className={cn('flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition', over ? T.chosen : 'border-slate-300 bg-slate-50/60 hover:border-slate-400')}>
                  <IconCloudUpload size={30} stroke={1.6} className={T.ink} />
                  <span className="mt-2 text-sm font-semibold text-slate-900">Choose PDF files, or drop them here</span>
                  <span className="mt-1 text-[13px] text-slate-500">Typed PDFs, up to 25 MB each. Scanned pages cannot be read yet.</span>
                </button>
                <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" tabIndex={-1} aria-label="PDF files" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
              </div>
              {files.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {files.map((f) => (
                    <li key={`${f.name}${f.size}`} className="flex items-center gap-3 rounded-xl border border-slate-200 py-1.5 pl-3.5 pr-1.5 text-sm">
                      <IconFileText size={17} className="shrink-0 text-slate-400" /><span className="min-w-0 flex-1 truncate font-medium text-slate-800" title={f.name}>{f.name}</span><span className="shrink-0 text-xs text-slate-500">{size(f.size)}</span>
                      <button type="button" aria-label={`Leave out ${f.name}`} onClick={() => setFiles(files.filter((x) => x !== f))} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><IconX size={16} /></button>
                    </li>
                  ))}
                </ul>
              )}
              {strangers.length > 0 && <p role="alert" className="flex gap-2.5 mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900"><IconAlertTriangle size={17} className="mt-0.5 shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere]">{strangers.length === 1 ? `“${strangers[0]!.name}” looks like` : `${strangers.length} files look like`} another subject. Upload each subject on its own.</span></p>}
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-gray-800">Kind</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TYPE_ORDER.map((t) => {
                  const k = KIND[t];
                  const on = docType === t;
                  return (
                    <button key={t} type="button" aria-pressed={on} onClick={() => setDocType(t)} className={cn('flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold leading-tight transition', on ? cn(T.chosen, T.ink) : 'border-slate-200 text-slate-600 hover:border-slate-300')}>
                      <k.icon size={18} className="shrink-0" /> {k.one}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <SubjectField key={subjectKey} id="upload-subject" value={subject} onChange={setSubject} />
            <LevelPicker value={levels} onChange={setLevels} />
            <ErrorNote>{error}</ErrorNote>
            {refused.length > 0 && <ErrorNote>{refused.map((r) => <span key={r.name} className="block [overflow-wrap:anywhere]">{r.name}: {r.reason}</span>)}</ErrorNote>}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
            <p className="min-w-0 flex-1 basis-48 text-[13px] leading-snug text-slate-500">{ready ? <>{plural(files.length, 'file')} for <strong className="font-semibold text-slate-800">{subject}</strong>, {describeLevels(levels)}</> : `Still needed: ${missing}.`}</p>
            <Btn tone="ghost" disabled={busy} onClick={onClose}>Cancel</Btn>
            <Btn type="submit" tone="primary" busy={busy} disabled={!ready}>Upload</Btn>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

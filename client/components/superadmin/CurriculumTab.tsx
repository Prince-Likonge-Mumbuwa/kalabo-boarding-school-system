// @/components/superadmin/CurriculumTab.tsx — the curriculum library: the
// syllabi, teaching modules, past papers and other PDFs the AI draws on.
//
// Layout (top to bottom):
//   1. Header: what is in the library, "Add documents" and "Re-index all".
//   2. Upload panel (opened by "Add documents"): choose the KIND of document
//      first (syllabus, teaching module, past paper …), then the files, then
//      the subject and class levels. Type, subject and levels are filled in
//      from the first file name (libraryNames.ts) for the superAdmin to check.
//   3. Tabs by kind: All · Syllabi · Teaching modules · Past papers · … with counts.
//   4. Search and filters (subject, class level, "Needs attention").
//   5. The documents, grouped by subject. In "All", each subject shows what it
//      has (syllabus and its map, modules, past papers) and warns when the
//      syllabus is missing. Past papers are titled and sorted by year and
//      paper ("Paper 1 · 2025 GCE").
//
// Rows are a flexible grid, not a fixed table, so long file names wrap or
// cut off inside their own column and the status and buttons always show.
//
// Subjects are the school's standard names (SCHOOL_SUBJECTS, the same list
// Results Entry uses). Each upload is indexed straight away on the AI server
// (text read, cut into passages, embedded, saved in ChromaDB); the status
// follows it. Scanned PDFs cannot be indexed yet.
import { useMemo, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle, Book, BookOpen, CheckCircle2, ChevronDown, ClipboardList, FileText, FileUp, GraduationCap, LayoutTemplate,
  Library, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, UploadCloud, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, ChipGroup, EmptyState, Field, Pill, Select, TextInput } from '@/components/ai/ui';
import { superAdminApi } from '@/services/aiApi';
import { SCHOOL_SUBJECTS, normalizeSubjectName } from '@/services/resultsService';
import { DOC_TYPES, DOC_TYPE_LABELS, LEVELS, describeLevels, type CurriculumDocument, type CurriculumMapSummary, type DocType } from '@/types/ai';
import { cn } from '@/lib/utils';
import { useOverviewAction } from './useOverviewAction';
import { TYPE_ORDER, displayTitle, guessLevels, guessSubject, guessType, paperInfo, paperSortKey } from './libraryNames';

const STATUS: Record<CurriculumDocument['status'], { label: string; tone: 'gray' | 'blue' | 'green' | 'red' }> = {
  stored: { label: 'Not indexed', tone: 'gray' },
  indexing: { label: 'Indexing', tone: 'blue' },
  indexed: { label: 'Ready', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
};

/** How each kind of document looks and what it is for (tabs, upload cards, rows). */
const KIND: Record<DocType, { tab: string; icon: typeof FileText; colour: string; hint: string }> = {
  syllabus: { tab: 'Syllabi', icon: BookOpen, colour: 'text-blue-600 bg-blue-50 ring-blue-100', hint: 'The CDC syllabus. Its topics fill the teachers’ drop-downs once the map is approved.' },
  teachers_guide: { tab: 'Teaching modules', icon: GraduationCap, colour: 'text-violet-600 bg-violet-50 ring-violet-100', hint: 'CDC teaching modules and teacher’s guides: activities for lesson plans and schemes.' },
  past_paper: { tab: 'Past papers', icon: ClipboardList, colour: 'text-amber-600 bg-amber-50 ring-amber-100', hint: 'ECZ papers and marking schemes: how questions are asked and marked.' },
  textbook: { tab: 'Textbooks', icon: Book, colour: 'text-emerald-600 bg-emerald-50 ring-emerald-100', hint: 'Textbooks and notes: content for learner notes and explanations.' },
  template: { tab: 'Templates', icon: LayoutTemplate, colour: 'text-sky-600 bg-sky-50 ring-sky-100', hint: 'An official format the school must follow (a lesson plan or scheme layout).' },
  other: { tab: 'Other', icon: FileText, colour: 'text-gray-600 bg-gray-100 ring-gray-200', hint: 'Anything else the AI may read.' },
};
/** Short names for pills: "2 past papers", "Teaching module". */
const SHORT: Record<DocType, { one: string; many: string }> = {
  syllabus: { one: 'Syllabus', many: 'syllabi' },
  teachers_guide: { one: 'Teaching module', many: 'teaching modules' },
  past_paper: { one: 'Past paper', many: 'past papers' },
  textbook: { one: 'Textbook', many: 'textbooks' },
  template: { one: 'Template', many: 'templates' },
  other: { one: 'Other', many: 'others' },
};
/** Kinds that always get a tab, even when empty, so the superAdmin can see what is missing. */
const MAIN_KINDS: DocType[] = ['syllabus', 'teachers_guide', 'past_paper'];

type Tab = 'all' | DocType;

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const OTHER = '__other__';
const FORMS = LEVELS.filter((l) => l.startsWith('Form'));
const GRADES = LEVELS.filter((l) => l.startsWith('Grade'));
const ordered = (levels: string[]) => LEVELS.filter((l) => levels.includes(l));
const needsAttention = (d: CurriculumDocument) => d.status === 'failed' || d.status === 'stored';

/** The subject drop-down: the school's subjects, plus "Other" for anything not on the list. */
export function SubjectField({ value, onChange, id }: { value: string; onChange: (subject: string) => void; id: string }) {
  const known = SCHOOL_SUBJECTS.includes(value);
  const [other, setOther] = useState(!known && value !== '');
  return (
    <Field label="Subject" htmlFor={id}>
      <Select id={id} required value={other ? OTHER : value}
        onChange={(e) => { if (e.target.value === OTHER) { setOther(true); onChange(''); } else { setOther(false); onChange(e.target.value); } }}>
        <option value="" disabled>Choose a subject</option>
        {SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
        <option value={OTHER}>Other (type it)…</option>
      </Select>
      {other && <TextInput aria-label="Other subject" required maxLength={80} className="mt-2" placeholder="Subject name" value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

/** Class level chips: Forms and Grades, with quick "all" buttons. */
export function LevelPicker({ value, onChange }: { value: string[]; onChange: (levels: string[]) => void }) {
  const toggle = (l: string) => onChange(ordered(value.includes(l) ? value.filter((x) => x !== l) : [...value, l]));
  const quick = (set: readonly string[], label: string) => (
    <button type="button" onClick={() => onChange(ordered([...set]))} className="text-xs font-semibold text-blue-700 hover:text-blue-800">{label}</button>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-800">Class levels</span>
        <span className="flex gap-3">{quick(FORMS, 'Form 1–4')}{quick(GRADES.slice(2), 'Grade 10–12')}{value.length > 0 && <button type="button" onClick={() => onChange([])} className="text-xs font-medium text-gray-500 hover:text-gray-700">Clear</button>}</span>
      </div>
      <ChipGroup label="Forms" value={value} onToggle={toggle} options={FORMS.map((l) => ({ value: l, label: l }))} />
      <ChipGroup label="Grades" value={value} onToggle={toggle} options={GRADES.map((l) => ({ value: l, label: l }))} />
      <p className="text-xs text-gray-500">{value.length ? <>Covers <strong className="font-semibold text-gray-700">{describeLevels(value)}</strong></> : 'Tap one level for a single-form document, or several for a range.'}</p>
    </div>
  );
}

/** The coloured square icon of a kind of document. */
function KindIcon({ type, size = 'md' }: { type: DocType; size?: 'sm' | 'md' }) {
  const { icon: Icon, colour } = KIND[type];
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', colour, size === 'sm' ? 'h-8 w-8' : 'h-10 w-10')}>
      <Icon size={size === 'sm' ? 16 : 18} />
    </span>
  );
}

// ── Upload ────────────────────────────────────────────────────────────────

function UploadPanel({ initialType, onClose, run, busy, error }: {
  initialType: DocType; onClose: () => void;
  run: ReturnType<typeof useOverviewAction>['run']; busy: boolean; error: string | null;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<DocType>(initialType);
  const [subject, setSubject] = useState('');
  const [levels, setLevels] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<{ name: string; reason: string }[]>([]);
  const [uploaded, setUploaded] = useState(0);
  // What was filled in from the file name (so the form can say so); cleared when the superAdmin changes it.
  const [guessed, setGuessed] = useState<{ type?: boolean; subject?: boolean; levels?: boolean }>({});
  const typeChosen = useRef(false); // the superAdmin picked the kind: never overwrite it

  const addFiles = (list: FileList | File[]) => {
    const pdfs = Array.from(list).filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (!pdfs.length) return;
    setUploaded(0);
    setFiles((current) => [...current, ...pdfs.filter((p) => !current.some((c) => c.name === p.name && c.size === p.size))]);
    // Fill in what the first file's name tells us, without overwriting a choice.
    const first = pdfs[0].name;
    const type = (!typeChosen.current && guessType(first)) || docType;
    const next: typeof guessed = { ...guessed };
    if (type !== docType) { setDocType(type); next.type = true; }
    if (!subject) { const s = guessSubject(first, SCHOOL_SUBJECTS); if (s) { setSubject(s); next.subject = true; } }
    if (!levels.length) { const l = guessLevels(first, type); if (l.length) { setLevels(l); next.levels = true; } }
    setGuessed(next);
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); };

  const upload = async (event: FormEvent) => {
    event.preventDefault();
    setRejected([]);
    // An "Other" subject is put in the school's standard spelling, like Results Entry does.
    const result = await run(() => superAdminApi.uploadCurriculum(files, { subject: normalizeSubjectName(subject), levels, docType }));
    if (!result) return;
    setRejected(result.rejected);
    setUploaded(files.length - result.rejected.length);
    setFiles([]);
    setGuessed({});
    if (fileInput.current) fileInput.current.value = '';
  };

  // Files whose own name points to another subject than the one chosen: all files in one upload share the labels.
  const mismatched = subject
    ? files.filter((f) => { const s = guessSubject(f.name, SCHOOL_SUBJECTS); return s && s !== normalizeSubjectName(subject); })
    : [];
  const canUpload = files.length > 0 && subject.trim() !== '' && levels.length > 0;
  const fromName = <span className="ml-1.5 text-[11px] font-medium text-blue-700">from file name</span>;

  return (
    <form onSubmit={upload}>
      <Card className="space-y-6 ring-2 ring-blue-100">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add documents</h2>
            <p className="text-sm text-gray-500">All files in one upload get the same kind, subject and levels.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={18} /></button>
        </div>

        {/* 1. Kind */}
        <fieldset className="space-y-2.5">
          <legend className="mb-2.5 text-sm font-medium text-gray-800">1. What are you adding?{guessed.type && fromName}</legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TYPE_ORDER.map((t) => (
              <label key={t} className={cn('flex cursor-pointer gap-3 rounded-xl border p-3 transition',
                docType === t ? 'border-blue-500 bg-blue-50/60 ring-1 ring-blue-500' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50')}>
                <input type="radio" name="sa-kind" value={t} checked={docType === t} className="sr-only"
                  onChange={() => { typeChosen.current = true; setDocType(t); setGuessed((g) => ({ ...g, type: false })); }} />
                <KindIcon type={t} size="sm" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900">{DOC_TYPE_LABELS[t]}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-gray-500">{KIND[t].hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {/* 2. Files */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-800">2. Files</p>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}
            className={cn('relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition',
              dragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50/60 hover:border-gray-400')}>
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-gray-200"><UploadCloud size={22} /></span>
            <p className="mt-3 text-sm font-medium text-gray-900">Drop PDF files here, or <label htmlFor="sa-files" className="cursor-pointer text-blue-700 underline-offset-2 hover:underline">browse</label></p>
            <p className="mt-1 text-xs text-gray-500">Typed PDFs only (scanned pages can’t be read yet) · up to 25 MB each</p>
            <input id="sa-files" ref={fileInput} type="file" accept="application/pdf,.pdf" multiple aria-label="PDF files" className="sr-only"
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
          </div>
          {files.length > 0 && (
            <ul className="space-y-2">
              {files.map((f) => (
                <li key={`${f.name}-${f.size}`} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm">
                  <FileText size={16} className="shrink-0 text-red-500" />
                  <span className="min-w-0 flex-1 truncate font-medium text-gray-900" title={f.name}>{f.name}</span>
                  <span className="shrink-0 text-xs text-gray-500">{formatSize(f.size)}</span>
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((y) => y !== f))} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 3. Subject and levels */}
        <div className="space-y-5">
          <p className="text-sm font-medium text-gray-800">3. Subject and class levels{(guessed.subject || guessed.levels) && fromName}</p>
          <div className="grid gap-5 md:grid-cols-2">
            <SubjectField id="sa-subject" value={subject} onChange={(s) => { setSubject(s); setGuessed((g) => ({ ...g, subject: false })); }} />
          </div>
          <LevelPicker value={levels} onChange={(l) => { setLevels(l); setGuessed((g) => ({ ...g, levels: false })); }} />
        </div>

        {mismatched.length > 0 && (
          <p role="alert" className="flex gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>{mismatched.length === 1 ? `"${mismatched[0].name}" looks like` : `${mismatched.length} files look like`} another subject. Upload different subjects separately.</span>
          </p>
        )}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">{error}</p>}
        {rejected.length > 0 && (
          <ul role="alert" className="list-disc space-y-1 rounded-xl bg-red-50 py-3 pl-9 pr-4 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {rejected.map((r) => <li key={r.name}>{r.name}: {r.reason}</li>)}
          </ul>
        )}
        {uploaded > 0 && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
            <CheckCircle2 size={16} /> {uploaded} document{uploaded === 1 ? '' : 's'} added and being indexed. Add more, or close this panel.
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-600">
            {canUpload
              ? <>Adding {files.length === 1 ? 'one' : files.length} <strong className="font-semibold text-gray-900">{DOC_TYPE_LABELS[docType].toLowerCase()}</strong>{files.length === 1 ? '' : 's'} for <strong className="font-semibold text-gray-900">{subject}</strong>, {describeLevels(levels)}.</>
              : 'Choose files, a subject and at least one class level.'}
          </p>
          <Button type="submit" disabled={busy || !canUpload} className="h-11 rounded-xl bg-blue-600 px-5 font-semibold hover:bg-blue-700">
            {busy ? <Loader2 size={18} className="mr-2 animate-spin" /> : <FileUp size={18} className="mr-2" />} Upload{files.length > 1 ? ` ${files.length} files` : ''}
          </Button>
        </div>
      </Card>
    </form>
  );
}

// ── Rows ──────────────────────────────────────────────────────────────────

/** Editing a document's subject, levels and type (saving indexes it again). */
function EditPanel({ d, onClose, run, busy }: { d: CurriculumDocument; onClose: () => void; run: ReturnType<typeof useOverviewAction>['run']; busy: boolean }) {
  const [subject, setSubject] = useState(d.subject);
  const [levels, setLevels] = useState<string[]>(d.levels);
  const [docType, setDocType] = useState<DocType>(d.docType);
  const save = async () => {
    const done = await run(() => superAdminApi.relabelCurriculum(d.id, { subject: normalizeSubjectName(subject), levels, docType }));
    if (done) onClose();
  };
  return (
    <div className="mt-3 space-y-5 rounded-2xl bg-blue-50/50 p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
      <p className="break-all text-xs text-gray-500">{d.name}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <SubjectField id={`edit-subject-${d.id}`} value={subject} onChange={setSubject} />
        <Field label="Type" htmlFor={`edit-type-${d.id}`}>
          <Select id={`edit-type-${d.id}`} value={docType} onChange={(e) => setDocType(e.target.value as DocType)}>
            {DOC_TYPES.map((t) => <option key={t} value={t}>{DOC_TYPE_LABELS[t]}</option>)}
          </Select>
        </Field>
      </div>
      <LevelPicker value={levels} onChange={setLevels} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-xs text-gray-500">Saving indexes the document again.</span>
        <Button variant="ghost" onClick={onClose} className="h-9 rounded-xl">Cancel</Button>
        <Button disabled={busy || !subject.trim() || levels.length === 0} onClick={save} className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700">Save changes</Button>
      </div>
    </div>
  );
}

function RowActions({ d, busy, run, onEdit }: { d: CurriculumDocument; busy: boolean; run: ReturnType<typeof useOverviewAction>['run']; onEdit: () => void }) {
  const remove = () => {
    if (!window.confirm(`Remove "${d.name}" from the curriculum library?`)) return;
    void run(() => superAdminApi.deleteCurriculum(d.id));
  };
  const icon = 'flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 disabled:opacity-40';
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {needsAttention(d) && (
        <button type="button" aria-label={`Index ${d.name} again`} title="Index again" disabled={busy} onClick={() => void run(() => superAdminApi.reindexCurriculum(d.id))} className={cn(icon, 'hover:text-blue-700')}><RefreshCw size={16} /></button>
      )}
      <button type="button" aria-label={`Edit ${d.name}`} title="Edit subject, levels or type" disabled={busy || d.status === 'indexing'} onClick={onEdit} className={cn(icon, 'hover:text-blue-700')}><Pencil size={16} /></button>
      <button type="button" aria-label={`Remove ${d.name}`} title="Remove" disabled={busy} onClick={remove} className={cn(icon, 'hover:text-red-600')}><Trash2 size={16} /></button>
    </div>
  );
}

/**
 * A syllabus's topic map: approved, waiting for review, not read yet, or could
 * not be read (with the reason). The pill opens Syllabus & modules; "Read topics"
 * reads the PDF (again) into a draft map.
 */
function MapStatus({ d, map, failure, run, busy }: {
  d: CurriculumDocument; map?: CurriculumMapSummary; failure?: { message: string };
  run: ReturnType<typeof useOverviewAction>['run']; busy: boolean;
}) {
  const go = () => { window.location.hash = 'syllabus'; };
  const read = () => {
    if (map && !window.confirm('Read the topics again? The map goes back to draft and any corrections made to it are replaced.')) return;
    void run(() => superAdminApi.readSyllabusMap(d.id));
  };
  const readButton = (label: string) => (
    <button type="button" disabled={busy || d.status === 'indexing'} onClick={read}
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-50 disabled:opacity-50">
      <RefreshCw size={11} /> {label}
    </button>
  );
  if (!map) {
    return failure
      ? <><Pill tone="red"><AlertTriangle size={12} /> Topics not read</Pill>{readButton('Read topics')}</>
      : <><Pill tone="gray">No topic map</Pill>{readButton('Read topics')}</>;
  }
  const c = map.coverage;
  const toAdd = c ? c.missed + c.gaps : 0;
  return (
    <>
      <button type="button" onClick={go} title="Open in Syllabus & modules" className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
        {map.status === 'approved'
          ? <Pill tone="green"><CheckCircle2 size={12} /> Map approved · {map.topics} topics</Pill>
          : <Pill tone="amber"><AlertTriangle size={12} /> Map to review · {map.topics} topics</Pill>}
      </button>
      {c && (
        <Pill tone={toAdd || c.complete < c.competences ? 'amber' : 'gray'}>
          {c.competences} competences{c.complete < c.competences ? ` · ${c.competences - c.complete} incomplete` : ''}{toAdd ? ` · ${toAdd} to check` : ''}
        </Pill>
      )}
      {map.status !== 'approved' && readButton('Read again')}
    </>
  );
}

function DocRow({ d, showKind, map, failure, editing, onEdit, onClose, run, busy }: {
  d: CurriculumDocument; showKind: boolean; map?: CurriculumMapSummary; failure?: { message: string }; editing: boolean;
  onEdit: () => void; onClose: () => void; run: ReturnType<typeof useOverviewAction>['run']; busy: boolean;
}) {
  const s = STATUS[d.status];
  const title = displayTitle(d.name, d.docType);
  const paper = d.docType === 'past_paper' ? paperInfo(d.name) : null;
  return (
    <li className="px-4 py-3.5 sm:px-6">
      <div className="flex items-start gap-3 sm:items-center">
        <KindIcon type={d.docType} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => void run(() => superAdminApi.openCurriculum(d.id))} title={`Open ${d.name}`}
            className="line-clamp-2 block max-w-full break-words text-left text-sm font-semibold text-gray-900 hover:text-blue-700 sm:truncate">
            {title}
          </button>
          <p className="truncate text-xs text-gray-500" title={d.name}>{d.name}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {showKind && <Pill tone="gray">{SHORT[d.docType].one}</Pill>}
            <Pill tone="indigo">{describeLevels(d.levels)}</Pill>
            {paper?.scheme && <Pill tone="gray">With marking scheme</Pill>}
            {d.docType === 'syllabus' && <MapStatus d={d} map={map} failure={failure} run={run} busy={busy} />}
            <span className="text-xs text-gray-400">{formatSize(d.size)} · {formatDate(d.uploadedAt)}{d.status === 'indexed' && d.pages ? ` · ${d.pages} pages` : ''}</span>
          </div>
          {d.error && <p className="mt-1.5 text-xs text-red-600">{d.error}</p>}
          {d.docType === 'syllabus' && !map && failure && <p className="mt-1.5 text-xs text-red-600">Topics could not be read: {failure.message}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <Pill tone={s.tone}>{d.status === 'indexing' && <Loader2 size={12} className="animate-spin" />}{s.label}</Pill>
          <RowActions d={d} busy={busy} run={run} onEdit={onEdit} />
        </div>
      </div>
      {editing && <EditPanel d={d} onClose={onClose} run={run} busy={busy} />}
    </li>
  );
}

// ── Subject groups ────────────────────────────────────────────────────────

/** What one subject has: shown in its header on the "All" tab. */
function Coverage({ docs, map }: { docs: CurriculumDocument[]; map?: CurriculumMapSummary }) {
  const n = (t: DocType) => docs.filter((d) => d.docType === t).length;
  const syllabi = n('syllabus');
  const chip = (t: DocType, count: number) => count > 0 && <Pill key={t} tone="gray">{count} {count === 1 ? SHORT[t].one.toLowerCase() : SHORT[t].many}</Pill>;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {syllabi === 0
        ? <Pill tone="amber"><AlertTriangle size={12} /> No syllabus</Pill>
        : !map
          ? <Pill tone="gray">Syllabus not mapped yet</Pill>
          : map.status === 'approved'
            ? <Pill tone="green"><CheckCircle2 size={12} /> Syllabus mapped</Pill>
            : <Pill tone="amber">Syllabus map to review</Pill>}
      {chip('teachers_guide', n('teachers_guide'))}
      {chip('past_paper', n('past_paper'))}
      {chip('textbook', n('textbook'))}
      {chip('template', n('template'))}
      {chip('other', n('other'))}
    </span>
  );
}

function SubjectGroup({ subject, docs, allDocs, tab, maps, open, onToggle, children }: {
  subject: string; docs: CurriculumDocument[]; allDocs: CurriculumDocument[]; tab: Tab; maps: CurriculumMapSummary[];
  open: boolean; onToggle: () => void; children: ReactNode;
}) {
  const map = maps.find((m) => m.subject === subject && m.status === 'approved') ?? maps.find((m) => m.subject === subject);
  const id = `subject-${subject.replace(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="border-t border-gray-200 first:border-t-0">
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="flex w-full flex-col gap-2 bg-gray-50/80 px-4 py-3 text-left transition hover:bg-gray-100/70 sm:flex-row sm:items-center sm:px-6">
        <span className="flex min-w-0 items-center gap-2">
          <ChevronDown size={16} className={cn('shrink-0 text-gray-400 transition', !open && '-rotate-90')} />
          <span id={id} className="truncate text-sm font-semibold text-gray-900">{subject}</span>
          <span className="shrink-0 text-xs text-gray-500">{docs.length}</span>
        </span>
        {tab === 'all' && <span className="sm:ml-auto"><Coverage docs={allDocs} map={map} /></span>}
      </button>
      {open && <ul className="divide-y divide-gray-100">{children}</ul>}
    </section>
  );
}

// ── The tab ───────────────────────────────────────────────────────────────

export function CurriculumTab({ documents, maps = [], mapFailures = {} }: {
  documents: CurriculumDocument[]; maps?: CurriculumMapSummary[]; mapFailures?: Record<string, { message: string; at: string }>;
}) {
  const { run, busy, error } = useOverviewAction();
  const [tab, setTab] = useState<Tab>('all');
  const [adding, setAdding] = useState<DocType | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [closed, setClosed] = useState<Set<string>>(new Set());

  const count = (t: Tab) => (t === 'all' ? documents.length : documents.filter((d) => d.docType === t).length);
  const tabs: Tab[] = ['all', ...TYPE_ORDER.filter((t) => MAIN_KINDS.includes(t) || count(t) > 0)];
  const attention = documents.filter(needsAttention).length;
  const subjects = useMemo(() => [...new Set(documents.map((d) => d.subject))].sort((a, b) => a.localeCompare(b)), [documents]);
  const missingSyllabus = subjects.filter((s) => !documents.some((d) => d.subject === s && d.docType === 'syllabus'));
  const unmapped = documents.filter((d) => d.docType === 'syllabus' && d.status !== 'indexing' && !maps.some((m) => m.documentId === d.id)).length;

  const q = search.trim().toLowerCase();
  const shown = documents.filter((d) =>
    (tab === 'all' || d.docType === tab) &&
    (!subjectFilter || d.subject === subjectFilter) &&
    (!levelFilter || d.levels.includes(levelFilter)) &&
    (!attentionOnly || needsAttention(d)) &&
    (!q || d.name.toLowerCase().includes(q) || displayTitle(d.name, d.docType).toLowerCase().includes(q) || d.subject.toLowerCase().includes(q)));

  // Group by subject, A to Z; inside a subject: syllabi, modules, past papers (newest first), the rest.
  const groups = subjects
    .map((subject) => {
      const docs = shown
        .filter((d) => d.subject === subject)
        .sort((a, b) =>
          TYPE_ORDER.indexOf(a.docType) - TYPE_ORDER.indexOf(b.docType) ||
          (a.docType === 'past_paper' && b.docType === 'past_paper' ? paperSortKey(a.name).localeCompare(paperSortKey(b.name)) : a.name.localeCompare(b.name)));
      return { subject, docs };
    })
    .filter((g) => g.docs.length > 0);

  const toggle = (subject: string) => setClosed((c) => { const n = new Set(c); if (n.has(subject)) n.delete(subject); else n.add(subject); return n; });
  const allClosed = groups.length > 0 && groups.every((g) => closed.has(g.subject));
  const reindexAll = () => {
    if (!window.confirm('Index every document again? Do this after changing the embedding model. Each document is sent to NVIDIA again.')) return;
    void run(() => superAdminApi.reindexAll());
  };
  const filtered = Boolean(q || subjectFilter || levelFilter || attentionOnly);
  const clearFilters = () => { setSearch(''); setSubjectFilter(''); setLevelFilter(''); setAttentionOnly(false); };
  const openUpload = () => setAdding(tab === 'all' ? 'syllabus' : tab);

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <Card className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="mr-auto min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900"><Library size={18} className="text-blue-600" /> Curriculum library</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            {documents.length} document{documents.length === 1 ? '' : 's'} · {subjects.length} subject{subjects.length === 1 ? '' : 's'}
            {attention > 0 && <> · <button type="button" onClick={() => { setAttentionOnly(true); setTab('all'); }} className="font-medium text-red-600 hover:underline">{attention} need{attention === 1 ? 's' : ''} attention</button></>}
            {missingSyllabus.length > 0 && <> · <span className="text-amber-700">{missingSyllabus.length} without a syllabus</span></>}
            {unmapped > 0 && <> · <button type="button" onClick={() => { setTab('syllabus'); setAttentionOnly(false); }} className="font-medium text-amber-700 hover:underline">{unmapped === 1 ? '1 syllabus' : `${unmapped} syllabi`} without topics</button></>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {documents.length > 0 && <Button variant="outline" disabled={busy} onClick={reindexAll} className="h-10 rounded-xl"><RefreshCw size={16} className="mr-2" /> Re-index all</Button>}
          {!adding && <Button onClick={openUpload} className="h-10 rounded-xl bg-blue-600 px-4 font-semibold hover:bg-blue-700"><Plus size={18} className="mr-1.5" /> Add documents</Button>}
        </div>
      </Card>

      {/* 2. Upload */}
      {adding && <UploadPanel key={adding} initialType={adding} onClose={() => setAdding(null)} run={run} busy={busy} error={error} />}

      {/* 3–5. Library */}
      <Card padded={false} className="overflow-hidden">
        {/* Tabs by kind */}
        <div role="tablist" aria-label="Kind of document" className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3 pt-3 sm:px-5">
          {tabs.map((t) => {
            const active = tab === t;
            return (
              <button key={t} type="button" role="tab" aria-selected={active} onClick={() => { setTab(t); setEditing(null); }}
                className={cn('flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1.5 text-sm font-medium transition',
                  active ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-800')}>
                {t === 'all' ? 'All' : KIND[t].tab}
                <span className={cn('rounded-full px-2 py-0.5 text-xs', active ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600')}>{count(t)}</span>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        {documents.length > 0 && (
          <div className="flex flex-col gap-2 border-b border-gray-100 p-3 sm:px-5 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <TextInput aria-label="Search the library" placeholder="Search by name, subject or year…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-10 pl-10" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Select aria-label="Filter by subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="h-10 sm:w-48">
                <option value="">All subjects</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Select aria-label="Filter by class level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="h-10 sm:w-36">
                <option value="">All levels</option>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
              {attention > 0 && (
                <button type="button" aria-pressed={attentionOnly} onClick={() => setAttentionOnly((a) => !a)}
                  className={cn('col-span-2 flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium ring-1 ring-inset transition sm:col-span-1',
                    attentionOnly ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-white text-gray-600 ring-gray-200 hover:bg-gray-50')}>
                  <AlertTriangle size={15} /> Needs attention
                </button>
              )}
            </div>
          </div>
        )}

        {/* Hint for the open kind */}
        {tab !== 'all' && documents.length > 0 && (
          <div className="flex items-center gap-3 bg-gray-50/60 px-4 py-2.5 text-xs text-gray-600 sm:px-6">
            <span className="min-w-0 flex-1">{KIND[tab].hint}</span>
            <button type="button" onClick={() => setAdding(tab)} className="shrink-0 font-semibold text-blue-700 hover:text-blue-800">+ Add {SHORT[tab].one.toLowerCase()}</button>
          </div>
        )}

        {documents.length === 0 ? (
          <EmptyState icon={<Library size={22} />} title="The library is empty"
            action={<Button onClick={() => setAdding('syllabus')} className="rounded-xl bg-blue-600 hover:bg-blue-700"><Plus size={16} className="mr-1.5" /> Add a syllabus</Button>}>
            Start with the syllabus for each subject, then its teaching modules and past papers.
          </EmptyState>
        ) : groups.length === 0 ? (
          filtered ? (
            <EmptyState title="No matching documents" action={<Button variant="outline" onClick={clearFilters} className="rounded-xl">Clear filters</Button>}>Try another search, subject or level.</EmptyState>
          ) : (
            <EmptyState icon={tab !== 'all' ? <KindIcon type={tab} /> : undefined} title={`No ${tab === 'all' ? 'documents' : KIND[tab].tab.toLowerCase()} yet`}
              action={tab !== 'all' && <Button onClick={() => setAdding(tab)} className="rounded-xl bg-blue-600 hover:bg-blue-700"><Plus size={16} className="mr-1.5" /> Add {SHORT[tab].one.toLowerCase()}</Button>}>
              {tab !== 'all' && KIND[tab].hint}
            </EmptyState>
          )
        ) : (
          <>
            {groups.length > 1 && (
              <div className="flex justify-end px-4 py-2 sm:px-6">
                <button type="button" onClick={() => setClosed(allClosed ? new Set() : new Set(groups.map((g) => g.subject)))} className="text-xs font-medium text-gray-500 hover:text-gray-800">
                  {allClosed ? 'Expand all' : 'Collapse all'}
                </button>
              </div>
            )}
            {groups.map(({ subject, docs }) => (
              <SubjectGroup key={subject} subject={subject} docs={docs} allDocs={documents.filter((d) => d.subject === subject)} tab={tab} maps={maps}
                open={!closed.has(subject)} onToggle={() => toggle(subject)}>
                {docs.map((d) => (
                  <DocRow key={d.id} d={d} showKind={tab === 'all'} map={maps.find((m) => m.documentId === d.id)} failure={mapFailures[d.id]} editing={editing === d.id}
                    onEdit={() => setEditing(editing === d.id ? null : d.id)} onClose={() => setEditing(null)} run={run} busy={busy} />
                ))}
              </SubjectGroup>
            ))}
          </>
        )}
        {error && !adding && <p role="alert" className="m-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">{error}</p>}
      </Card>
    </div>
  );
}

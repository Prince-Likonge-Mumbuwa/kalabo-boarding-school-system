// @/pages/teacher/ai/EFileDocument.tsx — one document from the teacher's
// eFile on school letterhead: print / PDF, download for Word, copy, delete,
// or make another of the same kind. A lesson plan also offers "Evaluate
// lesson" for after it has been taught (LessonEvaluationDialog), which writes
// the plan's Lesson Evaluation section; when the evaluation shows the lesson
// was not fully delivered, FollowUpPanel offers the remedial or continuation lesson.
// "PDF" downloads it with pdf-lib (services/pdf/efileExport.ts).
// A test shows as two documents, the question paper and the marking key
// (PaperTabs): every button prints or downloads the one on screen, so each
// is its own file.
// Back returns to the page the document was opened from (the eFile section with
// its filters, the AI tools page, the generator…), carried in the link's state;
// opened straight from an address, it goes to the document's own eFile section.
// See components/ai/efileNav.ts.
// Address: /dashboard/teacher/ai/efile/<id>[?part=key]  (part=key opens a test on its marking key)
import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardCheck, Download, FileX, Loader2, Plus, Trash2 } from '@/components/icons';
import { DashboardLayout } from '@/components/DashboardLayout';
import { AiGate } from '@/components/ai/AiGate';
import { featureByKey } from '@/components/ai/aiFeatures';
import { LetterheadSwitch } from '@/components/ai/LetterheadSwitch';
import type { Letterhead } from '@/lib/letterhead';
import { DocumentActions, DocumentPaper, headerFrom, type DocumentPaperHandle } from '@/components/ai/DocumentPaper';
import { PaperTabs } from '@/components/ai/PaperTabs';
import { keyHeader, keyName, splitPaper, type PaperPart } from '@/components/ai/paperParts';
import { Card, EmptyState, Skeleton } from '@/components/ai/ui';
import { LessonEvaluationDialog } from '@/components/ai/LessonEvaluationDialog';
import { FollowUpPanel } from '@/components/ai/FollowUpPanel';
import { sectionOfFeature, type EFileDocument, type EFileSummary } from '@/types/ai';
import { Button } from '@/components/ui/button';
import { teacherAi } from '@/services/aiApi';
import { cn } from '@/lib/utils';
import { EFILE_PATH, backOf } from '@/components/ai/efileNav';

function Document({ id, back }: { id: string; back: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const paper = useRef<DocumentPaperHandle>(null);
  const [error, setError] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [params] = useSearchParams();
  const [part, setPart] = useState<PaperPart>(params.get('part') === 'key' ? 'key' : 'paper');
  const tabsRef = useRef<HTMLDivElement>(null);
  const { data, isLoading, error: loadError } = useQuery({ queryKey: ['efile', id], queryFn: () => teacherAi.efileGet(id), retry: false });
  const parts = useMemo(() => (data?.feature === 'assessment' ? splitPaper(data.content) : null), [data]);

  const remove = async () => {
    if (!data || !window.confirm(`Delete "${data.title}" from your eFile? This cannot be undone.`)) return;
    // At once: back to the eFile without the document. The AI server is told
    // meanwhile; if it refuses, the document comes back and the teacher sees why.
    const before = queryClient.getQueryData<EFileSummary[]>(['efile']);
    queryClient.setQueryData<EFileSummary[]>(['efile'], (list) => list?.filter((d) => d.id !== id));
    navigate(back, { replace: true });
    try {
      await teacherAi.efileDelete(id);
    } catch (err) {
      queryClient.setQueryData(['efile'], before);
      window.alert(`"${data.title}" was not deleted: ${(err as Error).message}`);
    } finally {
      void queryClient.invalidateQueries({ queryKey: ['efile'], exact: true });
    }
  };

  if (isLoading)
    return <div className="mx-auto mt-6 max-w-[860px] rounded-2xl bg-white p-10 ring-1 ring-gray-200"><Skeleton className="h-14 w-2/3" /><Skeleton className="mt-6 h-20 w-full" /><Skeleton className="mt-6 h-40 w-full" /></div>;
  if (loadError || !data)
    return <Card padded={false} className="mt-6"><EmptyState icon={<FileX size={22} />} title="Document not found">{(loadError as Error)?.message ?? 'It may have been deleted.'}</EmptyState></Card>;

  const tool = featureByKey(data.feature);
  // A PDF made with pdf-lib, like the report cards (letterhead, tables, figures and maths as on screen).
  // A test: only the part on screen (question paper or marking key), each as its own file.
  const split = parts && parts.key ? parts : null;
  const viewPart: PaperPart = split ? part : 'paper';
  const baseHeader = headerFrom(data.feature, data.title, data.inputs);
  const header = split && viewPart === 'key' ? keyHeader(baseHeader, split.key) : baseHeader;
  const content = split ? (viewPart === 'key' ? split.key : split.paper) : data.content;
  const what = split ? (viewPart === 'key' ? keyName(split.key).toLowerCase() : 'question paper') : undefined;
  const downloadPdf = async () => {
    setPdfBusy(true); setError('');
    try {
      const pdf = await import('@/services/pdf/efileExport');
      if (split) await pdf.downloadAssessmentPdf(data, viewPart === 'key' ? 'key' : 'questions');
      else await pdf.downloadDocumentPdf(data);
    } catch (err) { setError((err as Error).message || 'The PDF could not be made.'); } finally { setPdfBusy(false); }
  };
  const isPlan = data.feature === 'lessonPlan';
  const changeLetterhead = async (letterhead: Letterhead) => {
    queryClient.setQueryData(['efile', id], { ...data, inputs: { ...data.inputs, letterhead } }); // at once on screen and in the downloads
    try { await teacherAi.efileSetLetterhead(id, letterhead); } catch { setError('The letterhead is changed for now, but could not be saved with the document.'); }
  };
  const saved = (document: EFileDocument) => {
    queryClient.setQueryData(['efile', id], document);
    void queryClient.invalidateQueries({ queryKey: ['efile'] });
  };
  const Icon = tool.icon;
  return (
    <div className="mt-2 space-y-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', tool.tone.icon)}><Icon size={22} /></span>
          <div className="min-w-0">
            <h1 className="page-title">{data.title}</h1>
            <p className="mt-1 text-sm text-gray-500">{tool.label} · generated {new Date(data.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/dashboard/teacher/ai/${tool.slug}`} className="inline-flex h-9 touch:h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"><Plus size={16} /> Another</Link>
          <Button size="sm" variant="ghost" onClick={remove} className="h-9 touch:h-11 rounded-xl text-red-700 hover:bg-red-50 hover:text-red-800"><Trash2 size={16} className="mr-2" /> Delete</Button>
        </div>
      </div>
      {/* Pinned while reading: which document, and its downloads. */}
      <div ref={tabsRef} aria-hidden className="h-0 scroll-mt-2" />
      <div className="sticky top-0 z-20 short:static -mx-1 space-y-2 rounded-2xl border border-gray-200 bg-white/95 px-3 py-3 shadow-[0_6px_16px_-12px_rgba(16,24,40,0.35)] backdrop-blur supports-[backdrop-filter]:bg-white/85 sm:mx-0 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {split && <div className="min-w-0 max-w-xl flex-[1_1_260px]"><PaperTabs value={viewPart} onChange={(p) => { setPart(p); requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ block: 'start' })); }} keyLabel={keyName(split.key)} keyReady /></div>}
          <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full max-sm:gap-1.5">
            <Button size="sm" onClick={downloadPdf} disabled={pdfBusy} aria-label={what ? `Download the ${what} as PDF` : 'Download as PDF'} className="h-9 touch:h-11 max-sm:flex-1 max-sm:px-2 rounded-xl bg-blue-600 font-semibold hover:bg-blue-700">
              {pdfBusy ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Download size={16} className="mr-2" />} PDF
            </Button>
            <DocumentActions paper={paper} content={content} what={what} className="contents" />
          </div>
        </div>
        {split && <p className="hidden text-xs text-gray-500 sm:block">The question paper and the {keyName(split.key).toLowerCase()} download as separate files: choose one above.</p>}
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">{error}</p>}
      {isPlan && (
        <div className={cn('flex flex-col gap-3 rounded-2xl px-4 py-3.5 ring-1 ring-inset sm:flex-row sm:items-center',
          data.evaluation ? 'bg-emerald-50/70 ring-emerald-200' : 'bg-blue-50/70 ring-blue-200')}>
          <ClipboardCheck size={20} className={cn('hidden shrink-0 sm:block', data.evaluation ? 'text-emerald-600' : 'text-blue-600')} />
          <p className="flex-1 text-sm text-gray-800">
            {data.evaluation
              ? <>Evaluated on {new Date(data.evaluation.evaluatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. The evaluation is in the plan below.</>
              : <><strong className="font-semibold">Taught this lesson?</strong> Answer a few quick questions and the AI writes the Lesson Evaluation for you.</>}
          </p>
          <Button onClick={() => setEvaluating(true)} variant={data.evaluation ? 'outline' : 'default'}
            className={cn('h-10 rounded-xl', !data.evaluation && 'bg-blue-600 font-semibold hover:bg-blue-700')}>
            {data.evaluation ? 'Evaluate again' : 'Evaluate lesson'}
          </Button>
        </div>
      )}
      {/* After the evaluation: remedial or continuation lesson, if it calls for one. */}
      {isPlan && <FollowUpPanel document={data} />}
      {isPlan && evaluating && <LessonEvaluationDialog document={data} open={evaluating} onOpenChange={setEvaluating} onSaved={saved} />}
      <LetterheadSwitch small value={data.inputs.letterhead} onChange={(v) => void changeLetterhead(v)} />
      <DocumentPaper ref={paper} header={header} content={content} sources={viewPart === 'paper' ? data.sources : []} />
    </div>
  );
}

export default function EFileDocument() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  // Where Back goes: the page this was opened from, else the document's own eFile section.
  const from = backOf(location.state);
  const { data } = useQuery({ queryKey: ['efile', id], queryFn: () => teacherAi.efileGet(id), retry: false });
  const own = data ? sectionOfFeature(data.feature) : null;
  const back = from.back ?? (own ? `${EFILE_PATH}?section=${own.id}` : EFILE_PATH);
  const label = from.back ? from.backLabel || 'Back' : own ? own.title : 'eFile';
  return (
    <DashboardLayout activeTab="ai-tools">
      <div className="mx-auto max-w-7xl">
        {/* Opened from a page in the app: step back in history (as the phone's Back button
            would), so Back and Forward stay in order; otherwise go to the address. */}
        <Link to={back} onClick={(e) => { if (from.back && (window.history.state?.idx ?? 0) > 0) { e.preventDefault(); navigate(-1); } }}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 relative touch:after:absolute touch:after:-inset-x-2 touch:after:-inset-y-3 touch:after:content-['']">
          <ArrowLeft size={16} /> Back to {label}
        </Link>
        {/* Reading saved documents needs access, not the eFile switch (see AiGate). */}
        <AiGate>{() => <Document id={id} back={back} />}</AiGate>
      </div>
    </DashboardLayout>
  );
}

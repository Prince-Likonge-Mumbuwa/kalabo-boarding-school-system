// @/components/sba/LearnerSbaDialog.tsx
// One learner's SBA continuity, in two tabs:
//
//   1. "From previous school" — type in the SBA task marks a learner brought
//      when they transferred in. Saved into their normal SBA records, so the
//      subject teachers see them (blue, "Transferred in") in SBA Entry.
//   2. "Transfer record (print)" — every subject, form and task mark on one
//      A4 sheet, to give a learner who is leaving on transfer.
//
// Opened from: Admin → Classes → learners list (SBA button), My Class (form
// teacher), and Admissions after a "Transfer from another school" admission.

import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Download, Loader2, Save, X, ArrowDownToLine, Printer } from '@/components/icons';
import { useAuth } from '@/hooks/useAuth';
import { sbaService } from '@/services/sbaService';
import {
  buildTransferRecordRows,
  carriedCellText,
  examYearFor,
  formLabel,
  formsUpTo,
  parseCarriedCell,
  taskMaxes,
  validateCarried,
} from '@/services/sbaTransfer';
import { generateSbaTransferRecord } from '@/services/pdf/sbaPDF';
import type { SbaConfig, SbaForm, SbaResult } from '@/types/sba';

export interface SbaDialogLearner {
  id: string;                 // learner document id
  studentId: string;          // custom id (G10B_001)
  fullName: string;
  classId: string;
  className?: string;
  previousSchool?: string | null;
}

type Tab = 'in' | 'out';

type ClassSubject = {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId?: string;
  teacherName?: string;
  config: SbaConfig;
};

/** Text in each task cell, per subject code → form → task index. */
type Grid = Record<string, Partial<Record<SbaForm, string[]>>>;

const today = () => new Date().toISOString().slice(0, 10);

export function LearnerSbaDialog({
  learner,
  onClose,
  initialTab = 'in',
}: {
  learner: SbaDialogLearner | null;
  onClose: () => void;
  initialTab?: Tab;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [level, setLevel] = useState(0);
  const [className, setClassName] = useState('');
  const [subjects, setSubjects] = useState<ClassSubject[]>([]);
  const [configs, setConfigs] = useState<SbaConfig[]>([]);
  const [results, setResults] = useState<SbaResult[]>([]);

  // Transfer-in form
  const [fromSchool, setFromSchool] = useState('');
  const [fromCentre, setFromCentre] = useState('');
  const [receivedOn, setReceivedOn] = useState(today());
  const [note, setNote] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [grid, setGrid] = useState<Grid>({});
  const [saving, setSaving] = useState(false);

  // Transfer-out
  const [goingTo, setGoingTo] = useState('');
  const [printing, setPrinting] = useState(false);

  const examYear = level ? examYearFor(level) : 0;
  const forms = formsUpTo(level || 1);

  // ---- Load class, subjects and the learner's SBA records ----
  useEffect(() => {
    if (!learner) return;
    let cancelled = false;
    setTab(initialTab);
    setError('');
    setNotice('');
    setLoading(true);
    (async () => {
      try {
        const [info, subs, cfgs] = await Promise.all([
          sbaService.getClassInfo(learner.classId),
          sbaService.getSbaSubjectsForClass(learner.classId),
          sbaService.getAllConfigs(),
        ]);
        const lvl = info?.level || 1;
        const recs = await sbaService.getSbaResultsForStudent(learner.id, examYearFor(lvl));
        if (cancelled) return;
        setLevel(lvl);
        setClassName(info?.name || learner.className || '');
        setSubjects(subs);
        setConfigs(cfgs);
        setResults(recs);

        // Fill the form from what was carried in before (to correct it).
        const prev = recs.find(r => r.transferIn)?.transferIn;
        setFromSchool(prev?.fromSchool || learner.previousSchool || '');
        setFromCentre(prev?.fromCentre || '');
        setReceivedOn(prev?.receivedOn || today());
        setNote(prev?.note || '');
        const g: Grid = {};
        const p: string[] = [];
        recs.forEach(r => {
          if (!r.transferIn) return;
          p.push(r.subjectCode);
          g[r.subjectCode] = {};
          (Object.keys(r.transferIn.carried) as SbaForm[]).forEach(f => {
            g[r.subjectCode][f] = (r.transferIn!.carried[f] ?? []).map(carriedCellText);
          });
        });
        setGrid(g);
        setPicked(p);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load the SBA set-up.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [learner?.id]);

  const subjectByCode = useMemo(() => new Map(subjects.map(s => [s.subjectCode, s])), [subjects]);

  const recordRows = useMemo(() => buildTransferRecordRows(results, configs), [results, configs]);
  const carriedFrom = results.find(r => r.transferIn)?.transferIn?.fromSchool;

  if (!learner) return null;

  // ---- Grid helpers ----
  const cell = (code: string, form: SbaForm, i: number) => grid[code]?.[form]?.[i] ?? '';
  const setCell = (code: string, form: SbaForm, i: number, v: string) => {
    if (v !== '' && !/^(\d*\.?\d*|x|abs?|n|nc|n\/c?)$/i.test(v)) return;
    setGrid(g => {
      const sub = { ...(g[code] ?? {}) };
      const arr = [...(sub[form] ?? [])];
      arr[i] = v;
      sub[form] = arr;
      return { ...g, [code]: sub };
    });
  };
  const toggleSubject = (code: string) =>
    setPicked(p => (p.includes(code) ? p.filter(c => c !== code) : [...p, code]));

  const carriedFor = (s: ClassSubject) => {
    const out: Partial<Record<SbaForm, Array<number | null>>> = {};
    forms.forEach(f => {
      if (!s.config.sbaForms.includes(f)) return;
      const n = s.config.tasksPerForm[f] ?? 0;
      const vals = Array.from({ length: n }, (_, i) => parseCarriedCell(cell(s.subjectCode, f, i)));
      if (vals.some(v => v !== null)) out[f] = vals;
    });
    return out;
  };

  const problems = picked.flatMap(code => {
    const s = subjectByCode.get(code);
    if (!s) return [];
    const c = carriedFor(s);
    const bad = Object.entries(c).flatMap(([f, vals]) =>
      (vals ?? []).some(v => Number.isNaN(v as number)) ? [`${s.subjectName} ${formLabel(f as SbaForm)}: a cell is not a mark.`] : []
    );
    return bad.length ? bad : validateCarried(c, s.config, level);
  });

  const save = async () => {
    if (!user) return;
    setError('');
    setNotice('');
    if (!fromSchool.trim()) return setError("Enter the previous school's name.");
    if (picked.length === 0) return setError('Tick at least one subject the learner brought marks for.');
    if (problems.length) return setError(problems.join(' '));
    setSaving(true);
    try {
      const out = await sbaService.saveTransferInSba({
        learnerId: learner.id,
        customStudentId: learner.studentId,
        studentName: learner.fullName,
        classId: learner.classId,
        className,
        level,
        examYear,
        fromSchool,
        fromCentre,
        receivedOn,
        note,
        recordedBy: user.uid,
        recordedByName: user.fullName || user.email || 'Staff',
        subjects: picked
          .map(code => subjectByCode.get(code))
          .filter((s): s is ClassSubject => !!s)
          .map(s => ({
            subjectId: s.subjectId,
            subjectCode: s.subjectCode,
            teacherId: s.teacherId,
            teacherName: s.teacherName,
            carried: carriedFor(s),
          })),
      });
      setResults(await sbaService.getSbaResultsForStudent(learner.id, examYear));
      qc.invalidateQueries({ queryKey: ['sba'] });
      setNotice(`Saved: ${out.count} subject${out.count === 1 ? '' : 's'}. Subject teachers will see these marks in SBA Entry.`);
    } catch (e: any) {
      setError(e?.message || 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const printRecord = async () => {
    setPrinting(true);
    setError('');
    try {
      await generateSbaTransferRecord({
        learner: {
          name: learner.fullName,
          studentId: learner.studentId,
          className,
          level,
        },
        examYear,
        rows: recordRows,
        carriedFrom,
        goingTo: goingTo.trim() || undefined,
        preparedBy: user?.fullName || undefined,
      });
    } catch (e: any) {
      setError(e?.message || 'Could not make the PDF.');
    } finally {
      setPrinting(false);
    }
  };

  const tabBtn = (t: Tab, label: string, Icon: typeof Save) => (
    <button
      onClick={() => setTab(t)}
      className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg ${
        tab === t ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Icon size={15} /> {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[94vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-200">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <ClipboardList size={18} className="text-blue-700" /> SBA — {learner.fullName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {className || learner.className} · {learner.studentId}
              {level ? ` · Form ${level} · ECSEOL ${examYear}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-2 px-4 sm:px-5 pt-3">
          {tabBtn('in', 'From previous school', ArrowDownToLine)}
          {tabBtn('out', 'Transfer record (print)', Printer)}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-500">
              <Loader2 className="animate-spin mr-2" size={18} /> Loading SBA…
            </div>
          ) : tab === 'in' ? (
            <>
              <p className="text-sm text-slate-600">
                Type in the SBA task marks on the record the learner brought from their previous school.
                Leave a task blank if it was not done. Use <b>x</b> for absent and <b>nc</b> for not conducted.
                Marks this school has already entered are never replaced.
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-sm">
                  <span className="text-slate-700 font-medium">Previous school *</span>
                  <input value={fromSchool} onChange={e => setFromSchool(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" placeholder="e.g. Mongu Secondary School" />
                </label>
                <label className="text-sm">
                  <span className="text-slate-700 font-medium">EMIS / centre number</span>
                  <input value={fromCentre} onChange={e => setFromCentre(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" placeholder="optional" />
                </label>
                <label className="text-sm">
                  <span className="text-slate-700 font-medium">Date the record was received *</span>
                  <input type="date" value={receivedOn} onChange={e => setReceivedOn(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" />
                </label>
                <label className="text-sm">
                  <span className="text-slate-700 font-medium">Note</span>
                  <input value={note} onChange={e => setNote(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" placeholder="optional, e.g. record signed by head teacher" />
                </label>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Subjects on the record</p>
                <div className="flex flex-wrap gap-2">
                  {subjects.map(s => (
                    <button
                      key={s.subjectCode}
                      onClick={() => toggleSubject(s.subjectCode)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                        picked.includes(s.subjectCode)
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400'
                      }`}
                    >
                      {s.subjectName}
                    </button>
                  ))}
                </div>
              </div>

              {picked.map(code => {
                const s = subjectByCode.get(code);
                if (!s) return null;
                const sForms = forms.filter(f => s.config.sbaForms.includes(f));
                return (
                  <div key={code} className="border border-slate-200 rounded-lg p-3">
                    <p className="text-sm font-semibold text-gray-900 mb-2">
                      {s.subjectName} <span className="text-xs font-normal text-slate-500">({s.subjectCode})</span>
                    </p>
                    {sForms.length === 0 && (
                      <p className="text-xs text-slate-500">This subject has no SBA up to Form {level}.</p>
                    )}
                    {sForms.map(f => {
                      const maxes = taskMaxes(s.config, f);
                      return (
                        <div key={f} className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="w-16 text-xs font-medium text-slate-600">{formLabel(f)}</span>
                          {maxes.map((max, i) => (
                            <input
                              key={i}
                              value={cell(code, f, i)}
                              onChange={e => setCell(code, f, i, e.target.value)}
                              aria-label={`${s.subjectName} ${formLabel(f)} task ${i + 1}`}
                              title={`Task ${i + 1} — out of ${max}`}
                              placeholder={`T${i + 1}/${Math.round(max)}`}
                              inputMode="decimal"
                              className="w-16 px-2 py-1.5 border border-slate-200 rounded text-sm text-center"
                            />
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {problems.length > 0 && (
                <ul className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 list-disc pl-5">
                  {problems.map(p => <li key={p}>{p}</li>)}
                </ul>
              )}
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                When a learner leaves on transfer, print this record and give it to them for the receiving school.
                It lists every subject, form total and task mark entered so far.
                {carriedFrom ? ` Marks marked † came from ${carriedFrom}.` : ''}
              </p>
              <label className="text-sm block max-w-md">
                <span className="text-slate-700 font-medium">School the learner is going to</span>
                <input value={goingTo} onChange={e => setGoingTo(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-xl" placeholder="optional — printed on the record" />
              </label>

              {recordRows.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No SBA marks have been recorded for this learner yet.</p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600 text-xs">
                      <tr>
                        <th className="text-left px-3 py-2">Subject</th>
                        {forms.map(f => <th key={f} className="px-3 py-2">{formLabel(f)}</th>)}
                        <th className="px-3 py-2">SBA %</th>
                        <th className="px-3 py-2">Level</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recordRows.map(r => (
                        <tr key={r.subjectCode} className="border-t border-slate-100">
                          <td className="px-3 py-2 font-medium text-gray-900">{r.subjectName}</td>
                          {forms.map(f => {
                            const x = r.forms.find(y => y.form === f)!;
                            return (
                              <td key={f} className={`px-3 py-2 text-center ${x.carried ? 'text-blue-700' : ''}`} title={x.tasks}>
                                {x.notUsed ? 'n/a' : x.total}{x.carried ? ' †' : ''}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center">{r.percentage >= 0 ? `${r.percentage}%` : '—'}</td>
                          <td className="px-3 py-2 text-center">{r.level > 0 ? r.level : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {error && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
          {notice && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{notice}</p>}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Close</button>
          {tab === 'in' ? (
            <button
              onClick={save}
              disabled={saving || loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />} Save marks from previous school
            </button>
          ) : (
            <button
              onClick={printRecord}
              disabled={printing || loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg disabled:opacity-50"
            >
              {printing ? <Loader2 className="animate-spin" size={15} /> : <Download size={15} />} Download SBA record (PDF)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

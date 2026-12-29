// @/pages/admin/ExamManagement.tsx
import { DashboardLayout } from '@/components/DashboardLayout';
import { useAuth } from '@/hooks/useAuth';
import { Btn, Card, Empty, IconBtn, Page, PageHead, PageSkeleton, PickList, Tag } from '@/components/admin/kit';
import { cn } from '@/lib/utils';
import { useState, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Save,
  X,
  Edit,
  Trash2,
  AlertCircle,
  Loader2,
  Copy,
  Clock,
  BookOpen,
  Ban,
  CheckCircle,
  ChevronDown,
} from '@/components/icons';
import { useExamConfig } from '@/hooks/useExamConfig';
import type { ExamConfig, ExamConfigInput, TermName } from '@/types/exam';
import { getCurrentAcademicTerm, getTermByName } from '@/utils/academicTerm';
import { pickTermConfig } from '@/services/resultsGrid';
import { deadlineProblems, deadlineStatus, formatDay, DEADLINE_BADGE } from '@/services/resultsDeadlines';
import { useSchoolClasses } from '@/hooks/useSchoolClasses';
import { NotWrittenByPicker } from '@/components/exams/NotWrittenByPicker';

// Exam types
const EXAM_TYPES = [
  { id: 'week4', label: 'Week 4 Test', shortLabel: 'W4' },
  { id: 'week8', label: 'Week 8 Test', shortLabel: 'W8' },
  { id: 'endOfTerm', label: 'End of Term Exam', shortLabel: 'EOT' }
] as const;

type ExamType = 'week4' | 'week8' | 'endOfTerm';

interface TermGroup {
  term: TermName;
  year: number;
  /** The term's one configuration (empty when it has none yet). */
  configs: ExamConfig[];
  /** Older saved versions that are no longer used (from before there was one per term). */
  older: ExamConfig[];
}

interface ExamFormData {
  term: TermName;
  year: number;
  week4: boolean;
  week8: boolean;
  endOfTerm: boolean;
  week4Date: string;
  week8Date: string;
  endOfTermDate: string;
  week4Deadline: string;
  week8Deadline: string;
  endOfTermDeadline: string;
  /** Classes that do not write each test this term, and why. */
  notWrittenBy: Record<ExamType, string[]>;
  notWrittenReason: Record<ExamType, string>;
  week4TotalMarks: number;
  week8TotalMarks: number;
  endOfTermTotalMarks: number;
}

/** The "not written by" lists to save: only tests that are on, only non-empty; null when none. */
function notWrittenFields(f: ExamFormData) {
  const by: Partial<Record<ExamType, string[]>> = {};
  const why: Partial<Record<ExamType, string>> = {};
  for (const t of ['week4', 'week8', 'endOfTerm'] as ExamType[]) {
    if (!f[t] || !f.notWrittenBy[t].length) continue;
    by[t] = [...f.notWrittenBy[t]];
    if (f.notWrittenReason[t].trim()) why[t] = f.notWrittenReason[t].trim();
  }
  return {
    notWrittenBy: Object.keys(by).length ? by : null,
    notWrittenReason: Object.keys(why).length ? why : null,
  };
}

const fullDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ExamManagement() {
  const { user } = useAuth();
  const isUserAdmin = user?.userType === 'admin';

  // State
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedTerm, setSelectedTerm] = useState<TermName>(() => getCurrentAcademicTerm().term);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingConfig, setEditingConfig] = useState<ExamConfig | null>(null);
  const [copyFromYear, setCopyFromYear] = useState<number | ''>('');
  const [copyFromTerm, setCopyFromTerm] = useState<TermName | ''>('');
  const [showCopyModal, setShowCopyModal] = useState(false);
  // REMOVED: showMonitor state (monitor now lives at /dashboard/admin/results-monitor)

  // Form state
  const [formData, setFormData] = useState<ExamFormData>({
    term: 'Term 1',
    year: new Date().getFullYear(),
    week4: true,
    week8: true,
    endOfTerm: true,
    week4Date: '',
    week8Date: '',
    endOfTermDate: '',
    week4Deadline: '',
    week8Deadline: '',
    endOfTermDeadline: '',
    notWrittenBy: { week4: [], week8: [], endOfTerm: [] },
    notWrittenReason: { week4: '', week8: '', endOfTerm: '' },
    week4TotalMarks: 100,
    week8TotalMarks: 100,
    endOfTermTotalMarks: 100
  });

  const { classes: schoolClasses } = useSchoolClasses();
  const classNameById = useMemo(() => new Map((schoolClasses ?? []).map(c => [c.id, c.name])), [schoolClasses]);

  const {
    configs,
    isLoading,
    isError,
    error,
    createConfig,
    updateConfig,
    deleteConfig,
    copyConfigs,
    retireOlderVersions,
    refetch
  } = useExamConfig({ year: selectedYear });

  /** The one configuration a term uses (the same choice every results screen makes). */
  const configOfTerm = (term: TermName, year: number): ExamConfig | null =>
    pickTermConfig((configs ?? []) as ExamConfig[], term, year) ?? null;

  // The selected term's configuration
  const currentConfig = useMemo(
    () => pickTermConfig((configs ?? []) as ExamConfig[], selectedTerm, selectedYear) ?? null,
    [configs, selectedTerm, selectedYear]
  );

  // One configuration per term for display; older saved versions are set aside
  const groupedConfigs = useMemo<TermGroup[]>(() => {
    if (!configs) return [];

    const terms: TermName[] = ['Term 1', 'Term 2', 'Term 3'];
    return terms.map(term => {
      const used = pickTermConfig(configs as ExamConfig[], term, selectedYear);
      const older = (configs as ExamConfig[]).filter(
        c => c.term === term && c.id !== used?.id && c.isActive !== false
      );
      return { term, year: selectedYear, configs: used ? [used] : [], older };
    });
  }, [configs, selectedYear]);

  // Years for filter
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  }, []);

  // Handle form change
  const handleFormChange = <K extends keyof ExamFormData>(
    field: K,
    value: ExamFormData[K]
  ) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle exam type toggle
  const handleExamTypeToggle = (examType: ExamType) => {
    setFormData(prev => ({ ...prev, [examType]: !prev[examType] }));
  };

  // Results deadlines must not be before the test date / term start, and
  // must be in order (W4 ≤ W8 ≤ EOT).
  const formDeadlineProblems = useMemo(
    () =>
      deadlineProblems({
        examTypes: { week4: formData.week4, week8: formData.week8, endOfTerm: formData.endOfTerm },
        dates: { week4: formData.week4Date, week8: formData.week8Date, endOfTerm: formData.endOfTermDate },
        deadlines: { week4: formData.week4Deadline, week8: formData.week8Deadline, endOfTerm: formData.endOfTermDeadline },
        termStart: getTermByName(formData.term, formData.year)?.startDate ?? null,
      }),
    [formData]
  );

  // Reset form
  const resetForm = (term: TermName = selectedTerm) => {
    setFormData({
      term,
      year: selectedYear,
      week4: true,
      week8: true,
      endOfTerm: true,
      week4Date: '',
      week8Date: '',
      endOfTermDate: '',
      week4Deadline: '',
      week8Deadline: '',
      endOfTermDeadline: '',
      notWrittenBy: { week4: [], week8: [], endOfTerm: [] },
      notWrittenReason: { week4: '', week8: '', endOfTerm: '' },
      week4TotalMarks: 100,
      week8TotalMarks: 100,
      endOfTermTotalMarks: 100
    });
    setEditingConfig(null);
  };

  // Load config into form for editing
  const handleEditConfig = (config: ExamConfig) => {
    setEditingConfig(config);
    setFormData({
      term: config.term,
      year: config.year,
      week4: config.examTypes.week4,
      week8: config.examTypes.week8,
      endOfTerm: config.examTypes.endOfTerm,
      week4Date: config.week4Date || '',
      week8Date: config.week8Date || '',
      endOfTermDate: config.endOfTermDate || '',
      week4Deadline: config.week4Deadline || '',
      week8Deadline: config.week8Deadline || '',
      endOfTermDeadline: config.endOfTermDeadline || '',
      notWrittenBy: {
        week4: [...(config.notWrittenBy?.week4 ?? [])],
        week8: [...(config.notWrittenBy?.week8 ?? [])],
        endOfTerm: [...(config.notWrittenBy?.endOfTerm ?? [])],
      },
      notWrittenReason: {
        week4: config.notWrittenReason?.week4 ?? '',
        week8: config.notWrittenReason?.week8 ?? '',
        endOfTerm: config.notWrittenReason?.endOfTerm ?? '',
      },
      week4TotalMarks: config.week4TotalMarks || 100,
      week8TotalMarks: config.week8TotalMarks || 100,
      endOfTermTotalMarks: config.endOfTermTotalMarks || 100
    });
    setShowConfigModal(true);
  };

  // Handle save config
  const handleSaveConfig = async () => {
    if (!isUserAdmin) {
      alert('Only administrators can manage exam configurations');
      return;
    }

    if (Object.keys(formDeadlineProblems).length > 0) {
      alert('Please fix the results deadlines first:\n' + Object.values(formDeadlineProblems).join('\n'));
      return;
    }

    try {
      const configData: ExamConfigInput = {
        term: formData.term,
        year: formData.year,
        examTypes: {
          week4: formData.week4,
          week8: formData.week8,
          endOfTerm: formData.endOfTerm
        },
        week4Date: formData.week4Date || undefined,
        week8Date: formData.week8Date || undefined,
        endOfTermDate: formData.endOfTermDate || undefined,
        week4Deadline: formData.week4 ? formData.week4Deadline || null : null,
        week8Deadline: formData.week8 ? formData.week8Deadline || null : null,
        endOfTermDeadline: formData.endOfTerm ? formData.endOfTermDeadline || null : null,
        ...notWrittenFields(formData),
        week4TotalMarks: formData.week4 ? formData.week4TotalMarks : undefined,
        week8TotalMarks: formData.week8 ? formData.week8TotalMarks : undefined,
        endOfTermTotalMarks: formData.endOfTerm ? formData.endOfTermTotalMarks : undefined,
        isActive: true,
        createdBy: user?.uid
      };

      // One configuration per term: a term that already has one is edited, never added to.
      const target = editingConfig ?? (formData.year === selectedYear ? configOfTerm(formData.term, formData.year) : null);
      if (target) {
        await updateConfig({ configId: target.id, updates: configData });
        alert('Exam configuration updated successfully!');
      } else {
        await createConfig(configData);
        alert('Exam configuration created successfully!');
      }

      setShowConfigModal(false);
      resetForm();
      refetch();
    } catch (error: any) {
      console.error('Error saving config:', error);
      alert(`Error: ${error.message || 'Failed to save configuration'}`);
    }
  };

  // Handle delete config
  const handleDeleteConfig = async (configId: string) => {
    if (!isUserAdmin) {
      alert('Only administrators can delete exam configurations');
      return;
    }

    if (!confirm('Are you sure you want to delete this configuration? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteConfig(configId);
      alert('Configuration deleted successfully!');
      refetch();
    } catch (error: any) {
      console.error('Error deleting config:', error);
      alert(`Error: ${error.message || 'Failed to delete configuration'}`);
    }
  };

  // Handle copy from previous year/term
  const handleCopyConfigs = async () => {
    if (!copyFromYear || !copyFromTerm) {
      alert('Please select both year and term to copy from');
      return;
    }

    const existing = configOfTerm(selectedTerm, selectedYear);
    if (existing && !confirm(`${selectedTerm} ${selectedYear} already has a configuration. Copying will replace it with the settings of ${copyFromTerm} ${copyFromYear}. Continue?`)) {
      return;
    }

    try {
      await copyConfigs({
        fromYear: copyFromYear,
        fromTerm: copyFromTerm,
        toYear: selectedYear,
        toTerm: selectedTerm
      });

      alert(`Configuration copied from ${copyFromTerm} ${copyFromYear} to ${selectedTerm} ${selectedYear} successfully!`);
      setShowCopyModal(false);
      setCopyFromYear('');
      setCopyFromTerm('');
      refetch();
    } catch (error: any) {
      console.error('Error copying configs:', error);
      alert(`Error: ${error.message || 'Failed to copy configuration'}`);
    }
  };

  // Get status badge

  // Get exam type icon

  if (!isUserAdmin) {
    return (
      <DashboardLayout activeTab="exams">
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-red-200 p-8 text-center shadow-lg">
            <AlertCircle className="text-red-600 mx-auto mb-4" size={48} />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h3>
            <p className="text-slate-600 mb-6">Only administrators can access exam management.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout activeTab="exams">
      <Page>
        <PageHead title="Exam Management" about="Which tests each term has, when they are written, and when their results are due. Results Entry follows this.">
          <PickList label="Year" className="w-28" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </PickList>
          <PickList label="Term" className="w-32" value={selectedTerm} onChange={(e) => setSelectedTerm(e.target.value as TermName)}>
            <option value="Term 1">Term 1</option>
            <option value="Term 2">Term 2</option>
            <option value="Term 3">Term 3</option>
          </PickList>
          <Btn className="h-11" onClick={() => setShowCopyModal(true)}><Copy size={16} /> Copy from another term</Btn>
          <Btn tone="primary" className="h-11" onClick={() => {
            // One configuration per term: if the term has one, open it to edit.
            if (currentConfig) { handleEditConfig(currentConfig); return; }
            resetForm();
            setShowConfigModal(true);
          }}>{currentConfig ? <><Edit size={16} /> Edit {selectedTerm} Configuration</> : <><Plus size={16} /> New Configuration</>}</Btn>
        </PageHead>

        {isLoading ? (
          <PageSkeleton />
        ) : isError ? (
          <Card><Empty icon={<AlertCircle size={22} />} title="The exam set-up could not be loaded" action={<Btn tone="primary" onClick={() => refetch()}>Try again</Btn>}>{error?.message || 'An error occurred'}</Empty></Card>
        ) : (
          groupedConfigs.map(({ term, year, configs, older }) => (
            <Card key={term} className="overflow-hidden">
              <div className="flex min-h-[72px] items-center gap-3 px-4 py-4 sm:px-6">
                <div className="min-w-0 flex-1">
                  <h2 className="flex flex-wrap items-center gap-2.5 text-lg font-bold tracking-tight text-gray-900">{term} {year}{configs[0]?.isCurrentTerm && <Tag tone="green">This term</Tag>}</h2>
                  {configs[0]?.termStartDate && configs[0]?.termEndDate && <p className="mt-0.5 text-[13px] text-slate-500">{fullDate(configs[0].termStartDate)} to {fullDate(configs[0].termEndDate)}</p>}
                </div>
                {configs.map(config => (
                  <span key={config.id} className="-mr-2 flex">
                    <IconBtn label="Edit configuration" onClick={() => handleEditConfig(config)}><Edit size={18} /></IconBtn>
                    <IconBtn label="Delete configuration" danger onClick={() => handleDeleteConfig(config.id)}><Trash2 size={18} /></IconBtn>
                  </span>
                ))}
              </div>

              {/* Older saved versions: no longer used, one configuration per term */}
              {older.length > 0 && isUserAdmin && (
                <div className="flex flex-wrap items-center gap-3 border-t border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-6">
                  <span className="min-w-0 flex-1 basis-60">
                    {older.length} older saved version{older.length === 1 ? '' : 's'} of this term's configuration {older.length === 1 ? 'is' : 'are'} no longer used. The one below is in use; edit it to make changes.
                  </span>
                  <Btn size="sm" onClick={async () => {
                    try {
                      await retireOlderVersions({ term, year });
                      refetch();
                    } catch (error: any) {
                      alert(`Error: ${error.message || 'Failed to remove older versions'}`);
                    }
                  }}>Remove older version{older.length === 1 ? '' : 's'}</Btn>
                </div>
              )}

              {configs.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-5 sm:px-6">
                  <p className="text-sm text-slate-500">No tests set up. Teachers cannot enter results for this term.</p>
                  <Btn size="sm" onClick={() => { setFormData(prev => ({ ...prev, term, year: selectedYear })); setShowConfigModal(true); }}><Plus size={15} /> Set up</Btn>
                </div>
              ) : configs.map(config => (
                <div key={config.id} className="grid divide-y divide-slate-100 border-t border-slate-100 md:grid-cols-3 md:divide-x md:divide-y-0">
                  {EXAM_TYPES.map(type => {
                    const id = type.id as ExamType;
                    const on = config.examTypes[id];
                    const date = config[`${id}Date`] as string | null | undefined;
                    const due = config[`${id}Deadline`] as string | null | undefined;
                    const st = due ? deadlineStatus(due) : null;
                    const skipped = config.notWrittenBy?.[id] ?? [];
                    return (
                      <section key={id} aria-label={`${term} ${type.label}`} className="px-4 py-4 sm:px-6 sm:py-5">
                        <div className="flex items-center gap-2">
                          <h3 className={cn('text-sm font-semibold', on ? 'text-slate-900' : 'text-slate-400')}>{type.label}</h3>
                          <span className="ml-auto text-[13px] text-slate-500">{on ? `${config[`${id}TotalMarks`]} marks` : 'Not written'}</span>
                        </div>
                        {on && (
                          <dl className="mt-3 space-y-2 text-[13px]">
                            <div className="flex justify-between gap-3"><dt className="text-slate-500">Written</dt><dd className="font-medium text-slate-800">{date ? fullDate(new Date(date)) : 'No date'}</dd></div>
                            <div className="flex items-center justify-between gap-3"><dt className="text-slate-500">Results due</dt><dd className="font-medium text-slate-800">{due && st ? <span className={config.isCurrentTerm ? `rounded-full px-2.5 py-0.5 font-semibold ${DEADLINE_BADGE[st.tone]}` : undefined}>{formatDay(due, { day: 'numeric', month: 'short', year: 'numeric' })}</span> : <span className="text-slate-400">No deadline</span>}</dd></div>
                            {skipped.length > 0 && <div><dt className="inline text-slate-500">Not written by </dt><dd className="inline font-medium text-slate-800">{skipped.map((cid: string) => classNameById.get(cid) ?? cid).join(', ')}{config.notWrittenReason?.[id] ? ` (${config.notWrittenReason[id]})` : ''}</dd></div>}
                          </dl>
                        )}
                      </section>
                    );
                  })}
                </div>
              ))}
            </Card>
          ))
        )}
      </Page>

      {/* Config Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => {
            setShowConfigModal(false);
            resetForm();
          }} />

          <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
            <div className="relative bg-white rounded-2xl w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">

              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-slate-200 sticky top-0 bg-white z-10">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold text-gray-900">
                      {editingConfig ? 'Edit Exam Configuration' : 'New Exam Configuration'}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Configure which tests are conducted for this term
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowConfigModal(false);
                      resetForm();
                    }}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                  >
                    <X size={18} className="text-slate-600" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6 space-y-6">

                {/* A term has ONE configuration */}
                {!editingConfig && formData.year === selectedYear && configOfTerm(formData.term, formData.year) && (
                  <p role="status" className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
                    {formData.term} {formData.year} already has a configuration. Saving will update it, not add another.
                  </p>
                )}

                {/* Term & Year */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Term
                    </label>
                    <select
                      value={formData.term}
                      onChange={(e) => handleFormChange('term', e.target.value as TermName)}
                      disabled={!!editingConfig}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    >
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Term 3">Term 3</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Year
                    </label>
                    <select
                      value={formData.year}
                      onChange={(e) => handleFormChange('year', parseInt(e.target.value))}
                      disabled={!!editingConfig}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    >
                      {years.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Exam Types */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">
                    Tests to Conduct
                  </label>
                  <div className="space-y-4">
                    {EXAM_TYPES.map((type, index) => (
                      <div key={type.id} className="p-4 border border-slate-200 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id={type.id}
                              checked={formData[type.id as ExamType]}
                              onChange={() => handleExamTypeToggle(type.id as ExamType)}
                              className="w-4 h-4 text-blue-600 border-slate-200 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={type.id} className="text-sm font-medium text-slate-700">
                              {type.label}
                            </label>
                          </div>
                          {formData[type.id as ExamType] && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                              Will be conducted
                            </span>
                          )}
                        </div>

                        {formData[type.id as ExamType] && (
                          <div className="mt-4 pl-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {/* Date */}
                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Date (Optional)
                              </label>
                              <input
                                type="date"
                                value={formData[`${type.id}Date` as keyof ExamFormData] as string}
                                onChange={(e) => handleFormChange(`${type.id}Date` as keyof ExamFormData, e.target.value as never)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                              />
                            </div>

                            {/* Results deadline */}
                            <div>
                              <label htmlFor={`${type.id}-deadline`} className="block text-xs font-medium text-slate-500 mb-1">
                                Results due by
                              </label>
                              <input
                                id={`${type.id}-deadline`}
                                type="date"
                                aria-label={`${type.label} results deadline`}
                                value={formData[`${type.id}Deadline` as keyof ExamFormData] as string}
                                min={(formData[`${type.id}Date` as keyof ExamFormData] as string) || undefined}
                                onChange={(e) => handleFormChange(`${type.id}Deadline` as keyof ExamFormData, e.target.value as never)}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm ${
                                  formDeadlineProblems[type.id as ExamType] ? 'border-red-400' : 'border-slate-200'
                                }`}
                              />
                              {formDeadlineProblems[type.id as ExamType] && (
                                <p className="mt-1 text-xs text-red-600">{formDeadlineProblems[type.id as ExamType]}</p>
                              )}
                            </div>

                            {/* Total Marks */}
                            <div>
                              <label className="block text-xs font-medium text-slate-500 mb-1">
                                Total Marks
                              </label>
                              <input
                                type="number"
                                value={formData[`${type.id}TotalMarks` as keyof ExamFormData] as number}
                                onChange={(e) => handleFormChange(`${type.id}TotalMarks` as keyof ExamFormData, (parseInt(e.target.value) || 100) as never)}
                                min="1"
                                max="500"
                                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                              />
                            </div>

                            {/* Classes that do not write this test (e.g. Grade 12 at EOT) */}
                            <NotWrittenByPicker
                              testLabel={type.label}
                              classes={(schoolClasses ?? []) as any}
                              value={formData.notWrittenBy[type.id as ExamType]}
                              reason={formData.notWrittenReason[type.id as ExamType]}
                              onChange={ids => setFormData(prev => ({ ...prev, notWrittenBy: { ...prev.notWrittenBy, [type.id]: ids } }))}
                              onReasonChange={r => setFormData(prev => ({ ...prev, notWrittenReason: { ...prev.notWrittenReason, [type.id]: r } }))}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-blue-800 mb-2">Summary</h3>
                  <p className="text-sm text-blue-700">
                    {Object.values({
                      week4: formData.week4,
                      week8: formData.week8,
                      endOfTerm: formData.endOfTerm
                    }).filter(Boolean).length} of 3 tests will be conducted.
                    {' '}Teachers see the results deadlines on Results Entry and their dashboard; work still missing after a deadline is shown as overdue.
                    {!formData.week4 && !formData.week8 && !formData.endOfTerm && (
                      <span className="block mt-1 text-amber-600">
                        Warning: No tests selected. Teachers will see no exam windows.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="p-5 sm:p-6 border-t border-slate-200 bg-slate-50">
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowConfigModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveConfig}
                    className="px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-semibold transition-colors text-sm flex items-center gap-2"
                  >
                    <Save size={16} />
                    {editingConfig ? 'Update Configuration' : 'Save Configuration'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Copy Modal */}
      {showCopyModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowCopyModal(false)} />

          <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
            <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Copy Configuration</h2>

              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Copy exam configuration from another term/year to {selectedTerm} {selectedYear}
                </p>

                {/* From Year */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    From Year
                  </label>
                  <select
                    value={copyFromYear}
                    onChange={(e) => setCopyFromYear(e.target.value ? parseInt(e.target.value) : '' as '')}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  >
                    <option value="">Select year...</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {/* From Term */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    From Term
                  </label>
                  <select
                    value={copyFromTerm}
                    onChange={(e) => setCopyFromTerm(e.target.value as TermName | '')}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  >
                    <option value="">Select term...</option>
                    <option value="Term 1">Term 1</option>
                    <option value="Term 2">Term 2</option>
                    <option value="Term 3">Term 3</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowCopyModal(false)}
                    className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCopyConfigs}
                    disabled={!copyFromYear || !copyFromTerm}
                    className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <Copy size={16} />
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
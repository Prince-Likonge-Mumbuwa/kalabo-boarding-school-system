import { Btn, IconBtn, plural, SearchBox, Segmented, table } from '@/components/admin/kit';
import { cn } from '@/lib/utils';
import { useState, useMemo } from 'react';
import { ScanFace, UserPlus, X, Users, Phone, Loader2, Trash2, Filter, User, Hash, ChevronRight, Download, Edit, Archive, CheckSquare, Check, ArrowRight, AlertTriangle, ClipboardList } from 'lucide-react';
import { Learner } from '@/types/school';
import { useDebounce } from '@/hooks/useDebounce';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface LearnersListViewProps {
  classId: string;
  className: string;
  learners: Learner[];
  isLoading: boolean;
  onAddLearner: () => void;
  onEditLearner?: (learner: Learner) => void;
  /** Open the learner's SBA transfer dialog (marks brought in / record to print). */
  onSba?: (learner: Learner) => void;
  onRemoveLearner: (learnerId: string) => Promise<void>; // Archive
  onHardDeleteLearner?: (learnerId: string) => Promise<void>; // Permanent delete
  onBulkDelete?: (learnerIds: string[]) => Promise<void>; // Bulk permanent delete
  onBulkArchive?: (learnerIds: string[]) => Promise<void>; // Bulk archive
  onBulkTransfer?: (learnerIds: string[]) => void;
  onDownloadPDF?: () => void;
  /** Capture faces for learners of this class who have none yet. */
  onEnrolFaces?: () => void;
  onClose: () => void;
}

// ==================== GENDER BADGE COMPONENT ====================
const GenderBadge = ({ gender }: { gender?: 'male' | 'female' }) => {
  if (!gender) {
    return (
      <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
        Not set
      </span>
    );
  }
  
  return gender === 'male' ? (
    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium inline-flex items-center gap-1">
      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
      Male
    </span>
  ) : (
    <span className="px-2 py-1 bg-pink-100 text-pink-700 rounded-full text-xs font-medium inline-flex items-center gap-1">
      <span className="w-1.5 h-1.5 bg-pink-500 rounded-full"></span>
      Female
    </span>
  );
};

// ==================== AGE BADGE COMPONENT ====================
const AgeBadge = ({ age }: { age: number }) => {
  let color = 'bg-green-100 text-green-700';
  if (age >= 18) color = 'bg-blue-100 text-blue-700';
  if (age >= 20) color = 'bg-blue-100 text-blue-700';
  
  return (
    <span className={`px-2 py-1 ${color} rounded-full text-xs font-medium whitespace-nowrap`}>
      {age} {age === 1 ? 'yr' : 'yrs'}
    </span>
  );
};

// ==================== CONFIRMATION MODAL ====================
const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = 'archive'
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  type?: 'archive' | 'permanent';
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className={`p-2 rounded-full ${
            type === 'permanent' ? 'bg-red-100' : 'bg-yellow-100'
          }`}>
            {type === 'permanent' ? (
              <AlertTriangle className="text-red-600" size={24} />
            ) : (
              <Archive className="text-yellow-600" size={24} />
            )}
          </div>
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        
        <p className="text-slate-600 mb-6">{message}</p>
        
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-2.5 text-white rounded-lg transition-colors ${
              type === 'permanent' 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-yellow-600 hover:bg-yellow-700'
            }`}
          >
            {type === 'permanent' ? 'Delete Permanently' : 'Archive'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const LearnersListView = ({
  classId,
  className,
  learners,
  isLoading,
  onAddLearner,
  onEditLearner,
  onSba,
  onRemoveLearner,
  onHardDeleteLearner,
  onBulkDelete,
  onBulkArchive,
  onBulkTransfer,
  onDownloadPDF,
  onEnrolFaces,
  onClose
}: LearnersListViewProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [expandedLearnerId, setExpandedLearnerId] = useState<string | null>(null);
  
  // Selection state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedLearners, setSelectedLearners] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  
  // Confirmation state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'archive' | 'permanent';
    action: () => void;
  } | null>(null);
  
  const debouncedSearch = useDebounce(searchTerm, 300);
  const isMobile = useMediaQuery('(max-width: 640px)');
  const isTablet = useMediaQuery('(min-width: 641px) and (max-width: 1024px)');

  // Calculate gender statistics
  const genderStats = useMemo(() => {
    const boys = learners.filter(l => l.gender === 'male').length;
    const girls = learners.filter(l => l.gender === 'female').length;
    const unspecified = learners.filter(l => !l.gender).length;
    
    return { boys, girls, unspecified };
  }, [learners]);

  // Filter learners by search term and gender
  const filteredLearners = useMemo(() => {
    return learners.filter(learner => {
      const matchesSearch = !debouncedSearch ||
        (learner.fullName || learner.name || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        learner.studentId.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (learner.guardianPhone || learner.parentPhone || '').includes(debouncedSearch) ||
        (learner.guardian || '').toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (learner.sponsor || '').toLowerCase().includes(debouncedSearch.toLowerCase());
      
      const matchesGender = genderFilter === 'all' || learner.gender === genderFilter;
      
      return matchesSearch && matchesGender;
    });
  }, [learners, debouncedSearch, genderFilter]);

  // Selection handlers
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedLearners([]);
    setSelectAll(false);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedLearners([]);
    } else {
      setSelectedLearners(filteredLearners.map(l => l.id));
    }
    setSelectAll(!selectAll);
  };

  const toggleSelectLearner = (learnerId: string) => {
    setSelectedLearners(prev => {
      if (prev.includes(learnerId)) {
        const newSelection = prev.filter(id => id !== learnerId);
        setSelectAll(newSelection.length === filteredLearners.length);
        return newSelection;
      } else {
        const newSelection = [...prev, learnerId];
        setSelectAll(newSelection.length === filteredLearners.length);
        return newSelection;
      }
    });
  };

  const clearSelection = () => {
    setSelectedLearners([]);
    setSelectAll(false);
    setSelectionMode(false);
  };

  // Bulk action handlers
  const handleBulkArchive = () => {
    if (selectedLearners.length === 0 || !onBulkArchive) return;
    
    setConfirmAction({
      type: 'archive',
      action: () => onBulkArchive(selectedLearners)
    });
    setShowConfirmModal(true);
  };

  const handleBulkPermanentDelete = () => {
    if (selectedLearners.length === 0 || !onBulkDelete) return;
    
    setConfirmAction({
      type: 'permanent',
      action: () => onBulkDelete(selectedLearners)
    });
    setShowConfirmModal(true);
  };

  const handleBulkTransfer = () => {
    if (selectedLearners.length === 0 || !onBulkTransfer) return;
    onBulkTransfer(selectedLearners);
    clearSelection();
  };

  // Single learner action handlers
  const handleRemoveClick = (learner: Learner) => {
    const name = learner.fullName || learner.name || 'this learner';
    
    setConfirmAction({
      type: 'archive',
      action: () => onRemoveLearner(learner.id)
    });
    setShowConfirmModal(true);
  };

  const handleHardDeleteClick = (learner: Learner) => {
    if (!onHardDeleteLearner) return;
    
    const name = learner.fullName || learner.name || 'this learner';
    
    setConfirmAction({
      type: 'permanent',
      action: () => onHardDeleteLearner(learner.id)
    });
    setShowConfirmModal(true);
  };

  // Clear filters
  const clearFilters = () => {
    setSearchTerm('');
    setGenderFilter('all');
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 shadow-2xl flex flex-col items-center gap-4">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <p className="text-sm text-slate-600">Loading learners...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      
      <div className="flex min-h-full items-center justify-center p-2 sm:p-4">
        <div className="relative bg-white rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col max-h-[98vh] sm:max-h-[90vh] animate-in fade-in zoom-in duration-200">
          
          {/* ===== HEADER ===== */}
          <div className="flex-shrink-0 space-y-4 border-b border-slate-100 p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">{className}</h2>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  {plural(learners.length, 'learner')}, {genderStats.boys} boys and {genderStats.girls} girls
                  {genderStats.unspecified > 0 && <span className="text-amber-700">, {genderStats.unspecified} without a gender</span>}
                </p>
              </div>
              <IconBtn label="Close" onClick={onClose} className="order-2 -mr-2 sm:order-3"><X size={20} /></IconBtn>
              <div className="order-3 flex w-full flex-wrap gap-2 sm:order-2 sm:w-auto">
                <Btn onClick={toggleSelectionMode} aria-pressed={selectionMode}>{selectionMode ? 'Stop selecting' : <><CheckSquare size={16} /> Select</>}</Btn>
                {onEnrolFaces && <Btn onClick={onEnrolFaces}><ScanFace size={16} /> Faces</Btn>}
                {onDownloadPDF && <Btn onClick={onDownloadPDF}><Download size={16} /> PDF</Btn>}
                <Btn tone="primary" onClick={onAddLearner}><UserPlus size={16} /> Add learner</Btn>
              </div>
            </div>

            {selectionMode && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 px-4 py-3">
                <p className="min-w-0 flex-1 basis-32 text-sm font-semibold text-blue-900">{selectedLearners.length ? `${plural(selectedLearners.length, 'learner')} selected` : 'Tick the learners you want'}</p>
                {selectedLearners.length > 0 && (
                  <>
                    {onBulkTransfer && <Btn size="sm" onClick={handleBulkTransfer}><ArrowRight size={14} /> Transfer</Btn>}
                    {onBulkArchive && <Btn size="sm" onClick={handleBulkArchive}><Archive size={14} /> Archive</Btn>}
                    {onBulkDelete && <Btn size="sm" tone="danger" onClick={handleBulkPermanentDelete}><Trash2 size={14} /> Delete</Btn>}
                    <Btn size="sm" tone="ghost" onClick={clearSelection}>Clear</Btn>
                  </>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name, ID, guardian, phone or sponsor" className="flex-1" />
              <Segmented<typeof genderFilter> label="Gender" value={genderFilter} onChange={setGenderFilter} options={[{ value: 'all', label: 'All', count: learners.length }, { value: 'male', label: 'Boys', count: genderStats.boys }, { value: 'female', label: 'Girls', count: genderStats.girls }]} />
            </div>
          </div>

          {/* ===== LEARNERS LIST - RESPONSIVE DESIGN ===== */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            {filteredLearners.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-slate-100 rounded-full mb-3 sm:mb-4">
                  <Users className="text-slate-400" size={isMobile ? 24 : 32} />
                </div>
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                  {searchTerm || genderFilter !== 'all' ? 'No learners found' : 'No learners in this class'}
                </h3>
                <p className="text-sm text-slate-600 mb-4">
                  {searchTerm || genderFilter !== 'all' 
                    ? 'Try adjusting your search or filters' 
                    : 'Add learners to get started'}
                </p>
                <div className="space-x-2">
                  {(searchTerm || genderFilter !== 'all') && (
                    <button
                      onClick={clearFilters}
                      className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 text-sm"
                    >
                      Clear Filters
                    </button>
                  )}
                  <button
                    onClick={onAddLearner}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 text-sm"
                  >
                    <UserPlus size={16} />
                    Add Learner
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Mobile View - Card Layout */}
                {isMobile ? (
                  <div className="space-y-2">
                    {filteredLearners.map((learner) => {
                      const isSelected = selectedLearners.includes(learner.id);
                      
                      return (
                        <div
                          key={learner.id}
                          className={`bg-white rounded-xl border overflow-hidden ${
                            isSelected ? 'border-blue-500 bg-blue-50/30' : 'border-slate-200'
                          }`}
                        >
                          {/* Selection checkbox for mobile */}
                          {selectionMode && (
                            <div className="px-3 pt-3">
                              <button
                                onClick={() => toggleSelectLearner(learner.id)}
                                className={`w-5 h-5 rounded border flex items-center justify-center ${
                                  isSelected 
                                    ? 'bg-blue-600 border-blue-600 text-white' 
                                    : 'bg-white border-slate-200'
                                }`}
                              >
                                {isSelected && <Check size={14} />}
                              </button>
                            </div>
                          )}

                          {/* Main Card Content */}
                          <div className="p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User size={14} className="text-blue-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-gray-900 text-sm truncate">
                                    {learner.fullName || learner.name || 'N/A'}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    ID: {learner.studentId}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => setExpandedLearnerId(expandedLearnerId === learner.id ? null : learner.id)}
                                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                              >
                                <ChevronRight 
                                  size={16} 
                                  className={`text-slate-500 transition-transform ${expandedLearnerId === learner.id ? 'rotate-90' : ''}`} 
                                />
                              </button>
                            </div>

                            {/* Quick Info Row */}
                            <div className="flex items-center gap-2 ml-10">
                              <GenderBadge gender={learner.gender} />
                              <AgeBadge age={learner.age} />
                            </div>
                          </div>

                          {/* Expanded Details */}
                          {expandedLearnerId === learner.id && (
                            <div className="px-3 pb-3 pt-1 ml-10 border-t border-slate-100">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <Phone size={14} className="text-slate-400" />
                                  <span className="text-sm text-slate-700">
                                    {learner.guardianPhone || learner.parentPhone || 'N/A'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <User size={14} className="text-slate-400" />
                                  <span className="text-sm text-slate-700">
                                    Guardian: {learner.guardian || 'N/A'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Hash size={14} className="text-slate-400" />
                                  <span className="text-sm text-slate-700">
                                    Sponsor: {learner.sponsor || 'N/A'}
                                  </span>
                                </div>
                                
                                {/* Action buttons */}
                                <div className="flex gap-2 mt-3">
                                  {onEditLearner && (
                                    <button
                                      onClick={() => onEditLearner(learner)}
                                      className="flex-1 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1"
                                    >
                                      <Edit size={14} />
                                      Edit
                                    </button>
                                  )}
                                  {onSba && (learner.classType === 'form' || !learner.classType) && (
                                    <button
                                      onClick={() => onSba(learner)}
                                      className="flex-1 py-2 text-blue-700 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1"
                                    >
                                      <ClipboardList size={14} />
                                      SBA
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleRemoveClick(learner)}
                                    className="flex-1 py-2 text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1"
                                  >
                                    <Archive size={14} />
                                    Archive
                                  </button>
                                  {onHardDeleteLearner && (
                                    <button
                                      onClick={() => handleHardDeleteClick(learner)}
                                      className="flex-1 py-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-1"
                                    >
                                      <Trash2 size={14} />
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Tablets and computers: a table */
                  <div className="-mx-3 -mt-3 overflow-x-auto sm:-mx-6 sm:-mt-6">
                    <table className={table.table}>
                      <thead className={table.head}><tr>
                        {selectionMode && <th className={cn(table.th, 'w-10')}><span className="sr-only">Select</span></th>}
                        <th className={table.th}>Learner</th><th className={table.th}>Gender</th><th className={table.th}>Age</th><th className={table.th}>Guardian</th><th className={cn(table.th, 'hidden lg:table-cell')}>Sponsor</th><th className={table.th}><span className="sr-only">Actions</span></th>
                      </tr></thead>
                      <tbody className={table.body}>
                        {filteredLearners.map((learner) => {
                          const isSelected = selectedLearners.includes(learner.id);
                          const name = learner.fullName || learner.name || 'N/A';
                          return (
                            <tr key={learner.id} className={cn(table.row, isSelected && 'bg-blue-50/60')}>
                              {selectionMode && <td className={table.td}><input type="checkbox" aria-label={`Select ${name}`} checked={isSelected} onChange={() => toggleSelectLearner(learner.id)} className="h-4 w-4 rounded accent-blue-600" /></td>}
                              <td className={table.td}><span className="block font-semibold text-slate-900">{name}</span><span className="block text-[13px] text-slate-500">{learner.studentId}</span></td>
                              <td className={table.td}>{learner.gender === 'male' ? 'Boy' : learner.gender === 'female' ? 'Girl' : <span className="text-amber-700">Not set</span>}</td>
                              <td className={cn(table.td, 'tabular-nums')}>{learner.age ?? '—'}</td>
                              <td className={table.td}><span className="block">{learner.guardian || '—'}</span><span className="block text-[13px] text-slate-500">{learner.guardianPhone || learner.parentPhone || <span className="text-amber-700">No phone number</span>}</span></td>
                              <td className={cn(table.td, 'hidden lg:table-cell')}>{learner.sponsor || '—'}</td>
                              <td className={cn(table.td, 'py-1.5')}>
                                <div className="flex justify-end">
                                  {onSba && (learner.classType === 'form' || !learner.classType) && <IconBtn label="SBA: marks from previous school / transfer record" onClick={() => onSba(learner)}><ClipboardList size={17} /></IconBtn>}
                                  {onEditLearner && <IconBtn label="Edit learner" onClick={() => onEditLearner(learner)}><Edit size={17} /></IconBtn>}
                                  <IconBtn label="Archive learner" onClick={() => handleRemoveClick(learner)}><Archive size={17} /></IconBtn>
                                  {onHardDeleteLearner && <IconBtn label="Permanently delete" danger onClick={() => handleHardDeleteClick(learner)}><Trash2 size={17} /></IconBtn>}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ===== FOOTER ===== */}
          <div className="flex flex-shrink-0 items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-6">
            <p className="text-[13px] text-slate-500">{filteredLearners.length} of {plural(learners.length, 'learner')}</p>
            <Btn onClick={onClose}>Close</Btn>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && confirmAction && (
        <ConfirmationModal
          isOpen={showConfirmModal}
          onClose={() => {
            setShowConfirmModal(false);
            setConfirmAction(null);
          }}
          onConfirm={() => {
            confirmAction.action();
            clearSelection();
          }}
          title={confirmAction.type === 'permanent' ? 'Permanently Delete?' : 'Archive Learner?'}
          message={
            confirmAction.type === 'permanent'
              ? `Are you sure you want to permanently delete ${selectedLearners.length > 1 ? `${selectedLearners.length} learners` : 'this learner'}? This action CANNOT be undone.`
              : `Are you sure you want to archive ${selectedLearners.length > 1 ? `${selectedLearners.length} learners` : 'this learner'}? They will be removed from this class but their data will be preserved.${onSba ? ' If a learner is leaving on transfer, print their SBA record first (SBA button) and give it to them.' : ''}`
          }
          type={confirmAction.type}
        />
      )}
    </div>
  );
};
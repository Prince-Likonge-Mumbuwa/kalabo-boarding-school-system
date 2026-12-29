// @/pages/admin/ClassManagement.tsx - Updated for Date of Birth migration
import { SCHOOL_NAME_CAPS } from '@/lib/school';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Btn, Card, Empty, Filters, IconBtn, Page, PageHead, PageSkeleton, PickList, plural, SearchBox, Segmented, table } from '@/components/admin/kit';
import { cn } from '@/lib/utils';
import { useSchoolClasses } from '@/hooks/useSchoolClasses';
import { useSchoolLearners } from '@/hooks/useSchoolLearners';
import { useSchoolTeachers } from '@/hooks/useSchoolTeachers';
import { useAuth } from '@/hooks/useAuth';
import { useState, useMemo } from 'react';
import { AlertCircle, CheckSquare, Edit, GraduationCap, Loader2, Plus, School, Trash2, Upload, Users, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { Class, Learner } from '@/types/school';

// Import modal components
import { CreateClassModal } from '@/components/CreateClassModal';
import { CSVImportModal } from '@/components/CSVImportModal';
import { IndividualLearnerModal } from '@/components/IndividualLearnerModal';
import { LearnersListView } from '@/components/LearnersListView';
import { TeachersListView } from '@/components/TeachersListView';
import { SuccessModal } from '@/components/SuccessModal';
import { CaptureFaceNowButton, LearnerFaceDialog, type FaceLearner } from '@/components/face/LearnerFace';
import { ClassFaceEnrolment } from '@/components/face/ClassFaceEnrolment';
import { useFaceAccess } from '@/hooks/useFaceRecognition';
import { EditLearnerModal } from '@/components/EditLearnerModal';
import { PDFDownloadModal } from '@/components/PDFDownloadModal';
import { BulkActionsModal } from '@/components/BulkActionsModal';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { EditClassModal } from '@/components/EditClassModal';
import { LearnerSbaDialog } from '@/components/sba/LearnerSbaDialog';

// Type assertion for classes with stats
type ClassWithStats = Class & {
  learnerStats?: {
    classPrefix?: string;
    nextStudentIndex?: number;
    total?: number;
    byGender?: { boys: number; girls: number };
  };
  genderStats?: {
    boys: number;
    girls: number;
    unspecified: number;
    boysPercentage: number;
    girlsPercentage: number;
  };
};

// Selection item type
type SelectableItem = {
  id: string;
  type: 'class' | 'learner';
  data: any;
};

// ✅ Payload shape for single-learner add (matches IndividualLearnerModal + service)
type AddLearnerPayload = {
  fullName: string;
  address: string;
  dateOfFirstEntry: string;
  gender: 'male' | 'female';
  guardian: string;
  sponsor: string;
  guardianPhone: string;

  // ✅ Preferred: ISO "YYYY-MM-DD"
  dateOfBirth?: string;
  // ⚠️ Legacy fallback (still accepted by the service)
  birthYear?: number;

  // Optional advanced fields
  preferredName?: string;
  alternativeGuardian?: string;
  alternativeGuardianPhone?: string;
  previousSchool?: string;
  medicalNotes?: string;
  allergies?: string[];
};

export default function ClassManagement() {
  const { user } = useAuth();
  const isUserAdmin = user?.userType === 'admin';

  // State for search and filters
  const [searchTerm, setSearchTerm] = useState('');
  const [yearFilter, setYearFilter] = useState<number | null>(null);
  // Learner whose SBA transfer dialog is open (transfer in / print record)
  const [sbaLearner, setSbaLearner] = useState<Learner | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // State for selection mode
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState<SelectableItem[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // State for modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditClassModal, setShowEditClassModal] = useState(false);
  const [showCSVImportModal, setShowCSVImportModal] = useState(false);
  const [showIndividualLearnerModal, setShowIndividualLearnerModal] = useState(false);
  const [showLearnersListModal, setShowLearnersListModal] = useState(false);
  const [showTeachersListModal, setShowTeachersListModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showEditLearnerModal, setShowEditLearnerModal] = useState(false);
  const [showPDFModal, setShowPDFModal] = useState(false);
  const [showBulkActionsModal, setShowBulkActionsModal] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);

  // State for confirmation modal
  const [confirmationConfig, setConfirmationConfig] = useState<{
    title: string;
    message: string;
    type: 'delete' | 'archive' | 'transfer' | 'hardDelete';
    onConfirm: () => Promise<void>;
    confirmText?: string;
    cancelText?: string;
  } | null>(null);

  // State for selected items
  const [selectedClass, setSelectedClass] = useState<ClassWithStats | null>(null);
  const [selectedLearner, setSelectedLearner] = useState<any>(null);
  const [csvImportType, setCSVImportType] = useState<'learners' | 'classes'>('classes');

  // State for bulk transfer
  const [bulkTransferData, setBulkTransferData] = useState<{
    learnerIds: string[];
    fromClassId: string;
  } | null>(null);

  // State for success modal data
  const [faceLearner, setFaceLearner] = useState<FaceLearner | null>(null);
  const [showFaceEnrolment, setShowFaceEnrolment] = useState(false);
  const faceAccess = useFaceAccess();
  const [successData, setSuccessData] = useState<{
    title: string;
    message: string;
    studentId?: string;
    studentName?: string;
    className?: string;
    actionType: 'add' | 'import' | 'update' | 'edit' | 'delete' | 'bulk' | 'hardDelete';
    importedCount?: number;
    studentIds?: string[];
    deletedCount?: number;
    learnerId?: string;
  } | null>(null);

  // Build filters object
  const filters = useMemo(() => {
    const baseFilters: any = {
      isActive: true,
    };

    if (yearFilter !== null) {
      baseFilters.year = yearFilter;
    }

    return baseFilters;
  }, [yearFilter]);

  // Use the hooks with proper filters
  const {
    classes,
    isLoading: classesLoading,
    isFetching: classesFetching,
    isError: classesError,
    error: classesErrorMessage,
    isCreatingClass,
    isImportingClasses,
    isUpdatingClass,
    isDeletingClass,
    createClass,
    bulkImportClasses,
    updateClass,
    deleteClass,
    refreshLearnerStats,
    refetch: refetchClasses,
  } = useSchoolClasses(filters);

  // Cast classes to include stats
  const classesWithStats = classes as ClassWithStats[];

  const {
    learners: classLearners,
    isLoading: learnersLoading,
    isAddingLearner,
    isImportingLearners,
    isUpdatingLearner,
    isRemovingLearner,
    isHardDeletingLearner,
    addEnhancedLearner,
    bulkImportLearners,
    removeLearner,
    hardDeleteLearner,
    updateLearner,
    transferLearner,
    refetch: refetchLearners,
  } = useSchoolLearners(selectedClass?.id);

  const {
    classTeachers,
    isLoading: teachersLoading,
  } = useSchoolTeachers(selectedClass?.id);

  const debouncedSearch = useDebounce(searchTerm, 300);

  // Filter classes client-side for search
  const filteredClasses = useMemo(() => {
    if (!debouncedSearch) return classesWithStats;
    return classesWithStats.filter((cls) =>
      cls.name.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
  }, [classesWithStats, debouncedSearch]);

  // Calculate total learners
  const totalLearners = useMemo(() => {
    return classesWithStats.reduce((sum, cls) => sum + cls.students, 0);
  }, [classesWithStats]);

  // ==================== SELECTION HANDLERS ====================
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedItems([]);
    setSelectAll(false);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedItems([]);
    } else {
      const allSelectable = filteredClasses.map((cls) => ({
        id: cls.id,
        type: 'class' as const,
        data: cls,
      }));
      setSelectedItems(allSelectable);
    }
    setSelectAll(!selectAll);
  };

  const toggleSelectItem = (item: SelectableItem) => {
    setSelectedItems((prev) => {
      const exists = prev.some((i) => i.id === item.id && i.type === item.type);
      if (exists) {
        const newItems = prev.filter((i) => !(i.id === item.id && i.type === item.type));
        setSelectAll(newItems.length === filteredClasses.length);
        return newItems;
      } else {
        const newItems = [...prev, item];
        setSelectAll(newItems.length === filteredClasses.length);
        return newItems;
      }
    });
  };

  const clearSelection = () => {
    setSelectedItems([]);
    setSelectAll(false);
    setSelectionMode(false);
  };

  // ==================== VIEW HANDLERS ====================
  const handleViewClassLearners = (classId: string) => {
    const selected = classesWithStats.find((c) => c.id === classId) || null;
    setSelectedClass(selected);
    setShowLearnersListModal(true);
  };

  const handleViewClassTeachers = (classId: string) => {
    const selected = classesWithStats.find((c) => c.id === classId) || null;
    setSelectedClass(selected);
    setShowTeachersListModal(true);
  };

  // ==================== CLASS CRUD ====================
  const handleCreateClass = async (data: { name: string; year: number }) => {
    try {
      if (!isUserAdmin) {
        alert('Only administrators can create classes.');
        return;
      }

      await createClass(data);
      setYearFilter(data.year);

      setSuccessData({
        title: 'Class Created Successfully!',
        message: `${data.name} has been created for the year ${data.year}.`,
        actionType: 'add',
        className: data.name,
      });
      setShowSuccessModal(true);
      setShowCreateModal(false);
    } catch (error: any) {
      console.error('Error creating class:', error);
      alert(`Error: ${error.message || 'Failed to create class'}`);
    }
  };

  const handleUpdateClass = async (classId: string, updates: Partial<Class>) => {
    try {
      if (!isUserAdmin) {
        alert('Only administrators can update classes.');
        return;
      }

      await updateClass({ classId, updates });

      if (updates.type || updates.level || updates.section) {
        await refreshLearnerStats(classId);
      }

      setSuccessData({
        title: 'Class Updated Successfully!',
        message: `Class has been updated.`,
        actionType: 'edit',
      });
      setShowSuccessModal(true);
      setShowEditClassModal(false);
      setSelectedClass(null);
    } catch (error: any) {
      console.error('Error updating class:', error);
      alert(`Error: ${error.message || 'Failed to update class'}`);
    }
  };

  const handleDeleteClass = async (classId: string, className: string) => {
    try {
      if (!isUserAdmin) {
        alert('Only administrators can delete classes.');
        return;
      }

      const classToDelete = classesWithStats.find((c) => c.id === classId);
      if (classToDelete && classToDelete.students > 0) {
        alert(
          `Cannot delete ${className} because it has ${classToDelete.students} learners. Please transfer or delete all learners first.`
        );
        return;
      }

      setConfirmationConfig({
        title: 'Delete Class',
        message: `Are you sure you want to permanently delete ${className}? This action cannot be undone.`,
        type: 'hardDelete',
        confirmText: 'Delete Permanently',
        cancelText: 'Cancel',
        onConfirm: async () => {
          try {
            await deleteClass(classId);

            setSuccessData({
              title: 'Class Deleted',
              message: `${className} has been permanently deleted.`,
              actionType: 'hardDelete',
            });
            setShowSuccessModal(true);
            setShowConfirmationModal(false);
            await refetchClasses();
          } catch (error: any) {
            console.error('Error deleting class:', error);
            alert(error.message || 'Failed to delete class. Please try again.');
          }
        },
      });
      setShowConfirmationModal(true);
    } catch (error: any) {
      console.error('Error deleting class:', error);
      alert(`Error: ${error.message || 'Failed to delete class'}`);
    }
  };

  const handleBulkDeleteClasses = async () => {
    const classItems = selectedItems.filter((item) => item.type === 'class');

    if (classItems.length === 0) return;

    const classesWithLearners = classItems.filter((item) => item.data.students > 0);

    if (classesWithLearners.length > 0) {
      alert(
        `${classesWithLearners.length} selected class(es) have learners. Please transfer or delete learners first.`
      );
      return;
    }

    setConfirmationConfig({
      title: 'Delete Multiple Classes',
      message: `Are you sure you want to permanently delete ${classItems.length} class(es)? This action cannot be undone.`,
      type: 'hardDelete',
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          let successCount = 0;
          let errorCount = 0;

          for (const item of classItems) {
            try {
              await deleteClass(item.id);
              successCount++;
            } catch (error) {
              console.error(`Failed to delete class ${item.id}:`, error);
              errorCount++;
            }
          }

          setSuccessData({
            title: 'Classes Deleted',
            message: `${successCount} class(es) deleted successfully.${
              errorCount > 0 ? ` ${errorCount} failed.` : ''
            }`,
            actionType: 'bulk',
            deletedCount: successCount,
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          clearSelection();
          await refetchClasses();
        } catch (error) {
          console.error('Error bulk deleting classes:', error);
          alert('Failed to delete some classes. Please try again.');
        }
      },
    });
    setShowConfirmationModal(true);
  };

  // ==================== CSV IMPORT ====================
  const handleCSVImport = async (data: any[]) => {
    try {
      if (!isUserAdmin) {
        alert('Only administrators can import data.');
        return;
      }

      if (csvImportType === 'classes') {
        const result = await bulkImportClasses(data);
        setSuccessData({
          title: 'Classes Imported Successfully!',
          message: `Successfully imported ${result.success} classes.`,
          actionType: 'import',
          importedCount: result.success,
          studentIds: [],
        });
        setShowSuccessModal(true);
        setShowCSVImportModal(false);
        setYearFilter(null);
      } else if (csvImportType === 'learners' && selectedClass) {
        const result = await bulkImportLearners({
          classId: selectedClass.id,
          learnersData: data,
        });

        setSuccessData({
          title: 'Learners Imported Successfully!',
          message: `Successfully imported ${result.success} learners into ${selectedClass.name}.`,
          actionType: 'import',
          importedCount: result.success,
          className: selectedClass.name,
          studentIds: result.studentIds || [],
        });
        setShowSuccessModal(true);
        setShowCSVImportModal(false);
      }
    } catch (error: any) {
      console.error('Import error:', error);
      alert(`Import failed: ${error.message || 'Failed to import data'}`);
    }
  };

  // ==================== INDIVIDUAL LEARNER ====================
  /**
   * ✅ Updated to accept dateOfBirth (preferred) OR birthYear (legacy).
   * Forwards straight to addEnhancedLearner, which handles both.
   */
  const handleAddIndividualLearner = async (
    data: AddLearnerPayload
  ): Promise<{ studentId: string }> => {
    if (!selectedClass) throw new Error('No class selected');

    try {
      if (!isUserAdmin) {
        throw new Error('Only administrators can add learners.');
      }

      const result = await addEnhancedLearner({
        ...data,
        classId: selectedClass.id,
      });

      setSuccessData({
        title: 'Learner Added Successfully!',
        message: `${data.fullName} has been added to ${selectedClass.name}.`,
        studentId: result.studentId,
        learnerId: (result as { learnerId?: string }).learnerId,
        studentName: data.fullName,
        className: selectedClass.name,
        actionType: 'add',
      });
      setShowSuccessModal(true);
      setShowIndividualLearnerModal(false);

      return result;
    } catch (error: any) {
      console.error('Add learner error:', error);
      throw error;
    }
  };

  // ==================== LEARNER UPDATE ====================
  /**
   * ✅ The EditLearnerModal now sends `dateOfBirth` in its payload.
   * The service recomputes birthYear + age automatically.
   */
  const handleUpdateLearner = async (learnerId: string, data: any) => {
    try {
      await updateLearner({ learnerId, updates: data });

      setSuccessData({
        title: 'Learner Updated Successfully!',
        message: `${data.fullName || 'Learner'} information has been updated.`,
        actionType: 'edit',
        studentName: data.fullName,
      });
      setShowSuccessModal(true);
      setShowEditLearnerModal(false);
      setSelectedLearner(null);

      await refetchLearners();
    } catch (error: any) {
      console.error('Update learner error:', error);
      alert(`Error: ${error.message || 'Failed to update learner'}`);
    }
  };

  // ==================== LEARNER REMOVE / ARCHIVE ====================
  const handleRemoveLearner = async (learnerId: string) => {
    if (!selectedClass) return;

    const learner = classLearners.find((l) => l.id === learnerId);
    const learnerName = learner?.fullName || learner?.name || 'this learner';

    setConfirmationConfig({
      title: 'Archive Learner',
      message: `Are you sure you want to archive ${learnerName}? They will be removed from ${selectedClass.name} but their data will be preserved.`,
      type: 'archive',
      confirmText: 'Archive',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          await removeLearner({ learnerId, classId: selectedClass.id });

          setSuccessData({
            title: 'Learner Archived',
            message: `${learnerName} has been archived from ${selectedClass.name}.`,
            actionType: 'update',
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          await refetchLearners();
          await refreshLearnerStats(selectedClass.id);
        } catch (error: any) {
          console.error('Archive learner error:', error);
          alert(`Error: ${error.message || 'Failed to archive learner'}`);
        }
      },
    });
    setShowConfirmationModal(true);
  };

  // ==================== LEARNER HARD DELETE ====================
  const handleHardDeleteLearner = async (learnerId: string) => {
    if (!selectedClass) return;

    const learner = classLearners.find((l) => l.id === learnerId);
    const learnerName = learner?.fullName || learner?.name || 'this learner';

    setConfirmationConfig({
      title: 'Permanently Delete Learner',
      message: `Are you sure you want to permanently delete ${learnerName}? This action cannot be undone.`,
      type: 'hardDelete',
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          await hardDeleteLearner({ learnerId, classId: selectedClass.id });

          setSuccessData({
            title: 'Learner Deleted',
            message: `${learnerName} has been permanently deleted.`,
            actionType: 'hardDelete',
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          await refetchLearners();
          await refreshLearnerStats(selectedClass.id);
        } catch (error: any) {
          console.error('Hard delete learner error:', error);
          alert(`Error: ${error.message || 'Failed to delete learner'}`);
        }
      },
    });
    setShowConfirmationModal(true);
  };

  // ==================== BULK LEARNER OPERATIONS ====================
  const handleBulkDeleteLearners = async (learnerIds: string[]) => {
    if (!selectedClass) return;

    setConfirmationConfig({
      title: 'Permanently Delete Multiple Learners',
      message: `Are you sure you want to permanently delete ${learnerIds.length} learners from ${selectedClass.name}? This action cannot be undone.`,
      type: 'hardDelete',
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          let successCount = 0;
          let errorCount = 0;

          for (const learnerId of learnerIds) {
            try {
              await hardDeleteLearner({ learnerId, classId: selectedClass.id });
              successCount++;
            } catch (error) {
              console.error(`Failed to delete learner ${learnerId}:`, error);
              errorCount++;
            }
          }

          setSuccessData({
            title: 'Learners Deleted',
            message: `${successCount} learners deleted successfully.${
              errorCount > 0 ? ` ${errorCount} failed.` : ''
            }`,
            actionType: 'bulk',
            deletedCount: successCount,
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          await refetchLearners();
          await refreshLearnerStats(selectedClass.id);
        } catch (error: any) {
          console.error('Bulk delete learners error:', error);
          alert(`Error: ${error.message || 'Failed to delete learners'}`);
        }
      },
    });
    setShowConfirmationModal(true);
  };

  const handleBulkArchiveLearners = async (learnerIds: string[]) => {
    if (!selectedClass) return;

    setConfirmationConfig({
      title: 'Archive Multiple Learners',
      message: `Are you sure you want to archive ${learnerIds.length} learners from ${selectedClass.name}?`,
      type: 'archive',
      confirmText: 'Archive',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          let successCount = 0;
          let errorCount = 0;

          for (const learnerId of learnerIds) {
            try {
              await removeLearner({ learnerId, classId: selectedClass.id });
              successCount++;
            } catch (error) {
              console.error(`Failed to archive learner ${learnerId}:`, error);
              errorCount++;
            }
          }

          setSuccessData({
            title: 'Learners Archived',
            message: `${successCount} learners archived successfully.${
              errorCount > 0 ? ` ${errorCount} failed.` : ''
            }`,
            actionType: 'bulk',
            deletedCount: successCount,
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          await refetchLearners();
          await refreshLearnerStats(selectedClass.id);
        } catch (error: any) {
          console.error('Bulk archive learners error:', error);
          alert(`Error: ${error.message || 'Failed to archive learners'}`);
        }
      },
    });
    setShowConfirmationModal(true);
  };

  const handleBulkTransferLearners = async (learnerIds: string[], targetClassId: string) => {
    if (!selectedClass) return;

    const targetClass = classesWithStats.find((c) => c.id === targetClassId);

    setConfirmationConfig({
      title: 'Transfer Learners',
      message: `Are you sure you want to transfer ${learnerIds.length} learners from ${selectedClass.name} to ${targetClass?.name}?`,
      type: 'transfer',
      confirmText: 'Transfer',
      cancelText: 'Cancel',
      onConfirm: async () => {
        try {
          let successCount = 0;
          let errorCount = 0;

          for (const learnerId of learnerIds) {
            try {
              await transferLearner({
                learnerId,
                fromClassId: selectedClass.id,
                toClassId: targetClassId,
              });
              successCount++;
            } catch (error) {
              console.error(`Failed to transfer learner ${learnerId}:`, error);
              errorCount++;
            }
          }

          setSuccessData({
            title: 'Learners Transferred',
            message: `${successCount} learners transferred to ${targetClass?.name}.${
              errorCount > 0 ? ` ${errorCount} failed.` : ''
            }`,
            actionType: 'bulk',
          });
          setShowSuccessModal(true);
          setShowConfirmationModal(false);
          setShowBulkActionsModal(false);
          await refetchLearners();
          await refreshLearnerStats(selectedClass.id);
          await refreshLearnerStats(targetClassId);
        } catch (error: any) {
          console.error('Bulk transfer learners error:', error);
          alert(`Error: ${error.message || 'Failed to transfer learners'}`);
        }
      },
    });
    setShowConfirmationModal(true);
  };

  // ==================== EDIT LEARNER ====================
  const handleEditLearner = (learner: any) => {
    setSelectedLearner(learner);
    setShowEditLearnerModal(true);
  };

  // ==================== PDF ====================
  const handleDownloadPDF = async (
    format: 'simple' | 'detailed' | 'summary',
    includeStats: boolean
  ) => {
    if (!selectedClass) return;

    try {
      const { generateClassListPDF } = await import('@/utils/pdfGenerator');

      await generateClassListPDF({
        classId: selectedClass.id,
        className: selectedClass.name,
        learners: classLearners,
        format,
        includeStats,
        schoolName: SCHOOL_NAME_CAPS,
        academicYear: selectedClass.year.toString(),
      });

      setShowPDFModal(false);
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  // Generate years for filter
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  const clearFilters = () => {
    setSearchTerm('');
    setYearFilter(null);

  };

  const getNextStudentIdPreview = (cls: ClassWithStats) => {
    if (!cls.learnerStats?.classPrefix) return null;
    const nextIndex = cls.learnerStats.nextStudentIndex || 1;
    return `${cls.learnerStats.classPrefix}_${nextIndex.toString().padStart(3, '0')}`;
  };

  if (classesError)
    return (
      <DashboardLayout activeTab="classes">
        <Page><Card><Empty icon={<AlertCircle size={22} />} title="The classes could not be loaded" action={<Btn tone="primary" onClick={() => refetchClasses()}>Try again</Btn>}>{classesErrorMessage?.message || 'Check the connection.'}</Empty></Card></Page>
      </DashboardLayout>
    );
  if (classesLoading)
    return <DashboardLayout activeTab="classes"><Page><PageHead title="Class Management" /><PageSkeleton /></Page></DashboardLayout>;

  return (
    <>
      <DashboardLayout activeTab="classes">
        <Page>
          {/* ===== HEADER ===== */}
          <PageHead title="Class Management" about={<span className="inline-flex flex-wrap items-center gap-2"><strong className="font-semibold text-slate-900">{plural(classesWithStats.length, 'class', 'classes')}</strong> {plural(totalLearners, 'learner')} in all{classesFetching && <span className="inline-flex items-center gap-1.5 text-[13px] text-blue-700"><Loader2 size={13} className="animate-spin" /> updating</span>}</span>}>
            {isUserAdmin && (
              <>
                <Btn onClick={toggleSelectionMode} aria-pressed={selectionMode}>{selectionMode ? <><X size={16} /> Stop selecting</> : <><CheckSquare size={16} /> Select</>}</Btn>
                <Btn busy={isImportingClasses} onClick={() => { setCSVImportType('classes'); setShowCSVImportModal(true); }}>{!isImportingClasses && <Upload size={16} />} Import</Btn>
                <Btn tone="primary" busy={isCreatingClass} onClick={() => setShowCreateModal(true)}>{!isCreatingClass && <Plus size={16} />} New class</Btn>
              </>
            )}
          </PageHead>

          <Filters>
            <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Find a class" className="sm:w-72" />
            <PickList label="Year" className="sm:w-36" value={yearFilter ?? ''} onChange={(e) => setYearFilter(e.target.value ? parseInt(e.target.value) : null)}>
              <option value="">All years</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </PickList>
            {(searchTerm || yearFilter) && <button type="button" onClick={clearFilters} className="h-9 text-left text-[13px] font-semibold text-blue-700 hover:underline">Clear</button>}
            <div className="hidden sm:ml-auto sm:block">
              <Segmented<'grid' | 'list'> label="View" value={viewMode} onChange={setViewMode} options={[{ value: 'grid', label: 'Cards' }, { value: 'list', label: 'List' }]} />
            </div>
          </Filters>

          {/* What to do with the ticked classes */}
          {selectionMode && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-blue-50 px-4 py-3 sm:px-5">
              <p className="min-w-0 flex-1 text-sm font-semibold text-blue-900">{selectedItems.length ? `${plural(selectedItems.length, 'class', 'classes')} selected` : 'Tick the classes you want'}</p>
              <Btn size="sm" onClick={toggleSelectAll}>{selectAll ? 'Untick all' : 'Tick all'}</Btn>
              {selectedItems.length > 0 && <Btn size="sm" tone="danger" onClick={handleBulkDeleteClasses}><Trash2 size={14} /> Delete</Btn>}
            </div>
          )}

          {/* ===== CLASSES ===== */}
          {filteredClasses.length === 0 ? (
            <Card>
              {searchTerm || yearFilter
                ? <Empty icon={<School size={22} />} title="No class matches" action={<Btn onClick={clearFilters}>Show all classes</Btn>} />
                : <Empty icon={<School size={22} />} title="No classes yet" action={isUserAdmin ? <Btn tone="primary" onClick={() => setShowCreateModal(true)}><Plus size={16} /> New class</Btn> : undefined}>Create the first class, then add its learners.</Empty>}
            </Card>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 min-[1700px]:grid-cols-4">
              {filteredClasses.map((cls) => {
                const isSelected = selectedItems.some((item) => item.id === cls.id && item.type === 'class');
                const boys = cls.genderStats?.boys ?? 0;
                const girls = cls.genderStats?.girls ?? 0;
                return (
                  <section key={cls.id} aria-label={cls.name} className={cn('flex flex-col rounded-2xl border bg-white transition', isSelected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200')}>
                    <div className="flex items-start gap-3 px-4 pt-4 sm:px-5">
                      {selectionMode && <input type="checkbox" aria-label={`Select ${cls.name}`} checked={isSelected} onChange={() => toggleSelectItem({ id: cls.id, type: 'class', data: cls })} className="mt-1 h-5 w-5 rounded accent-blue-600" />}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-lg font-bold leading-snug tracking-tight text-gray-900">{cls.name}</h3>
                        <p className="text-[13px] text-slate-500">{cls.year}{cls.learnerStats?.classPrefix && `, next ID ${getNextStudentIdPreview(cls)}`}</p>
                      </div>
                      {isUserAdmin && !selectionMode && (
                        <div className="-mr-2 -mt-1 flex">
                          <IconBtn label={`Edit ${cls.name}`} onClick={() => { setSelectedClass(cls); setShowEditClassModal(true); }}><Edit size={17} /></IconBtn>
                          <IconBtn label={`Delete ${cls.name}`} danger disabled={isDeletingClass} onClick={() => handleDeleteClass(cls.id, cls.name)}><Trash2 size={17} /></IconBtn>
                        </div>
                      )}
                    </div>
                    <div className="px-4 pb-4 pt-4 sm:px-5">
                      <p className="flex items-baseline gap-2"><span className="text-[28px] font-bold leading-none tabular-nums text-gray-900">{cls.students}</span><span className="text-[13px] text-slate-500">{cls.students === 1 ? 'learner' : 'learners'}</span></p>
                      {cls.genderStats && (
                        <>
                          <span className="mt-3 flex h-2 gap-[2px] overflow-hidden rounded-full bg-slate-100">{boys + girls > 0 && <><span className="bg-blue-600" style={{ width: `${(boys / (boys + girls)) * 100}%` }} /><span className="flex-1 bg-orange-500" /></>}</span>
                          <p className="mt-2 flex justify-between text-[13px] text-slate-600"><span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-blue-600" />{boys} boys</span><span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-orange-500" />{girls} girls</span></p>
                        </>
                      )}
                    </div>
                    <div className="mt-auto grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 text-sm font-semibold text-blue-700">
                      <button type="button" onClick={() => handleViewClassLearners(cls.id)} className="flex h-12 items-center justify-center gap-2 rounded-bl-2xl transition hover:bg-blue-50"><Users size={16} /> Learners</button>
                      <button type="button" onClick={() => handleViewClassTeachers(cls.id)} className="flex h-12 items-center justify-center gap-2 rounded-br-2xl transition hover:bg-blue-50"><GraduationCap size={17} /> Teachers</button>
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className={table.table}>
                  <thead className={table.head}><tr>
                    {selectionMode && <th className={table.th}><input type="checkbox" aria-label="Select all classes" checked={selectAll} onChange={toggleSelectAll} className="h-4 w-4 rounded accent-blue-600" /></th>}
                    <th className={table.th}>Class</th><th className={table.th}>Year</th><th className={`${table.th} text-right`}>Learners</th><th className={`${table.th} text-right`}>Boys</th><th className={`${table.th} text-right`}>Girls</th><th className={table.th}>ID prefix</th><th className={table.th}><span className="sr-only">Actions</span></th>
                  </tr></thead>
                  <tbody className={table.body}>
                    {filteredClasses.map((cls) => {
                      const isSelected = selectedItems.some((item) => item.id === cls.id && item.type === 'class');
                      return (
                        <tr key={cls.id} className={cn(table.row, isSelected && 'bg-blue-50/60')}>
                          {selectionMode && <td className={table.td}><input type="checkbox" aria-label={`Select ${cls.name}`} checked={isSelected} onChange={() => toggleSelectItem({ id: cls.id, type: 'class', data: cls })} className="h-4 w-4 rounded accent-blue-600" /></td>}
                          <td className={cn(table.td, 'whitespace-nowrap font-semibold text-slate-900')}>{cls.name}</td>
                          <td className={table.td}>{cls.year}</td>
                          <td className={cn(table.td, 'text-right font-semibold tabular-nums text-slate-900')}>{cls.students}</td>
                          <td className={cn(table.td, 'text-right tabular-nums')}>{cls.genderStats?.boys ?? '—'}</td>
                          <td className={cn(table.td, 'text-right tabular-nums')}>{cls.genderStats?.girls ?? '—'}</td>
                          <td className={table.td}>{cls.learnerStats?.classPrefix || '—'}</td>
                          <td className={cn(table.td, 'py-1.5')}>
                            <div className="flex justify-end">
                              <Btn size="sm" tone="ghost" onClick={() => handleViewClassLearners(cls.id)}>Learners</Btn>
                              <Btn size="sm" tone="ghost" onClick={() => handleViewClassTeachers(cls.id)}>Teachers</Btn>
                              {isUserAdmin && (
                                <>
                                  <IconBtn label={`Edit ${cls.name}`} onClick={() => { setSelectedClass(cls); setShowEditClassModal(true); }}><Edit size={16} /></IconBtn>
                                  <IconBtn label={`Delete ${cls.name}`} danger disabled={isDeletingClass} onClick={() => handleDeleteClass(cls.id, cls.name)}><Trash2 size={16} /></IconBtn>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </Page>
      </DashboardLayout>

      {/* ==================== MODALS ==================== */}
      <CreateClassModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateClass}
        isLoading={isCreatingClass}
      />

      {selectedClass && (
        <EditClassModal
          isOpen={showEditClassModal}
          onClose={() => {
            setShowEditClassModal(false);
            setSelectedClass(null);
          }}
          onUpdate={(updates) => handleUpdateClass(selectedClass.id, updates)}
          classData={selectedClass}
          isLoading={isUpdatingClass}
        />
      )}

      <CSVImportModal
        isOpen={showCSVImportModal}
        onClose={() => {
          setShowCSVImportModal(false);
          setSelectedClass(null);
        }}
        onImport={handleCSVImport}
        type={csvImportType}
        currentClass={selectedClass?.name}
        isLoading={csvImportType === 'classes' ? isImportingClasses : isImportingLearners}
      />

      {selectedClass && (
        <IndividualLearnerModal
          isOpen={showIndividualLearnerModal}
          onClose={() => setShowIndividualLearnerModal(false)}
          onSubmit={handleAddIndividualLearner}
          className={selectedClass.name}
          classId={selectedClass.id}
          classPrefix={selectedClass.learnerStats?.classPrefix}
          nextStudentIndex={selectedClass.learnerStats?.nextStudentIndex}
          isLoading={isAddingLearner}
        />
      )}

      {selectedClass && showLearnersListModal && (
        <LearnersListView
          classId={selectedClass.id}
          className={selectedClass.name}
          learners={classLearners}
          isLoading={learnersLoading}
          onAddLearner={() => {
            setShowLearnersListModal(false);
            setShowIndividualLearnerModal(true);
          }}
          onEditLearner={handleEditLearner}
          onSba={setSbaLearner}
          onRemoveLearner={handleRemoveLearner}
          onHardDeleteLearner={handleHardDeleteLearner}
          onBulkDelete={handleBulkDeleteLearners}
          onBulkArchive={handleBulkArchiveLearners}
          onBulkTransfer={(learnerIds) => {
            setBulkTransferData({ learnerIds, fromClassId: selectedClass.id });
            setShowLearnersListModal(false);
            setShowBulkActionsModal(true);
          }}
          onDownloadPDF={() => {
            setShowLearnersListModal(false);
            setShowPDFModal(true);
          }}
          onEnrolFaces={faceAccess.canUse ? () => {
            setShowLearnersListModal(false);
            setShowFaceEnrolment(true);
          } : undefined}
          onClose={() => setShowLearnersListModal(false)}
        />
      )}

      {selectedClass && showFaceEnrolment && (
        <ClassFaceEnrolment
          open
          onOpenChange={o => { if (!o) { setShowFaceEnrolment(false); setShowLearnersListModal(true); } }}
          classId={selectedClass.id}
          className={selectedClass.name}
          learners={classLearners.map(l => ({ id: l.id, studentId: l.studentId, fullName: l.fullName, status: l.status }))}
        />
      )}

      {selectedClass && showTeachersListModal && (
        <TeachersListView
          classId={selectedClass.id}
          className={selectedClass.name}
          teachers={classTeachers}
          isLoading={teachersLoading}
          onClose={() => setShowTeachersListModal(false)}
        />
      )}

      {selectedClass && showEditLearnerModal && selectedLearner && (
        <EditLearnerModal
          isOpen={showEditLearnerModal}
          onClose={() => {
            setShowEditLearnerModal(false);
            setSelectedLearner(null);
          }}
          onSubmit={(data) => handleUpdateLearner(selectedLearner.id, data)}
          learner={selectedLearner}
          className={selectedClass.name}
          isLoading={isUpdatingLearner}
        />
      )}

      {selectedClass && showPDFModal && (
        <PDFDownloadModal
          isOpen={showPDFModal}
          onClose={() => setShowPDFModal(false)}
          onDownload={handleDownloadPDF}
          className={selectedClass.name}
          learnerCount={classLearners.length}
        />
      )}

      {selectedClass && showBulkActionsModal && bulkTransferData && (
        <BulkActionsModal
          isOpen={showBulkActionsModal}
          onClose={() => {
            setShowBulkActionsModal(false);
            setBulkTransferData(null);
          }}
          onTransfer={(targetClassId) =>
            handleBulkTransferLearners(bulkTransferData.learnerIds, targetClassId)
          }
          classes={classesWithStats}
          currentClass={selectedClass}
          learnerCount={bulkTransferData.learnerIds.length}
        />
      )}

      <ConfirmationModal
        isOpen={showConfirmationModal}
        onClose={() => setShowConfirmationModal(false)}
        onConfirm={confirmationConfig?.onConfirm || (async () => {})}
        title={confirmationConfig?.title || 'Confirm Action'}
        message={confirmationConfig?.message || 'Are you sure you want to proceed?'}
        type={confirmationConfig?.type || 'delete'}
        confirmText={confirmationConfig?.confirmText}
        cancelText={confirmationConfig?.cancelText}
        isLoading={isRemovingLearner || isHardDeletingLearner || isDeletingClass}
      />

      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title={successData?.title || 'Success!'}
        message={successData?.message || 'Operation completed successfully.'}
        studentId={successData?.studentId}
        studentName={successData?.studentName}
        className={successData?.className}
        actionType={successData?.actionType || 'add'}
        importedCount={successData?.importedCount}
        studentIds={successData?.studentIds}
        deletedCount={successData?.deletedCount}
      >
        {successData?.actionType === 'add' && successData.learnerId && (
          <CaptureFaceNowButton
            onClick={() => {
              setFaceLearner({ id: successData.learnerId!, studentId: successData.studentId || '', fullName: successData.studentName || '', className: successData.className || '' });
              setShowSuccessModal(false);
            }}
          />
        )}
      </SuccessModal>
      <LearnerFaceDialog learner={faceLearner} onClose={() => setFaceLearner(null)} />
      <LearnerSbaDialog
        learner={sbaLearner ? { id: sbaLearner.id, studentId: sbaLearner.studentId, fullName: sbaLearner.fullName || (sbaLearner as any).name || '', classId: sbaLearner.classId, className: sbaLearner.className, previousSchool: sbaLearner.previousSchool } : null}
        onClose={() => setSbaLearner(null)}
      />
    </>
  );
}
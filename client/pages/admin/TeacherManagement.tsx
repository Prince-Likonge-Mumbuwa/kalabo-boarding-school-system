import { DashboardLayout } from '@/components/DashboardLayout';
import { useSchoolTeachers } from '@/hooks/useSchoolTeachers';
import { useSchoolClasses } from '@/hooks/useSchoolClasses';
import { useSchoolLearners } from '@/hooks/useSchoolLearners';
import { useAuth } from '@/hooks/useAuth';
import { TeacherRolesSection } from '@/components/admissions/TeacherRolesSection';
import { PendingSignupsPanel } from '@/components/teachers/PendingSignupsPanel';
import { TeacherDepartmentsSection } from '@/components/departments/TeacherDepartmentsSection';
import { useHods } from '@/hooks/useDepartments';
import { DepartmentsOverviewDialog } from '@/components/departments/DepartmentsOverviewDialog';
import { Btn, Card, Empty, IconBtn, Initials, Page, PageHead, PickList, SearchBox, StatCard, StatRow, PageSkeleton, Tag } from '@/components/admin/kit';
import { cn } from '@/lib/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  PowerOff,
  Info,
  CheckCircle,
  XCircle,
  AlertTriangle,
  X,
  Users,
  Loader2,
  UserCheck,
  AlertCircle,
  Download,
  Star,
  Phone,
  Mail,
  BookOpen,
  Edit,
  Trash2,
  UserPlus,
  ArrowRightLeft,
  UserMinus,
  Layers,
  Clock,
  UserCog,
  RotateCcw,
  Database,
  Lock,
} from '@/components/icons';
import { generateTeacherListPDF } from '@/services/pdf/teacherListPDF';
import { teacherService, parseLocalDateInput } from '@/services/schoolService';
import * as assignmentEngine from '@/services/assignmentEngine';

// Import types
import { Teacher, TeacherStatus, ViewMode } from '@/types/teachers';
import type { TeacherAssignment } from '@/types/school';

// Import hooks
import { useTeacherFilters } from '@/hooks/teachers/useTeacherFilters';
import { useTeacherModals } from '@/hooks/teachers/useTeacherModals';
import { useTeacherBulkOperations } from '@/hooks/teachers/useTeacherBulkOperations';
import { useTeacherAssignments } from '@/hooks/useTeacherAssignments';
import { useOnCoverTeachers } from '@/hooks/useOnCoverTeachers';

// Import components
import {
  TeachersPreviewModal,
  ConfirmationModal,
  AssignmentModal,
  EditTeacherModal,
  DeleteTeacherModal,
  RemoveSubjectModal,
  TransferTeacherModal,
  BulkRemoveModal,
  OverlappingSlotsModal,
} from '@/components/teachers/TeacherModals';

// ==================== SMALL HELPERS ====================

const ROLE_LABELS: Record<string, string> = {
  substantive: 'Primary',
  tp: 'TP',
  'leave-cover': 'Leave cover',
};

const ROLE_BADGE_CLASSES: Record<string, string> = {
  substantive: 'bg-slate-100 text-slate-600',
  tp: 'bg-amber-50 text-amber-800',
  'leave-cover': 'bg-red-50 text-red-700',
};

const STATUS_LABELS: Record<TeacherStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  transferred: 'Transferred',
  on_leave: 'On leave',
};

const STATUS_TONES: Record<TeacherStatus, 'green' | 'gray' | 'amber'> = { active: 'green', inactive: 'gray', transferred: 'gray', on_leave: 'amber' };

const formatShortDate = (d: Date | null | undefined): string => {
  if (!d) return '';
  try {
    return d.toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

const isDelegateRole = (r?: string | null) => r === 'tp' || r === 'leave-cover';

// ==================== COMPONENT ====================

export default function TeacherManagement() {
  const { user } = useAuth();
  const isUserAdmin = user?.userType === 'admin';
  const queryClient = useQueryClient();

  // View mode state - default to list for the new layout
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  // Selected teacher state for the right panel
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null);
  // Phones show the list or the teacher, not both.
  const [detailOpen, setDetailOpen] = useState(false);

  // Departments → subjects dialog
  const [showDepartments, setShowDepartments] = useState(false);

  // Overlapping slots viewer state
  const [showOverlappingSlots, setShowOverlappingSlots] = useState(false);
  const [overlappingSlots, setOverlappingSlots] = useState<assignmentEngine.SlotOverlap[]>([]);
  const [isLoadingOverlapping, setIsLoadingOverlapping] = useState(false);

  // One-time migration state
  const [isMigrating, setIsMigrating] = useState(false);

  // Edit teacher data state
  const [editTeacherData, setEditTeacherData] = useState({
    name: '',
    email: '',
    phone: '',
    subjects: [] as string[],
    newSubject: '',
  });

  // ==================== HOOKS ====================
  const {
    allTeachers: teachers = [],
    isLoading: isLoadingTeachers,
    isFetching: isFetchingTeachers,
    isError: teachersError,
    error: teachersErrorMessage,
    isAssigningTeacher,
    isRemovingTeacher,
    isUpdatingTeacherStatus,
    isUpdatingTeacher,
    isDeletingTeacher,
    isRemovingSubject,
    isTransferringTeacher,
    isEndingAssignment,
    assignTeacherToClass,
    assignTeacherWithMultipleSubjects,
    removeTeacherFromClass,
    removeTeacherSubject,
    updateTeacherStatus,
    updateTeacher,
    deleteTeacher,
    transferTeacher,
    endAssignment,
    reactivateExpiredCovers,
    resolveSlotConflict,
    isResolvingSlotConflict,
    refetchTeachers,
    // engine actions
    returnTeacherToDuty,
    endDelegation,
    handBackTp,
    findSlotOverlaps,
    getUncoveredSlots,
  } = useSchoolTeachers();

  const {
    classes = [],
    isLoading: isLoadingClasses,
    isError: classesError,
    refetch: refetchClasses,
  } = useSchoolClasses({ isActive: true });

  const { learners = [] } = useSchoolLearners('');

  // Filter hook
  const {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    assignmentFilter,
    setAssignmentFilter,
    showMobileFilters,
    setShowMobileFilters,
    filteredTeachers,
    filterCounts,
    stats,
    clearFilters,
  } = useTeacherFilters(teachers);

  // "On cover" is derived from the live slot model (who is covering a class
  // right now), the same source the Results Entry Monitor uses — not from the
  // teacher list, which cannot tell a live cover from a scheduled or expired
  // one. Keeps the On Cover card consistent with who actually holds the class.
  const { onCoverCount, onLeaveOwnerIds } = useOnCoverTeachers();

  // "On leave" = teachers explicitly marked on_leave, OR owners whose slot is
  // currently under a live leave-cover (someone is covering because they are
  // away). Union so the card shows everyone actually on leave, not just those
  // whose status flag was set by hand.
  const onLeaveCount = useMemo(() => {
    const ids = new Set(onLeaveOwnerIds);
    for (const t of teachers) if (t?.status === 'on_leave') ids.add(t.id);
    return ids.size;
  }, [teachers, onLeaveOwnerIds]);

  // Modal hook — includes role/date state for the assignment modal
  const {
    activeModal,
    modalData,
    selectedTeacher,
    selectedClassId,
    selectedClassName,
    selectedSubjects,
    currentSubject,
    assignAsFormTeacher,
    targetClassId,
    selectedSubjectToRemove,
    bulkRemoveAssignments,
    previewTeachers,
    previewAssignments,
    previewFilterInfo,

    coverRoleType,
    coverStartDate,
    coverEndDate,
    setCoverRoleType,
    setCoverStartDate,
    setCoverEndDate,

    setSelectedTeacher,
    setSelectedClassId,
    setSelectedSubjects,
    setCurrentSubject,
    setAssignAsFormTeacher,
    setTargetClassId,
    resetModalState,
    openAssignmentModal,
    openEditModal,
    openDeleteModal,
    openTransferModal,
    openBulkRemoveModal,
    openConfirmationModal,
    openPreviewModal,
  } = useTeacherModals();

  // Bulk operations hook
  const {
    toasts,
    addToast,
    removeToast,
    handleBulkRemove,
    handlePreviewTeachers,
    handleDownloadPDF,
  } = useTeacherBulkOperations();

  // ==================== ENGINE STATUS ====================

  // Has migrateToSlots() run? Until it has, assignment changes are blocked.
  const engineReadyQuery = useQuery({
    queryKey: ['system', 'engineReady'],
    queryFn: () => assignmentEngine.isEngineReady(),
    enabled: isUserAdmin,
    staleTime: 5 * 60 * 1000,
  });
  const engineReady = engineReadyQuery.data === true;

  // Subjects whose Primary Owner is on leave with no live/scheduled cover.
  const uncoveredQuery = useQuery({
    queryKey: ['class_slots', 'uncovered'],
    queryFn: () => getUncoveredSlots(),
    enabled: isUserAdmin && engineReady,
    staleTime: 60 * 1000,
  });
  const uncoveredSlots = uncoveredQuery.data ?? [];

  // ==================== ASSIGNMENTS (SELECTED TEACHER) ====================
  const {
    assignments: activeTeacherAssignments = [],
    isFetching: isFetchingActiveAssignments,
    getClassesWithSubjectDetails,
  } = useTeacherAssignments(selectedTeacherId || '');

  // Grouped by class, with role, dates and live authority per subject.
  const assignmentsByClass = getClassesWithSubjectDetails();

  // ==================== EFFECTS ====================

  // Close expired covers / TP once when an admin opens this page.
  // Authority already reverted at the end date; this tidies the records.
  useEffect(() => {
    if (!isUserAdmin || !engineReady) return;
    let cancelled = false;
    (async () => {
      try {
        const count = await reactivateExpiredCovers();
        if (!cancelled && count && count > 0) {
          addToast({
            type: 'info',
            title: 'Expired Covers Closed',
            message: `${count} cover/TP assignment${count === 1 ? '' : 's'} reached the end date. The primary teacher${count === 1 ? ' has' : 's have'} control again.`,
            duration: 5000,
          });
        }
      } catch (err) {
        console.warn('closing expired covers failed:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUserAdmin, engineReady]);

  useEffect(() => {
    if (selectedTeacher && activeModal === 'edit') {
      setEditTeacherData({
        name: selectedTeacher.name || '',
        email: selectedTeacher.email || '',
        phone: selectedTeacher.phone || '',
        subjects: Array.isArray(selectedTeacher.subjects) ? selectedTeacher.subjects : [],
        newSubject: '',
      });
    }
  }, [selectedTeacher, activeModal]);

  // Keep a teacher open: the first one in the list, also when a filter hides the one that was open.
  // Not while a window (edit, assign...) is open, so nobody is swapped in the middle of a change.
  useEffect(() => {
    if (activeModal) return;
    if (filteredTeachers.length > 0 && !filteredTeachers.some(t => t.id === selectedTeacherId)) {
      setSelectedTeacherId(filteredTeachers[0].id);
    }
  }, [filteredTeachers, selectedTeacherId, activeModal]);

  const activeTeacher = filteredTeachers.find(t => t.id === selectedTeacherId) || null;
  const hodsQ = useHods();
  const activeHod = activeTeacher
    ? (hodsQ.data ?? []).find(r => r.teacherId === activeTeacher.id && r.status === 'active') ?? null
    : null;

  // ==================== SHARED ERROR TOAST ====================
  const toastError = useCallback((title: string, error: any, fallback: string) => {
    console.error(title, error);
    addToast({
      type: 'error',
      title,
      message: error?.message || fallback,
      duration: 6000,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addToast]);

  const requireAdmin = useCallback((what: string): boolean => {
    if (isUserAdmin) return true;
    addToast({
      type: 'error',
      title: 'Permission Denied',
      message: `Only administrators can ${what}`,
    });
    return false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUserAdmin, addToast]);

  // ==================== ONE-TIME MIGRATION ====================
  const handleMigrate = async () => {
    if (!requireAdmin('run the migration')) return;
    setIsMigrating(true);
    try {
      const dry = await teacherService.repairAssignments({ dryRun: true });
      console.log('Migration dry run:', dry);

      const ok = window.confirm(
        `Prepare the assignment system?\n\n` +
          `• ${dry.slotsWritten} class/subject slots will be created\n` +
          `• ${dry.duplicateOwnersArchived} duplicate primary teacher(s) will be archived (newest kept)\n` +
          `• ${dry.duplicateDelegatesArchived} duplicate cover(s) will be archived\n` +
          `• ${dry.delegatesWithoutEndDateClosed} cover(s) with no end date will be closed — re-assign them with dates\n` +
          `• ${dry.formTeacherFlagsCleared} wrong Form Teacher flag(s) will be cleared\n` +
          (dry.orphanDelegates.length
            ? `• ${dry.orphanDelegates.length} cover(s) have no primary teacher — assign one afterwards\n`
            : '') +
          `\nNothing is deleted. Continue?`
      );
      if (!ok) return;

      const result = await teacherService.repairAssignments();
      console.log('Migration result:', result);

      await queryClient.invalidateQueries();
      addToast({
        type: 'success',
        title: 'Assignment System Ready',
        message: `${result.slotsWritten} slots created. Assigning, covers, TP and transfers are now enabled.`,
        duration: 7000,
      });
    } catch (error: any) {
      toastError('Migration Failed', error, 'Could not prepare the assignment system.');
    } finally {
      setIsMigrating(false);
    }
  };

  // ==================== HANDLERS ====================
  const handleUpdateStatus = async (teacherId: string, newStatus: TeacherStatus) => {
    if (!requireAdmin('update teacher status')) return;

    const teacher = teachers.find(t => t.id === teacherId);
    if (!teacher || teacher.status === newStatus) return;

    const returning = teacher.status === 'on_leave' && newStatus === 'active';

    openConfirmationModal({
      teacher,
      newStatus,
      action: 'status-update',
      title: returning ? 'Return to Duty' : `Change Status to ${STATUS_LABELS[newStatus]}`,
      message:
        newStatus === 'on_leave'
          ? `Put ${teacher.name} on leave? They stay the primary teacher of all their classes. ` +
            `Assign covering teachers (with start and end dates) for the subjects that need them.`
          : returning
          ? `Return ${teacher.name} to duty? Their leave covers end now and they get full control of their classes back. Teaching Practice placements continue.`
          : `Change ${teacher.name}'s status to ${STATUS_LABELS[newStatus]}?`,
      confirmText: returning ? 'Return to Duty' : 'Update Status',
      cancelText: 'Cancel',
    } as any);
  };

  const handleReturnToDutyClick = (teacher: Teacher) => {
    if (!requireAdmin('return teachers to duty')) return;
    openConfirmationModal({
      teacher,
      action: 'return-to-duty',
      title: 'Return to Duty',
      message: `Return ${teacher.name} to duty? Their leave covers end now and they get full control of their classes back. Teaching Practice placements continue.`,
      confirmText: 'Return to Duty',
      cancelText: 'Cancel',
    } as any);
  };

  const handleEditTeacher = async () => {
    if (!selectedTeacher) return;

    try {
      await updateTeacher({
        teacherId: selectedTeacher.id,
        updates: {
          name: editTeacherData.name,
          email: editTeacherData.email,
          phone: editTeacherData.phone,
          subjects: editTeacherData.subjects,
        },
      });

      addToast({
        type: 'success',
        title: 'Teacher Updated',
        message: `${editTeacherData.name || selectedTeacher.name}'s information has been updated.`,
        duration: 4000,
      });
      resetModalState();
    } catch (error: any) {
      toastError('Update Failed', error, 'Failed to update teacher information');
    }
  };

  const handleDeleteTeacher = async () => {
    if (!selectedTeacher) return;

    try {
      await deleteTeacher(selectedTeacher.id);
      addToast({
        type: 'success',
        title: 'Teacher Deleted',
        message: `${selectedTeacher.name} has been deleted. Their past assignments, grades and attendance are kept.`,
        duration: 5000,
      });
      resetModalState();
      setSelectedTeacherId(null);
    } catch (error: any) {
      toastError('Delete Failed', error, 'Failed to delete teacher');
    }
  };

  const handleAddSubjectToTeacher = () => {
    if (!editTeacherData.newSubject) {
      addToast({ type: 'warning', title: 'Subject Required', message: 'Please enter a subject name', duration: 3000 });
      return;
    }
    if (editTeacherData.subjects.includes(editTeacherData.newSubject)) {
      addToast({ type: 'warning', title: 'Duplicate Subject', message: 'This subject has already been added', duration: 3000 });
      return;
    }
    setEditTeacherData({
      ...editTeacherData,
      subjects: [...editTeacherData.subjects, editTeacherData.newSubject],
      newSubject: '',
    });
  };

  const handleRemoveSubjectFromTeacher = (subjectToRemove: string) => {
    setEditTeacherData({
      ...editTeacherData,
      subjects: editTeacherData.subjects.filter(s => s !== subjectToRemove),
    });
  };

  const handleAddSubject = () => {
    if (!currentSubject) {
      addToast({ type: 'warning', title: 'Subject Required', message: 'Please select a subject', duration: 3000 });
      return;
    }
    if (selectedSubjects.includes(currentSubject)) {
      addToast({ type: 'warning', title: 'Duplicate Subject', message: 'This subject has already been added', duration: 3000 });
      return;
    }
    setSelectedSubjects([...selectedSubjects, currentSubject]);
    setCurrentSubject('');
  };

  const handleRemoveSubject = (subjectToRemove: string) => {
    setSelectedSubjects(selectedSubjects.filter(s => s !== subjectToRemove));
  };

  const handleAssignTeacher = async () => {
    if (!selectedTeacher || !selectedClassId) {
      addToast({ type: 'warning', title: 'Incomplete Selection', message: 'Please select both a teacher and a class', duration: 3000 });
      return;
    }

    if (!assignAsFormTeacher && selectedSubjects.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Role Selected',
        message: 'Choose Form Teacher, at least one subject, or both.',
        duration: 4000,
      });
      return;
    }

    if (!requireAdmin('assign teachers to classes')) return;

    const selectedClass = classes.find(c => c.id === selectedClassId);
    if (!selectedClass) {
      addToast({ type: 'error', title: 'Class Not Found', message: 'The selected class could not be found', duration: 3000 });
      return;
    }

    // Date inputs are "YYYY-MM-DD" → parse as LOCAL dates; end runs to 23:59.
    const isDelegate = isDelegateRole(coverRoleType);
    const startDate = parseLocalDateInput(coverStartDate) ?? undefined;
    const endDate = parseLocalDateInput(coverEndDate, true);

    if (isDelegate && (!startDate || !endDate)) {
      addToast({
        type: 'warning',
        title: 'Dates Required',
        message: 'Covering and Teaching Practice assignments need a start date and an end date.',
        duration: 4000,
      });
      return;
    }

    // Defensive: prove what we're about to send. If this ever logs
    // role: 'substantive' when the admin picked a cover, the modal
    // isn't wiring role state — inspect AssignmentModal's props.
    console.log('[assign] sending', {
      roleType: coverRoleType,
      isDelegate,
      startDate: startDate?.toISOString(),
      endDate: endDate?.toISOString(),
      subjects: selectedSubjects,
      isFormTeacher: assignAsFormTeacher,
    });

    try {
      if (selectedSubjects.length > 0) {
        // The hook assigns subjects and (if ticked) the Form Teacher role as separate slots.
        await assignTeacherWithMultipleSubjects({
          teacherId: selectedTeacher.id,
          classId: selectedClassId,
          subjects: selectedSubjects,
          isFormTeacher: assignAsFormTeacher,
          roleType: coverRoleType,
          startDate,
          endDate: isDelegate ? endDate : null,
        });
      } else {
        await assignTeacherToClass({
          teacherId: selectedTeacher.id,
          classId: selectedClassId,
          subject: 'Form Teacher',
          isFormTeacher: true,
          roleType: coverRoleType,
          startDate,
          endDate: isDelegate ? endDate : null,
        });
      }

      const roleText =
        coverRoleType === 'tp'
          ? 'Teaching Practice delegate'
          : coverRoleType === 'leave-cover'
          ? 'Covering Teacher'
          : 'Primary Teacher';
      const parts = [
        ...(selectedSubjects.length ? [`${selectedSubjects.length} subject(s)`] : []),
        ...(assignAsFormTeacher ? ['Form Teacher'] : []),
      ];
      const window_ = isDelegate ? ` (${formatShortDate(startDate)} – ${formatShortDate(endDate)})` : '';

      addToast({
        type: 'success',
        title: 'Assignment Successful',
        message:
          `${selectedTeacher.name} is now ${roleText} for ${parts.join(' + ')} in ${selectedClass.name}${window_}.` +
          (!isDelegate ? ' Any previous teacher on those slots has been archived.' : ''),
        duration: 6000,
      });

      resetModalState();
    } catch (error: any) {
      toastError('Assignment Failed', error, 'Failed to assign teacher');
    }
  };

  const handleRemoveSubjectFromClass = async () => {
    if (!selectedTeacher || !selectedClassId || !selectedSubjectToRemove) return;

    try {
      await removeTeacherSubject({
        teacherId: selectedTeacher.id,
        classId: selectedClassId,
        subject: selectedSubjectToRemove,
      });
      addToast({
        type: 'success',
        title: 'Subject Removed',
        message: `${selectedSubjectToRemove} has been removed from ${selectedTeacher.name}.`,
        duration: 4000,
      });
      resetModalState();
    } catch (error: any) {
      toastError('Remove Failed', error, 'Failed to remove subject');
    }
  };

  // Explicit args — avoids reading stale modal state right after setState.
  const removeFormTeacherRole = useCallback(
    async (teacher: Teacher, classId: string) => {
      try {
        await removeTeacherSubject({ teacherId: teacher.id, classId, subject: 'Form Teacher' });
        addToast({
          type: 'success',
          title: 'Form Teacher Removed',
          message: `${teacher.name} is no longer Form Teacher of this class.`,
          duration: 4000,
        });
        resetModalState();
      } catch (error: any) {
        toastError('Update Failed', error, 'Failed to remove form teacher status');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [removeTeacherSubject, addToast, resetModalState, toastError]
  );

  const removeFromClass = useCallback(
    async (teacher: Teacher, classId: string, className?: string) => {
      try {
        await removeTeacherFromClass({ teacherId: teacher.id, classId });
        addToast({
          type: 'success',
          title: 'Teacher Removed',
          message: `${teacher.name} has been removed from ${className || 'the class'}. Any running cover continues until its end date.`,
          duration: 5000,
        });
        resetModalState();
      } catch (error: any) {
        toastError('Remove Failed', error, 'Failed to remove teacher');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [removeTeacherFromClass, addToast, resetModalState, toastError]
  );

  const handleRemoveAssignment = (teacherId: string, classId: string) => {
    if (!requireAdmin('remove teacher assignments')) return;

    const teacher = teachers.find(t => t.id === teacherId);
    const classObj = classes.find(c => c.id === classId);

    openConfirmationModal({
      teacher,
      classId,
      className: classObj?.name,
      action: 'assignment-remove',
      title: 'Remove Teacher Assignment',
      message: `Remove ${teacher?.name} from ${classObj?.name}? All their roles in this class end. Their past grades and attendance are kept.`,
      confirmText: 'Remove',
      cancelText: 'Cancel',
    } as any);
  };

  const handleTransferTeacher = async () => {
    if (!selectedTeacher || !selectedClassId || !targetClassId) {
      addToast({ type: 'warning', title: 'Incomplete Selection', message: 'Please select both source and target classes', duration: 3000 });
      return;
    }

    const targetClass = classes.find(c => c.id === targetClassId);
    const sourceClass = classes.find(c => c.id === selectedClassId);

    try {
      const report: any = await transferTeacher({
        teacherId: selectedTeacher.id,
        fromClassId: selectedClassId,
        toClassId: targetClassId,
      });

      const extra: string[] = [];
      if (report?.replacedOwnersInTarget?.length) {
        extra.push(`${report.replacedOwnersInTarget.length} previous teacher(s) in ${targetClass?.name} archived`);
      }
      if (report?.sourceSlotsStillCovered?.length) {
        extra.push(`still covered in ${sourceClass?.name}: ${report.sourceSlotsStillCovered.join(', ')}`);
      }

      addToast({
        type: 'success',
        title: 'Transfer Successful',
        message:
          `${selectedTeacher.name} moved from ${sourceClass?.name} to ${targetClass?.name}` +
          (report?.carried?.length ? ` (${report.carried.join(', ')})` : '') +
          (extra.length ? `. ${extra.join('; ')}.` : '.'),
        duration: 7000,
      });
      resetModalState();
    } catch (error: any) {
      toastError('Transfer Failed', error, 'Failed to transfer teacher');
    }
  };

  // ── Bulk remove: only current (non-ended) assignments are offered ──
  const handleBulkRemoveClick = async (teacher: Teacher) => {
    try {
      const all = await teacherService.getTeacherAssignments(teacher.id);
      const now = new Date();
      const current = all.filter(
        a =>
          a.status !== 'ended' &&
          !(isDelegateRole(a.roleType) && a.endDate && a.endDate < now)
      );
      openBulkRemoveModal(teacher, current);
    } catch (error: any) {
      toastError('Failed to Load Assignments', error, 'Could not load teacher assignments.');
    }
  };

  const handleConfirmBulkRemove = async (selectedClassIds: string[]) => {
    if (!selectedTeacher) return;
    const success = await handleBulkRemove(selectedTeacher, selectedClassIds, removeTeacherFromClass);
    if (success) resetModalState();
  };

  // ── Delegate row: end THIS teacher's cover / TP placement ──
  const handleEndCoverClick = (assignment: TeacherAssignment) => {
    if (!requireAdmin('end cover assignments')) return;
    if (!activeTeacher) return;

    const isTp = assignment.roleType === 'tp';
    openConfirmationModal({
      action: 'assignment-end',
      teacher: activeTeacher,
      assignmentId: assignment.id,
      title: isTp ? 'End Teaching Practice' : 'End Cover',
      message:
        `End ${assignment.teacherName}'s ${ROLE_LABELS[assignment.roleType] || assignment.roleType} for ` +
        `${assignment.subject} in ${assignment.className}? The primary teacher gets control back immediately.`,
      confirmText: isTp ? 'Hand Back' : 'End Cover',
      cancelText: 'Cancel',
    } as any);
  };

  // ── Owner row: end the cover / TP that is covering THIS teacher ──
  const handleEndDelegationOnOwnedSlot = (
    s: {
      slotId: string | null;
      subject: string;
      coveredByTeacherName: string | null;
      coveredByRole: string | null;
    },
    className: string
  ) => {
    if (!requireAdmin('end cover assignments')) return;
    if (!activeTeacher || !s.slotId) return;

    const isTp = s.coveredByRole === 'tp';
    openConfirmationModal({
      action: 'delegation-end',
      teacher: activeTeacher,
      slotId: s.slotId,
      delegateRole: s.coveredByRole,
      title: isTp ? 'Hand Back from TP' : 'End Cover',
      message:
        `End ${s.coveredByTeacherName || 'the covering teacher'}'s ${isTp ? 'Teaching Practice' : 'cover'} for ` +
        `${s.subject} in ${className}? ${activeTeacher.name} gets control back immediately.`,
      confirmText: isTp ? 'Hand Back' : 'End Cover',
      cancelText: 'Cancel',
    } as any);
  };

  // ── Overlaps: genuine duplicates only (2+ primaries or 2+ covers) ──
  const handleShowOverlappingSlots = async () => {
    if (!requireAdmin('view this report')) return;

    setShowOverlappingSlots(true);
    setIsLoadingOverlapping(true);
    setOverlappingSlots([]);

    try {
      const classNames = Object.fromEntries(classes.map(c => [c.id, c.name]));
      setOverlappingSlots(await findSlotOverlaps(classNames));
    } catch (error: any) {
      toastError('Failed to Load Overlaps', error, 'Could not load assignment overlaps.');
    } finally {
      setIsLoadingOverlapping(false);
    }
  };

  const handleResolveOverlap = async ({
    slot,
    keepAssignmentId,
  }: {
    slot: assignmentEngine.SlotOverlap;
    keepAssignmentId: string;
  }) => {
    try {
      const result: any = await resolveSlotConflict({
        classId: slot.classId,
        normalizedSubject: slot.normalizedSubjectId,
        keepAssignmentId,
      });

      const warnings: string[] = result?.warnings ?? [];
      addToast({
        type: warnings.length ? 'warning' : 'success',
        title: 'Overlap Resolved',
        message:
          `${result?.kept?.teacherName || 'Teacher'} kept ${slot.subject} — ${slot.className}. ` +
          `${result?.ended ?? 0} other assignment(s) archived.` +
          (warnings.length ? ` ${warnings.join(' ')}` : ''),
        duration: 7000,
      });

      await handleShowOverlappingSlots();
    } catch (error: any) {
      toastError('Resolve Failed', error, 'Could not resolve the overlap.');
    }
  };

  const handlePreviewClick = async () => {
    const result = await handlePreviewTeachers(teachers, filteredTeachers, searchTerm, statusFilter, assignmentFilter);
    if (result) {
      openPreviewModal(result.teachersToShow, result.assignmentsMap, result.filterInfo);
    }
  };

  const handleDownloadClick = async () => {
    const success = await handleDownloadPDF(
      previewTeachers,
      previewAssignments,
      previewFilterInfo,
      classes,
      generateTeacherListPDF
    );
    if (success) resetModalState();
  };

  const handleConfirmAction = useCallback(async () => {
    const data: any = modalData;
    if (!data) return;

    switch (data.action) {
      case 'status-update': {
        const teacher = data.teacher as Teacher;
        const newStatus = data.newStatus as TeacherStatus;
        const wasOnLeave = teacher.status === 'on_leave';
        try {
          await updateTeacherStatus({ teacherId: teacher.id, status: newStatus });

          let message = `${teacher.name}'s status changed to ${STATUS_LABELS[newStatus]}.`;
          if (newStatus === 'on_leave') {
            const uncovered = (await getUncoveredSlots()).filter(s => s.ownerTeacherId === teacher.id);
            message += uncovered.length
              ? ` ${uncovered.length} subject(s) need a covering teacher: ${uncovered
                  .map(s => `${s.subject} (${s.className})`)
                  .join(', ')}.`
              : ' All their subjects are already covered.';
          } else if (wasOnLeave && newStatus === 'active') {
            message += ' Leave covers have ended; they have full control again.';
          }

          addToast({
            type: newStatus === 'on_leave' ? 'warning' : 'success',
            title: 'Status Updated',
            message,
            duration: 7000,
          });
          resetModalState();
        } catch (error: any) {
          toastError('Update Failed', error, 'Failed to update teacher status');
        }
        break;
      }

      case 'return-to-duty': {
        const teacher = data.teacher as Teacher;
        try {
          const r = await returnTeacherToDuty(teacher.id);
          addToast({
            type: 'success',
            title: 'Returned to Duty',
            message:
              `${teacher.name} is back on duty. ${r.coversEnded} cover(s) ended.` +
              (r.tpPlacementsContinuing ? ` ${r.tpPlacementsContinuing} TP placement(s) continue.` : ''),
            duration: 6000,
          });
          resetModalState();
        } catch (error: any) {
          toastError('Return to Duty Failed', error, 'Could not return teacher to duty');
        }
        break;
      }

      case 'remove-from-class':
      case 'assignment-remove':
        if (data.teacher && data.classId) {
          await removeFromClass(data.teacher, data.classId, data.className);
        } else {
          resetModalState();
        }
        break;

      case 'remove-form-teacher':
        if (data.teacher && data.classId) {
          await removeFormTeacherRole(data.teacher, data.classId);
        } else {
          resetModalState();
        }
        break;

      case 'assignment-end':
        if (data.assignmentId) {
          try {
            await endAssignment({ assignmentId: data.assignmentId, reason: 'handover' });
            addToast({
              type: 'success',
              title: 'Cover Ended',
              message: 'The primary teacher has control again.',
              duration: 4000,
            });
            resetModalState();
          } catch (error: any) {
            toastError('End Cover Failed', error, 'Failed to end cover assignment');
          }
        } else {
          resetModalState();
        }
        break;

      case 'delegation-end':
        if (data.slotId) {
          try {
            if (data.delegateRole === 'tp') {
              await handBackTp(data.slotId);
            } else {
              await endDelegation({ slotId: data.slotId, reason: 'returned-to-duty' });
            }
            addToast({
              type: 'success',
              title: data.delegateRole === 'tp' ? 'Handed Back' : 'Cover Ended',
              message: `${data.teacher?.name || 'The primary teacher'} has control again.`,
              duration: 4000,
            });
            resetModalState();
          } catch (error: any) {
            toastError('End Cover Failed', error, 'Failed to end the cover');
          }
        } else {
          resetModalState();
        }
        break;

      default:
        resetModalState();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    modalData,
    updateTeacherStatus,
    getUncoveredSlots,
    returnTeacherToDuty,
    removeFromClass,
    removeFormTeacherRole,
    endAssignment,
    endDelegation,
    handBackTp,
    addToast,
    toastError,
    resetModalState,
  ]);

  // ==================== RENDER ====================
  if (teachersError || classesError) {
    return (
      <DashboardLayout activeTab="teachers">
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
          <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-red-200 p-8 text-center shadow-lg">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <AlertCircle className="text-red-600" size={32} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Failed to load data</h3>
            <p className="text-slate-600 mb-6">
              {(teachersErrorMessage as any)?.message || 'An error occurred while fetching teachers'}
            </p>
            <button
              onClick={() => {
                refetchTeachers();
                refetchClasses();
              }}
              className="px-6 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (isLoadingTeachers || isLoadingClasses) {
    return (
      <DashboardLayout activeTab="teachers">
        <Page>
          <PageHead title="Teacher Management" />
          <PageSkeleton />
        </Page>
      </DashboardLayout>
    );
  }

  return (
    <>
      <DashboardLayout activeTab="teachers">
          {/* Toast Notifications */}
          <div className="fixed top-4 right-4 z-50 space-y-2 w-80 max-w-full">
            {toasts.map((toast: any) => (
              <div
                key={toast.id}
                className={`
                  rounded-lg shadow-lg border p-4 animate-in slide-in-from-right fade-in duration-300
                  ${toast.type === 'success' ? 'bg-green-50 border-green-200' : ''}
                  ${toast.type === 'error' ? 'bg-red-50 border-red-200' : ''}
                  ${toast.type === 'warning' ? 'bg-yellow-50 border-yellow-200' : ''}
                  ${toast.type === 'info' ? 'bg-blue-50 border-blue-200' : ''}
                `}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    {toast.type === 'success' && <CheckCircle className="text-green-600" size={20} />}
                    {toast.type === 'error' && <XCircle className="text-red-600" size={20} />}
                    {toast.type === 'warning' && <AlertTriangle className="text-yellow-600" size={20} />}
                    {toast.type === 'info' && <Info className="text-blue-600" size={20} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium text-sm
                      ${toast.type === 'success' ? 'text-green-800' : ''}
                      ${toast.type === 'error' ? 'text-red-800' : ''}
                      ${toast.type === 'warning' ? 'text-yellow-800' : ''}
                      ${toast.type === 'info' ? 'text-blue-800' : ''}
                    `}
                    >
                      {toast.title}
                    </p>
                    <p
                      className={`text-xs mt-0.5
                      ${toast.type === 'success' ? 'text-green-700' : ''}
                      ${toast.type === 'error' ? 'text-red-700' : ''}
                      ${toast.type === 'warning' ? 'text-yellow-700' : ''}
                      ${toast.type === 'info' ? 'text-blue-700' : ''}
                    `}
                    >
                      {toast.message}
                    </p>
                  </div>
                  <button onClick={() => removeToast(toast.id)} className="flex-shrink-0 hover:opacity-70">
                    <X size={16} className="text-slate-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>

        <Page>
          {/* ===== SIGN-UPS WAITING FOR APPROVAL ===== */}
          {isUserAdmin && (
            <PendingSignupsPanel
              adminName={user?.fullName || 'Admin'}
              onDone={(message, ok) => addToast({ type: ok ? 'success' : 'error', title: ok ? 'Saved' : 'Not saved', message })}
            />
          )}

          {/* ===== ONE-TIME SETUP BANNER ===== */}
          {isUserAdmin && engineReadyQuery.isSuccess && !engineReady && (
            <div className="rounded-2xl bg-amber-50 p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-start gap-3 flex-1">
                <Database className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                <div>
                  <p className="font-semibold text-amber-900 text-sm">One-time setup needed</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Prepare the assignment system to enable assigning teachers, covers, Teaching
                    Practice and transfers. You'll see a summary before anything changes. Nothing is deleted.
                  </p>
                </div>
              </div>
              <button
                onClick={handleMigrate}
                disabled={isMigrating}
                className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isMigrating ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />}
                {isMigrating ? 'Preparing…' : 'Prepare now'}
              </button>
            </div>
          )}

          {/* ===== HEADER ===== */}
          <PageHead title="Teacher Management" about={<span className="inline-flex flex-wrap items-center gap-2">Who teaches what, departments, covers and school roles.{isFetchingTeachers && <span className="inline-flex items-center gap-1.5 text-[13px] text-blue-700"><Loader2 size={13} className="animate-spin" /> updating</span>}</span>}>
            {isUserAdmin && (
              <>
                <Btn onClick={handlePreviewClick}><Download size={16} /> Download list</Btn>
                <Btn onClick={() => setShowDepartments(true)} title="Who belongs to each department, its Head of Department and subjects"><BookOpen size={16} /> Departments</Btn>
                <Btn onClick={handleShowOverlappingSlots} title="Subjects with more than one primary teacher, or more than one cover"><UserCog size={16} /> Overlaps</Btn>
                <Btn tone="primary" onClick={() => openAssignmentModal()} busy={isAssigningTeacher} disabled={!engineReady} title={!engineReady ? 'Complete the one-time setup first' : undefined}><UserCheck size={16} /> Assign to class</Btn>
              </>
            )}
          </PageHead>

          {/* ===== SUBJECTS NEEDING COVER ===== */}
          {isUserAdmin && engineReady && uncoveredSlots.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl bg-red-50 p-4 sm:flex-row sm:items-start sm:px-5">
              <AlertTriangle className="mt-0.5 hidden shrink-0 text-red-600 sm:block" size={20} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-red-900">{uncoveredSlots.length} subject{uncoveredSlots.length === 1 ? ' needs' : 's need'} a covering teacher</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {uncoveredSlots.slice(0, 12).map(s => <span key={s.id} className="rounded-full bg-white px-3 py-1 text-xs text-red-800">{s.subject} · {s.className} · {s.ownerTeacherName} on leave</span>)}
                  {uncoveredSlots.length > 12 && <span className="py-1 text-xs text-red-800">and {uncoveredSlots.length - 12} more</span>}
                </div>
              </div>
              <Btn onClick={() => { setCoverRoleType('leave-cover' as any); openAssignmentModal(); }}>Assign cover</Btn>
            </div>
          )}

          {/* ===== NUMBERS: tap one to see only those teachers ===== */}
          <StatRow className={detailOpen ? 'max-lg:hidden' : undefined}>
            <StatCard label="All teachers" value={stats.totalTeachers} icon={<Users size={18} />} active={statusFilter === 'all' && assignmentFilter === 'all'} onClick={() => { setStatusFilter('all'); setAssignmentFilter('all'); }} />
            <StatCard label="Active" value={stats.activeTeachers} icon={<UserCheck size={18} />} tone="green" active={statusFilter === 'active'} onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')} />
            <StatCard label="Inactive" value={stats.inactiveTeachers} icon={<PowerOff size={18} />} tone="gray" active={statusFilter === 'inactive'} onClick={() => setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive')} />
            <StatCard label="On leave" value={onLeaveCount} icon={<XCircle size={18} />} tone="amber" active={statusFilter === 'on_leave'} onClick={onLeaveCount === filterCounts.onLeave ? () => setStatusFilter(statusFilter === 'on_leave' ? 'all' : 'on_leave') : undefined} />
            <StatCard label="On cover" value={onCoverCount} icon={<Clock size={18} />} tone="amber" />
            <StatCard label="Form teachers" value={stats.formTeachers} icon={<Star size={18} />} active={assignmentFilter === 'form-teachers'} onClick={() => setAssignmentFilter(assignmentFilter === 'form-teachers' ? 'all' : 'form-teachers')} />
          </StatRow>

          {/* ===== LIST (left) AND THE CHOSEN TEACHER (right). On phones one at a time. ===== */}
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,2fr)_minmax(0,3fr)] sm:gap-6">
            <Card className={cn('flex flex-col overflow-hidden lg:sticky lg:top-0 lg:max-h-[calc(100dvh-7.5rem)]', detailOpen && 'max-lg:hidden')}>
              <div className="space-y-2.5 border-b border-slate-100 p-3 sm:p-4">
                <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Name, email, phone, NRC, TS or employee no." />
                <div className="grid grid-cols-2 gap-2.5">
                  <PickList label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TeacherStatus | 'all')}>
                    <option value="all">Any status ({filterCounts.all})</option>
                    <option value="active">Active ({filterCounts.active})</option>
                    <option value="inactive">Inactive ({filterCounts.inactive})</option>
                    <option value="on_leave">On leave ({filterCounts.onLeave})</option>
                    <option value="transferred">Transferred ({filterCounts.transferred})</option>
                  </PickList>
                  <PickList label="Classes" value={assignmentFilter} onChange={(e) => setAssignmentFilter(e.target.value as any)}>
                    <option value="all">All teachers ({filterCounts.all})</option>
                    <option value="assigned">With classes ({filterCounts.assigned})</option>
                    <option value="unassigned">No classes ({filterCounts.unassigned})</option>
                    <option value="form-teachers">Form teachers ({filterCounts.formTeachers})</option>
                  </PickList>
                </div>
                <p className="flex min-h-5 items-center justify-between text-[13px] text-slate-500">
                  <span>{filteredTeachers.length} of {teachers?.length || 0} teachers</span>
                  {(searchTerm || statusFilter !== 'all' || assignmentFilter !== 'all') && <button type="button" onClick={clearFilters} className="font-semibold text-blue-700 hover:underline">Clear filters</button>}
                </p>
              </div>
              {filteredTeachers.length === 0 ? (
                <Empty icon={<Users size={22} />} title="No teacher matches" action={<Btn onClick={clearFilters}>Clear filters</Btn>} />
              ) : (
                <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
                  {filteredTeachers.map((teacher) => {
                    const on = selectedTeacherId === teacher.id;
                    const state = (teacher.status as TeacherStatus) || 'active';
                    return (
                      <li key={teacher.id}>
                        <button type="button" aria-current={on || undefined} onClick={() => { setSelectedTeacherId(teacher.id); setDetailOpen(true); }}
                          className={cn('relative flex w-full items-center gap-3.5 px-4 py-3 text-left transition', on ? 'lg:bg-blue-50/70 lg:before:absolute lg:before:inset-y-2 lg:before:left-0 lg:before:w-[3px] lg:before:rounded-r lg:before:bg-blue-600' : 'hover:bg-slate-50')}>
                          <Initials name={teacher.name} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">{teacher.name}</span>
                            <span className="block truncate text-[13px] text-slate-500">{teacher.email || teacher.phone || 'No contact details'}</span>
                          </span>
                          {state !== 'active' && <Tag tone={STATUS_TONES[state]}>{STATUS_LABELS[state]}</Tag>}
                          <ChevronRight size={17} className="shrink-0 text-slate-300 lg:hidden" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <div className={cn('min-w-0', !detailOpen && 'max-lg:hidden')}>
              <button type="button" onClick={() => setDetailOpen(false)} className="mb-3 inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 lg:hidden"><ArrowLeft size={17} /> All teachers</button>
              {activeTeacher ? (
                <Card className="relative overflow-hidden">
                  {isFetchingActiveAssignments && activeTeacherAssignments.length === 0 && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60"><Loader2 className="animate-spin text-blue-600" size={28} /></div>
                  )}

                  {/* Who */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-4 p-4 sm:p-6">
                    <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-700">{activeTeacher.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}</span>
                    <div className="min-w-0 flex-1 basis-48">
                      <h2 className="text-xl font-bold leading-tight tracking-tight text-gray-900">{activeTeacher.name}</h2>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-slate-500">
                        {activeTeacher.email ? <a href={`mailto:${activeTeacher.email}`} className="inline-flex items-center gap-1.5 break-all hover:text-blue-700"><Mail size={14} className="shrink-0" />{activeTeacher.email}</a> : <span>No email</span>}
                        {activeTeacher.phone ? <a href={`tel:${activeTeacher.phone}`} className="inline-flex items-center gap-1.5 hover:text-blue-700"><Phone size={14} className="shrink-0" />{activeTeacher.phone}</a> : <span>No phone number</span>}
                      </p>
                      {(activeHod || (activeTeacher.departments ?? []).length > 0) && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {activeHod && <Tag tone="green">Head of {activeHod.department}</Tag>}
                          {(activeTeacher.departments ?? []).filter((d: string) => d !== activeHod?.department).map((d: string) => <Tag key={d}>{d}</Tag>)}
                        </div>
                      )}
                    </div>
                    {isUserAdmin && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeTeacher.status === 'on_leave' && (
                          <Btn onClick={() => handleReturnToDutyClick(activeTeacher)} disabled={isUpdatingTeacherStatus || !engineReady} title="End leave covers and give the teacher full control back"><RotateCcw size={15} /> Return to duty</Btn>
                        )}
                        <PickList label="Change status" className="w-36" value={(activeTeacher.status as TeacherStatus) || 'active'} disabled={isUpdatingTeacherStatus || !engineReady} onChange={(e) => handleUpdateStatus(activeTeacher.id, e.target.value as TeacherStatus)}>
                          {(Object.keys(STATUS_LABELS) as TeacherStatus[]).map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                        </PickList>
                        <IconBtn label="Edit teacher" onClick={() => openEditModal(activeTeacher)}><Edit size={18} /></IconBtn>
                        <IconBtn label="Delete teacher" danger onClick={() => openDeleteModal(activeTeacher)}><Trash2 size={18} /></IconBtn>
                      </div>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 border-t border-slate-100 [&>*]:px-4 [&>*]:py-6 sm:[&>*]:px-6">
                    {/* Classes */}
                    <section>
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-[15px] font-semibold text-slate-900">Classes and subjects</h3>
                        {isUserAdmin && (
                          <div className="flex flex-wrap gap-2">
                            {assignmentsByClass.length > 0 && <Btn size="sm" tone="ghost" onClick={() => handleBulkRemoveClick(activeTeacher)} disabled={!engineReady}><Layers size={15} /> Remove several</Btn>}
                            <Btn size="sm" tone="primary" onClick={() => openAssignmentModal(activeTeacher)} disabled={!engineReady}><UserPlus size={15} /> Assign to class</Btn>
                          </div>
                        )}
                      </div>
                      {assignmentsByClass.length > 0 ? (
                        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                          {assignmentsByClass.map((clsEntry) => {
                            const classObj = classes.find((c) => c.id === clsEntry.classId);
                            const className = classObj?.name || clsEntry.className || 'Unknown Class';
                            return (
                              <li key={clsEntry.classId} className="px-4 py-3.5">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <h4 className="text-sm font-semibold text-slate-900">{className}</h4>
                                  {clsEntry.isFormTeacher && <Tag className="bg-blue-50 text-blue-700"><Star size={11} /> Form teacher</Tag>}
                                  {isUserAdmin && (
                                    <span className="-mr-2 ml-auto flex">
                                      <Btn size="sm" tone="ghost" onClick={() => openTransferModal(activeTeacher, clsEntry.classId, className)} disabled={!engineReady} title="Transfer to another class"><ArrowRightLeft size={14} /> Transfer</Btn>
                                      <Btn size="sm" tone="ghost" className="hover:bg-red-50 hover:text-red-700" onClick={() => handleRemoveAssignment(activeTeacher.id, clsEntry.classId)} disabled={!engineReady} title="Remove from this class"><UserMinus size={14} /> Remove</Btn>
                                    </span>
                                  )}
                                </div>
                                <ul className="mt-1 space-y-1.5">
                                  {clsEntry.subjectDetails.map((s) => {
                                    const isDelegate = s.relation === 'delegate';
                                    const roleLabel = ROLE_LABELS[s.roleType] || s.roleType;
                                    const roleCls =
                                      ROLE_BADGE_CLASSES[s.roleType] || 'bg-slate-100 text-slate-600';
                                    const pending = isDelegate && s.delegationState === 'pending';

                                    return (
                                      <li key={s.assignmentId} className="flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-600">
                                        <span className="font-medium text-slate-800">{s.subject}</span>

                                        <span
                                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleCls}`}
                                        >
                                          {roleLabel}
                                        </span>

                                        {/* Delegate: whom they cover + window */}
                                        {isDelegate && s.ownerTeacherName && (
                                          <span className="text-[13px] text-slate-500">covering {s.ownerTeacherName}</span>
                                        )}
                                        {isDelegate && pending && s.startDate && (
                                          <span className="inline-flex items-center gap-1 text-[13px] text-blue-600">
                                            <Clock size={11} />
                                            Starts {formatShortDate(s.startDate)}
                                          </span>
                                        )}
                                        {isDelegate && s.endDate && (
                                          <span className="inline-flex items-center gap-1 text-[13px] text-slate-500">
                                            <Clock size={11} />
                                            Until {formatShortDate(s.endDate)}
                                          </span>
                                        )}

                                        {/* Owner: covered by someone (live or scheduled) */}
                                        {s.isCovered && (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800 text-xs font-semibold">
                                            {s.delegationState === 'pending' ? 'Cover scheduled' : 'Covered'} by{' '}
                                            {s.coveredByTeacherName}
                                            {s.coveredUntil ? ` until ${formatShortDate(s.coveredUntil)}` : ''}
                                          </span>
                                        )}

                                        {/* Who can enter grades/attendance right now */}
                                        {!s.canOperate && (
                                          <span
                                            className="inline-flex items-center gap-1 text-xs text-slate-500"
                                            title="Can't enter grades or attendance right now"
                                          >
                                            <Lock size={10} /> read-only
                                          </span>
                                        )}

                                        {/* Actions */}
                                        {isUserAdmin && isDelegate && (
                                          <button
                                            onClick={() =>
                                              handleEndCoverClick({
                                                id: s.assignmentId,
                                                teacherId: activeTeacher.id,
                                                teacherName: activeTeacher.name,
                                                classId: clsEntry.classId,
                                                className,
                                                subject: s.subject,
                                                normalizedSubjectId: s.normalizedSubjectId,
                                                isFormTeacher: s.isFormTeacher,
                                                roleType: s.roleType,
                                                status: s.status,
                                                startDate: s.startDate ?? undefined,
                                                endDate: s.endDate ?? null,
                                              } as TeacherAssignment)
                                            }
                                            disabled={isEndingAssignment || !engineReady}
                                            className="ml-auto inline-flex items-center gap-1 px-3 text-[13px] font-medium h-8 rounded-lg text-red-700 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
                                            title={s.roleType === 'tp' ? 'End TP and hand back' : 'End this cover'}
                                          >
                                            <UserCog size={12} /> {s.roleType === 'tp' ? 'Hand back' : 'End cover'}
                                          </button>
                                        )}

                                        {isUserAdmin && !isDelegate && s.isCovered && (
                                          <button
                                            onClick={() => handleEndDelegationOnOwnedSlot(s, className)}
                                            disabled={isEndingAssignment || !engineReady}
                                            className="ml-auto inline-flex items-center gap-1 px-3 text-[13px] font-medium h-8 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors disabled:opacity-50"
                                            title="End the cover and give control back to this teacher"
                                          >
                                            <RotateCcw size={12} /> {s.coveredByRole === 'tp' ? 'Hand back' : 'End cover'}
                                          </button>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Not teaching any class yet.</p>
                      )}
                    </section>

                    <section>
                      <h3 className="mb-3 text-[15px] font-semibold text-slate-900">Subjects they can teach</h3>
                      <div className="flex flex-wrap gap-1.5">
                        {activeTeacher.subjects && activeTeacher.subjects.length > 0
                          ? activeTeacher.subjects.map((subject: string, idx: number) => <span key={idx} className="rounded-full border border-slate-200 px-3 py-1 text-[13px] font-medium text-slate-700">{subject}</span>)
                          : <p className="text-sm text-slate-500">None recorded. Add them with the edit button.</p>}
                      </div>
                    </section>

                    <TeacherDepartmentsSection
                      teacher={{ id: activeTeacher.id, name: activeTeacher.name, departments: activeTeacher.departments }}
                      isAdmin={!!isUserAdmin}
                      actor={{ uid: user?.uid || '', name: user?.fullName || 'Admin' }}
                    />

                    <TeacherRolesSection
                      teacher={{ id: activeTeacher.id, name: activeTeacher.name, email: activeTeacher.email }}
                      isAdmin={!!isUserAdmin}
                      actor={{ uid: user?.uid || '', name: user?.fullName || 'Admin' }}
                    />
                  </div>
                </Card>
              ) : (
                <Card><Empty icon={<Users size={22} />} title="Choose a teacher">Their classes, departments and roles show here.</Empty></Card>
              )}
            </div>
          </div>
        </Page>
      </DashboardLayout>

      {/* ===== MODALS ===== */}
      <ConfirmationModal
        isOpen={activeModal === 'confirm'}
        data={modalData}
        onClose={resetModalState}
        onConfirm={handleConfirmAction}
      />

      <AssignmentModal
        isOpen={activeModal === 'assignment'}
        teacher={selectedTeacher}
        teachers={teachers}
        classes={classes}
        selectedClassId={selectedClassId}
        selectedSubjects={selectedSubjects}
        currentSubject={currentSubject}
        assignAsFormTeacher={assignAsFormTeacher}
        isAssigning={isAssigningTeacher}
        roleType={coverRoleType}
        startDate={coverStartDate}
        endDate={coverEndDate}
        onRoleTypeChange={setCoverRoleType}
        onStartDateChange={setCoverStartDate}
        onEndDateChange={setCoverEndDate}
        onTeacherChange={setSelectedTeacher}
        onClassChange={setSelectedClassId}
        onSubjectChange={setCurrentSubject}
        onAddSubject={handleAddSubject}
        onRemoveSubject={handleRemoveSubject}
        onFormTeacherChange={setAssignAsFormTeacher}
        onAssign={handleAssignTeacher}
        onClose={resetModalState}
      />

      {isUserAdmin && (
        <DepartmentsOverviewDialog
          open={showDepartments}
          onOpenChange={setShowDepartments}
          actor={{ uid: user?.uid || '', name: user?.fullName || 'Admin' }}
        />
      )}

      <EditTeacherModal
        isOpen={activeModal === 'edit'}
        teacher={selectedTeacher}
        editData={editTeacherData}
        isUpdating={isUpdatingTeacher}
        onDataChange={setEditTeacherData}
        onAddSubject={handleAddSubjectToTeacher}
        onRemoveSubject={handleRemoveSubjectFromTeacher}
        onSave={handleEditTeacher}
        onClose={resetModalState}
      />

      <DeleteTeacherModal
        isOpen={activeModal === 'delete'}
        teacher={selectedTeacher}
        isDeleting={isDeletingTeacher}
        onConfirm={handleDeleteTeacher}
        onClose={resetModalState}
      />

      <RemoveSubjectModal
        isOpen={activeModal === 'subject-remove'}
        teacher={selectedTeacher}
        className={selectedClassName}
        subject={selectedSubjectToRemove}
        isRemoving={isRemovingSubject}
        onConfirm={handleRemoveSubjectFromClass}
        onClose={resetModalState}
      />

      <TransferTeacherModal
        isOpen={activeModal === 'transfer'}
        teacher={selectedTeacher}
        sourceClassId={selectedClassId}
        sourceClassName={selectedClassName}
        classes={classes}
        targetClassId={targetClassId}
        isTransferring={isTransferringTeacher}
        onTargetClassChange={setTargetClassId}
        onConfirm={handleTransferTeacher}
        onClose={resetModalState}
      />

      <BulkRemoveModal
        isOpen={activeModal === 'bulk-remove'}
        teacher={selectedTeacher}
        assignments={bulkRemoveAssignments}
        classes={classes}
        isLoading={isRemovingTeacher}
        onConfirm={handleConfirmBulkRemove}
        onClose={resetModalState}
      />

      <TeachersPreviewModal
        isOpen={activeModal === 'teachers-preview'}
        teachers={previewTeachers}
        classes={classes}
        assignments={previewAssignments}
        filterInfo={previewFilterInfo}
        onClose={resetModalState}
        onDownload={handleDownloadClick}
        isDownloading={false}
      />

      <OverlappingSlotsModal
        isOpen={showOverlappingSlots}
        slots={overlappingSlots}
        isLoading={isLoadingOverlapping}
        isResolving={isResolvingSlotConflict}
        onClose={() => setShowOverlappingSlots(false)}
        onResolve={handleResolveOverlap}
      />
    </>
  );
}
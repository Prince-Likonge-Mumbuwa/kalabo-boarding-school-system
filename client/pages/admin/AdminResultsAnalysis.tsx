// @/pages/admin/AdminResultsAnalysis.tsx 

import { SCHOOL_NAME_CAPS } from '@/lib/school';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Btn, Card, CardHead, Empty, Page, PageHead, PageSkeleton, PickList, plural, StatCard, StatRow, table } from '@/components/admin/kit';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useResultsAnalytics } from '@/hooks/useResults';
import { activeExamsFor, pickTermConfig, gradeForPercentage, isFailGrade, isQuantityGrade } from '@/services/resultsGrid';
import { getCurrentAcademicTerm, type TermName } from '@/utils/academicTerm';
import { useExamConfig } from '@/hooks/useExamConfig';
import { useSchoolClasses } from '@/hooks/useSchoolClasses';
import { useSchoolLearners } from '@/hooks/useSchoolLearners';
import { AlertCircle, Calendar, CheckCircle2, Download, FileText, GraduationCap, Loader2, RefreshCw, Target, Users, XCircle } from 'lucide-react';
import { StudentResult } from '@/services/resultsService';
import { Learner } from '@/types/school';

// ==================== TYPES ====================
interface GradeDistribution {
  grade: number;
  boys: number;
  girls: number;
  total: number;
  percentage: number;
  passStatus: 'distinction' | 'merit' | 'credit' | 'satisfactory' | 'fail';
}

interface ClassPerformance {
  classId: string;
  className: string;
  candidates: {
    boys: number;
    girls: number;
    total: number;
  };
  sat: {
    boys: number;
    girls: number;
    total: number;
  };
  gradeDistribution: GradeDistribution[];
  performance: {
    quality: {
      boys: number;
      girls: number;
      total: number;
      percentage: number;
    };
    quantity: {
      boys: number;
      girls: number;
      total: number;
      percentage: number;
    };
    fail: {
      boys: number;
      girls: number;
      total: number;
      percentage: number;
    };
  };
  subjectPerformance?: Array<{
    subject: string;
    teacher: string;
    quality: number;
    quantity: number;
    fail: number;
  }>;
}

interface SubjectPerformance {
  subject: string;
  teacher: string;
  classCount: number;
  studentCount: number;
  averageGrade: number;
  qualityRate: number;
  quantityRate: number;
  failRate: number;
}

// Types for PDF data
interface SubjectMetrics {
  registered: number;
  sat: number;
  absent: number;
  dist: number;      // Grades 1-2
  merit: number;     // Grades 3-4
  credit: number;    // Grades 5-6
  pass: number;      // Grades 7-8
  fail: number;      // Grade 9 only
  quality: number;   // Grades 1-2
  quantity: number;  // Grades 3-8
}

interface SubjectData {
  name: string;
  boys: SubjectMetrics;
  girls: SubjectMetrics;
}

interface AdminResultsData {
  schoolName: string;
  address: string;
  className: string;
  term: string;
  year: number;
  subjects: SubjectData[];
  generatedDate: string;
  examConfigSummary?: string; // Show which exams were included
}

// ==================== NOTIFICATION COMPONENT ====================
const Notification = ({ 
  type, 
  message, 
  description, 
  onClose 
}: { 
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  description?: string;
  onClose: () => void;
}) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    info: <AlertCircle className="w-5 h-5 text-blue-500" />,
    warning: <AlertCircle className="w-5 h-5 text-yellow-500" />
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200',
    warning: 'bg-yellow-50 border-yellow-200'
  };

  return (
    <div className={`fixed top-4 right-4 z-50 max-w-md w-full rounded-xl border p-4 shadow-lg animate-in slide-in-from-top-2 duration-300 ${bgColors[type]}`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {icons[type]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">{message}</p>
          {description && (
            <p className="text-xs text-slate-600 mt-1">{description}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="flex-shrink-0 ml-2 p-1 hover:bg-white/50 rounded-lg transition-colors"
        >
          <XCircle size={16} className="text-slate-400 hover:text-slate-600" />
        </button>
      </div>
    </div>
  );
};

// ==================== SMALL PARTS ====================

const GRADE_COLOURS = ['', 'bg-emerald-600', 'bg-emerald-500', 'bg-blue-600', 'bg-blue-500', 'bg-amber-500', 'bg-amber-500', 'bg-orange-500', 'bg-orange-500', 'bg-red-500'];
const GradeBadge = ({ grade }: { grade: number }) => (
  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-[13px] font-bold text-white ${GRADE_COLOURS[grade] ?? GRADE_COLOURS[9]}`}>{grade}</span>
);

/** One bar of 100%: quality (grades 1–2), quantity (3–8) and fail (9). */
const PassBar = ({ quality, quantity, fail }: { quality: number; quantity: number; fail: number }) => (
  <span className="flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-slate-100" title={`Quality ${quality}%, quantity ${quantity}%, fail ${fail}%`}>
    <span className="bg-emerald-500" style={{ width: `${quality}%` }} /><span className="bg-blue-500" style={{ width: `${quantity}%` }} /><span className="bg-red-500" style={{ width: `${fail}%` }} />
  </span>
);
const PassKey = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600">
    {[['Quality, grades 1–2', 'bg-emerald-500'], ['Quantity, grades 3–8', 'bg-blue-500'], ['Fail, grade 9', 'bg-red-500']].map(([name, colour]) => <span key={name} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${colour}`} />{name}</span>)}
  </div>
);
/** Fail rates stand out only when they are high. */
const failTone = (rate: number) => (rate > 10 ? 'font-semibold text-red-700' : rate > 5 ? 'font-semibold text-amber-700' : 'text-slate-700');

// ==================== HELPER FUNCTIONS ====================

/**
 * Get list of configured exam types for a term/year
 */
// Active exams: the app-wide rule (box ticked AND total marks > 0), same as
// the monitor, Results Entry and report cards.
const getConfiguredExamTypes = (examConfig: any): string[] => activeExamsFor(examConfig);

/**
 * Calculate average grade for a student in a subject across configured exams
 */
const calculateStudentSubjectAverageGrade = (
  studentId: string,
  subjectId: string,
  allResults: StudentResult[],
  configuredExamTypes: string[]
): number | null => {
  // Get all results for this student and subject that match configured exam types
  const subjectResults = allResults.filter(r => 
    r.studentId === studentId && 
    r.subjectId === subjectId &&
    r.percentage >= 0 && // Only include valid scores
    configuredExamTypes.includes(r.examType) // Only include configured exams
  );
  
  if (subjectResults.length === 0) return null;
  
  // Calculate average percentage across all configured exams
  const avgPercentage = subjectResults.reduce((sum, r) => sum + r.percentage, 0) / subjectResults.length;
  
  // Same ECZ grade bands as the report cards
  return gradeForPercentage(avgPercentage);
};

// ==================== MAIN COMPONENT ====================
export default function AdminResultsAnalysis() {
  
  // State for notifications
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
    description?: string;
  }>>([]);

  // State for filters
  const [selectedClass, setSelectedClass] = useState<string>('all');
  // Opens on the current academic term (was fixed to Term 1 2026).
  const [selectedTerm, setSelectedTerm] = useState<TermName>(() => getCurrentAcademicTerm().term);
  const [selectedYear, setSelectedYear] = useState<number>(() => getCurrentAcademicTerm().year);
  const [isDownloading, setIsDownloading] = useState(false);

  // Get classes for filter
  const { classes, isLoading: classesLoading } = useSchoolClasses({ isActive: true });

  // Get exam configuration for the selected term and year
  const { 
    configs: examConfigs, 
    isLoading: loadingExamConfig 
  } = useExamConfig({ year: selectedYear, term: selectedTerm });
  
  // The active config for exactly this term/year (same choice as every results screen)
  const currentExamConfig = pickTermConfig(examConfigs as any[], selectedTerm, selectedYear);
  
  // Get list of configured exam types for this term
  const configuredExamTypes = useMemo(() => {
    return getConfiguredExamTypes(currentExamConfig);
  }, [currentExamConfig]);

  // Get all learners for gender data
  const { learners, isLoading: learnersLoading } = useSchoolLearners();

  // Use the analytics hook with real data
  const { 
    analytics, 
    results: rawResults, 
    isLoading, 
    isFetching, 
    refetch 
  } = useResultsAnalytics({
    classId: selectedClass !== 'all' ? selectedClass : undefined,
    term: selectedTerm,
    year: selectedYear,
  });

  // Only marks of learners who are currently active count (same rule as the
  // monitor and report cards); marks of learners who left are ignored.
  const results = useMemo(() => {
    if (!learners?.length) return rawResults;
    const active = new Set<string>();
    learners.forEach((l: any) => {
      if (l.id) active.add(l.id);
      if (l.studentId) active.add(l.studentId);
    });
    return rawResults.filter((r: StudentResult) => active.has(r.studentId));
  }, [rawResults, learners]);

  // ==================== HELPER FUNCTIONS ====================
  
  const showNotification = useCallback((
    type: 'success' | 'error' | 'info' | 'warning',
    message: string,
    description?: string
  ) => {
    const id = Math.random().toString(36).substring(7);
    setNotifications(prev => [...prev, { id, type, message, description }]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  // ==================== STUDENT DATA MAPPING ====================
  
  // Map both document IDs and custom student IDs to gender
  const studentDataMap = useMemo(() => {
    const docIdToGender = new Map<string, 'M' | 'F'>();
    const customIdToGender = new Map<string, 'M' | 'F'>();
    const docIdToCustomId = new Map<string, string>();
    const customIdToDocId = new Map<string, string>();
    
    console.log('Building studentDataMap from', learners.length, 'learners');
    
    learners.forEach((learner: Learner) => {
      // Document ID (Firestore internal ID)
      if (learner.id) {
        if (learner.gender) {
          docIdToGender.set(learner.id, learner.gender === 'male' ? 'M' : 'F');
        }
        
        // Map to custom ID if available
        if (learner.studentId) {
          docIdToCustomId.set(learner.id, learner.studentId);
        }
      }
      
      // Custom ID (display ID like "G10B_001")
      if (learner.studentId) {
        if (learner.gender) {
          customIdToGender.set(learner.studentId, learner.gender === 'male' ? 'M' : 'F');
        }
        
        // Map to document ID
        if (learner.id) {
          customIdToDocId.set(learner.studentId, learner.id);
        }
      }
    });
    
    console.log('studentDataMap built:', {
      docIdToGender: docIdToGender.size,
      customIdToGender: customIdToGender.size,
      docIdToCustomId: docIdToCustomId.size,
      customIdToDocId: customIdToDocId.size
    });
    
    return { docIdToGender, customIdToGender, docIdToCustomId, customIdToDocId };
  }, [learners]);

  // Helper function to get gender from a student ID
  const getStudentGender = useCallback((studentId: string): 'M' | 'F' | undefined => {
    // Method 1: Try as document ID
    let gender = studentDataMap.docIdToGender.get(studentId);
    
    // Method 2: Try as custom ID
    if (!gender) {
      gender = studentDataMap.customIdToGender.get(studentId);
    }
    
    // Method 3: Try to find learner by direct comparison (fallback)
    if (!gender) {
      const learner = learners.find(l => 
        l.id === studentId || 
        l.studentId === studentId
      );
      if (learner?.gender) {
        gender = learner.gender === 'male' ? 'M' : 'F';
      }
    }
    
    return gender;
  }, [learners, studentDataMap]);

  // ==================== PROCESS RESULTS USING AVERAGES OF CONFIGURED EXAMS ====================
  
  // Group results by subject for quick access
  const subjectGroups = useMemo(() => {
    const groups = new Map<string, StudentResult[]>();
    results.forEach((result: StudentResult) => {
      const key = result.subjectId || 'Unknown';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(result);
    });
    return groups;
  }, [results]);

  // Get subject name map from teacher assignments
  const subjectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (selectedClass !== 'all') {
      const classData = classes.find(c => c.id === selectedClass);
      classData?.teacherAssignments?.forEach(assignment => {
        map.set(assignment.subjectId, assignment.subject);
      });
    }
    return map;
  }, [classes, selectedClass]);

  // Calculate student-subject averages using only configured exams
  const studentSubjectAverages = useMemo(() => {
    if (configuredExamTypes.length === 0) return new Map();
    
    const averages = new Map<string, Map<string, { avgGrade: number; gender?: 'M' | 'F' }>>();
    
    // Get unique student-subject combinations
    const uniqueCombinations = new Set<string>();
    results.forEach((r: StudentResult) => {
      // Only include results from configured exam types
      if (configuredExamTypes.includes(r.examType)) {
        uniqueCombinations.add(`${r.studentId}|${r.subjectId}`);
      }
    });
    
    // Calculate average grade for each student-subject combination
    uniqueCombinations.forEach(combo => {
      const [studentId, subjectId] = combo.split('|');
      
      const avgGrade = calculateStudentSubjectAverageGrade(
        studentId, 
        subjectId, 
        results,
        configuredExamTypes
      );
      
      if (avgGrade !== null) {
        // Get gender
        const gender = getStudentGender(studentId);
        
        // Store in map
        if (!averages.has(studentId)) {
          averages.set(studentId, new Map());
        }
        averages.get(studentId)!.set(subjectId, { avgGrade, gender });
      }
    });
    
    return averages;
  }, [results, getStudentGender, configuredExamTypes]);

  // Calculate grade distribution based on averages
  const gradeDistribution = useMemo((): GradeDistribution[] => {
    if (studentSubjectAverages.size === 0 || configuredExamTypes.length === 0) return [];

    const gradeMap = new Map<number, { boys: number; girls: number; unknown: number }>();
    
    // Initialize grades 1-9
    for (let i = 1; i <= 9; i++) {
      gradeMap.set(i, { boys: 0, girls: 0, unknown: 0 });
    }

    let matchedCount = 0;
    let unmatchedCount = 0;

    // Count each student-subject average
    studentSubjectAverages.forEach((subjectMap) => {
      subjectMap.forEach(({ avgGrade, gender }) => {
        const current = gradeMap.get(avgGrade) || { boys: 0, girls: 0, unknown: 0 };
        
        if (gender === 'M') {
          gradeMap.set(avgGrade, { ...current, boys: current.boys + 1 });
          matchedCount++;
        } else if (gender === 'F') {
          gradeMap.set(avgGrade, { ...current, girls: current.girls + 1 });
          matchedCount++;
        } else {
          gradeMap.set(avgGrade, { ...current, unknown: current.unknown + 1 });
          unmatchedCount++;
        }
      });
    });

    // Log matching rate if there are unmatched students
    if (unmatchedCount > 0) {
      console.log('Grade distribution matching:', { 
        matchedCount, 
        unmatchedCount, 
        total: matchedCount + unmatchedCount,
        matchRate: Math.round((matchedCount / (matchedCount + unmatchedCount)) * 100) + '%'
      });
    }

    const total = matchedCount + unmatchedCount;

    const getPassStatus = (grade: number): 'distinction' | 'merit' | 'credit' | 'satisfactory' | 'fail' => {
      if (grade <= 2) return 'distinction';
      if (grade <= 4) return 'merit';
      if (grade <= 6) return 'credit';
      if (grade <= 8) return 'satisfactory'; // Grades 7-8
      return 'fail'; // Grade 9 only
    };

    return Array.from(gradeMap.entries())
      .map(([grade, counts]) => ({
        grade,
        boys: counts.boys,
        girls: counts.girls,
        total: counts.boys + counts.girls + counts.unknown,
        percentage: total > 0 ? Math.round(((counts.boys + counts.girls + counts.unknown) / total) * 100) : 0,
        passStatus: getPassStatus(grade)
      }))
      .filter(g => g.total > 0);
  }, [studentSubjectAverages, configuredExamTypes]);

  // ==================== UPDATED SCHOOL-WIDE METRICS USING AVERAGES ====================
  const schoolMetrics = useMemo(() => {
    if (studentSubjectAverages.size === 0 || configuredExamTypes.length === 0) {
      return {
        totalStudents: 0,
        totalAssessments: 0,
        averageScore: 0,
        qualityRate: 0,      // Grades 1-2 only
        quantityRate: 0,     // Grades 3-8
        failRate: 0,         // Grade 9 only
        distinctionRate: 0,
        classesCount: classes?.length || 0,
        subjectsCount: 0,
        configuredExamsCount: 0
      };
    }

    // Collect all student-subject average grades
    const allGrades: { grade: number; gender?: 'M' | 'F' }[] = [];
    
    studentSubjectAverages.forEach((subjectMap) => {
      subjectMap.forEach(({ avgGrade, gender }) => {
        allGrades.push({ grade: avgGrade, gender });
      });
    });

    const totalAssessments = allGrades.length;
    
    const distinctionCount = allGrades.filter(g => g.grade <= 2).length;
    const qualityCount = allGrades.filter(g => g.grade <= 2).length;      // Quality: Grades 1-2
    const quantityCount = allGrades.filter(g => isQuantityGrade(g.grade)).length; // Quantity: Grades 3-8
    const failCount = allGrades.filter(g => isFailGrade(g.grade)).length;         // Fail: Grade 9 only
    
    const uniqueStudents = studentSubjectAverages.size;
    const uniqueSubjects = new Set(
      Array.from(studentSubjectAverages.values())
        .flatMap(subjectMap => Array.from(subjectMap.keys()))
    ).size;

    // Calculate average score from all valid results that are configured
    const validResults = results.filter(r => 
      r.percentage >= 0 && 
      configuredExamTypes.includes(r.examType)
    );
    const avgScore = validResults.length > 0
      ? Math.round(validResults.reduce((sum, r) => sum + r.percentage, 0) / validResults.length)
      : 0;

    return {
      totalStudents: uniqueStudents,
      totalAssessments,
      averageScore: avgScore,
      qualityRate: totalAssessments > 0 ? Math.round((qualityCount / totalAssessments) * 100) : 0,
      quantityRate: totalAssessments > 0 ? Math.round((quantityCount / totalAssessments) * 100) : 0,
      failRate: totalAssessments > 0 ? Math.round((failCount / totalAssessments) * 100) : 0,
      distinctionRate: totalAssessments > 0 ? Math.round((distinctionCount / totalAssessments) * 100) : 0,
      classesCount: classes?.length || 0,
      subjectsCount: uniqueSubjects,
      configuredExamsCount: configuredExamTypes.length
    };
  }, [studentSubjectAverages, results, classes, configuredExamTypes]);

  // ==================== UPDATED CLASS-LEVEL PERFORMANCE USING AVERAGES ====================
  const classPerformance = useMemo((): ClassPerformance[] => {
    if (studentSubjectAverages.size === 0 || !classes || configuredExamTypes.length === 0) return [];

    // Group students by class
    const studentClassMap = new Map<string, string>();
    
    // Get class data from learners
    learners.forEach(learner => {
      if (learner.id && learner.classId) {
        studentClassMap.set(learner.id, learner.classId);
      }
      if (learner.studentId && learner.classId) {
        studentClassMap.set(learner.studentId, learner.classId);
      }
    });

    // Group grades by class
    const classGradesMap = new Map<string, { grade: number; gender?: 'M' | 'F' }[]>();
    
    studentSubjectAverages.forEach((subjectMap, studentId) => {
      const classId = studentClassMap.get(studentId);
      if (classId) {
        if (!classGradesMap.has(classId)) {
          classGradesMap.set(classId, []);
        }
        subjectMap.forEach(({ avgGrade, gender }) => {
          classGradesMap.get(classId)!.push({ grade: avgGrade, gender });
        });
      }
    });

    return Array.from(classGradesMap.entries()).map(([classId, classGrades]) => {
      const total = classGrades.length;
      const className = classes.find(c => c.id === classId)?.name || classId;

      // Grade distribution for this class
      const gradeMap = new Map<number, { boys: number; girls: number; unknown: number }>();
      for (let i = 1; i <= 9; i++) gradeMap.set(i, { boys: 0, girls: 0, unknown: 0 });
      
      classGrades.forEach(({ grade, gender }) => {
        const current = gradeMap.get(grade)!;
        
        if (gender === 'M') {
          gradeMap.set(grade, { ...current, boys: current.boys + 1 });
        } else if (gender === 'F') {
          gradeMap.set(grade, { ...current, girls: current.girls + 1 });
        } else {
          gradeMap.set(grade, { ...current, unknown: current.unknown + 1 });
        }
      });

      const gradeDistribution = Array.from(gradeMap.entries())
        .map(([grade, counts]) => {
          let passStatus: 'distinction' | 'merit' | 'credit' | 'satisfactory' | 'fail';
          if (grade <= 2) passStatus = 'distinction';
          else if (grade <= 4) passStatus = 'merit';
          else if (grade <= 6) passStatus = 'credit';
          else if (grade <= 8) passStatus = 'satisfactory';
          else passStatus = 'fail';
          
          return {
            grade,
            boys: counts.boys,
            girls: counts.girls,
            total: counts.boys + counts.girls + counts.unknown,
            percentage: total > 0 ? Math.round(((counts.boys + counts.girls + counts.unknown) / total) * 100) : 0,
            passStatus
          };
        })
        .filter(g => g.total > 0);

      // Performance metrics using averages
      const qualityBoys = classGrades.filter(g => g.grade <= 2 && g.gender === 'M').length;
      const qualityGirls = classGrades.filter(g => g.grade <= 2 && g.gender === 'F').length;
      
      const quantityBoys = classGrades.filter(g => isQuantityGrade(g.grade) && g.gender === 'M').length;
      const quantityGirls = classGrades.filter(g => isQuantityGrade(g.grade) && g.gender === 'F').length;
      
      const failBoys = classGrades.filter(g => isFailGrade(g.grade) && g.gender === 'M').length;
      const failGirls = classGrades.filter(g => isFailGrade(g.grade) && g.gender === 'F').length;

      const qualityCount = qualityBoys + qualityGirls;
      const quantityCount = quantityBoys + quantityGirls;
      const failCount = failBoys + failGirls;

      return {
        classId,
        className,
        candidates: {
          boys: qualityBoys + quantityBoys + failBoys,
          girls: qualityGirls + quantityGirls + failGirls,
          total: classGrades.length
        },
        sat: {
          boys: classGrades.filter(g => g.gender === 'M').length,
          girls: classGrades.filter(g => g.gender === 'F').length,
          total: classGrades.length
        },
        gradeDistribution,
        performance: {
          quality: {
            boys: qualityBoys,
            girls: qualityGirls,
            total: qualityCount,
            percentage: total > 0 ? Math.round((qualityCount / total) * 100) : 0
          },
          quantity: {
            boys: quantityBoys,
            girls: quantityGirls,
            total: quantityCount,
            percentage: total > 0 ? Math.round((quantityCount / total) * 100) : 0
          },
          fail: {
            boys: failBoys,
            girls: failGirls,
            total: failCount,
            percentage: total > 0 ? Math.round((failCount / total) * 100) : 0
          }
        }
      };
    });
  }, [studentSubjectAverages, classes, learners, configuredExamTypes]);

  // ==================== UPDATED SUBJECT PERFORMANCE USING AVERAGES ====================
  const subjectPerformance = useMemo((): SubjectPerformance[] => {
    if (studentSubjectAverages.size === 0 || configuredExamTypes.length === 0) return [];

    const subjectMap = new Map<string, {
      teacher: string;
      classes: Set<string>;
      students: Set<string>;
      grades: number[];
    }>();

    // Group average grades by subject
    studentSubjectAverages.forEach((subjectMapForStudent, studentId) => {
      subjectMapForStudent.forEach(({ avgGrade }, subjectId) => {
        if (!subjectMap.has(subjectId)) {
          // Find teacher name from results
          const result = results.find(r => r.subjectId === subjectId);
          subjectMap.set(subjectId, {
            teacher: result?.teacherName || 'Unknown',
            classes: new Set(),
            students: new Set(),
            grades: []
          });
        }
        const data = subjectMap.get(subjectId)!;
        data.students.add(studentId);
        data.grades.push(avgGrade);
        
        // Add class ID if we can find it
        const learner = learners.find(l => l.id === studentId || l.studentId === studentId);
        if (learner?.classId) {
          data.classes.add(learner.classId);
        }
      });
    });

    return Array.from(subjectMap.entries()).map(([subject, data]) => {
      const total = data.grades.length;
      const quality = data.grades.filter(g => g <= 2).length;           // Quality: Grades 1-2
      const quantity = data.grades.filter(g => isQuantityGrade(g)).length; // Quantity: Grades 3-8
      const fail = data.grades.filter(g => isFailGrade(g)).length;              // Fail: Grade 9 only
      const averageGrade = data.grades.reduce((sum, g) => sum + g, 0) / total;

      return {
        subject,
        teacher: data.teacher,
        classCount: data.classes.size,
        studentCount: data.students.size,
        averageGrade: Math.round(averageGrade * 10) / 10,
        qualityRate: Math.round((quality / total) * 100),
        quantityRate: Math.round((quantity / total) * 100),
        failRate: Math.round((fail / total) * 100)
      };
    }).sort((a, b) => a.failRate - b.failRate);
  }, [studentSubjectAverages, results, learners, configuredExamTypes]);

  // ==================== UPDATED PDF DOWNLOAD FUNCTION WITH LOGO ====================
  const handleDownloadPDF = async () => {
    try {
      if (studentSubjectAverages.size === 0 || configuredExamTypes.length === 0) {
        showNotification(
          'warning',
          'No data to export',
          'There are no valid results for the selected filters or no exams configured.'
        );
        return;
      }

      setIsDownloading(true);
      
      showNotification(
        'info',
        'Generating PDF...',
        'Please wait while we prepare your download.'
      );

      // Calculate metrics for a group of grades
      const calculateMetrics = (grades: number[]): SubjectMetrics => {
        const total = grades.length;
        
        // Grade distribution using updated ranges
        const dist = grades.filter(g => g <= 2).length;                 // Grades 1-2
        const merit = grades.filter(g => g >= 3 && g <= 4).length;      // Grades 3-4
        const credit = grades.filter(g => g >= 5 && g <= 6).length;     // Grades 5-6
        const pass = grades.filter(g => g === 7 || g === 8).length;                // Grades 7-8
        const fail = grades.filter(g => isFailGrade(g)).length;                 // Grade 9 only
        
        // Quality and quantity passes as per updated definitions
        const quality = grades.filter(g => g <= 2).length;              // Quality: Grades 1-2
        const quantity = grades.filter(g => isQuantityGrade(g)).length;   // Quantity: Grades 3-8

        return {
          registered: total,
          sat: total,
          absent: 0,
          dist,
          merit,
          credit,
          pass,
          fail,
          quality,
          quantity
        };
      };

      // Build subject data array using averages
      const subjects: SubjectData[] = [];

      // Group by subject using our averages map
      const subjectGradesMap = new Map<string, { boys: number[]; girls: number[]; unknown: number[] }>();
      
      studentSubjectAverages.forEach((subjectMap, studentId) => {
        const gender = getStudentGender(studentId);
        
        subjectMap.forEach(({ avgGrade }, subjectId) => {
          if (!subjectGradesMap.has(subjectId)) {
            subjectGradesMap.set(subjectId, { boys: [], girls: [], unknown: [] });
          }
          
          const data = subjectGradesMap.get(subjectId)!;
          if (gender === 'M') {
            data.boys.push(avgGrade);
          } else if (gender === 'F') {
            data.girls.push(avgGrade);
          } else {
            data.unknown.push(avgGrade);
          }
        });
      });

      // Convert to SubjectData format
      for (const [subjectId, grades] of subjectGradesMap.entries()) {
        const displayName = subjectNameMap.get(subjectId) || 
                            results.find(r => r.subjectId === subjectId)?.subjectName || 
                            subjectId;
        
        subjects.push({
          name: displayName,
          boys: calculateMetrics([...grades.boys, ...grades.unknown]),
          girls: calculateMetrics(grades.girls)
        });
      }

      // Sort subjects alphabetically
      subjects.sort((a, b) => a.name.localeCompare(b.name));

      // Create exam config summary text
      const examTypeLabels = {
        week4: 'Week 4',
        week8: 'Week 8',
        endOfTerm: 'End of Term'
      };
      
      const examConfigSummary = configuredExamTypes
        .map(type => examTypeLabels[type as keyof typeof examTypeLabels])
        .join(' + ');

      // Prepare PDF data
      const pdfData: AdminResultsData = {
        schoolName: SCHOOL_NAME_CAPS,
        address: 'P.O BOX 930096',
        className: selectedClass !== 'all' 
          ? classes?.find(c => c.id === selectedClass)?.name || 'All Classes'
          : 'All Classes',
        term: selectedTerm,
        year: selectedYear,
        subjects,
        generatedDate: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        examConfigSummary: `Based on: ${examConfigSummary}`
      };

      // Generate PDF - The PDF generator will automatically handle the logo
      const { generateResultsAnalysisPDF } = await import('@/services/pdf/resultsAnalysisPDFLib');
      const pdfBytes = await generateResultsAnalysisPDF(pdfData);

      // A copy backed by a plain ArrayBuffer, the only kind Blob accepts.
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const filename = [
        'school-results',
        pdfData.className.replace(/\s+/g, '-'),
        pdfData.term.replace(/\s+/g, '-'),
        pdfData.year
      ].join('-') + '.pdf';
      
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      showNotification(
        'success',
        'PDF Downloaded',
        `Successfully generated PDF with ${subjects.length} subjects based on ${configuredExamTypes.length} configured exams.`
      );

    } catch (error) {
      console.error('PDF Generation Error:', error);
      showNotification(
        'error',
        'PDF Generation Failed',
        error instanceof Error ? error.message : 'An error occurred while generating the PDF.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // Handle filter change
  const handleFilterChange = (type: 'class' | 'term' | 'year', value: string | number) => {
    if (type === 'class') setSelectedClass(value as string);
    if (type === 'term') setSelectedTerm(value as TermName);
    if (type === 'year') setSelectedYear(value as number);
  };

  // Handle refresh
  const handleRefresh = async () => {
    showNotification(
      'info',
      'Refreshing data...',
      'Fetching the latest results.'
    );
    await refetch();
    showNotification(
      'success',
      'Data updated',
      'Results are now current.'
    );
  };

  // Years for filter
  const years = [2026, 2027, 2028, 2029, 2030];

  // Check if exams are configured
  const hasExamsConfigured = configuredExamTypes.length > 0;

  const testNames = configuredExamTypes.map(t => (t === 'week4' ? 'Week 4' : t === 'week8' ? 'Week 8' : 'End of Term'));
  const boysTotal = gradeDistribution.reduce((sum, g) => sum + g.boys, 0);
  const girlsTotal = gradeDistribution.reduce((sum, g) => sum + g.girls, 0);
  const largestGrade = Math.max(1, ...gradeDistribution.map(g => g.total));

  return (
    <DashboardLayout activeTab="results">
      {/* Notifications */}
      <div className="fixed right-4 top-4 z-50 max-w-[90vw] space-y-2 sm:max-w-md">
        {notifications.map(notification => (
          <Notification
            key={notification.id}
            type={notification.type}
            message={notification.message}
            description={notification.description}
            onClose={() => removeNotification(notification.id)}
          />
        ))}
      </div>

      <Page>
        <PageHead title="School Results Analysis" about={<span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1"><strong className="font-semibold text-slate-900">{selectedTerm} {selectedYear}</strong>{hasExamsConfigured && `Average of ${testNames.join(', ')}`}{isFetching && <span className="inline-flex items-center gap-1.5 text-[13px] text-blue-700"><Loader2 size={13} className="animate-spin" /> updating</span>}</span>}>
          <PickList label="Class" className="w-full sm:w-44" value={selectedClass} onChange={(e) => handleFilterChange('class', e.target.value)}>
            <option value="all">All classes</option>
            {classes.map(cls => <option key={cls.id} value={cls.id}>{cls.name} ({cls.students})</option>)}
          </PickList>
          <PickList label="Term" className="w-28" value={selectedTerm} onChange={(e) => handleFilterChange('term', e.target.value)}>
            <option value="Term 1">Term 1</option>
            <option value="Term 2">Term 2</option>
            <option value="Term 3">Term 3</option>
          </PickList>
          <PickList label="Year" className="w-24" value={selectedYear} onChange={(e) => handleFilterChange('year', Number(e.target.value))}>
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </PickList>
          <Btn className="h-11 w-11 px-0" aria-label="Refresh" title="Refresh" onClick={handleRefresh} disabled={isFetching}><RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} /></Btn>
          <Btn tone="primary" className="h-11" busy={isDownloading} onClick={handleDownloadPDF} disabled={studentSubjectAverages.size === 0 || isFetching || !hasExamsConfigured}>{!isDownloading && <Download size={16} />} Download PDF</Btn>
        </PageHead>

        {isLoading || classesLoading || learnersLoading || loadingExamConfig ? (
          <PageSkeleton />
        ) : !hasExamsConfigured ? (
          <Card><Empty icon={<Calendar size={22} />} title={`No exams configured for ${selectedTerm} ${selectedYear}`} action={<Link to="/dashboard/admin/exams" className="inline-flex h-10 items-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Open Exam Management</Link>}>Set up this term's tests to see its results.</Empty></Card>
        ) : studentSubjectAverages.size === 0 ? (
          <Card><Empty icon={<FileText size={22} />} title="No results yet">{selectedClass !== 'all' ? `No marks for ${classes.find(c => c.id === selectedClass)?.name} in ${selectedTerm} ${selectedYear}.` : `No marks have been entered for ${selectedTerm} ${selectedYear}.`}</Empty></Card>
        ) : (
          <>
            <StatRow className="sm:grid-cols-4">
              <StatCard label="Learners" value={schoolMetrics.totalStudents.toLocaleString()} hint={plural(schoolMetrics.classesCount, 'class', 'classes')} icon={<Users size={18} />} />
              <StatCard label="Quality pass" value={`${schoolMetrics.qualityRate}%`} hint="Grades 1–2" tone="green" icon={<Target size={18} />} />
              <StatCard label="Quantity pass" value={`${schoolMetrics.quantityRate}%`} hint="Grades 3–8" icon={<GraduationCap size={18} />} />
              <StatCard label="Fail" value={`${schoolMetrics.failRate}%`} hint="Grade 9, below 40%" tone="red" icon={<AlertCircle size={18} />} />
            </StatRow>

            {/* How many marks fall in each grade, boys and girls in one bar */}
            <Card className="overflow-hidden">
              <CardHead title="Grade distribution" hint={`${(boysTotal + girlsTotal).toLocaleString()} subject averages`}
                right={<div className="flex gap-4 text-[13px] text-slate-600"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-600" /> Boys {boysTotal.toLocaleString()}</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> Girls {girlsTotal.toLocaleString()}</span></div>} />
              <ul className="space-y-2.5 px-4 pb-6 sm:px-6">
                {gradeDistribution.map(g => (
                  <li key={g.grade} className="flex items-center gap-3 sm:gap-4">
                    <GradeBadge grade={g.grade} />
                    <span className="hidden w-24 shrink-0 text-sm capitalize text-slate-700 sm:block">{g.passStatus}</span>
                    <span className="flex h-6 min-w-0 flex-1 gap-[2px]" title={`Grade ${g.grade}: ${g.boys} boys, ${g.girls} girls`}>
                      <span className="rounded-l-md bg-blue-600" style={{ width: `${(g.boys / largestGrade) * 100}%` }} /><span className="rounded-r-md bg-orange-500" style={{ width: `${(g.girls / largestGrade) * 100}%` }} />
                    </span>
                    <span className="hidden w-24 shrink-0 text-right text-[13px] tabular-nums text-slate-500 md:block">{g.boys} · {g.girls}</span>
                    <span className="w-9 shrink-0 text-right text-sm tabular-nums text-slate-700">{g.total}</span>
                    <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">{g.percentage}%</span>
                  </li>
                ))}
              </ul>
            </Card>

            {classPerformance.length > 0 && (
              <Card className="overflow-hidden">
                <CardHead title="By class" right={<PassKey />} />
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead className={table.head}><tr>
                      <th className={table.th}>Class</th><th className={`${table.th} hidden w-[34%] sm:table-cell`}>Result</th><th className={`${table.th} text-right`}>Quality</th><th className={`${table.th} text-right`}>Quantity</th><th className={`${table.th} text-right`}>Fail</th><th className={`${table.th} hidden text-right md:table-cell`}>Averages (boys · girls)</th><th className={`${table.th} hidden text-center lg:table-cell`}>Best grade</th>
                    </tr></thead>
                    <tbody className={table.body}>
                      {classPerformance.map(cls => {
                        const p = cls.performance;
                        const topGrade = cls.gradeDistribution.length > 0 ? cls.gradeDistribution.reduce((min, g) => (g.grade < min.grade ? g : min)).grade : 9;
                        return (
                          <tr key={cls.classId} className={table.row}>
                            <td className={`${table.td} whitespace-nowrap font-semibold text-slate-900`}>{cls.className}</td>
                            <td className={`${table.td} hidden sm:table-cell`}><PassBar quality={p.quality.percentage} quantity={p.quantity.percentage} fail={p.fail.percentage} /></td>
                            <td className={`${table.td} text-right tabular-nums`}>{p.quality.percentage}%</td>
                            <td className={`${table.td} text-right tabular-nums`}>{p.quantity.percentage}%</td>
                            <td className={cn(table.td, 'text-right tabular-nums', failTone(p.fail.percentage))}>{p.fail.percentage}%</td>
                            <td className={`${table.td} hidden whitespace-nowrap text-right tabular-nums md:table-cell`}>{cls.candidates.total} <span className="text-slate-500">({cls.candidates.boys} · {cls.candidates.girls})</span></td>
                            <td className={`${table.td} hidden text-center lg:table-cell`}><GradeBadge grade={topGrade} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {subjectPerformance.length > 0 && (
              <Card className="overflow-hidden">
                <CardHead title="By subject" right={<PassKey />} />
                <div className={table.wrap}>
                  <table className={table.table}>
                    <thead className={table.head}><tr>
                      <th className={table.th}>Subject</th><th className={`${table.th} hidden w-[26%] md:table-cell`}>Result</th><th className={`${table.th} text-right`}>Quality</th><th className={`${table.th} hidden text-right sm:table-cell`}>Quantity</th><th className={`${table.th} text-right`}>Fail</th><th className={`${table.th} text-center`}>Average grade</th><th className={`${table.th} hidden text-right lg:table-cell`}>Learners</th><th className={`${table.th} hidden text-right lg:table-cell`}>Classes</th>
                    </tr></thead>
                    <tbody className={table.body}>
                      {subjectPerformance.map(sub => (
                        <tr key={sub.subject} className={table.row}>
                          <td className={table.td}><span className="block font-semibold text-slate-900">{sub.subject}</span><span className="block text-[13px] text-slate-500">{sub.teacher}</span></td>
                          <td className={`${table.td} hidden md:table-cell`}><PassBar quality={sub.qualityRate} quantity={sub.quantityRate} fail={sub.failRate} /></td>
                          <td className={`${table.td} text-right tabular-nums`}>{sub.qualityRate}%</td>
                          <td className={`${table.td} hidden text-right tabular-nums sm:table-cell`}>{sub.quantityRate}%</td>
                          <td className={cn(table.td, 'text-right tabular-nums', failTone(sub.failRate))}>{sub.failRate}%</td>
                          <td className={`${table.td} text-center`}><GradeBadge grade={Math.round(sub.averageGrade)} /></td>
                          <td className={`${table.td} hidden text-right tabular-nums lg:table-cell`}>{sub.studentCount}</td>
                          <td className={`${table.td} hidden text-right tabular-nums lg:table-cell`}>{sub.classCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </>
        )}
      </Page>
    </DashboardLayout>
  );
}
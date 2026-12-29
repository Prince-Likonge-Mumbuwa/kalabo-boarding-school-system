import { APP_BRAND } from '@/lib/school';
import { SCHOOL_LOGO_URL } from '@/lib/schoolLogo';
import { useState, ReactNode } from 'react';
import { useEmbedded } from '@/components/workspace/embedded';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAdmissionsOfficer } from '@/hooks/useAdmissionsOfficer';
import { useGuidanceOfficer } from '@/hooks/useGuidanceOfficer';
import { useStoresOfficer } from '@/hooks/useStoresOfficer';
import { useTransportOfficer } from '@/hooks/useTransportOfficer';
import { useBoardingAccess } from '@/hooks/useBoardingAccess';
import { useMyHodRole } from '@/hooks/useDepartments';
import { useTimetablerRole } from '@/hooks/useTimetableBuilder';
import { useTeacherClasses, holdsFormTeacherSlot } from '@/hooks/useTeacherClasses';
import { aiConfigured } from '@/services/aiApi';
// Icons: Tabler, the same line icons as Catalyst AI (named here as before, so the menu below reads the same).
import {
  IconPresentation as MonitorPlay,
  IconMenu2 as Menu,
  IconX as X,
  IconLogout as LogOut,
  IconSettings as Settings,
  IconHome as LayoutDashboard,
  IconUsers as Users,
  IconBooks as BookOpen,
  IconChartBar as BarChart3,
  IconFileText as FileText,
  IconClock as Clock,
  IconFilePencil as PenTool,
  IconCalendarCheck as CalendarCheck,
  IconCalendar as Calendar,
  IconSchool as GraduationCap,
  IconChecklist as ClipboardCheck,
  IconUserPlus as UserPlus,
  IconPackage as Package,
  IconTruck as Truck,
  IconBed as BedDouble,
  IconAward as Award,
  IconHistory as History,
  IconCalendarTime as CalendarRange,
  IconHeartHandshake as HeartHandshake,
  IconSparkles as Sparkles,
  IconChevronRight as ChevronRight,
} from '@tabler/icons-react';

// Union of all navigable tab ids — keeps activeTab type-safe across pages.
// Add new tab ids here when you add new routes.
type ActiveTab =
  | 'demo-mode'
  | 'dashboard'
  | 'classes'
  | 'teachers'
  | 'attendance'
  | 'exams'
  | 'results-monitor'
  | 'results'
  | 'reports'
  | 'my-class'
  | 'my-timetable'      // ← NEW
  | 'analysis'
  | 'sba'
  | 'sba-overview'
  | 'year-transition'
  | 'repeat-consultation'
  | 'admissions'
  | 'my-department'
  | 'timetable-builder'
  | 'admissions-classes'
  | 'results-sba'
  | 'attendance-timetable'
  | 'audit-trail'
  | 'guidance'
  | 'ai-tools'
  | (string & {}); // allow any string for forward-compatibility without losing hints

interface DashboardLayoutProps {
  children: ReactNode;
  activeTab?: ActiveTab;
}

/**
 * The app frame (sidebar + top bar). Inside a tabbed workspace the
 * workspace has already drawn the frame, so a page used as a tab renders
 * only its content.
 */
export function DashboardLayout(props: DashboardLayoutProps) {
  const embedded = useEmbedded();
  if (embedded) return <>{props.children}</>;
  return <DashboardShell {...props} />;
}

function DashboardShell({ children, activeTab = 'dashboard' }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isAdmin = user?.userType === 'admin';
  const { isOfficer } = useAdmissionsOfficer();
  const { isOfficer: isGuidanceOfficer } = useGuidanceOfficer();
  const { isOfficer: isStoresOfficer } = useStoresOfficer();
  const { isOfficer: isTransportOfficer } = useTransportOfficer();
  const { access: boardingAccess, hasDuty: hasBoardingDuty } = useBoardingAccess();
  const { role: hodRole } = useMyHodRole();
  const { isTimetabler } = useTimetablerRole();
  // "My Class" is only for a class's form teacher (or the teacher covering them).
  const { data: teacherClasses } = useTeacherClasses({ enabled: user?.userType === 'teacher' });
  const isFormTeacher = holdsFormTeacherSlot(teacherClasses);

  // Related admin pages are grouped into tabbed workspaces; each item opens
  // its workspace's usual first tab. (Old page addresses still work and
  // open the matching tab.)
  const adminMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard/admin' },
    // Admissions + Class Management
    { id: 'admissions-classes', label: 'Admissions & Classes', icon: BookOpen, path: '/dashboard/admin/classes' },
    { id: 'teachers', label: 'Teachers', icon: Users, path: '/dashboard/admin/teachers' },
    // Attendance Overview + Who's Teaching + Periods / Holidays / Timetable generator
    { id: 'attendance-timetable', label: 'Attendance & Timetable', icon: CalendarCheck, path: '/dashboard/admin/attendance-overview' },
    { id: 'exams', label: 'Exam Management', icon: Calendar, path: '/dashboard/admin/exams' },
    // Results Monitor + Results Analysis + SBA Overview
    { id: 'results-sba', label: 'Results & SBA', icon: BarChart3, path: '/dashboard/admin/results-monitor' },
    { id: 'reports', label: 'Report Cards', icon: FileText, path: '/dashboard/admin/report-cards' },
    // Sponsored learners' results and one-time sponsor codes.
    { id: 'guidance', label: 'Guidance & Sponsors', icon: HeartHandshake, path: '/dashboard/admin/guidance' },
    // New academic year: promote learners, graduate the final year.
    // Stock, requests to approve, and the ledger.
    { id: 'stores', label: 'Stores', icon: Package, path: '/dashboard/admin/stores' },
    // Vehicle and genset log books.
    { id: 'transport', label: 'Transport', icon: Truck, path: '/dashboard/admin/transport' },
    // After Term 3 is published: learners to repeat, parents consulted, outcomes.
    { id: 'repeat-consultation', label: 'Repeat Consultation', icon: ClipboardCheck, path: '/dashboard/admin/repeat-consultation' },
    { id: 'year-transition', label: 'Year Transition', icon: GraduationCap, path: '/dashboard/admin/year-transition' },
    // Who did what, and when.
    { id: 'audit-trail', label: 'Audit Trail', icon: History, path: '/dashboard/admin/audit-trail' },
    // Show the system to other schools with a made-up school.
    { id: 'demo-mode', label: 'Demo mode', icon: MonitorPlay, path: '/dashboard/admin/demo-mode' },
  ];

  const teacherMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard/teacher' },
    ...(isFormTeacher ? [{ id: 'my-class', label: 'My Class', icon: GraduationCap, path: '/dashboard/teacher/my-class' }] : []),
    // The teacher's timetable as published by the school (read-only, PDF)
    { id: 'my-timetable', label: 'My Timetable', icon: CalendarRange, path: '/dashboard/teacher/my-timetable' },
    { id: 'attendance', label: 'Attendance Tracking', icon: Clock, path: '/dashboard/teacher/attendance' },
    { id: 'results', label: 'Results Entry', icon: PenTool, path: '/dashboard/teacher/results-entry' },
    { id: 'analysis', label: 'Results Analysis', icon: BarChart3, path: '/dashboard/teacher/results-analysis' },
    { id: 'sba', label: 'SBA Entry', icon: ClipboardCheck, path: '/dashboard/teacher/sba-entry' },
    // Only for teachers the admin made admissions officers.
    ...(isOfficer ? [{ id: 'admissions', label: 'Admissions', icon: UserPlus, path: '/dashboard/teacher/admissions' }] : []),
    // Only for teachers the admin made guidance & counselling officers.
    ...(isGuidanceOfficer ? [{ id: 'guidance', label: 'Guidance & Counselling', icon: HeartHandshake, path: '/dashboard/teacher/guidance' }] : []),
    // Every teacher can ask for stock; the stores officer (chosen by the admin) keeps it.
    { id: 'stores', label: isStoresOfficer ? 'Stores' : 'Stores Requests', icon: Package, path: '/dashboard/teacher/stores' },
    // Hostel tutors ("My Hostel"), the Boarding Master and the Assistant ("Boarding").
    ...(hasBoardingDuty ? [{ id: 'my-hostel', label: boardingAccess.isMaster || boardingAccess.isAssistant ? 'Boarding' : 'My Hostel', icon: BedDouble, path: '/dashboard/teacher/hostel' }] : []),
    // Only for the teacher the admin made transport officer.
    ...(isTransportOfficer ? [{ id: 'transport', label: 'Transport', icon: Truck, path: '/dashboard/teacher/transport' }] : []),
    // Only for a Head of Department (appointed in Teacher Management).
    ...(hodRole ? [{ id: 'my-department', label: 'My Department', icon: Award, path: '/dashboard/teacher/department' }] : []),
    // A HoD the admin allowed to generate timetables.
    ...(hodRole && isTimetabler ? [{ id: 'timetable-builder', label: 'Timetable Builder', icon: CalendarRange, path: '/dashboard/teacher/timetable-builder' }] : []),
    // Shown only where the site has been told where the AI server is (see @/services/aiApi).
    ...(aiConfigured ? [{ id: 'ai-tools', label: 'AI Tools', icon: Sparkles, path: '/dashboard/teacher/ai' }] : []),
  ];

  const menuItems = isAdmin ? adminMenuItems : teacherMenuItems;

  const pageLabel = menuItems.find(i => i.id === activeTab)?.label ?? (activeTab === 'settings' ? 'Settings' : 'Dashboard');
  const initials = (user?.fullName || 'U').split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  // The look (December 2026) is Catalyst AI's dashboard design in Kalabo's colours:
  // a near-black sidebar, a black-to-blue top bar and pages that fade up as they open.
  // The styles are in global.css (.side-dark, .side-link, .top-bar, .page-enter).
  return (
    // 100dvh: the height phones really show (h-screen is taller than the screen when the address bar is visible,
    // so the bottom of every page hid behind it). Older browsers keep h-screen.
    // relative + overflow-hidden, and <main> relative (below): anything absolutely positioned inside a page
    // (the hidden checkboxes behind the AI topic lists, "sr-only") stays inside the panel that scrolls.
    // Without them such an element was placed against the whole page, far below the frame, so the page
    // itself could scroll: ticking a topic jumped to an empty white screen (fixed 1 December 2026).
    <div className="relative flex h-screen overflow-hidden bg-[#f4f6fa] supports-[height:100dvh]:h-[100dvh]">
      {/* Sidebar */}
      <aside
        className={`side-dark fixed md:relative z-40 w-64 max-w-[85vw] h-screen supports-[height:100dvh]:h-[100dvh] flex flex-col transition-transform duration-300 ease-out transform shadow-2xl md:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Crest, name & close button */}
        <div className="px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0 fade-in">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-lg shadow-blue-900/40 ring-1 ring-white/20">
              <img src={SCHOOL_LOGO_URL} alt="" width={32} height={32} className="h-full w-full object-contain" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold text-[15px] leading-tight text-white">{APP_BRAND}</span>
              <span className="block truncate text-[11px] text-white/50">{isAdmin ? 'Administration' : 'Staff workspace'}</span>
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            className="md:hidden p-2 touch:p-3 text-white/70 hover:bg-white/10 hover:text-white rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* The signed-in person: a ringed avatar, name and role */}
        <button
          type="button"
          onClick={() => { navigate(isAdmin ? '/dashboard/admin/settings' : '/dashboard/teacher/settings'); setSidebarOpen(false); }}
          className="mx-3 mb-4 flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/5 fade-in"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-700 p-[2px]">
            <span className="flex h-full w-full items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">{initials}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{user?.fullName}</span>
            <span className="block truncate text-xs capitalize text-white/50">{hodRole ? `HoD · ${hodRole.department}` : user?.userType}</span>
          </span>
        </button>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 pb-4 space-y-1 overflow-y-auto" aria-label="Main menu">
          {menuItems.map((item, k) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                style={{ animationDelay: `${40 + Math.min(k, 14) * 35}ms` }}
                className={`side-link slide-in-left group w-full flex items-center gap-3 px-3.5 min-h-[44px] rounded-lg text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-white/65 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon size={20} stroke={isActive ? 2 : 1.7} className={`shrink-0 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-blue-400' : 'text-white/45 group-hover:text-white'}`} />
                <span className="font-medium text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Settings & Logout */}
        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 space-y-1">
          <button
            onClick={() => {
              navigate(isAdmin ? '/dashboard/admin/settings' : '/dashboard/teacher/settings');
              setSidebarOpen(false);
            }}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`side-link w-full flex items-center gap-3 px-3.5 min-h-[42px] rounded-lg transition-colors duration-200 ${activeTab === 'settings' ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
          >
            <Settings size={18} />
            <span className="font-medium text-sm">Settings</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 min-h-[42px] rounded-lg text-white/60 hover:bg-red-500/15 hover:text-red-300 transition-colors duration-200"
          >
            <LogOut size={18} />
            <span className="font-medium text-sm">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top bar: black into blue, a blue line drawing along its bottom */}
        <header className="top-bar relative z-30 flex h-14 shrink-0 items-center gap-2 px-3 text-white sm:px-6 md:h-16 print:hidden">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={sidebarOpen}
            className="md:hidden -ml-1 flex h-10 w-10 touch:h-11 touch:w-11 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 transition-colors"
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          {/* Phones and tablets: the crest beside the menu button, as Catalyst AI shows its mark */}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white p-0.5 shadow-md shadow-blue-900/40 md:hidden">
            <img src={SCHOOL_LOGO_URL} alt="" width={28} height={28} className="h-full w-full object-contain" />
          </span>
          <span key={activeTab} className="flex min-w-0 items-center gap-1.5 fade-in">
            <span className="hidden text-sm text-white/55 sm:inline">{APP_BRAND}</span>
            <ChevronRight size={14} className="hidden text-white/35 sm:inline" />
            <span className="truncate text-[15px] font-semibold md:text-[17px]">{pageLabel}</span>
          </span>
          <span className="ml-auto hidden text-xs text-white/65 lg:inline">{today}</span>
          <span className="ml-auto lg:ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold ring-1 ring-inset ring-white/20" title={user?.fullName}>
            {initials}
          </span>
        </header>

        {/* Content Area */}
        {/* The page scrolls here (not the window): overscroll-contain stops a pull at the top or bottom from dragging the whole app. */}
        <main className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          {/* Keyed by the address, so each page fades up as it opens. */}
          <div key={location.pathname} className="page-enter p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-gray-950/50 backdrop-blur-[2px] z-30 md:hidden fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

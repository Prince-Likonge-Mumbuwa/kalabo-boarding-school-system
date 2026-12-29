// @/components/DemoBanner.tsx — the purple bar shown on every page while this
// browser is in demo mode (lib/demoMode.ts). Nothing is shown otherwise.
import { MonitorPlay, LogOut } from '@/components/icons';
import { Link } from 'react-router-dom';
import { DEMO_MODE, DEMO_PAGE, DEMO_SCHOOL, exitDemoMode } from '@/lib/demoMode';

export function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div className="sticky top-0 z-[80] w-full bg-purple-700 text-white text-xs sm:text-sm print:hidden" role="status">
      <div className="max-w-7xl mx-auto px-3 py-1.5 flex items-center gap-2">
        <MonitorPlay size={15} className="shrink-0" />
        <span className="truncate">
          <b>Demo mode</b> — {DEMO_SCHOOL.name} (sample data). The real school is not affected.
        </span>
        <Link to={DEMO_PAGE} className="ml-auto underline underline-offset-2 whitespace-nowrap hidden sm:inline">
          Demo settings
        </Link>
        <button
          onClick={() => exitDemoMode()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 whitespace-nowrap"
        >
          <LogOut size={13} /> Exit demo
        </button>
      </div>
    </div>
  );
}

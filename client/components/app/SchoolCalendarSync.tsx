// @/components/app/SchoolCalendarSync.tsx — draws nothing. Once someone is
// signed in, it fetches the admin's school calendar (term opening and closing
// dates) from Firestore and hands it to the whole app (utils/academicTerm.ts),
// so every page shows the right term, week, and "schools closed".
// It checks again every 30 minutes and when the tab comes back into view, so a
// change the admin makes on another computer reaches everyone the same day.
// Mounted once in App.tsx, next to SessionGuard.
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { applySchoolCalendar, getSchoolCalendarDoc } from '@/services/schoolCalendarService';

export const SCHOOL_CALENDAR_QUERY = ['school-calendar'] as const;

/** The saved calendar (who saved it too). Used by Settings → School calendar. */
export function useSchoolCalendarDoc(enabled = true) {
  return useQuery({
    queryKey: SCHOOL_CALENDAR_QUERY,
    queryFn: getSchoolCalendarDoc,
    enabled,
    staleTime: 10 * 60_000,
    refetchInterval: 30 * 60_000,
    refetchOnWindowFocus: true,
  });
}

export function SchoolCalendarSync() {
  const { user } = useAuth();
  const q = useSchoolCalendarDoc(!!user?.uid);
  useEffect(() => {
    if (q.data) applySchoolCalendar(q.data.calendar);
  }, [q.data]);
  return null;
}

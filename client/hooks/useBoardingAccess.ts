// @/hooks/useBoardingAccess.ts — the signed-in user's boarding duties:
// Boarding Master, Assistant Boarding Master, tutor of which hostels
// (rules in services/boardingCare.ts). Used for the menu and My Hostel.
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getBoardingAccess } from '@/services/boardingCareService';
import { hasBoardingDuty, type BoardingAccess } from '@/services/boardingCare';

const NONE: BoardingAccess = { isAdmin: false, isMaster: false, isAssistant: false, tutorOf: [] };

export function useBoardingAccess() {
  const { user } = useAuth();
  const uid = user?.uid;
  const isAdmin = user?.userType === 'admin';
  const q = useQuery({
    queryKey: ['staffRoles', 'boarding', uid],
    queryFn: () => getBoardingAccess(uid, isAdmin),
    enabled: !!uid,
    staleTime: 60_000,
  });
  const access = q.data ?? { ...NONE, isAdmin };
  return { access, hasDuty: hasBoardingDuty(access), isLoading: q.isLoading && !!uid };
}

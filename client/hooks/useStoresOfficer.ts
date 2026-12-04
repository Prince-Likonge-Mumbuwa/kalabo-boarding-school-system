// @/hooks/useStoresOfficer.ts
// Is the signed-in teacher a stores officer? (Admins see the stores through their own page.)
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { isStoresOfficer } from '@/services/storesService';

export function useStoresOfficer() {
  const { user } = useAuth();
  const uid = user?.uid;
  const isTeacher = user?.userType === 'teacher';
  const q = useQuery({
    queryKey: ['staffRoles', 'storesOfficer', uid],
    queryFn: () => isStoresOfficer(uid),
    enabled: !!uid && isTeacher,
    staleTime: 60_000,
  });
  return { isOfficer: q.data === true, isLoading: q.isLoading && !!uid && isTeacher };
}

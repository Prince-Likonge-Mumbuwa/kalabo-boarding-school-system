// @/hooks/useTransportOfficer.ts
// Is the signed-in teacher the transport officer? (Admins use their own page.)
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { isTransportOfficer } from '@/services/fleetService';

export function useTransportOfficer() {
  const { user } = useAuth();
  const uid = user?.uid;
  const isTeacher = user?.userType === 'teacher';
  const q = useQuery({
    queryKey: ['staffRoles', 'transportOfficer', uid],
    queryFn: () => isTransportOfficer(uid),
    enabled: !!uid && isTeacher,
    staleTime: 60_000,
  });
  return { isOfficer: q.data === true, isLoading: q.isLoading && !!uid && isTeacher };
}

// @/pages/teacher/Transport.tsx — the log books, for the transport officer (a teacher the admin chose).
import { Loader2 } from '@/components/icons';
import { DashboardLayout } from '@/components/DashboardLayout';
import { FleetWorkspace } from '@/components/fleet/FleetWorkspace';
import { useAuth } from '@/hooks/useAuth';
import { useTransportOfficer } from '@/hooks/useTransportOfficer';

export default function TeacherTransport() {
  const { user } = useAuth();
  const { isOfficer, isLoading } = useTransportOfficer();
  return (
    <DashboardLayout activeTab="transport">
      <div className="p-3 sm:p-6 lg:p-8 max-w-7xl">
        {isLoading || !user ? (
          <div className="flex items-center gap-2 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Checking your role…</div>
        ) : isOfficer ? (
          <FleetWorkspace role="officer" user={{ uid: user.uid, name: user.fullName || 'Teacher' }} />
        ) : (
          <p className="text-sm text-gray-700">The transport log books are kept by the transport officer. Ask the Head or Deputy if you should have this role.</p>
        )}
      </div>
    </DashboardLayout>
  );
}

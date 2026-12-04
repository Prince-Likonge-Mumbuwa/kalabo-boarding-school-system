// @/pages/admin/Transport.tsx — the Head's / Deputy's view of the vehicle and genset log books.
import { DashboardLayout } from '@/components/DashboardLayout';
import { FleetWorkspace } from '@/components/fleet/FleetWorkspace';
import { useAuth } from '@/hooks/useAuth';

export default function AdminTransport() {
  const { user } = useAuth();
  return (
    <DashboardLayout activeTab="transport">
      <div className="p-3 sm:p-6 lg:p-8 max-w-7xl">
        {user && <FleetWorkspace role="admin" user={{ uid: user.uid, name: user.fullName || 'Admin' }} />}
      </div>
    </DashboardLayout>
  );
}

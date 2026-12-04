// @/pages/admin/Stores.tsx — the Head's / Deputy's view of the school stores:
// stock, requests to approve, and the ledger.
import { DashboardLayout } from '@/components/DashboardLayout';
import { StoresWorkspace } from '@/components/stores/StoresWorkspace';
import { useAuth } from '@/hooks/useAuth';

export default function AdminStores() {
  const { user } = useAuth();
  return (
    <DashboardLayout activeTab="stores">
      <div className="p-3 sm:p-6 lg:p-8 max-w-7xl">
        {user && <StoresWorkspace role="admin" user={{ uid: user.uid, name: user.fullName || 'Admin' }} />}
      </div>
    </DashboardLayout>
  );
}

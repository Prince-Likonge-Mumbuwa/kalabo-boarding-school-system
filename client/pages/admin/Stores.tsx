// @/pages/admin/Stores.tsx — the Head's / Deputy's view of the school stores:
// stock, requests to approve, and the ledger.
import { DashboardLayout } from '@/components/DashboardLayout';
import { StoresWorkspace } from '@/components/stores/StoresWorkspace';
import { useAuth } from '@/hooks/useAuth';

export default function AdminStores() {
  const { user } = useAuth();
  return (
    <DashboardLayout activeTab="stores">
      <div className="mx-auto w-full max-w-[1360px]">
        {user && <StoresWorkspace role="admin" user={{ uid: user.uid, name: user.fullName || 'Admin' }} />}
      </div>
    </DashboardLayout>
  );
}

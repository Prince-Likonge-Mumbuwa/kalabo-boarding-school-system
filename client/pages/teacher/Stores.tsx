// @/pages/teacher/Stores.tsx — stores for teachers.
// The stores officer (chosen by the admin) keeps the stock and issues;
// every other teacher can ask for stock and follow their requests.
import { Loader2 } from '@/components/icons';
import { DashboardLayout } from '@/components/DashboardLayout';
import { StoresWorkspace } from '@/components/stores/StoresWorkspace';
import { useAuth } from '@/hooks/useAuth';
import { useStoresOfficer } from '@/hooks/useStoresOfficer';

export default function TeacherStores() {
  const { user } = useAuth();
  const { isOfficer, isLoading } = useStoresOfficer();
  return (
    <DashboardLayout activeTab="stores">
      <div className="p-3 sm:p-6 lg:p-8 max-w-7xl">
        {isLoading || !user ? (
          <div className="flex items-center gap-2 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Checking your role…</div>
        ) : (
          <StoresWorkspace role={isOfficer ? 'officer' : 'requester'} user={{ uid: user.uid, name: user.fullName || 'Teacher' }} />
        )}
      </div>
    </DashboardLayout>
  );
}

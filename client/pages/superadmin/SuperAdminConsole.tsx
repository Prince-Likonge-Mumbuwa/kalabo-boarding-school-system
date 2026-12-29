// @/pages/superadmin/SuperAdminConsole.tsx — the superAdmin's app. This file
// only checks the session and loads the data (one request: GET
// /api/superadmin/overview). What you see is in @/components/superadmin/:
//
//   ConsoleShell    the frame: sidebar, top bar, phone tabs
//   ConsoleSection  which section to show
//   OverviewTab, CurriculumTab, AccessTab (Teachers), UsageTab, FeaturesTab
//   (AI tools), FinanceTab      one file per section
//   theme.tsx       this app's colours and names; the rest is shared with Catalyst AI
//
// The open section is in the address (#curriculum/Biology), so a refresh and
// the back button work. When the session has ended it returns to the sign-in.
import { useEffect, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { badgesFor, ConsoleDown, ConsoleLoading, ConsoleSection } from '@/components/superadmin/ConsoleSection';
import { ConsoleShell } from '@/components/superadmin/ConsoleShell';
import { subjectIsOpen } from '@/components/superadmin/CurriculumTab';
import { usePlace } from '@/components/superadmin/kit';
import { AiApiError, superAdminApi, superAdminSession } from '@/services/aiApi';

export const OVERVIEW_KEY = ['superadmin-overview'];

export default function SuperAdminConsole() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const place = usePlace();
  const signedIn = superAdminSession.isSignedIn();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: OVERVIEW_KEY,
    queryFn: superAdminApi.overview,
    enabled: signedIn,
    retry: false,
    // While a document is being read, check every 3 seconds so its status updates by itself.
    refetchInterval: (query) => (query.state.data?.documents.some((d) => d.status === 'indexing') ? 3000 : false),
  });

  const signOut = () => {
    superAdminSession.signOut();
    queryClient.removeQueries({ queryKey: OVERVIEW_KEY });
    navigate('/superadmin', { replace: true });
  };
  // A 401 means the session ended (8 hours, or the account was re-created).
  const expired = error instanceof AiApiError && error.status === 401;
  useEffect(() => { if (expired) signOut(); }, [expired]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!signedIn) return <Navigate to="/superadmin" replace />;

  let body: ReactNode;
  if (isLoading) body = <ConsoleLoading />;
  else if (error || !data) body = <ConsoleDown message={(error as Error)?.message} onRetry={() => void refetch()} />;
  else body = <ConsoleSection place={place} data={data} />;

  return (
    <ConsoleShell place={place} inside={subjectIsOpen(place)} badges={data ? badgesFor(data) : {}} onSignOut={signOut}
      system={data ? { writer: data.system.nvidiaConfigured, search: data.system.chroma.ok } : undefined}>
      {body}
    </ConsoleShell>
  );
}

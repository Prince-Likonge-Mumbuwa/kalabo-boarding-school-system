// @/pages/superadmin/SuperAdminSignIn.tsx — sign-in for the one superAdmin
// account. It is checked by the AI server (ai-server/), not by Firebase, and
// the page is not linked from anywhere: you open /superadmin yourself.
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { Field, TextInput } from '@/components/ai/ui';
import { SCHOOL_LOGO_URL, SCHOOL_NAME } from '@/components/ai/brand';
import { Btn, ErrorNote } from '@/components/superadmin/kit';
import { aiConfigured, superAdminApi, superAdminSession } from '@/services/aiApi';

export default function SuperAdminSignIn() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (superAdminSession.isSignedIn()) return <Navigate to="/superadmin/console" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await superAdminApi.login(email.trim(), password);
      navigate('/superadmin/console', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="hero-band flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="hero-dots" /><div className="hero-glow" /></div>
      <div className="page-enter relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white"><img src={SCHOOL_LOGO_URL} alt="" className="h-10 w-10 object-contain" /></span>
          <div className="min-w-0"><p className="truncate font-bold text-white">{SCHOOL_NAME}</p><p className="text-[13px] text-white/60">SuperAdmin</p></div>
        </div>
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
          <h1 className="text-xl font-bold text-gray-900">Sign in</h1>
          {!aiConfigured && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">The AI server’s address (VITE_AI_API_URL) is not set for this site.</p>}
          <Field label="Email" htmlFor="sa-email"><TextInput id="sa-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="sa-password">
            <div className="relative">
              <TextInput id="sa-password" type={show ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-12" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-1/2 flex h-9 w-10 -translate-y-1/2 items-center justify-center text-gray-400 hover:text-gray-700">{show ? <IconEyeOff size={18} /> : <IconEye size={18} />}</button>
            </div>
          </Field>
          <ErrorNote>{error}</ErrorNote>
          <Btn type="submit" tone="primary" busy={busy} className="h-12 w-full text-[15px]">{busy ? 'Signing in…' : 'Sign in'}</Btn>
        </form>
      </div>
    </div>
  );
}

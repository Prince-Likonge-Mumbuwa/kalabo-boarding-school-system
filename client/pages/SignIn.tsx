import { APP_BRAND } from '@/lib/school';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/hooks/useAuth';
import { Mail, Lock, ArrowRight, Eye, EyeOff, AlertCircle, CheckCircle } from '@/components/icons';
import { SCHOOL_LOGO_URL } from '@/lib/schoolLogo';

// Polish pass (Dec 2026), what changed and why:
//   • Errors show in words right above the button (no pop-up to dismiss), and
//     are read out by screen readers (role="alert").
//   • "Caps Lock is on" warning while typing the password.
//   • Labels are linked to their boxes (tap the label to focus the box).
//   • The photo comes in three sizes and no longer uses background-attachment
//     fixed, which is jerky or broken on phones; the page uses 100svh.
//   • Clear focus rings, one-line button, blue-tinted shadow.

export default function SignIn() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // ==============================================
  // EMAIL VERIFICATION DISABLED - These states are no longer used
  // Kept for future reference but disabled
  // ==============================================
  // const [showResendVerification, setShowResendVerification] = useState(false);
  // const [unverifiedEmail, setUnverifiedEmail] = useState('');
  // const [resendLoading, setResendLoading] = useState(false);

  // The sign-in problem, shown in words above the button (empty = none).
  const [error, setError] = useState('');
  const [capsLock, setCapsLock] = useState(false);

  const { login, user, isAuthenticated } = useAuth(); // Removed resendVerificationEmail
  const navigate = useNavigate();
  const location = useLocation();

  // Handle redirect when user state updates
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('✅ User authenticated, redirecting based on role:', user.userType);
      setLoading(false);

      if (user.userType === 'admin') {
        navigate('/dashboard/admin', { replace: true });
      } else {
        navigate('/dashboard/teacher', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  // Check for email from signup redirect
  useEffect(() => {
    if (location.state?.email) {
      setFormData(prev => ({ ...prev, email: location.state.email }));
    }
  }, [location.state]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // EMAIL VERIFICATION DISABLED
    // setShowResendVerification(false);

    if (!formData.email || !formData.password) {
      setError('Enter both your email address and your password.');
      setLoading(false);
      return;
    }

    try {
      await login(formData.email, formData.password);
      // EMAIL VERIFICATION DISABLED: Login successful - no verification check
    } catch (err: any) {
      // ==============================================
      // EMAIL VERIFICATION DISABLED - Original verification error handling removed
      // Now shows generic error for all login failures
      // ==============================================

      /* EMAIL VERIFICATION DISABLED - Original code kept for future reference
      // Check if error is about email verification
      if (err.message.includes('verify your email')) {
        setUnverifiedEmail(formData.email);
        setShowResendVerification(true);
        setDialog({
          isOpen: true,
          type: 'info',
          title: 'Email Not Verified',
          message: 'Please verify your email before signing in.\n\nCheck your inbox for the verification link.'
        });
      } else {
        setDialog({
          isOpen: true,
          type: 'error',
          title: 'Login Failed',
          message: err.message || 'Unable to sign in. Please check your credentials.'
        });
      }
      */

      // EMAIL VERIFICATION DISABLED: Simplified error handling
      setError(err.message || 'Unable to sign in. Please check your email and password.');
      setLoading(false);
    }
  };

  // ==============================================
  // EMAIL VERIFICATION DISABLED - Resend verification function removed
  // Kept as comment for future reference
  // ==============================================
  /*
  const handleResendVerification = async () => {
    setResendLoading(true);
    try {
      await resendVerificationEmail();
      setDialog({
        isOpen: true,
        type: 'success',
        title: 'Verification Email Sent',
        message: `A new verification email has been sent to ${unverifiedEmail}.\n\nPlease check your inbox and spam folder.`
      });
      setShowResendVerification(false);
    } catch (error: any) {
      setDialog({
        isOpen: true,
        type: 'error',
        title: 'Failed to Resend',
        message: error.message || 'Unable to resend verification email. Please try again.'
      });
    } finally {
      setResendLoading(false);
    }
  };
  */

  const handleForgotPassword = () => {
    navigate('/forgot-password', { state: { email: formData.email } });
  };

  // Inline keyframes styles
  const animationStyles = `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes scaleIn {
      from {
        opacity: 0;
        transform: scale(0.95);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }

    .animate-fadeInUp {
      animation: fadeInUp 0.6s ease-out forwards;
    }

    .animate-fadeIn {
      animation: fadeIn 0.3s ease-out forwards;
    }

    .animate-scaleIn {
      animation: scaleIn 0.3s ease-out forwards;
    }

    .animation-delay-100 {
      animation-delay: 0.1s;
    }

    .animation-delay-200 {
      animation-delay: 0.2s;
    }
  `;

  return (
    <>
      <style>{animationStyles}</style>

      <Layout className="relative min-h-[calc(100svh-4rem)] overflow-hidden bg-[#05080f]" headerTone="dark">
        {/* Background photo: the browser picks the size that fits the screen. */}
        <img
          src="/images/signin-bg-1920.jpg"
          srcSet="/images/signin-bg-960.jpg 960w, /images/signin-bg-1920.jpg 1920w, /images/signin-bg.jpg 5120w"
          sizes="100vw"
          alt=""
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Dark Gradient Overlay - Better contrast for glass morphism */}
        {/* Black into blue (Kalabo's colours), with two drifting blue glows (global.css .land-orb) */}
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(5,8,15,.86)_0%,rgba(17,24,39,.72)_50%,rgba(30,64,175,.55)_100%)] backdrop-blur-[1px]" />
        <div aria-hidden="true" className="land-orb left-[-5rem] top-[10%] h-64 w-64 bg-blue-600" />
        <div aria-hidden="true" className="land-orb right-[-4rem] bottom-[6%] h-72 w-72 bg-blue-500 [animation-delay:-7s]" />

        {/* Content */}
        <div className="relative z-10 flex items-center justify-center min-h-[calc(100svh-4rem)] py-8 px-4">
          <div className="w-full max-w-md mx-auto">
            {/* Header with School Logo - Larger, no animation */}
            <div className="text-center mb-8 animate-fadeInUp">
              <div className="inline-block mb-4">
                <div className="w-32 h-32 mx-auto bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl flex items-center justify-center p-3 border border-white/30">
                  <img
                    src={SCHOOL_LOGO_URL}
                    alt={`${APP_BRAND} School Logo`}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 drop-shadow-lg">
                Welcome Back
              </h1>
              <p className="text-gray-200 text-sm sm:text-base drop-shadow">
                Sign in to {APP_BRAND}-SRS
              </p>
            </div>

            {/* Success message from signup */}
            {location.state?.message && (
              <div className="mb-6 p-4 bg-green-500/20 backdrop-blur-md rounded-xl border border-green-500/40 animate-fadeInUp">
                <div className="flex items-start gap-3">
                  <CheckCircle className="text-green-400 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-green-100 text-sm font-medium mb-1">Account Created Successfully!</p>
                    <p className="text-green-200 text-xs">
                      {location.state.message}
                      {location.state?.email && (
                        <span className="block mt-1 font-mono text-green-300">{location.state.email}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Main Form Card - Glass Morphism with better contrast */}
            <div className="bg-white/15 backdrop-blur-xl rounded-2xl shadow-2xl p-6 sm:p-8 border border-white/30 animate-fadeInUp animation-delay-100">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white text-center">Sign In</h2>
                <div className="w-12 h-1 bg-blue-500 mx-auto mt-2 rounded-full"></div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div className="space-y-2">
                  <label htmlFor="signin-email" className="block text-sm font-medium text-gray-100">
                    Email Address
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-3 top-3.5 text-gray-300 group-focus-within:text-blue-400 transition-colors" size={20} />
                    <input
                      id="signin-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your@email.com"
                      className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-white placeholder-white/60 backdrop-blur-sm"
                      required
                      disabled={loading}
                      autoComplete="email"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label htmlFor="signin-password" className="block text-sm font-medium text-gray-100">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-3.5 text-gray-300 group-focus-within:text-blue-400 transition-colors" size={20} />
                    <input
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-12 py-3 bg-white/10 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-white placeholder-white/60 backdrop-blur-sm"
                      required
                      disabled={loading}
                      autoComplete="current-password"
                      onKeyUp={e => setCapsLock(e.getModifierState?.('CapsLock') ?? false)}
                      onKeyDown={e => setCapsLock(e.getModifierState?.('CapsLock') ?? false)}
                      onBlur={() => setCapsLock(false)}
                      aria-describedby={capsLock ? 'signin-caps' : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3.5 text-gray-300 hover:text-white transition-colors disabled:opacity-50"
                      disabled={loading}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  {capsLock && (
                    <p id="signin-caps" className="text-sm text-amber-200 flex items-center gap-1.5">
                      <AlertCircle size={15} aria-hidden="true" /> Caps Lock is on
                    </p>
                  )}
                </div>

                {/* Forgot Password Link */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="text-sm text-blue-300 hover:text-blue-200 font-medium transition-colors"
                    onClick={handleForgotPassword}
                  >
                    Forgot password?
                  </button>
                </div>

                {/* ============================================== */}
                {/* EMAIL VERIFICATION DISABLED - Resend Verification Section removed */}
                {/* ============================================== */}
                {/*
                {showResendVerification && (
                  <div className="p-4 bg-yellow-500/20 backdrop-blur-md rounded-xl border border-yellow-500/40">
                    <p className="text-sm text-yellow-200 mb-3">
                      Haven't received the verification email?
                    </p>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resendLoading}
                      className="w-full py-2.5 px-4 bg-yellow-600/80 hover:bg-yellow-600 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 backdrop-blur-sm"
                    >
                      {resendLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>Sending...</span>
                        </>
                      ) : (
                        'Resend Verification Email'
                      )}
                    </button>
                  </div>
                )}
                */}

                {/* What went wrong, in words (read out by screen readers) */}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/20 border border-red-400/50 text-red-50 text-sm"
                  >
                    <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-200" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  aria-busy={loading}
                  className="w-full mt-6 py-3.5 whitespace-nowrap bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 group relative shadow-lg shadow-blue-950/40 hover:shadow-xl hover:shadow-blue-950/50 active:scale-[0.98] disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed disabled:active:scale-100"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>Signing In...</span>
                    </div>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              {/* ============================================== */}
              {/* Parent Portal Link - Replaces Sign Up link */}
              {/* ============================================== */}
              <div className="mt-6 pt-6 border-t border-white/20">
                <div className="text-center">
                  <p className="text-gray-200 text-sm">
                    Parent or guardian?{' '}
                    <Link
                      to="/parent-portal"
                      className="text-blue-300 font-semibold hover:text-blue-200 transition-colors inline-flex items-center gap-1 group"
                    >
                      <span>Access Parent Portal</span>
                      <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Note */}
            <div className="text-center mt-8 animate-fadeInUp animation-delay-200">
              <p className="text-gray-200 text-sm">
                Secure access for authorized users only
              </p>
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}

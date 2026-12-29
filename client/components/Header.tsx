import { APP_BRAND } from '@/lib/school';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Menu, X } from '@/components/icons';
import { useState } from 'react';
import { SCHOOL_LOGO_URL } from '@/lib/schoolLogo';

/** tone 'dark': the see-through black-to-blue bar of the landing page (global.css .land-nav). */
export function Header({ tone = 'light' }: { tone?: 'light' | 'dark' } = {}) {
  const dark = tone === 'dark';
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <header className={`sticky top-0 z-50 w-full ${dark ? 'land-nav border-b border-white/10 text-white' : 'bg-white/95 backdrop-blur-sm border-b border-slate-200 shadow-sm'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo with School Logo Image */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-lg bg-white shadow-md flex items-center justify-center overflow-hidden p-1.5 group-hover:shadow-lg transition-all">
              <img 
                src={SCHOOL_LOGO_URL} 
                alt={`${APP_BRAND} School Logo`} 
                className="w-full h-full object-contain"
              />
            </div>
            <span className={`hidden sm:inline font-bold text-lg transition-colors ${dark ? 'text-white group-hover:text-blue-300' : 'text-gray-900 group-hover:text-blue-600'}`}>
              {APP_BRAND}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/signin"
                  className={`font-medium transition-colors ${dark ? 'text-white/80 hover:text-white' : 'text-slate-700 hover:text-blue-600'}`}
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-500 transition-all shadow-md shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0"
                >
                  Sign Up
                </Link>
              </>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <span className={`font-medium ${dark ? 'text-white/90' : 'text-slate-700'}`}>{user?.fullName || user?.email}</span>
                  <span className={`text-xs px-3 py-1 rounded-full font-medium capitalize ${dark ? 'bg-blue-500/25 text-blue-100 ring-1 ring-inset ring-blue-300/30' : 'bg-blue-100 text-blue-700'}`}>
                    {user?.userType}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className={`px-6 py-2.5 border rounded-lg font-medium transition-colors ${dark ? 'border-white/30 text-white hover:bg-white/10' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  Logout
                </button>
              </>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            className={`md:hidden p-2 touch:p-2.5 rounded-lg transition-colors ${dark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className={`md:hidden pb-4 border-t pt-4 space-y-3 fade-in ${dark ? 'border-white/10' : 'border-slate-200'}`}>
            {!isAuthenticated ? (
              <>
                <Link
                  to="/signin"
                  className={`block px-4 py-2 rounded-lg transition-colors ${dark ? 'text-white/85 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="block px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            ) : (
              <>
                <div className={`px-4 py-2 border-b ${dark ? 'border-white/10' : 'border-slate-200'}`}>
                  <p className={`font-medium ${dark ? 'text-white' : 'text-slate-700'}`}>{user?.fullName || user?.email}</p>
                  <p className="text-xs text-blue-600 capitalize font-medium">{user?.userType}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className={`w-full px-4 py-2 rounded-lg transition-colors text-left ${dark ? 'text-white/85 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'}`}
                >
                  Logout
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

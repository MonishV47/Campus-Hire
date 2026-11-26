import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal.tsx';
import { BiasAndHealthView } from './components/BiasAndHealthView.tsx';
import { DocsAndEthicsView } from './components/DocsAndEthicsView.tsx';
import { MatchLabView } from './components/MatchLabView.tsx';
import { OfficerWorkspace } from './components/OfficerWorkspace.tsx';
import { RecruiterWorkspace } from './components/RecruiterWorkspace.tsx';
import { StudentWorkspace } from './components/StudentWorkspace.tsx';
import { api, getStoredToken, setStoredToken } from './lib/api.ts';
import type { User, UserRole } from './types.ts';

type NavTab = 'portal' | 'match' | 'bias' | 'docs';

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  recruiter: 'Recruiter',
  officer: 'Placement Officer',
};

export default function App() {
  const [activeNav, setActiveNav] = useState<NavTab>('portal');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function initSession() {
      const existingToken = getStoredToken();
      if (existingToken) {
        try {
          const me = await api.getMe();
          if (active) {
            setUser(me.user);
            setAuthLoading(false);
            return;
          }
        } catch {
          setStoredToken(null);
        }
      }
      // Automatically sign into Student sandbox on first visit so portal is immediately usable
      try {
        const demo = await api.demoLogin('student');
        if (active) {
          setStoredToken(demo.token);
          setUser(demo.user);
        }
      } catch {
        // leave unauthenticated if API is offline
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    initSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleSwitchRole(role: UserRole) {
    setSwitchingRole(true);
    try {
      const res = await api.demoLogin(role);
      setStoredToken(res.token);
      setUser(res.user);
      setActiveNav('portal');
    } finally {
      setSwitchingRole(false);
    }
  }

  function handleAuthenticated(token: string, nextUser: User) {
    setStoredToken(token);
    setUser(nextUser);
    setActiveNav('portal');
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones, single row, clean typography */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#portal"
            onClick={(e) => {
              e.preventDefault();
              setActiveNav('portal');
              setMobileMenuOpen(false);
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CampusHire
          </a>

          {/* Zone 2: 4 Single-line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                ['portal', 'Portal'],
                ['match', 'Match Lab'],
                ['bias', 'Bias & Health'],
                ['docs', 'Docs & Ethics'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveNav(id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeNav === id
                    ? 'border-blue-800 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? `${user.name.split(' ')[0]} · Account` : 'Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
          >
            {(
              [
                ['portal', 'Portal'],
                ['match', 'Match Lab'],
                ['bias', 'Bias & Health'],
                ['docs', 'Docs & Ethics'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveNav(id);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer ${
                  activeNav === id
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Workspace Toolbar: Role Context & Segmented Role Switcher */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 text-balance">
              Placement Portal & Explainable Resume Matcher
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              {user
                ? `Signed in as ${user.name} (${ROLE_LABELS[user.role]}) · Advisory matching with human-in-the-loop review`
                : 'Select a role workspace or sign in to continue'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Switch active role workspace"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto"
          >
            {(['student', 'recruiter', 'officer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                disabled={switchingRole}
                onClick={() => handleSwitchRole(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  user?.role === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {authLoading ? (
          <div className="space-y-4">
            <div className="h-12 w-64 rounded bg-slate-200 animate-pulse" />
            <div className="h-72 rounded-lg border border-slate-200 bg-white animate-pulse" />
          </div>
        ) : activeNav === 'portal' ? (
          !user ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Sign in to access CampusHire
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Choose a Student, Recruiter, or Placement Officer workspace to test the full placement workflow.
              </p>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-2.5 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
              >
                Open Sign In
              </button>
            </div>
          ) : user.role === 'student' ? (
            <StudentWorkspace user={user} onUserUpdated={setUser} />
          ) : user.role === 'recruiter' ? (
            <RecruiterWorkspace user={user} />
          ) : (
            <OfficerWorkspace
              user={user}
              onNavigateTab={(tab) => setActiveNav(tab)}
            />
          )
        ) : activeNav === 'match' ? (
          <MatchLabView />
        ) : activeNav === 'bias' ? (
          <BiasAndHealthView user={user} onSwitchRole={handleSwitchRole} />
        ) : (
          <DocsAndEthicsView />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            CampusHire Placement Portal · Advisory matching only; human recruiters make all shortlist decisions.
          </span>
          <button
            type="button"
            onClick={() => setActiveNav('docs')}
            className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
          >
            Responsible AI & Documentation
          </button>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}

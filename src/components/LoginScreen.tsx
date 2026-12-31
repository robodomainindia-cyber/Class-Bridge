import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Check,
  Copy,
  LogOut,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

interface LoginScreenProps {
  onGoogleLogin: (intent: 'member' | 'admin') => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
  pendingEmail: string | null;
  onSignOut: () => Promise<void>;
}

const HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Admin-Managed Directory',
    desc: 'Add admins/teachers and students/parents by Gmail with instant role access.',
  },
  {
    icon: CalendarCheck2,
    title: 'Live Attendance & Academics',
    desc: 'Real-time register, marks, assignments, leave queue, and fee receipts.',
  },
  {
    icon: BookOpen,
    title: 'Library, Bus & Events',
    desc: 'Track borrowed books, school bus routes, and campus calendar in one place.',
  },
  {
    icon: Sparkles,
    title: 'Built-In Gemini Sidebar',
    desc: 'Draft notices, lesson plans, feedback, and study explanations anytime.',
  },
];

export function LoginScreen({
  onGoogleLogin,
  isLoading,
  errorMessage,
  pendingEmail,
  onSignOut,
}: LoginScreenProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    if (!pendingEmail) return;
    try {
      await navigator.clipboard.writeText(pendingEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-slate-950 text-slate-100">
      {/* Subtle Architectural Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(14,165,233,0.18),_transparent_52%),radial-gradient(ellipse_at_bottom_right,_rgba(79,70,229,0.2),_transparent_50%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.06)_1px,transparent_1px)] bg-[size:44px_44px]"
      />

      {/* Top Brand Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-display text-2xl font-bold tracking-tight text-white">
          ClassBridge
        </span>
        <span className="text-xs text-slate-400">
          School ERP & LMS Platform
        </span>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-8 lg:grid-cols-12">
        {/* Left Pitch Column */}
        <div className="lg:col-span-7 space-y-8">
          <div className="max-w-xl">
            <h1
              className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              One modern workspace for your entire school community.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Sign in with your school-registered Gmail to access attendance, assignments, report cards, fees, bus routes, library records, and the Gemini assistant sidebar.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xs"
                >
                  <div className="flex items-center gap-2.5 text-sky-400">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-white/12 bg-slate-900/90 p-7 shadow-2xl backdrop-blur-md">
            {pendingEmail ? (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Access Not Yet Assigned
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    You signed in successfully, but this Gmail address has not been added to the school directory yet. Ask your school administrator to add it under <span className="font-semibold text-white">Manage Users</span>.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5">
                  <span className="truncate font-mono-tabular text-xs text-sky-300">
                    {pendingEmail}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out & try another Gmail
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Student & Parent Sign In
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400">
                    For Students and Parents added by your school admin.
                  </p>
                </div>

                {errorMessage && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs leading-relaxed text-red-200">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void onGoogleLogin('member')}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                >
                  <GoogleMark />
                  {isLoading ? 'Signing in...' : 'Continue with Gmail'}
                  <ArrowRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
                </button>

                <p className="text-center text-xs leading-relaxed text-slate-500">
                  Your dashboard automatically adapts to your assigned role once signed in.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Dedicated Admin Login Anchored at the Bottom of the Login Page */}
      <footer className="relative z-10 border-t border-white/10 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Admin & Teacher Login
              </p>
              <p className="text-xs text-slate-400">
                Admins & teachers only · Manage students, attendance, grades, fees, and campus data
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onGoogleLogin('admin')}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-400/30 bg-indigo-600/90 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Admin / Teacher Login
          </button>
        </div>
      </footer>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

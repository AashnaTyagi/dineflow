import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChefHat,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  ShieldCheck,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { Spinner } from '../../components/ui/Spinner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/auth';
import { ROLE_HOME, ROLE_META } from '../../utils/roles';

const DEMO_ROLES: { role: UserRole; icon: LucideIcon; tint: string }[] = [
  { role: 'owner', icon: LayoutDashboard, tint: 'bg-brand-50 text-brand-700' },
  { role: 'manager', icon: ClipboardList, tint: 'bg-slate-100 text-slate-700' },
  { role: 'waiter', icon: UtensilsCrossed, tint: 'bg-teal-50 text-teal-700' },
  { role: 'chef', icon: ChefHat, tint: 'bg-amber-50 text-amber-700' },
  { role: 'cashier', icon: CreditCard, tint: 'bg-sky-50 text-sky-700' },
];

export const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeDemo, setActiveDemo] = useState<UserRole | null>(null);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  const performLogin = async (targetEmail: string, targetPassword: string, roleTag?: UserRole) => {
    setError('');
    if (!targetEmail.trim() || !targetPassword) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setActiveDemo(roleTag ?? null);
    try {
      const signedIn = await login(targetEmail.trim(), targetPassword);
      toast.success(`Welcome back, ${signedIn.name.split(' ')[0]}`);
      navigate(ROLE_HOME[signedIn.role], { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid email or password');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
      setActiveDemo(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  const handleDemoClick = (role: UserRole) => {
    const demoEmail = ROLE_META[role].email;
    const demoPassword = 'password123';
    setEmail(demoEmail);
    setPassword(demoPassword);
    void performLogin(demoEmail, demoPassword, role);
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-dark opacity-45" />

        <div className="relative z-10">
          <Link to="/">
            <BrandLogo dark />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-brand-200">
            <Zap className="h-3.5 w-3.5 text-brand-400" />
            Real-time restaurant operations
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight">
            One calm workspace for your entire shift.
          </h1>
          <p className="text-sm leading-relaxed text-emerald-100/75">
            Orders sync from table to kitchen instantly. Stock deducts automatically. Every role sees
            exactly what they need — with zero paper tickets.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <div>
                <p className="text-xs font-semibold text-brand-200">Live Order Sync</p>
                <p className="mt-0.5 text-sm font-bold text-white">Table 04 — 2× Butter Chicken</p>
              </div>
              <span className="rounded-full bg-brand-500/20 px-2.5 py-1 text-[11px] font-semibold text-brand-300 ring-1 ring-brand-400/30">
                Preparing
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
                <p className="text-[11px] text-emerald-100/65">Today Revenue</p>
                <p className="mt-1 text-lg font-bold text-white tabular-nums">₹48,250</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
                <p className="text-[11px] text-emerald-100/65">Tables Vacant</p>
                <p className="mt-1 text-lg font-bold text-brand-300 tabular-nums">6 / 10</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-emerald-100/65">
          <ShieldCheck className="h-4 w-4 text-brand-400" />
          Protected with JWT access tokens & httpOnly refresh cookies
        </div>
      </section>

      {/* Right Sign-In Panel */}
      <section className="relative flex flex-col justify-center px-5 py-10 sm:px-8 lg:col-span-7 lg:px-14 xl:px-24">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link to="/" className="text-xs font-semibold text-stone-500 hover:text-ink">
              Back home
            </Link>
          </div>

          <div className="mb-7">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-stone-500">
              Sign in to your restaurant workspace.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-card sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@restaurant.com"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold uppercase tracking-wide text-stone-600"
                  >
                    Password
                  </label>
                  <span className="text-xs text-stone-400" title="Contact your restaurant owner to reset your password">
                    Forgot password? Ask owner
                  </span>
                </div>
                <PasswordInput
                  id="login-password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  error={error ? ' ' : undefined}
                />
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 text-brand-700 focus:ring-brand-500"
                  />
                  Keep session active
                </label>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && !activeDemo ? (
                  <Spinner className="h-4 w-4 text-white" />
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-stone-500">
              New to DineFlow?{' '}
              <Link to="/signup" className="font-semibold text-brand-700 hover:text-brand-800">
                Create a restaurant workspace
              </Link>
            </p>
          </div>

          {/* Visible Demo Credentials */}
          <div className="mt-6 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-ink">Try the Demo</h3>
              <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-900 ring-1 ring-inset ring-brand-200/80">
                All demo accounts use the password: <strong className="font-mono font-bold">password123</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_ROLES.map(({ role, icon: Icon, tint }) => {
                const meta = ROLE_META[role];
                const isLoading = activeDemo === role;
                return (
                  <button
                    key={role}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoClick(role)}
                    className={`group flex items-center gap-3 rounded-xl border border-stone-200/80 bg-stone-50/40 px-3 py-2.5 text-left transition hover:border-brand-400 hover:bg-brand-50/40 disabled:opacity-60 ${
                      role === 'owner' ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tint}`}>
                      {isLoading ? <Spinner className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ink group-hover:text-brand-900">
                        {meta.label}
                      </p>
                      <p className="truncate font-mono text-[11px] text-stone-500">{meta.email}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

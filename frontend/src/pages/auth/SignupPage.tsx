import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { Spinner } from '../../components/ui/Spinner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../utils/roles';

interface FieldErrors {
  restaurantName?: string;
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export const SignupPage = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [restaurantName, setRestaurantName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (restaurantName.trim().length < 2) next.restaurantName = 'Enter your restaurant name.';
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await register({
        restaurantName: restaurantName.trim(),
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success(`Welcome to ${created.restaurant.name}!`);
      navigate(ROLE_HOME[created.role], { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create workspace'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Brand Column */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-dark opacity-40" />

        <div className="relative z-10">
          <Link to="/">
            <BrandLogo dark />
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight">
            Bring your restaurant into the flow.
          </h1>
          <p className="text-sm leading-relaxed text-emerald-100/75">
            Launch your owner workspace in under a minute and coordinate tables, kitchen orders,
            billing, inventory, and reservations from one calm hub.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-emerald-50/90">
            {[
              'Real-time Socket.IO sync across every screen',
              'Automatic ingredient deduction on every order',
              'Public QR menu & table reservations built in',
              'Excel, PDF & CSV operational reports',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-emerald-100/55">
          Free to start — no credit card required.
        </p>
      </section>

      {/* Right Signup Form */}
      <section className="relative flex flex-col justify-center px-5 py-10 sm:px-8 lg:col-span-7 lg:px-14 xl:px-24">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandLogo />
            </Link>
            <Link to="/" className="text-xs font-semibold text-stone-500 hover:text-ink">
              Back home
            </Link>
          </div>

          <div className="mb-6">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink">
              Create your workspace
            </h2>
            <p className="mt-1.5 text-sm text-stone-500">
              Create your workspace and simplify restaurant operations.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-card sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="su-restaurant" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Restaurant Name
                </label>
                <input
                  id="su-restaurant"
                  type="text"
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="The Olive Table"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                />
                {errors.restaurantName && <p className="mt-1 text-xs text-rose-600">{errors.restaurantName}</p>}
              </div>

              <div>
                <label htmlFor="su-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Full Name
                </label>
                <input
                  id="su-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="su-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Email
                </label>
                <input
                  id="su-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@restaurant.com"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="su-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Password
                </label>
                <PasswordInput
                  id="su-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  error={errors.password}
                />
                {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="su-confirm" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Confirm Password
                </label>
                <PasswordInput
                  id="su-confirm"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  error={errors.confirmPassword}
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-900 disabled:opacity-60"
              >
                {submitting ? (
                  <Spinner className="h-4 w-4 text-white" />
                ) : (
                  <>
                    Create Workspace
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-stone-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

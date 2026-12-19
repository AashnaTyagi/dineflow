import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BellRing,
  Boxes,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  LayoutGrid,
  Menu,
  QrCode,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

const FEATURES = [
  {
    icon: ChefHat,
    title: 'Real-Time Kitchen',
    desc: 'Orders move from floor to kitchen instantly with live item statuses and prep timers.',
  },
  {
    icon: Boxes,
    title: 'Smart Inventory',
    desc: 'Attach recipes to menu items and automate atomic stock deduction with low-stock alerts.',
  },
  {
    icon: QrCode,
    title: 'QR Ordering',
    desc: 'Guests browse live availability, order, call staff, and leave ratings right from their phones.',
  },
  {
    icon: LayoutGrid,
    title: 'Table Management',
    desc: 'Track occupancy, seat reservations, and free tables automatically the moment a bill is paid.',
  },
  {
    icon: BarChart3,
    title: 'Business Analytics',
    desc: 'Understand daily revenue, top-selling dishes, and peak hours with real MongoDB pipelines.',
  },
  {
    icon: Users,
    title: 'Role-Based Dashboards',
    desc: 'Dedicated workspaces for owners, managers, waiters, chefs, and cashiers protected by RBAC.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Take Orders',
    desc: 'Waiters or seated guests place orders digitally from any phone or tablet — no handwritten tickets.',
  },
  {
    num: '02',
    title: 'Prepare & Serve',
    desc: 'Kitchen staff receive tickets instantly via Socket.IO and update each item from New to Ready.',
  },
  {
    num: '03',
    title: 'Track & Grow',
    desc: 'Cashiers settle itemized bills while owners monitor live revenue, inventory, and reports.',
  },
];

const PRICING = [
  {
    name: 'Starter',
    price: 'Free',
    cadence: 'forever for exploration',
    desc: 'Ideal for trying out live floor-to-kitchen workflows.',
    cta: 'Start Free',
    to: '/signup',
    highlighted: false,
    features: [
      'Up to 10 tables & 5 staff roles',
      'Live waiter & kitchen display',
      'Digital menu & 86 toggles',
      'Basic itemized billing',
    ],
  },
  {
    name: 'Growth',
    price: '₹1,499',
    cadence: '/month (illustrative)',
    desc: 'Complete operations suite for busy single-location restaurants.',
    cta: 'Get Started',
    to: '/signup',
    highlighted: true,
    features: [
      'Unlimited tables & QR ordering',
      'Recipe-based inventory automation',
      'Public reservations & guest feedback',
      'Excel, PDF & CSV exports',
    ],
  },
  {
    name: 'Pro',
    price: '₹2,999',
    cadence: '/month (illustrative)',
    desc: 'Full operational intelligence with AI insights and priority workflows.',
    cta: 'Explore Demo',
    to: '/login',
    highlighted: false,
    features: [
      'Everything in Growth',
      '30-day peak-hour analytics',
      'Claude AI operations assistant',
      'Advanced audit & role controls',
    ],
  },
];

export const LandingPage = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-canvas text-ink">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#home">
            <BrandLogo />
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-stone-600 md:flex">
            <a href="#home" className="transition hover:text-brand-800">Home</a>
            <a href="#features" className="transition hover:text-brand-800">Features</a>
            <a href="#how-it-works" className="transition hover:text-brand-800">How It Works</a>
            <a href="#pricing" className="transition hover:text-brand-800">Pricing</a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-ink"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-900"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl border border-stone-200 p-2 text-stone-700 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-stone-200/70 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2 text-sm font-medium text-stone-700">
              <a href="#home" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-stone-50">Home</a>
              <a href="#features" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-stone-50">Features</a>
              <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-stone-50">How It Works</a>
              <a href="#pricing" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-stone-50">Pricing</a>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-stone-100 pt-3">
                <Link to="/login" className="rounded-xl border border-stone-200 py-2.5 text-center text-sm font-semibold">
                  Sign In
                </Link>
                <Link to="/signup" className="rounded-xl bg-brand-800 py-2.5 text-center text-sm font-semibold text-white">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200/60 bg-subtle-grid">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-900">
              <span className="h-2 w-2 rounded-full bg-brand-500" />
              Smart Restaurant Operations Platform
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              Your Restaurant.
              <br />
              <span className="text-brand-800">One Intelligent Flow.</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-stone-600 sm:text-lg">
              From the first order to the final bill, DineFlow connects your floor, kitchen, and
              operations in real time — so your restaurant runs effortlessly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-800 px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-900"
              >
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-ink shadow-sm transition hover:border-brand-400 hover:bg-brand-50/40"
              >
                Explore Demo
              </Link>
            </div>
          </div>

          {/* Product UI Dashboard Preview */}
          <div className="relative lg:col-span-7">
            <div className="rounded-3xl border border-stone-200/90 bg-white p-4 shadow-soft sm:p-5">
              {/* Top Mini Window Bar */}
              <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-400" />
                  <span className="ml-2 text-xs font-semibold text-stone-500">
                    DineFlow Live Operations
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  Socket.IO Live
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-12">
                {/* Revenue Summary */}
                <div className="rounded-2xl border border-stone-200/80 bg-brand-950 p-4 text-white sm:col-span-5">
                  <div className="flex items-center justify-between text-xs text-emerald-100/70">
                    <span>Today Revenue</span>
                    <TrendingUp className="h-4 w-4 text-brand-400" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums">₹48,250</p>
                  <div className="mt-4 flex items-end gap-1.5 h-12">
                    {[38, 52, 46, 68, 60, 84, 72, 95].map((h, i) => (
                      <div
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-t-sm ${i === 7 ? 'bg-brand-400' : 'bg-brand-700/80'}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Table Status Grid */}
                <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 sm:col-span-7">
                  <p className="mb-2.5 text-xs font-semibold text-stone-600">Floor Status</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'T1', s: 'vacant' },
                      { id: 'T2', s: 'occupied' },
                      { id: 'T3', s: 'vacant' },
                      { id: 'T4', s: 'occupied' },
                      { id: 'T5', s: 'reserved' },
                      { id: 'T6', s: 'vacant' },
                      { id: 'T7', s: 'occupied' },
                      { id: 'T8', s: 'ready' },
                    ].map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-xl border px-2 py-2.5 text-center text-xs font-bold tabular-nums ${
                          t.s === 'occupied'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : t.s === 'reserved'
                            ? 'border-sky-200 bg-sky-50 text-sky-800'
                            : t.s === 'ready'
                            ? 'border-brand-400 bg-brand-100 text-brand-900'
                            : 'border-stone-200 bg-white text-stone-600'
                        }`}
                      >
                        {t.id}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Kitchen Order Card */}
                <div className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:col-span-7">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">Order #DF-1042 · Table 04</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                      <Clock className="h-3 w-3" /> 7m
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-1.5">
                      <span className="font-medium text-ink">2× Butter Chicken</span>
                      <span className="font-semibold text-amber-700">Preparing</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-brand-50/70 px-3 py-1.5">
                      <span className="font-medium text-ink">3× Garlic Butter Naan</span>
                      <span className="font-semibold text-brand-800">Ready</span>
                    </div>
                  </div>
                </div>

                {/* Inventory Alert */}
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-4 sm:col-span-5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    Stock Watch
                  </div>
                  <div className="mt-2.5 space-y-2 text-xs text-amber-900/80">
                    <div className="flex justify-between">
                      <span>Fresh Cream</span>
                      <span className="font-semibold tabular-nums">0.8 L</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Butter</span>
                      <span className="font-semibold tabular-nums">1.5 kg</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Floating Cards */}
            <div className="pointer-events-none hidden sm:flex absolute -left-5 top-10 items-center gap-2.5 rounded-2xl border border-stone-200/90 bg-white px-3.5 py-2.5 shadow-float">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-ink">New Order Received</p>
                <p className="text-[10px] text-stone-500">Synced to Kitchen KDS</p>
              </div>
            </div>

            <div className="pointer-events-none hidden sm:flex absolute -right-4 bottom-20 items-center gap-2.5 rounded-2xl border border-brand-200 bg-white px-3.5 py-2.5 shadow-float">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-ink">Table 08 — Ready to Serve</p>
                <p className="text-[10px] text-brand-700">All items plated</p>
              </div>
            </div>

            <div className="pointer-events-none hidden md:flex absolute left-10 -bottom-4 items-center gap-2 rounded-full border border-amber-200 bg-white px-3.5 py-1.5 shadow-float">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              <span className="text-[11px] font-semibold text-amber-900">Low Stock Alert · Fresh Cream</span>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof / Trust Bar */}
      <section className="border-b border-stone-200/60 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
            Built for modern restaurant operations
          </p>
          <span className="hidden h-4 w-px bg-stone-200 sm:block" />
          {['Cafes & Bistros', 'Casual Dining', 'Cloud Kitchens', 'Fine Dining Teams'].map((t) => (
            <span key={t} className="text-sm font-semibold text-stone-600">
              {t}
            </span>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Features</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Everything your floor and kitchen need
          </h2>
          <p className="mt-3 text-base text-stone-600">
            Replace disconnected tools and paper slips with a single, fast operational backbone.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <article
              key={title}
              className="group rounded-2xl border border-stone-200/90 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200/70 transition group-hover:bg-brand-800 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-stone-200/70 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-700">How It Works</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Three steps to effortless service
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="relative rounded-2xl border border-stone-200/80 bg-canvas p-7"
              >
                <span className="font-display text-3xl font-extrabold text-brand-700/90 tabular-nums">
                  {step.num}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Pricing</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Simple, transparent plans
          </h2>
          <p className="mt-3 text-sm text-stone-500">
            These are illustrative pricing plans for showcase purposes and do not process real payments.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {PRICING.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-3xl border p-7 ${
                plan.highlighted
                  ? 'border-brand-600 bg-brand-950 text-white shadow-soft'
                  : 'border-stone-200/90 bg-white text-ink shadow-card'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                {plan.highlighted && (
                  <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-brand-300 ring-1 ring-brand-400/30">
                    Popular
                  </span>
                )}
              </div>
              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold tabular-nums">{plan.price}</span>
                <span className={`text-xs ${plan.highlighted ? 'text-emerald-100/70' : 'text-stone-500'}`}>
                  {plan.cadence}
                </span>
              </div>
              <p className={`mt-3 text-sm ${plan.highlighted ? 'text-emerald-100/80' : 'text-stone-600'}`}>
                {plan.desc}
              </p>

              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        plan.highlighted ? 'text-brand-400' : 'text-brand-700'
                      }`}
                    />
                    <span className={plan.highlighted ? 'text-emerald-50/90' : 'text-stone-700'}>
                      {f}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                to={plan.to}
                className={`mt-8 inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  plan.highlighted
                    ? 'bg-brand-500 text-brand-950 hover:bg-brand-400'
                    : 'bg-stone-100 text-ink hover:bg-brand-50 hover:text-brand-900'
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-brand-950 px-6 py-16 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your restaurant deserves a smarter workflow.
            </h2>
            <p className="mt-4 text-sm text-emerald-100/80 sm:text-base">
              Create your workspace or explore the live 5-role demo in under a minute.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-brand-950 transition hover:bg-brand-400"
              >
                Get Started with DineFlow
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Sign In to Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo />
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-stone-600">
            <a href="#features" className="hover:text-brand-800">Features</a>
            <a href="#how-it-works" className="hover:text-brand-800">How It Works</a>
            <a href="#pricing" className="hover:text-brand-800">Pricing</a>
            <Link to="/reserve/dineflow-demo-bistro" className="hover:text-brand-800">Book a Table</Link>
            <Link to="/login" className="hover:text-brand-800">Sign In</Link>
          </div>
          <p className="text-xs text-stone-400">
            © {new Date().getFullYear()} DineFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

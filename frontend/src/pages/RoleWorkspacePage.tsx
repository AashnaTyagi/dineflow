import { useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DashboardShell, type NavItem } from '../layouts/DashboardShell';
import type { UserRole } from '../types/auth';
import { ROLE_HOME, ROLE_META } from '../utils/roles';

const ROLE_CONFIG: Record<
  UserRole,
  { title: string; subtitle: string; nav: NavItem[]; upcoming: string[] }
> = {
  owner: {
    title: 'Owner Overview',
    subtitle: 'Revenue, operations, reports & AI insights',
    nav: [{ label: 'Overview', to: '/owner', icon: LayoutDashboard }],
    upcoming: [
      'Today & monthly revenue KPIs + 14-day chart',
      'Top-selling items & predicted busy hours',
      'Inventory, Menu CRUD, Feedback & Reports',
      'Live Claude AI Operations Assistant',
    ],
  },
  manager: {
    title: 'Manager Console',
    subtitle: 'Real-time floor, delayed order monitor & stock alerts',
    nav: [{ label: 'Live Monitor', to: '/manager', icon: ClipboardList }],
    upcoming: [
      'Live floor table status grid',
      'Active orders with >15 min delay flags',
      "Today's reservations & low-stock alerts",
    ],
  },
  waiter: {
    title: 'Floor & Ordering',
    subtitle: 'Interactive tables, digital menu & guest requests',
    nav: [{ label: 'Tables & Orders', to: '/waiter', icon: UtensilsCrossed }],
    upcoming: [
      'Vacant / Occupied / Reserved table map',
      'Searchable digital menu & live cart',
      'Customer service requests queue with Done action',
    ],
  },
  chef: {
    title: 'Kitchen Display',
    subtitle: 'Live order queue from New to Ready',
    nav: [{ label: 'Order Queue', to: '/kitchen', icon: ChefHat }],
    upcoming: [
      'New -> Preparing -> Ready live columns',
      'Per-item status buttons & live elapsed timers',
      'Delayed ticket highlighting',
    ],
  },
  cashier: {
    title: 'Cashier & Billing',
    subtitle: 'Itemized bills, tax & settlement',
    nav: [{ label: 'Billing Desk', to: '/cashier', icon: CreditCard }],
    upcoming: [
      'Itemized subtotal, tax & service charge',
      'Cash / Card / UPI settlement flow',
      'Auto-release table on payment completion',
    ],
  },
};

export const RoleWorkspacePage = ({ role }: { role: UserRole }) => {
  const { user } = useAuth();
  const [rbacResult, setRbacResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [checking, setChecking] = useState(false);

  const config = ROLE_CONFIG[role];
  const meta = ROLE_META[role];

  const testOwnerRbac = async () => {
    setChecking(true);
    try {
      const { data } = await api.get<{ message: string }>('/auth/check-owner');
      setRbacResult({ ok: true, message: `200 OK — ${data.message}` });
    } catch (err) {
      setRbacResult({ ok: false, message: `403 Blocked — ${getErrorMessage(err)}` });
    } finally {
      setChecking(false);
    }
  };

  return (
    <DashboardShell title={config.title} subtitle={config.subtitle} navItems={config.nav}>
      <div className="space-y-6">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Phase 1 Auth & RBAC active
              </div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Welcome, {user?.name}
              </h2>
              <p className="text-sm text-stone-500">
                Signed in as <span className="font-medium text-ink">{user?.email}</span> on{' '}
                <span className="font-medium text-ink">{user?.restaurant.name}</span> ({ROLE_HOME[role]}).
              </p>
            </div>

            <button
              type="button"
              onClick={testOwnerRbac}
              disabled={checking}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-stone-100 disabled:opacity-60"
            >
              {role === 'owner' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-amber-600" />
              )}
              {checking ? 'Testing...' : 'Test Owner-Only API'}
            </button>
          </div>

          {rbacResult && (
            <div
              className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ring-1 ring-inset ${
                rbacResult.ok
                  ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                  : 'bg-amber-50 text-amber-800 ring-amber-200'
              }`}
            >
              {rbacResult.message}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Coming next for {meta.label}
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {config.upcoming.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 rounded-xl border border-stone-100 bg-stone-50/70 px-4 py-3 text-sm text-stone-700"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DashboardShell>
  );
};

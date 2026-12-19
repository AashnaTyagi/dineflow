import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  CalendarClock,
  ChefHat,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import type { UserRole } from '../types/auth';
import { ROLE_META } from '../utils/roles';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: number;
}

export const getRoleNavItems = (role: UserRole): NavItem[] => {
  if (role === 'owner') {
    return [
      { label: 'Overview', to: '/owner', icon: LayoutDashboard },
      { label: 'Floor & Orders', to: '/waiter', icon: UtensilsCrossed },
      { label: 'Kitchen KDS', to: '/kitchen', icon: ChefHat },
      { label: 'Billing', to: '/cashier', icon: CreditCard },
      { label: 'Inventory', to: '/owner/inventory', icon: Boxes },
      { label: 'Menu & 86', to: '/owner/menu', icon: ClipboardList },
      { label: 'Reservations', to: '/owner/reservations', icon: CalendarClock },
      { label: 'Feedback', to: '/owner/feedback', icon: MessageSquareHeart },
      { label: 'Reports', to: '/owner/reports', icon: BarChart3 },
    ];
  }
  if (role === 'manager') {
    return [
      { label: 'Live Monitor', to: '/manager', icon: LayoutDashboard },
      { label: 'Floor & Orders', to: '/waiter', icon: UtensilsCrossed },
      { label: 'Kitchen KDS', to: '/kitchen', icon: ChefHat },
      { label: 'Inventory', to: '/owner/inventory', icon: Boxes },
      { label: 'Menu & 86', to: '/owner/menu', icon: ClipboardList },
      { label: 'Reservations', to: '/owner/reservations', icon: CalendarClock },
      { label: 'Feedback', to: '/owner/feedback', icon: MessageSquareHeart },
    ];
  }
  if (role === 'waiter') {
    return [
      { label: 'Tables & Orders', to: '/waiter', icon: UtensilsCrossed },
      { label: 'Reservations', to: '/owner/reservations', icon: CalendarClock },
    ];
  }
  if (role === 'chef') {
    return [{ label: 'Kitchen Queue', to: '/kitchen', icon: ChefHat }];
  }
  return [{ label: 'Billing Desk', to: '/cashier', icon: CreditCard }];
};

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  navItems?: NavItem[];
  headerRight?: ReactNode;
  children: ReactNode;
}

export const DashboardShell = ({
  title,
  subtitle,
  navItems,
  headerRight,
  children,
}: DashboardShellProps) => {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;
  const roleMeta = ROLE_META[user.role];
  const items = navItems ?? getRoleNavItems(user.role);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
      {items.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-brand-50 text-brand-900 ring-1 ring-inset ring-brand-200/80'
                : 'text-stone-600 hover:bg-stone-100 hover:text-ink'
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon className={`h-[18px] w-[18px] ${active ? 'text-brand-700' : 'text-stone-400'}`} />
              {item.label}
            </span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-stone-200/80 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-stone-100 px-5">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="px-4 pt-4">
          <div className="rounded-xl border border-stone-200/70 bg-stone-50/70 px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              Restaurant
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
              {user.restaurant.name}
            </p>
          </div>
        </div>

        {renderNav()}

        <div className="border-t border-stone-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-white">
              {user.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <span
                className={`mt-0.5 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${roleMeta.badgeClass}`}
              >
                {roleMeta.label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-ink"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-stone-100 px-5">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setDrawerOpen(false))}
            <div className="border-t border-stone-100 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl border border-stone-200 p-2 text-stone-600 hover:bg-stone-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">{title}</h1>
                <span
                  className={`hidden items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset sm:inline-flex ${roleMeta.badgeClass}`}
                >
                  {roleMeta.label}
                </span>
              </div>
              {subtitle && <p className="hidden text-xs text-stone-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {headerRight}
            <ThemeToggle />
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset sm:inline-flex ${
                connected
                  ? 'bg-brand-50 text-brand-800 ring-brand-200'
                  : 'bg-stone-100 text-stone-500 ring-stone-200'
              }`}
              title={connected ? 'Real-time updates active' : 'Connecting...'}
            >
              {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {connected ? 'Live' : 'Offline'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};

import type { UserRole } from '../types/auth';

export const ROLE_HOME: Record<UserRole, string> = {
  owner: '/owner',
  manager: '/manager',
  waiter: '/waiter',
  chef: '/kitchen',
  cashier: '/cashier',
};

export const ROLE_META: Record<
  UserRole,
  { label: string; tagline: string; badgeClass: string; email: string }
> = {
  owner: {
    label: 'Owner',
    tagline: 'Revenue, analytics, reports & AI',
    badgeClass: 'bg-brand-50 text-brand-800 ring-brand-200',
    email: 'owner@dineflow.demo',
  },
  manager: {
    label: 'Manager',
    tagline: 'Live floor, orders & stock alerts',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
    email: 'manager@dineflow.demo',
  },
  waiter: {
    label: 'Waiter',
    tagline: 'Tables, ordering & guest requests',
    badgeClass: 'bg-teal-50 text-teal-800 ring-teal-200',
    email: 'waiter@dineflow.demo',
  },
  chef: {
    label: 'Chef',
    tagline: 'Live kitchen display & timers',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
    email: 'chef@dineflow.demo',
  },
  cashier: {
    label: 'Cashier',
    tagline: 'Itemized billing & settlements',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-200',
    email: 'cashier@dineflow.demo',
  },
};

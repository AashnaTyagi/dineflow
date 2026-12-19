export const formatCurrency = (amount: number, currency = 'INR'): string => {
  const symbol = currency === 'USD' ? '$' : '₹';
  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

export const TABLE_STATUS_STYLES = {
  vacant: {
    badge: 'bg-brand-50 text-brand-800 ring-brand-200',
    dot: 'bg-brand-500',
    border: 'border-brand-200/80 hover:border-brand-400',
    bg: 'bg-white',
    label: 'Vacant',
  },
  occupied: {
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
    border: 'border-amber-200/90 hover:border-amber-400',
    bg: 'bg-amber-50/30',
    label: 'Occupied',
  },
  reserved: {
    badge: 'bg-sky-50 text-sky-800 ring-sky-200',
    dot: 'bg-sky-500',
    border: 'border-sky-200/90 hover:border-sky-400',
    bg: 'bg-sky-50/30',
    label: 'Reserved',
  },
} as const;

export const ORDER_STATUS_STYLES = {
  new: 'bg-sky-50 text-sky-800 ring-sky-200',
  preparing: 'bg-amber-50 text-amber-800 ring-amber-200',
  ready: 'bg-brand-50 text-brand-800 ring-brand-200',
  served: 'bg-stone-100 text-stone-700 ring-stone-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
} as const;

export const getMinutesAgo = (iso?: string): number => {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
};

export const getTableLabel = (table: { label?: string } | string | null | undefined): string => {
  if (!table) return '—';
  return typeof table === 'string' ? table : table.label ?? 'Table';
};

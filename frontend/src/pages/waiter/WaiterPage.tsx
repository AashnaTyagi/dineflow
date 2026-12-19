import { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Check, ExternalLink, Minus, Plus, Search, Send, ShoppingBag, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { DishAudioControls } from '../../components/DishAudioButton';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { CategoryItem, MenuItemDTO, ServiceRequestDTO, TableItem } from '../../types/models';
import { formatCurrency, getTableLabel, TABLE_STATUS_STYLES } from '../../utils/format';

export const WaiterPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const currency = user?.restaurant.currency ?? 'INR';

  const [tables, setTables] = useState<TableItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemDTO[]>([]);
  const [requests, setRequests] = useState<ServiceRequestDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [tRes, mRes, rRes] = await Promise.all([
        api.get<{ tables: TableItem[] }>('/tables'),
        api.get<{ categories: CategoryItem[]; items: MenuItemDTO[] }>('/menu'),
        api.get<{ requests: ServiceRequestDTO[] }>('/service-requests?status=open'),
      ]);
      setTables(tRes.data.tables);
      setCategories(mRes.data.categories);
      setMenuItems(mRes.data.items);
      setRequests(rRes.data.requests);
      if (!selectedTableId && tRes.data.tables[0]) {
        setSelectedTableId(tRes.data.tables[0]._id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load floor data'));
    } finally {
      setLoading(false);
    }
  }, [selectedTableId]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!socket) return;
    const onTable = (t: TableItem) =>
      setTables((prev) => prev.map((x) => (x._id === t._id ? t : x)));
    const onMenu = () => void api.get<{ categories: CategoryItem[]; items: MenuItemDTO[] }>('/menu').then((r) => {
      setCategories(r.data.categories);
      setMenuItems(r.data.items);
    });
    const onReq = (r: ServiceRequestDTO) => setRequests((prev) => [r, ...prev]);
    const onReqUpdate = (r: ServiceRequestDTO) =>
      setRequests((prev) => (r.status === 'done' ? prev.filter((x) => x._id !== r._id) : prev));

    socket.on('table:updated', onTable);
    socket.on('menu:updated', onMenu);
    socket.on('service_request:created', onReq);
    socket.on('service_request:updated', onReqUpdate);
    return () => {
      socket.off('table:updated', onTable);
      socket.off('menu:updated', onMenu);
      socket.off('service_request:created', onReq);
      socket.off('service_request:updated', onReqUpdate);
    };
  }, [socket]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.available) return false;
      const catId = typeof item.category === 'string' ? item.category : item.category._id;
      const matchCat = selectedCategory === 'all' || catId === selectedCategory;
      const matchSearch = item.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchCat && matchSearch;
    });
  }, [menuItems, selectedCategory, search]);

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = menuItems.find((m) => m._id === id);
        return item ? { item, qty } : null;
      })
      .filter(Boolean) as { item: MenuItemDTO; qty: number }[];
  }, [cart, menuItems]);

  const cartTotal = cartLines.reduce((sum, l) => sum + l.item.price * l.qty, 0);
  const selectedTable = tables.find((t) => t._id === selectedTableId);

  const adjustQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const sendOrder = async () => {
    if (!selectedTableId) {
      toast.error('Select a table first');
      return;
    }
    if (!cartLines.length) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        tableId: selectedTableId,
        notes: orderNotes.trim() || undefined,
        items: cartLines.map((l) => ({ menuItemId: l.item._id, qty: l.qty })),
      });
      toast.success(`Sent ${data.order.orderNumber} to kitchen`);
      setCart({});
      setOrderNotes('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not place order'));
    } finally {
      setSubmitting(false);
    }
  };

  const resolveRequest = async (id: string) => {
    try {
      await api.patch(`/service-requests/${id}/done`);
      setRequests((prev) => prev.filter((r) => r._id !== id));
      toast.success('Request marked done');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Floor & Ordering" subtitle="Live tables, digital menu & guest requests">
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Floor & Ordering" subtitle="Tap a table, build the order, and fire straight to the kitchen">
      <div className="space-y-6">
        {/* Service Requests Banner */}
        {requests.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-900">
              <BellRing className="h-4 w-4 text-amber-600" />
              Open Guest Requests ({requests.length})
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {requests.map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">
                      {getTableLabel(r.table)} · <span className="capitalize text-amber-700">{r.type}</span>
                    </p>
                    {r.notes && <p className="truncate text-xs text-stone-500">{r.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void resolveRequest(r._id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-900"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Done
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Table Floor Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Tables</h2>
            {selectedTable && (
              <a
                href={`/menu/${selectedTable._id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
              >
                Open QR Menu for {selectedTable.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
            {tables.map((t) => {
              const st = TABLE_STATUS_STYLES[t.status];
              const selected = t._id === selectedTableId;
              return (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedTableId(t._id)}
                  className={`rounded-2xl border p-3 text-left transition ${st.bg} ${
                    selected
                      ? 'border-brand-700 ring-2 ring-brand-600/25 shadow-sm'
                      : st.border
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-ink">T{String(t.number).padStart(2, '0')}</span>
                    <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-stone-500">
                    <Users className="h-3 w-3" /> {t.seats}
                  </p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-stone-600">
                    {st.label}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Menu + Cart Split */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-500/10"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    selectedCategory === 'all'
                      ? 'bg-brand-800 text-white'
                      : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  All
                </button>
                {categories.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => setSelectedCategory(c._id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      selectedCategory === c._id
                        ? 'bg-brand-800 text-white'
                        : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
                No available dishes match your search.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredItems.map((item) => {
                  const qty = cart[item._id] ?? 0;
                  return (
                    <div
                      key={item._id}
                      className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-card transition hover:border-brand-300"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-ink">{item.name}</h3>
                          <span className="shrink-0 font-display text-sm font-bold text-brand-800 tabular-nums">
                            {formatCurrency(item.price, currency)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-stone-500">{item.description}</p>
                        <DishAudioControls item={item} currency={currency} />
                      </div>

                      <div className="mt-4 flex items-center justify-between">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                            item.isVeg
                              ? 'bg-brand-50 text-brand-800 ring-brand-200'
                              : 'bg-rose-50 text-rose-700 ring-rose-200'
                          }`}
                        >
                          {item.isVeg ? 'Veg' : 'Non-Veg'}
                        </span>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => adjustQty(item._id, 1)}
                            className="inline-flex items-center gap-1 rounded-xl bg-brand-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-900"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() => adjustQty(item._id, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-ink shadow-sm hover:bg-stone-50"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => adjustQty(item._id, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-800 text-white shadow-sm hover:bg-brand-900"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Order Cart */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-brand-700" />
                  <h2 className="font-display text-base font-bold text-ink">Current Order</h2>
                </div>
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-900">
                  {selectedTable ? selectedTable.label : 'No table'}
                </span>
              </div>

              {cartLines.length === 0 ? (
                <p className="py-10 text-center text-xs text-stone-400">
                  Add items from the menu to send an order to the kitchen.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {cartLines.map(({ item, qty }) => (
                    <div key={item._id} className="flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">{item.name}</p>
                        <p className="text-xs text-stone-500 tabular-nums">
                          {qty} × {formatCurrency(item.price, currency)}
                        </p>
                      </div>
                      <span className="font-semibold text-ink tabular-nums">
                        {formatCurrency(item.price * qty, currency)}
                      </span>
                    </div>
                  ))}

                  <div className="border-t border-stone-100 pt-3">
                    <textarea
                      rows={2}
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Kitchen notes (e.g. less spicy)..."
                      className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-xs outline-none focus:border-brand-600"
                    />
                  </div>

                  <div className="flex items-center justify-between border-t border-stone-100 pt-3">
                    <span className="text-sm font-semibold text-stone-600">Subtotal</span>
                    <span className="font-display text-lg font-extrabold text-ink tabular-nums">
                      {formatCurrency(cartTotal, currency)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void sendOrder()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-900 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Spinner className="h-4 w-4 text-white" />
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send to Kitchen
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </DashboardShell>
  );
};

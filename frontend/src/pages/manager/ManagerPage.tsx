import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Clock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { AnalyticsOverview, OrderDTO } from '../../types/models';
import { getMinutesAgo, getTableLabel, ORDER_STATUS_STYLES, TABLE_STATUS_STYLES } from '../../utils/format';

export const ManagerPage = () => {
  const { socket } = useSocket();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [activeOrders, setActiveOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [aRes, oRes] = await Promise.all([
        api.get<AnalyticsOverview>('/analytics/overview'),
        api.get<{ orders: OrderDTO[] }>('/orders?active=true'),
      ]);
      setOverview(aRes.data);
      setActiveOrders(oRes.data.orders);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void load();
    socket.on('order:created', refresh);
    socket.on('order:updated', refresh);
    socket.on('table:updated', refresh);
    socket.on('inventory:updated', refresh);
    socket.on('reservation:created', refresh);
    socket.on('reservation:updated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:updated', refresh);
      socket.off('table:updated', refresh);
      socket.off('inventory:updated', refresh);
      socket.off('reservation:created', refresh);
      socket.off('reservation:updated', refresh);
    };
  }, [socket, load]);

  if (loading || !overview) {
    return (
      <DashboardShell title="Manager Console" subtitle="Live floor, delayed order monitor & stock alerts">
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Manager Console" subtitle="Live operational snapshot — orders older than 15 minutes are flagged">
      <div className="space-y-6">
        {overview.lowStock.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low-Stock Alerts ({overview.lowStock.length})
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {overview.lowStock.map((ing) => (
                <span key={ing._id} className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
                  {ing.name}: {ing.stock.toFixed(1)} {ing.unit}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Floor Grid */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
          <h2 className="mb-4 font-display text-base font-bold text-ink">Floor Status</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {overview.tables.map((t) => {
              const st = TABLE_STATUS_STYLES[t.status];
              return (
                <div key={t._id} className={`rounded-2xl border p-3.5 ${st.bg} ${st.border}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-ink">{t.label}</span>
                    <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {t.seats}</span>
                    <span className="font-semibold">{st.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Active Orders Monitor */}
          <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-7">
            <h2 className="mb-4 font-display text-base font-bold text-ink">
              Active Orders ({activeOrders.length})
            </h2>
            {activeOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-400">No active orders right now.</p>
            ) : (
              <div className="space-y-2.5">
                {activeOrders.map((o) => {
                  const age = getMinutesAgo(o.createdAt);
                  const delayed = age >= 15;
                  return (
                    <div
                      key={o._id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                        delayed ? 'border-rose-200 bg-rose-50/50' : 'border-stone-200/80 bg-stone-50/50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {o.orderNumber} · {getTableLabel(o.table)}
                        </p>
                        <p className="text-xs text-stone-500">
                          {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ring-inset ${ORDER_STATUS_STYLES[o.status]}`}>
                          {o.status}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${delayed ? 'bg-rose-100 text-rose-700' : 'text-stone-500'}`}>
                          <Clock className="h-3 w-3" /> {age}m
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Today's Reservations */}
          <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-ink">
              <CalendarClock className="h-4 w-4 text-brand-700" />
              Today&apos;s Reservations
            </h2>
            {overview.todayReservations.length === 0 ? (
              <p className="py-8 text-center text-sm text-stone-400">No reservations scheduled today.</p>
            ) : (
              <div className="space-y-2.5">
                {overview.todayReservations.map((r) => (
                  <div key={r._id} className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/50 px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-ink">{r.guestName}</p>
                      <p className="text-xs text-stone-500">
                        {new Date(r.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {r.partySize} guests
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-800 ring-1 ring-inset ring-brand-200">
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardShell>
  );
};

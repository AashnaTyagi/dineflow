import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Flame } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { OrderDTO, OrderItemStatus, OrderStatus } from '../../types/models';
import { getMinutesAgo, getTableLabel, ORDER_STATUS_STYLES } from '../../utils/format';

const COLUMNS: { status: OrderStatus; title: string; accent: string }[] = [
  { status: 'new', title: 'New Orders', accent: 'border-sky-300 bg-sky-50/50 text-sky-900' },
  { status: 'preparing', title: 'Preparing', accent: 'border-amber-300 bg-amber-50/50 text-amber-900' },
  { status: 'ready', title: 'Ready to Serve', accent: 'border-brand-300 bg-brand-50/60 text-brand-900' },
];

const NEXT_STATUS: Record<OrderItemStatus, OrderItemStatus | null> = {
  new: 'preparing',
  preparing: 'ready',
  ready: 'served',
  served: null,
};

export const KitchenPage = () => {
  const { socket } = useSocket();
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await api.get<{ orders: OrderDTO[] }>('/orders?active=true');
      setOrders(data.orders);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load kitchen queue'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOrders();
    const timer = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  useEffect(() => {
    if (!socket) return;
    const onCreated = (o: OrderDTO) => {
      setOrders((prev) => [o, ...prev]);
      toast.success(`New ticket: ${o.orderNumber} (${getTableLabel(o.table)})`);
    };
    const onUpdated = (o: OrderDTO) => {
      setOrders((prev) => {
        if (['served', 'cancelled'].includes(o.status)) {
          return prev.filter((x) => x._id !== o._id);
        }
        return prev.some((x) => x._id === o._id)
          ? prev.map((x) => (x._id === o._id ? o : x))
          : [o, ...prev];
      });
    };

    socket.on('order:created', onCreated);
    socket.on('order:updated', onUpdated);
    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:updated', onUpdated);
    };
  }, [socket]);

  const advanceItem = async (orderId: string, itemId: string, status: OrderItemStatus) => {
    try {
      const { data } = await api.patch<{ order: OrderDTO }>(`/orders/${orderId}/items/${itemId}`, { status });
      setOrders((prev) =>
        ['served', 'cancelled'].includes(data.order.status)
          ? prev.filter((x) => x._id !== orderId)
          : prev.map((x) => (x._id === orderId ? data.order : x))
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const advanceOrder = async (orderId: string, status: OrderStatus) => {
    try {
      const { data } = await api.patch<{ order: OrderDTO }>(`/orders/${orderId}/status`, { status });
      setOrders((prev) =>
        ['served', 'cancelled'].includes(data.order.status)
          ? prev.filter((x) => x._id !== orderId)
          : prev.map((x) => (x._id === orderId ? data.order : x))
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Kitchen Display" subtitle="Live order tickets with per-item timers">
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Kitchen Display" subtitle="Live order queue — delayed tickets (>15 min) are highlighted">
      <div className="grid gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className="space-y-3">
              <div className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${col.accent}`}>
                <h2 className="font-display text-sm font-bold">{col.title}</h2>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold tabular-nums shadow-sm">
                  {list.length}
                </span>
              </div>

              {list.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-xs text-stone-400">
                  All clear in {col.title.toLowerCase()}.
                </div>
              ) : (
                list.map((order) => {
                  const age = getMinutesAgo(order.createdAt);
                  const delayed = age >= 15;
                  return (
                    <article
                      key={order._id}
                      className={`rounded-2xl border bg-white p-4 shadow-card transition ${
                        delayed ? 'border-rose-300 ring-2 ring-rose-500/15' : 'border-stone-200/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-extrabold text-ink">
                              {order.orderNumber}
                            </span>
                            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase text-stone-600">
                              {order.source}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-stone-500">
                            {getTableLabel(order.table)}
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ring-1 ring-inset ${
                            delayed
                              ? 'bg-rose-50 text-rose-700 ring-rose-200'
                              : 'bg-stone-50 text-stone-700 ring-stone-200'
                          }`}
                        >
                          {delayed ? <AlertTriangle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                          {age}m
                        </span>
                      </div>

                      <div className="mt-3 space-y-2">
                        {order.items.map((item) => {
                          const next = NEXT_STATUS[item.status];
                          const itemMins = getMinutesAgo(item.startedAt ?? order.createdAt);
                          return (
                            <div
                              key={item._id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-stone-50/80 px-3 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-ink">
                                  <span className="text-brand-800 tabular-nums">{item.qty}×</span> {item.name}
                                </p>
                                <div className="mt-0.5 flex items-center gap-2">
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset ${ORDER_STATUS_STYLES[item.status]}`}
                                  >
                                    {item.status}
                                  </span>
                                  <span className="text-[10px] text-stone-400 tabular-nums">{itemMins}m</span>
                                </div>
                              </div>
                              {next && (
                                <button
                                  type="button"
                                  onClick={() => void advanceItem(order._id, item._id, next)}
                                  className="shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold capitalize text-ink transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-900"
                                >
                                  {next}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {order.notes && (
                        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          Note: {order.notes}
                        </p>
                      )}

                      <div className="mt-4 flex gap-2">
                        {col.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => void advanceOrder(order._id, 'preparing')}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-amber-700"
                          >
                            <Flame className="h-3.5 w-3.5" /> Start Cooking
                          </button>
                        )}
                        {col.status === 'preparing' && (
                          <button
                            type="button"
                            onClick={() => void advanceOrder(order._id, 'ready')}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-800 px-3 py-2.5 text-xs font-semibold text-white hover:bg-brand-900"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Ready
                          </button>
                        )}
                        {col.status === 'ready' && (
                          <button
                            type="button"
                            onClick={() => void advanceOrder(order._id, 'served')}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2.5 text-xs font-semibold text-white hover:bg-stone-800"
                          >
                            Mark Served
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>
    </DashboardShell>
  );
};

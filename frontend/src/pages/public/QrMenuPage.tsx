import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Bell, Droplets, Minus, Plus, Receipt, ShoppingBag, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import { DishAudioControls } from '../../components/DishAudioButton';
import { Spinner } from '../../components/ui/Spinner';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import type { CategoryItem, MenuItemDTO, OrderDTO, TableItem } from '../../types/models';
import { formatCurrency, ORDER_STATUS_STYLES } from '../../utils/format';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = API_URL.replace(/\/api\/?$/, '');

export const QrMenuPage = () => {
  const { tableId } = useParams<{ tableId: string }>();
  const [restaurant, setRestaurant] = useState<{ name: string; currency: string } | null>(null);
  const [table, setTable] = useState<TableItem | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState<Record<string, number>>({});
  const [activeCat, setActiveCat] = useState('all');
  const [placing, setPlacing] = useState(false);

  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [comment, setComment] = useState('');
  const [rated, setRated] = useState(false);

  const load = useCallback(async () => {
    if (!tableId) return;
    try {
      const { data } = await api.get<{
        restaurant: { name: string; currency: string };
        table: TableItem;
        categories: CategoryItem[];
        items: MenuItemDTO[];
        orders: OrderDTO[];
      }>(`/public/menu/${tableId}`);
      setRestaurant(data.restaurant);
      setTable(data.table);
      setCategories(data.categories);
      setItems(data.items);
      setOrders(data.orders);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load table menu'));
    } finally {
      setLoading(false);
    }
  }, [tableId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!tableId) return;
    const socket = io(SOCKET_URL, { auth: { tableId }, transports: ['websocket', 'polling'] });
    const onOrder = (o: OrderDTO) => {
      setOrders((prev) => (prev.some((x) => x._id === o._id) ? prev.map((x) => (x._id === o._id ? o : x)) : [o, ...prev]));
    };
    socket.on('order:created', onOrder);
    socket.on('order:updated', onOrder);
    return () => {
      socket.disconnect();
    };
  }, [tableId]);

  const currency = restaurant?.currency ?? 'INR';
  const filtered = useMemo(
    () =>
      items.filter((i) => {
        const cid = typeof i.category === 'string' ? i.category : i.category._id;
        return activeCat === 'all' || cid === activeCat;
      }),
    [items, activeCat]
  );

  const cartLines = Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([id, qty]) => {
      const item = items.find((i) => i._id === id);
      return item ? { item, qty } : null;
    })
    .filter(Boolean) as { item: MenuItemDTO; qty: number }[];
  const cartTotal = cartLines.reduce((sum, l) => sum + l.item.price * l.qty, 0);

  const placeOrder = async () => {
    if (!tableId || !cartLines.length) return;
    setPlacing(true);
    try {
      await api.post(`/public/menu/${tableId}/order`, {
        items: cartLines.map((l) => ({ menuItemId: l.item._id, qty: l.qty })),
      });
      toast.success('Order sent to the kitchen!');
      setCart({});
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  const sendServiceRequest = async (type: 'waiter' | 'water' | 'bill') => {
    if (!tableId) return;
    try {
      await api.post(`/public/menu/${tableId}/service-request`, { type });
      toast.success(`Requested ${type} — staff notified!`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!tableId) return;
    try {
      await api.post(`/public/menu/${tableId}/feedback`, { foodRating, serviceRating, comment });
      setRated(true);
      toast.success('Thank you for your feedback!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Spinner className="h-7 w-7 text-brand-700" />
      </div>
    );
  }

  if (error || !restaurant || !table) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <BrandLogo />
        <p className="mt-4 text-sm font-medium text-stone-600">{error || 'Invalid table QR link.'}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pb-28">
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5">
          <div>
            <p className="font-display text-base font-extrabold text-ink">{restaurant.name}</p>
            <p className="text-xs font-semibold text-brand-700">{table.label} · Live Menu</p>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <BrandLogo compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-5">
        {/* Quick Service Buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { type: 'waiter' as const, label: 'Call Waiter', icon: Bell },
            { type: 'water' as const, label: 'Water', icon: Droplets },
            { type: 'bill' as const, label: 'Request Bill', icon: Receipt },
          ].map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => void sendServiceRequest(type)}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-stone-200/90 bg-white py-3 text-xs font-semibold text-ink shadow-sm transition hover:border-brand-400 hover:bg-brand-50/50"
            >
              <Icon className="h-4 w-4 text-brand-700" />
              {label}
            </button>
          ))}
        </div>

        {/* Live Order Tracker */}
        {orders.length > 0 && (
          <section className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
            <h2 className="mb-2.5 font-display text-sm font-bold text-brand-950">Your Live Orders</h2>
            <div className="space-y-2">
              {orders.map((o) => (
                <div key={o._id} className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-sm">
                  <div>
                    <p className="font-bold text-ink">{o.orderNumber}</p>
                    <p className="text-stone-500">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ring-1 ring-inset ${ORDER_STATUS_STYLES[o.status]}`}>
                    {o.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
              activeCat === 'all' ? 'bg-brand-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setActiveCat(c._id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
                activeCat === c._id ? 'bg-brand-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Menu Items */}
        <div className="space-y-3">
          {filtered.map((item) => {
            const qty = cart[item._id] ?? 0;
            return (
              <div key={item._id} className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-card">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-ink">{item.name}</h3>
                    <span className={`h-2 w-2 rounded-full ${item.isVeg ? 'bg-brand-600' : 'bg-rose-500'}`} />
                  </div>
                  <p className="mt-1 text-xs text-stone-500">{item.description}</p>
                  <DishAudioControls item={item} currency={currency} />
                  <p className="mt-2 font-display text-sm font-extrabold text-brand-900 tabular-nums">
                    {formatCurrency(item.price, currency)}
                  </p>
                </div>

                {qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => setCart((p) => ({ ...p, [item._id]: 1 }))}
                    className="shrink-0 rounded-xl bg-brand-800 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-900"
                  >
                    Add
                  </button>
                ) : (
                  <div className="flex shrink-0 items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-1.5 py-1">
                    <button type="button" onClick={() => setCart((p) => ({ ...p, [item._id]: Math.max(0, qty - 1) }))} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white shadow-sm"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
                    <button type="button" onClick={() => setCart((p) => ({ ...p, [item._id]: qty + 1 }))} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-800 text-white"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Feedback Card */}
        <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
          <h2 className="font-display text-base font-bold text-ink">Rate Your Experience</h2>
          {rated ? (
            <p className="mt-2 text-sm font-medium text-brand-800">Thank you! Your review has been shared with our team.</p>
          ) : (
            <form onSubmit={submitFeedback} className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-6 text-xs font-semibold text-stone-600">
                <label className="space-y-1.5">
                  <span>Food Rating</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setFoodRating(n)}>
                        <Star className={`h-5 w-5 ${n <= foodRating ? 'fill-brand-500 text-brand-500' : 'text-stone-300'}`} />
                      </button>
                    ))}
                  </div>
                </label>
                <label className="space-y-1.5">
                  <span>Service Rating</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setServiceRating(n)}>
                        <Star className={`h-5 w-5 ${n <= serviceRating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`} />
                      </button>
                    ))}
                  </div>
                </label>
              </div>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share a quick note about your meal..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
              <button type="submit" className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800">
                Submit Feedback
              </button>
            </form>
          )}
        </section>
      </main>

      {/* Sticky Order Bar */}
      {cartLines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-4 backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-5 w-5 text-brand-700" />
              <div>
                <p className="text-xs font-semibold text-stone-500">
                  {cartLines.reduce((s, l) => s + l.qty, 0)} item(s)
                </p>
                <p className="font-display text-base font-extrabold text-ink tabular-nums">
                  {formatCurrency(cartTotal, currency)}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={placing}
              onClick={() => void placeOrder()}
              className="rounded-xl bg-brand-800 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-900 disabled:opacity-60"
            >
              {placing ? 'Sending...' : 'Place Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  IndianRupee,
  Send,
  ShoppingBag,
  Star,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { AnalyticsOverview } from '../../types/models';
import { formatCurrency, TABLE_STATUS_STYLES } from '../../utils/format';

export const OwnerPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const currency = user?.restaurant.currency ?? 'INR';

  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [question, setQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);

  const load = useCallback(async () => {
    try {
      const [aRes, aiRes] = await Promise.all([
        api.get<AnalyticsOverview>('/analytics/overview'),
        api.get<{ configured: boolean }>('/ai/status'),
      ]);
      setData(aRes.data);
      setAiConfigured(aiRes.data.configured);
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
    const refresh = () => void api.get<AnalyticsOverview>('/analytics/overview').then((r) => setData(r.data));
    socket.on('order:created', refresh);
    socket.on('bill:updated', refresh);
    socket.on('table:updated', refresh);
    socket.on('inventory:updated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('bill:updated', refresh);
      socket.off('table:updated', refresh);
      socket.off('inventory:updated', refresh);
    };
  }, [socket]);

  const askAI = async (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setAiLoading(true);
    try {
      const { data: res } = await api.post<{ configured: boolean; answer: string }>('/ai/ask', { question: q });
      setMessages((prev) => [...prev, { role: 'ai', text: res.answer }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'ai', text: getErrorMessage(err) }]);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <DashboardShell title="Owner Overview" subtitle="Live revenue, analytics & operational insights">
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      </DashboardShell>
    );
  }

  const kpis = [
    { label: 'Today Revenue', value: formatCurrency(data.kpis.todayRevenue, currency), sub: `${data.kpis.todayBills} bills paid`, icon: IndianRupee, tint: 'bg-brand-50 text-brand-800' },
    { label: 'Month Revenue', value: formatCurrency(data.kpis.monthRevenue, currency), sub: 'Live paid total', icon: TrendingUp, tint: 'bg-emerald-50 text-emerald-800' },
    { label: 'Today Orders', value: String(data.kpis.todayOrders), sub: `${data.kpis.activeOrders} active now`, icon: ShoppingBag, tint: 'bg-sky-50 text-sky-800' },
    { label: 'Cancellations', value: String(data.kpis.cancellations), sub: `Avg rating ${data.kpis.avgFoodRating || '—'}/5`, icon: data.kpis.cancellations > 0 ? XCircle : Star, tint: data.kpis.cancellations > 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800' },
  ];

  return (
    <DashboardShell title="Owner Overview" subtitle={`Real-time analytics for ${user?.restaurant.name}`}>
      <div className="space-y-6">
        {data.lowStock.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {data.lowStock.length} ingredient(s) below reorder level:{' '}
              <span className="font-normal">
                {data.lowStock.map((i) => `${i.name} (${i.stock.toFixed(1)} ${i.unit})`).join(', ')}
              </span>
            </div>
            <Link to="/owner/inventory" className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
              Restock
            </Link>
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map(({ label, value, sub, icon: Icon, tint }) => (
            <div key={label} className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-extrabold text-ink tabular-nums">{value}</p>
              <p className="mt-1 text-xs text-stone-500">{sub}</p>
            </div>
          ))}
        </section>

        {/* Charts Row */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-7">
            <h2 className="mb-4 font-display text-base font-bold text-ink">14-Day Revenue</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenue14Days}>
                  <defs>
                    <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(Number(val ?? 0), currency), 'Revenue']}
                    contentStyle={{ borderRadius: 12, borderColor: '#E7E5E4', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#047857" strokeWidth={2.5} fill="url(#emeraldGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-5">
            <h2 className="mb-4 font-display text-base font-bold text-ink">Predicted Busy Hours (30d)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.busyHours}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E7E5E4', fontSize: 12 }} />
                  <Bar dataKey="orders" fill="#065F46" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Bottom Row: Top Items + Tables + AI Assistant */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
              <h2 className="mb-4 font-display text-base font-bold text-ink">Top-Selling Items</h2>
              {data.topItems.length === 0 ? (
                <p className="text-sm text-stone-400">No sales recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.topItems.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between rounded-xl bg-stone-50/70 px-4 py-2.5 text-sm">
                      <span className="font-medium text-ink">
                        <span className="mr-2 font-mono text-xs text-stone-400">0{idx + 1}</span>
                        {item.name}
                      </span>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="text-xs text-stone-500">{item.qty} sold</span>
                        <span className="font-bold text-brand-900">{formatCurrency(item.revenue, currency)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
              <h2 className="mb-4 font-display text-base font-bold text-ink">Live Table Status</h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {data.tables.map((t) => {
                  const st = TABLE_STATUS_STYLES[t.status];
                  return (
                    <div key={t._id} className={`rounded-xl border p-3 ${st.bg} ${st.border}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">T{String(t.number).padStart(2, '0')}</span>
                        <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                      </div>
                      <p className="mt-1 text-[10px] font-semibold uppercase text-stone-500">{st.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* AI Assistant Panel */}
          <div className="flex flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-900 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold text-ink">DineFlow AI Assistant</h2>
                  <p className="text-[11px] text-stone-500">Answers from your live restaurant snapshot</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                  aiConfigured
                    ? 'bg-brand-50 text-brand-800 ring-brand-200'
                    : 'bg-stone-100 text-stone-500 ring-stone-200'
                }`}
              >
                {aiConfigured ? 'Ready' : 'Not configured'}
              </span>
            </div>

            {!aiConfigured ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                <p className="text-sm font-semibold text-ink">AI Assistant is not configured</p>
                <p className="mt-1.5 max-w-xs text-xs text-stone-500">
                  Add <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono">ANTHROPIC_API_KEY</code> to{' '}
                  <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono">backend/.env</code> to ask live questions about revenue, stock, and reservations.
                </p>
              </div>
            ) : (
              <>
                <div className="my-4 flex-1 space-y-2.5 overflow-y-auto max-h-64">
                  {messages.length === 0 && (
                    <p className="text-xs text-stone-400">
                      Try: &ldquo;What is low in stock?&rdquo; or &ldquo;How is today&apos;s revenue?&rdquo;
                    </p>
                  )}
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-8 bg-brand-900 text-white'
                          : 'mr-8 border border-stone-200 bg-stone-50 text-ink'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>

                <form onSubmit={askAI} className="flex gap-2">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about today's shift..."
                    className="flex-1 rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-xs outline-none focus:border-brand-600"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="inline-flex items-center justify-center rounded-xl bg-brand-800 px-3.5 py-2 text-white hover:bg-brand-900 disabled:opacity-60"
                    aria-label="Send question"
                  >
                    {aiLoading ? <Spinner className="h-4 w-4 text-white" /> : <Send className="h-4 w-4" />}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
};

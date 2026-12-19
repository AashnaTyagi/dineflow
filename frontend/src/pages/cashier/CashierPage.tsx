import { useCallback, useEffect, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, Receipt, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { BillDTO, OrderDTO, PaymentMethod, TableItem } from '../../types/models';
import { formatCurrency, getTableLabel } from '../../utils/format';

export const CashierPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const currency = user?.restaurant.currency ?? 'INR';

  const [tables, setTables] = useState<TableItem[]>([]);
  const [unbilledOrders, setUnbilledOrders] = useState<OrderDTO[]>([]);
  const [bills, setBills] = useState<BillDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [tRes, oRes, bRes] = await Promise.all([
        api.get<{ tables: TableItem[] }>('/tables'),
        api.get<{ orders: OrderDTO[] }>('/orders?billed=false'),
        api.get<{ bills: BillDTO[] }>('/bills'),
      ]);
      setTables(tRes.data.tables);
      setUnbilledOrders(oRes.data.orders);
      setBills(bRes.data.bills);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void fetchAll();
    socket.on('order:created', refresh);
    socket.on('bill:updated', refresh);
    socket.on('table:updated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('bill:updated', refresh);
      socket.off('table:updated', refresh);
    };
  }, [socket, fetchAll]);

  const generateBill = async (tableId: string) => {
    setBusyId(tableId);
    try {
      const { data } = await api.post<{ bill: BillDTO }>('/bills/generate', { tableId });
      toast.success(`Generated ${data.bill.billNumber}`);
      await fetchAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const settleBill = async (billId: string, paymentMethod: PaymentMethod) => {
    setBusyId(billId);
    try {
      await api.post(`/bills/${billId}/pay`, { paymentMethod });
      toast.success(`Bill paid via ${paymentMethod.toUpperCase()} — table freed`);
      await fetchAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const tablesReadyToBill = tables.filter((t) =>
    unbilledOrders.some((o) => (typeof o.table === 'string' ? o.table : o.table._id) === t._id)
  );
  const unpaidBills = bills.filter((b) => b.status === 'unpaid');
  const paidBills = bills.filter((b) => b.status === 'paid').slice(0, 10);

  if (loading) {
    return (
      <DashboardShell title="Cashier & Billing" subtitle="Generate itemized bills and settle tables">
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-700" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Cashier & Billing" subtitle="Subtotal + tax + service charge — payment automatically frees the table">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Tables with unbilled orders */}
        <section className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-ink">Ready to Generate Bill</h2>
          {tablesReadyToBill.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              No tables have unbilled orders right now.
            </div>
          ) : (
            tablesReadyToBill.map((t) => {
              const tOrders = unbilledOrders.filter(
                (o) => (typeof o.table === 'string' ? o.table : o.table._id) === t._id
              );
              const total = tOrders.reduce((sum, o) => sum + o.totalAmount, 0);
              return (
                <div
                  key={t._id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-card"
                >
                  <div>
                    <p className="font-display text-base font-bold text-ink">{t.label}</p>
                    <p className="text-xs text-stone-500">
                      {tOrders.length} active order(s) · Est. {formatCurrency(total, currency)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === t._id}
                    onClick={() => void generateBill(t._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-900 disabled:opacity-60"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    {busyId === t._id ? 'Generating...' : 'Generate Bill'}
                  </button>
                </div>
              );
            })
          )}
        </section>

        {/* Unpaid Bills */}
        <section className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-ink">Unpaid Bills ({unpaidBills.length})</h2>
          {unpaidBills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
              All generated bills are settled.
            </div>
          ) : (
            unpaidBills.map((bill) => (
              <div key={bill._id} className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div>
                    <p className="font-display text-base font-bold text-ink">{bill.billNumber}</p>
                    <p className="text-xs text-stone-500">{getTableLabel(bill.table)}</p>
                  </div>
                  <span className="font-display text-2xl font-extrabold text-brand-900 tabular-nums">
                    {formatCurrency(bill.total, currency)}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-stone-600">
                  {bill.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{item.qty}× {item.name}</span>
                      <span className="tabular-nums">{formatCurrency(item.total, currency)}</span>
                    </div>
                  ))}
                  <div className="mt-2 space-y-1 border-t border-stone-100 pt-2">
                    <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(bill.subtotal, currency)}</span></div>
                    <div className="flex justify-between"><span>Tax ({bill.taxPercent}%)</span><span className="tabular-nums">{formatCurrency(bill.taxAmount, currency)}</span></div>
                    <div className="flex justify-between"><span>Service Charge ({bill.serviceChargePercent}%)</span><span className="tabular-nums">{formatCurrency(bill.serviceChargeAmount, currency)}</span></div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { method: 'cash' as const, label: 'Cash', icon: Banknote },
                    { method: 'card' as const, label: 'Card', icon: CreditCard },
                    { method: 'upi' as const, label: 'UPI', icon: Smartphone },
                  ].map(({ method, label, icon: Icon }) => (
                    <button
                      key={method}
                      type="button"
                      disabled={busyId === bill._id}
                      onClick={() => void settleBill(bill._id, method)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 py-2.5 text-xs font-semibold text-ink transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-900 disabled:opacity-60"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}

          {/* Recent Paid */}
          {paidBills.length > 0 && (
            <div className="pt-4">
              <h3 className="mb-3 font-display text-sm font-bold text-stone-600">Recent Settlements</h3>
              <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-card">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Bill</th>
                      <th className="px-4 py-2.5 font-semibold">Table</th>
                      <th className="px-4 py-2.5 font-semibold">Method</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {paidBills.map((b) => (
                      <tr key={b._id}>
                        <td className="px-4 py-2.5 font-semibold text-ink">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> {b.billNumber}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-stone-600">{getTableLabel(b.table)}</td>
                        <td className="px-4 py-2.5 uppercase text-stone-500">{b.paymentMethod}</td>
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums text-ink">
                          {formatCurrency(b.total, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
};

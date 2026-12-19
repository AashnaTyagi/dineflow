import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { IngredientItem } from '../../types/models';

export const InventoryPage = () => {
  const { socket } = useSocket();
  const [items, setItems] = useState<IngredientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [stock, setStock] = useState('10');
  const [reorderLevel, setReorderLevel] = useState('3');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<{ ingredients: IngredientItem[] }>('/inventory');
      setItems(data.ingredients);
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
    socket.on('inventory:updated', refresh);
    return () => {
      socket.off('inventory:updated', refresh);
    };
  }, [socket, load]);

  const addIngredient = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory', {
        name: name.trim(),
        unit: unit.trim(),
        stock: Number(stock),
        reorderLevel: Number(reorderLevel),
      });
      setName('');
      toast.success('Ingredient added');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const restock = async (id: string, amount: number) => {
    try {
      await api.patch(`/inventory/${id}/restock`, { amount });
      toast.success(`Restocked +${amount}`);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id: string) => {
    try {
      await api.delete(`/inventory/${id}`);
      toast.success('Ingredient removed');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Inventory & Stock" subtitle="Ingredients auto-deduct atomically whenever an order is placed">
      <div className="space-y-6">
        <form onSubmit={addIngredient} className="grid gap-3 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card sm:grid-cols-5">
          <input
            required
            placeholder="Ingredient name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm outline-none focus:border-brand-600 sm:col-span-2"
          />
          <input
            required
            placeholder="Unit (kg, L)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2 text-sm outline-none focus:border-brand-600"
          />
          <div className="flex gap-2">
            <input
              required
              type="number"
              step="0.1"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Stock"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
            <input
              required
              type="number"
              step="0.1"
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              placeholder="Min"
              className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-card">
          {loading ? (
            <div className="flex h-40 items-center justify-center"><Spinner className="h-6 w-6 text-brand-700" /></div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Ingredient</th>
                  <th className="px-5 py-3 font-semibold">Stock</th>
                  <th className="px-5 py-3 font-semibold">Reorder At</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((ing) => {
                  const low = ing.stock <= ing.reorderLevel;
                  return (
                    <tr key={ing._id} className={low ? 'bg-amber-50/40' : ''}>
                      <td className="px-5 py-3.5 font-semibold text-ink">{ing.name}</td>
                      <td className="px-5 py-3.5 tabular-nums text-stone-700">
                        {ing.stock.toFixed(2)} {ing.unit}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-stone-500">
                        {ing.reorderLevel} {ing.unit}
                      </td>
                      <td className="px-5 py-3.5">
                        {low ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            <AlertTriangle className="h-3 w-3" /> Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void restock(ing._id, 5)}
                            className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900 hover:bg-brand-100"
                          >
                            +5 {ing.unit}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(ing._id)}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Delete ingredient"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardShell>
  );
};

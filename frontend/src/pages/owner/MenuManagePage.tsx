import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { DashboardShell } from '../../layouts/DashboardShell';
import type { CategoryItem, MenuItemDTO } from '../../types/models';
import { formatCurrency } from '../../utils/format';

export const MenuManagePage = () => {
  const { user } = useAuth();
  const currency = user?.restaurant.currency ?? 'INR';

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [catName, setCatName] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPrep, setItemPrep] = useState('');
  const [isVeg, setIsVeg] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<{ categories: CategoryItem[]; items: MenuItemDTO[] }>('/menu');
      setCategories(data.categories);
      setItems(data.items);
      if (!itemCategory && data.categories[0]) setItemCategory(data.categories[0]._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [itemCategory]);

  useEffect(() => {
    void load();
  }, [load]);

  const addCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/menu/categories', { name: catName.trim() });
      setCatName('');
      toast.success('Category added');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addItem = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/menu/items', {
        name: itemName.trim(),
        price: Number(itemPrice),
        category: itemCategory,
        description: itemDesc.trim(),
        preparationSteps: itemPrep.trim(),
        isVeg,
        available: true,
      });
      setItemName('');
      setItemPrice('');
      setItemDesc('');
      setItemPrep('');
      toast.success('Menu item added');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggle86 = async (id: string) => {
    try {
      const { data } = await api.patch<{ item: MenuItemDTO }>(`/menu/items/${id}/toggle`);
      setItems((prev) => prev.map((x) => (x._id === id ? data.item : x)));
      toast.success(data.item.available ? `${data.item.name} is back live` : `${data.item.name} marked 86 (unavailable)`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deleteItem = async (id: string) => {
    try {
      await api.delete(`/menu/items/${id}`);
      setItems((prev) => prev.filter((x) => x._id !== id));
      toast.success('Item deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardShell title="Menu Management" subtitle="One-tap 86 toggle instantly hides items from waiter & QR menus">
      <div className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={addCategory} className="flex gap-2 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card lg:col-span-4">
            <input
              required
              placeholder="New category"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
            <button type="submit" className="rounded-xl bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900">
              Add
            </button>
          </form>

          <form onSubmit={addItem} className="grid gap-2.5 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-card sm:grid-cols-4 lg:col-span-8">
            <input
              required
              placeholder="Dish name"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Price"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              className="rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            />
            <select
              required
              value={itemCategory}
              onChange={(e) => setItemCategory(e.target.value)}
              className="rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900">
              <Plus className="h-4 w-4" /> Add Dish
            </button>
            <input
              placeholder="Short description"
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              className="rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600 sm:col-span-3"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700">
              <input type="checkbox" checked={isVeg} onChange={(e) => setIsVeg(e.target.checked)} className="rounded text-brand-700" />
              Vegetarian
            </label>
            <input
              placeholder="How it's prepared (read aloud by the menu audio button)"
              value={itemPrep}
              onChange={(e) => setItemPrep(e.target.value)}
              className="rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-sm outline-none focus:border-brand-600 sm:col-span-4"
            />
          </form>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-card">
          {loading ? (
            <div className="flex h-40 items-center justify-center"><Spinner className="h-6 w-6 text-brand-700" /></div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Dish</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Price</th>
                  <th className="px-5 py-3 font-semibold">Availability</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => (
                  <tr key={item._id} className={!item.available ? 'bg-stone-50/80 opacity-75' : ''}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="text-xs text-stone-500">{item.description}</p>
                    </td>
                    <td className="px-5 py-3.5 text-stone-600">
                      {typeof item.category === 'string' ? '—' : item.category.name}
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums">
                      {formatCurrency(item.price, currency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void toggle86(item._id)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset transition ${
                          item.available
                            ? 'bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100'
                            : 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {item.available ? 'Available' : "86'd (Hidden)"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteItem(item._id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardShell>
  );
};

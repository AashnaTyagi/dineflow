import { Ingredient } from '../models/Ingredient.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order, type OrderItemStatus, type OrderStatus } from '../models/Order.js';
import { Table } from '../models/Table.js';
import { emitToRestaurant, emitToTable } from '../sockets/io.js';
import { AppError } from '../utils/errors.js';

interface CreateOrderInput {
  restaurantId: string;
  tableId: string;
  items: { menuItemId: string; qty: number; notes?: string }[];
  notes?: string;
  source: 'staff' | 'qr';
  createdBy?: string;
}

const deriveOrderStatus = (statuses: OrderItemStatus[]): OrderStatus => {
  if (statuses.every((s) => s === 'served')) return 'served';
  if (statuses.every((s) => s === 'ready' || s === 'served')) return 'ready';
  if (statuses.some((s) => s === 'preparing' || s === 'ready')) return 'preparing';
  return 'new';
};

// Atomically deducts recipe ingredients with $inc and pushes low-stock socket alerts.
const deductIngredientsForItems = async (
  restaurantId: string,
  ordered: { qty: number; recipe: { ingredient: unknown; qty: number }[] }[]
): Promise<void> => {
  const usage = new Map<string, number>();

  for (const entry of ordered) {
    for (const r of entry.recipe) {
      const id = String(r.ingredient);
      usage.set(id, (usage.get(id) ?? 0) + r.qty * entry.qty);
    }
  }

  for (const [ingredientId, amount] of usage.entries()) {
    const updated = await Ingredient.findOneAndUpdate(
      { _id: ingredientId, restaurant: restaurantId },
      { $inc: { stock: -amount } },
      { new: true }
    );

    if (updated) {
      emitToRestaurant(restaurantId, 'inventory:updated', updated);
      if (updated.stock <= updated.reorderLevel) {
        emitToRestaurant(restaurantId, 'inventory:low_stock', updated);
      }
    }
  }
};

export const createOrder = async (input: CreateOrderInput) => {
  const table = await Table.findOne({ _id: input.tableId, restaurant: input.restaurantId });
  if (!table) throw new AppError('Table not found', 404);

  if (!input.items.length) throw new AppError('Order must contain at least one item', 400);

  const ids = input.items.map((i) => i.menuItemId);
  const menuItems = await MenuItem.find({
    _id: { $in: ids },
    restaurant: input.restaurantId,
  });

  const menuMap = new Map(menuItems.map((m) => [String(m._id), m]));

  const orderItems = input.items.map((line) => {
    const item = menuMap.get(line.menuItemId);
    if (!item) throw new AppError('One or more menu items were not found', 404);
    if (!item.available) throw new AppError(`${item.name} is currently unavailable (86'd)`, 400);
    return {
      menuItem: item._id,
      name: item.name,
      price: item.price,
      qty: line.qty,
      notes: line.notes ?? '',
      status: 'new' as OrderItemStatus,
      recipe: item.recipe,
    };
  });

  const totalAmount = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const count = await Order.countDocuments({ restaurant: input.restaurantId });
  const orderNumber = `DF-${String(1001 + count)}`;

  const order = await Order.create({
    restaurant: input.restaurantId,
    table: table._id,
    orderNumber,
    source: input.source,
    status: 'new',
    items: orderItems.map(({ recipe: _recipe, ...rest }) => rest),
    totalAmount: Math.round(totalAmount * 100) / 100,
    notes: input.notes ?? '',
    createdBy: input.createdBy,
    billed: false,
  });

  if (table.status !== 'occupied') {
    table.status = 'occupied';
    await table.save();
    emitToRestaurant(input.restaurantId, 'table:updated', table);
  }

  await deductIngredientsForItems(input.restaurantId, orderItems);

  const populated = await Order.findById(order._id).populate('table', 'number label status');
  emitToRestaurant(input.restaurantId, 'order:created', populated);
  emitToTable(String(table._id), 'order:created', populated);

  return populated;
};

export const updateOrderItemStatus = async (
  restaurantId: string,
  orderId: string,
  itemId: string,
  status: OrderItemStatus
) => {
  const order = await Order.findOne({ _id: orderId, restaurant: restaurantId });
  if (!order) throw new AppError('Order not found', 404);
  if (order.status === 'cancelled') throw new AppError('Cannot update a cancelled order', 400);

  const item = order.items.find((i) => String(i._id) === itemId);
  if (!item) throw new AppError('Order item not found', 404);

  item.status = status;
  if (status === 'preparing' && !item.startedAt) item.startedAt = new Date();
  if (status === 'ready') item.readyAt = new Date();

  order.status = deriveOrderStatus(order.items.map((i) => i.status));
  await order.save();

  const populated = await Order.findById(order._id).populate('table', 'number label status');
  emitToRestaurant(restaurantId, 'order:updated', populated);
  emitToTable(String(order.table), 'order:updated', populated);
  return populated;
};

export const updateOrderStatus = async (
  restaurantId: string,
  orderId: string,
  status: OrderStatus
) => {
  const order = await Order.findOne({ _id: orderId, restaurant: restaurantId });
  if (!order) throw new AppError('Order not found', 404);

  order.status = status;
  if (status === 'preparing') {
    order.items.forEach((i) => {
      if (i.status === 'new') {
        i.status = 'preparing';
        i.startedAt = i.startedAt ?? new Date();
      }
    });
  } else if (status === 'ready') {
    order.items.forEach((i) => {
      if (i.status !== 'served') {
        i.status = 'ready';
        i.readyAt = i.readyAt ?? new Date();
      }
    });
  } else if (status === 'served') {
    order.items.forEach((i) => {
      i.status = 'served';
    });
  }

  await order.save();
  const populated = await Order.findById(order._id).populate('table', 'number label status');
  emitToRestaurant(restaurantId, 'order:updated', populated);
  emitToTable(String(order.table), 'order:updated', populated);
  return populated;
};

import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Bill, PAYMENT_METHODS } from '../models/Bill.js';
import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { Table } from '../models/Table.js';
import { emitToRestaurant, emitToTable } from '../sockets/io.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

const generateSchema = z.object({
  body: z.object({ tableId: z.string().min(1) }),
});

const paySchema = z.object({
  body: z.object({ paymentMethod: z.enum(PAYMENT_METHODS) }),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

router.get(
  '/',
  authorize('owner', 'manager', 'cashier'),
  asyncHandler(async (req, res) => {
    const bills = await Bill.find({ restaurant: req.user!.restaurantId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('table', 'number label status');
    res.json({ bills });
  })
);

router.post(
  '/generate',
  authorize('owner', 'manager', 'cashier'),
  validate(generateSchema),
  asyncHandler(async (req, res) => {
    const rid = req.user!.restaurantId;
    const { tableId } = req.body;

    const existingUnpaid = await Bill.findOne({ restaurant: rid, table: tableId, status: 'unpaid' })
      .populate('table', 'number label status');
    if (existingUnpaid) {
      res.json({ bill: existingUnpaid });
      return;
    }

    const [restaurant, orders] = await Promise.all([
      Restaurant.findById(rid),
      Order.find({ restaurant: rid, table: tableId, billed: false, status: { $ne: 'cancelled' } }),
    ]);

    if (!restaurant) throw new AppError('Restaurant not found', 404);
    if (!orders.length) throw new AppError('No unbilled orders for this table', 400);

    const lineMap = new Map<string, { name: string; price: number; qty: number; total: number }>();
    for (const order of orders) {
      for (const item of order.items) {
        const key = `${item.name}|${item.price}`;
        const prev = lineMap.get(key);
        if (prev) {
          prev.qty += item.qty;
          prev.total = round2(prev.qty * prev.price);
        } else {
          lineMap.set(key, {
            name: item.name,
            price: item.price,
            qty: item.qty,
            total: round2(item.qty * item.price),
          });
        }
      }
    }

    const items = Array.from(lineMap.values());
    const subtotal = round2(items.reduce((sum, i) => sum + i.total, 0));
    const taxAmount = round2((subtotal * restaurant.taxPercent) / 100);
    const serviceChargeAmount = round2((subtotal * restaurant.serviceChargePercent) / 100);
    const total = round2(subtotal + taxAmount + serviceChargeAmount);
    const billCount = await Bill.countDocuments({ restaurant: rid });

    const bill = await Bill.create({
      restaurant: rid,
      table: tableId,
      orders: orders.map((o) => o._id),
      billNumber: `BILL-${String(5001 + billCount)}`,
      items,
      subtotal,
      taxPercent: restaurant.taxPercent,
      taxAmount,
      serviceChargePercent: restaurant.serviceChargePercent,
      serviceChargeAmount,
      total,
      status: 'unpaid',
    });

    await Order.updateMany({ _id: { $in: orders.map((o) => o._id) } }, { billed: true });

    const populated = await Bill.findById(bill._id).populate('table', 'number label status');
    emitToRestaurant(rid, 'bill:updated', populated);
    emitToTable(tableId, 'bill:updated', populated);
    res.status(201).json({ bill: populated });
  })
);

router.post(
  '/:id/pay',
  authorize('owner', 'manager', 'cashier'),
  validate(paySchema),
  asyncHandler(async (req, res) => {
    const rid = req.user!.restaurantId;
    const bill = await Bill.findOne({ _id: req.params.id, restaurant: rid });
    if (!bill) throw new AppError('Bill not found', 404);
    if (bill.status === 'paid') throw new AppError('Bill is already paid', 400);

    bill.status = 'paid';
    bill.paymentMethod = req.body.paymentMethod;
    bill.paidAt = new Date();
    bill.settledBy = req.user!.userId as unknown as typeof bill.settledBy;
    await bill.save();

    await Order.updateMany({ _id: { $in: bill.orders } }, { status: 'served' });
    const table = await Table.findByIdAndUpdate(bill.table, { status: 'vacant' }, { new: true });

    const populated = await Bill.findById(bill._id).populate('table', 'number label status');
    emitToRestaurant(rid, 'bill:updated', populated);
    if (table) emitToRestaurant(rid, 'table:updated', table);
    emitToTable(String(bill.table), 'bill:updated', populated);

    res.json({ bill: populated });
  })
);

export default router;

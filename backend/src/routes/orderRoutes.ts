import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Order, ORDER_ITEM_STATUSES, ORDER_STATUSES } from '../models/Order.js';
import * as orderService from '../services/orderService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

const createOrderSchema = z.object({
  body: z.object({
    tableId: z.string().min(1),
    notes: z.string().max(300).optional(),
    items: z
      .array(
        z.object({
          menuItemId: z.string().min(1),
          qty: z.number().int().min(1).max(50),
          notes: z.string().max(150).optional(),
        })
      )
      .min(1),
  }),
});

const itemStatusSchema = z.object({
  body: z.object({ status: z.enum(ORDER_ITEM_STATUSES) }),
});

const orderStatusSchema = z.object({
  body: z.object({ status: z.enum(ORDER_STATUSES) }),
});

router.get(
  '/',
  authorize('owner', 'manager', 'waiter', 'chef', 'cashier'),
  asyncHandler(async (req, res) => {
    const filter: Record<string, unknown> = { restaurant: req.user!.restaurantId };
    if (req.query.active === 'true') {
      filter.status = { $in: ['new', 'preparing', 'ready'] };
    }
    if (req.query.billed === 'false') {
      filter.billed = false;
      filter.status = { $ne: 'cancelled' };
    }
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('table', 'number label status');
    res.json({ orders });
  })
);

router.post(
  '/',
  authorize('owner', 'manager', 'waiter'),
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const order = await orderService.createOrder({
      restaurantId: req.user!.restaurantId,
      tableId: req.body.tableId,
      items: req.body.items,
      notes: req.body.notes,
      source: 'staff',
      createdBy: req.user!.userId,
    });
    res.status(201).json({ order });
  })
);

router.patch(
  '/:orderId/items/:itemId',
  authorize('owner', 'manager', 'chef', 'waiter'),
  validate(itemStatusSchema),
  asyncHandler(async (req, res) => {
    const order = await orderService.updateOrderItemStatus(
      req.user!.restaurantId,
      String(req.params.orderId),
      String(req.params.itemId),
      req.body.status
    );
    res.json({ order });
  })
);

router.patch(
  '/:orderId/status',
  authorize('owner', 'manager', 'chef', 'waiter'),
  validate(orderStatusSchema),
  asyncHandler(async (req, res) => {
    const order = await orderService.updateOrderStatus(
      req.user!.restaurantId,
      String(req.params.orderId),
      req.body.status
    );
    res.json({ order });
  })
);

export default router;
